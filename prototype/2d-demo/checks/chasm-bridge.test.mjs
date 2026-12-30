import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getPacificPassages} from '../pacific-passages.js';
import {sceneExits} from '../scene-manifest.js';
import {resolveInteraction} from '../interaction-intent.js';
import {chasmBridgeView,mesaDoorView,WABE_MESA} from '../chasm-bridge.js';

async function session(saved){
  const lines=[];
  const game=createPrologueSession({ui:{text:s=>lines.push(s),system:s=>lines.push(s),inventory(){},userInput(){},location(){}}});
  await game.activateChapter('wabe');
  if(saved)await game.deserialize(saved);
  const step=async(input,expected,moves=1,points=0)=>{
    const {turns,score}=game.state;lines.length=0;
    await game.processInput(input);
    assert.equal(game.state.turns,turns+moves,input);
    assert.equal(game.state.score,score+points,input);
    assert.equal(game.state.dead,false,input);
    if(expected)assert.match(lines.join('\n'),expected,input);
    return lines.join('\n');
  };
  return {game,step};
}

async function oak({flipped=false}={}){
  const t=await session(),{game,step}=t;
  await game.transitionChapter({to:'wabe',roomCandidates:['south_bog']});
  for(const c of ['move log','take splinter','e','s','se','w','n','u'])await game.processInput(c);
  assert.equal(game.state.room,'top_of_arbor');
  await step('take axe',/yank the axe out of the arborvitae/,1,1);
  assert.ok(game.state.hasFlag('arbor_axe_moved'));
  await step('drop axe');await step('take axe');
  for(const c of [flipped?'s':'n','d','e','nw','n',flipped?'e':'w',flipped?'nw':'ne'])await game.processInput(c);
  assert.equal(game.state.flipped,flipped);
  assert.equal(game.state.room,'chasms_brink');
  return t;
}

test('持凉亭银斧，摇树不加分；无效方向不耗掉机会，依原方向推树、北过南回',async()=>{
  for(const mirrored of [false,true]){
    const {game,step}=await oak({flipped:mirrored});
    assert.equal(chasmBridgeView(game.state).phase,'standing');
    await step('examine oak',/green canopy/);
    await step('examine mesa',/ornamented with a giant toadstool/);
    await step('climb oak',/good footholds/);
    await step('push oak north',/strong enough/);
    await step('examine white door',/can't see any white door/,0);
    await step('in',/can't go that way/,0);
    await step('drop axe');
    await step('cut oak with axe',/not holding an axe/,0);
    await step('take axe');
    await step('cut oak with axe',/teeters uncertainly/);
    const waiting=await session(game.serialize());
    const s=waiting.game.state;
    assert.equal(chasmBridgeView(s.serialize()).phase,'teetering');
    await waiting.step('n',/examine the chasm/,0);
    await waiting.step(mirrored?'向北推橡树':'push oak toward mesa',/crashes onto the mesa/,1,3);
    assert.ok(s.carrying('axe'));
    const crossed=await session(waiting.game.serialize());
    await crossed.step('n',/leap onto the mesa/);
    assert.equal(crossed.game.state.room,WABE_MESA);
    assert.equal(crossed.game.state.chapter,'wabe');
    await crossed.step('s',/step gingerly across/);
    await crossed.step('cross chasm',/leap onto the mesa/);
    await crossed.step('cross oak',/step gingerly across/);
    await crossed.step('push oak north',/strong enough/);
    await crossed.step('cut oak with axe',/already killed/);
  }
});

test('错过一拍会倒在近岸，读档或重砍不能另造树桥；离开时在远处照样倒下',async()=>{
  const t=await oak();
  await t.step('用斧头砍橡树',/teeters/);
  const tilted=t.game.serialize();
  for(const cmd of ['look','examine oak','wait','push oak south','pull oak','push oak','sw']){
    const r=await session(tilted);
    const text=await r.step(cmd);
    if(cmd==='sw')assert.doesNotMatch(text,/topples away/);
    else assert.match(text,/topples away from the chasm/);
    const after=await session(r.game.serialize());
    if(cmd==='sw')await after.step('ne');
    assert.equal(chasmBridgeView(after.game.state).phase,'fallen');
    await after.step('examine oak',/across the ground/);
    await after.step('cut oak with axe',/already killed/);
    await after.step('push oak north',/strong enough/);
    await after.step('n',/examine the chasm/,0);
    assert.ok(!after.game.currentRoom().exits(after.game.state).n);
  }
});

test('第四符号的远门与台地的可达性各自保存，已有经典太平洋台地 ID 保留独立',async()=>{
  const t=await oak(),s=t.game.state;
  for(const [tick,open] of [[31,false],[82,false],[83,true],[84,true],[85,false]]){
    s.setCnt('vertex_shadow_tick',tick);
    assert.equal(mesaDoorView(s.serialize()).open,open);
    assert.equal(chasmBridgeView(s).crossable,false);
    assert.ok(!t.game.currentRoom().exits(s).in);
  }
  s.setCnt('vertex_shadow_tick',31);
  await t.step('cut oak with axe',/teeters/);
  await t.step('push oak north',/crashes onto the mesa/,1,3);
  await t.step('n',/white door in its stem is closed/);
  assert.equal(s.room,WABE_MESA);
  const here=await session(t.game.serialize());
  await here.game.activateChapter('pacific');
  assert.equal(here.game.rooms.mesa.name,'Mesa');
  assert.equal(here.game.currentRoom().exits(here.game.state).s.to,'chasms_brink');
  await here.step('cross chasm',/step gingerly/);
});

async function mesaWithPortal(){
  const t=await session(),s=t.game.state;
  t.game.moveTo(s.room);
  const route='e|take ball|nw|unscrew gnomon|take gnomon|n|take paper bird|open paper bird|w|buy crumbs|feed birds|take ruby|n|push pram|push pram|wait|throw ball at tree|take umbrella|push pram|open pram|enter pram|open umbrella|take paper bird|take gnomon|enter water|enter door|n|ne|move log|take splinter|e|u';
  for(const command of route.split('|'))await t.game.processInput(command);
  const {lockPortalShadow}=await import('./vertex-install-fixture.mjs');
  await lockPortalShadow(t.game,'fourth');
  for(const cmd of ['d','s','se','w','n','u','take axe','n','d','e','nw','n','e','nw'])await t.game.processInput(cmd);
  assert.equal(s.room,'chasms_brink');
  await t.step('examine toadstool',/open white door/);
  await t.step('cut oak with axe',/teeters/);
  await t.step('score',undefined,0);
  await t.step('push oak north',/crashes onto the mesa/,1,3);
  await t.step('n',/white door in its stem is wide open/);
  return t.game.serialize();
}

test('从公园取得指针，用真实银斧搭桥后才从第四符号的台地白门进入脚手架，原门返回后永久消耗',async()=>{
  const gate=await mesaWithPortal();
  for(const [enter,leave,cost] of [['in','in',0],['enter white door','enter white door',1]]){
    const t=await session(gate);
    await t.step('time',/digits are flashing randomly/,0);
    await t.step(enter,/cross the brink/);
    assert.equal(t.game.state.room,'scaffold');
    assert.equal(t.game.state.chapter,'pacific');
    assert.equal(mesaDoorView(t.game.state).insideOpen,true);
    await t.step('time',/4:52:15 am/,0);
    const r=await session(t.game.serialize());
    await r.step('examine watch',/4:52:15 am/);
    await r.step('out',/no exit that way/,0);
    await r.step('d',/descend the stairway/);
    await r.step('time',/4:52:45 am/,0);
    await r.step('wait',undefined,4);
    await r.step('time',/4:53:45 am/,0);
    await r.step('n',/ascend the stairway/);
    await r.step('time',/4:54:00 am/,0);
    const door=getPacificPassages(r.game.state).find(o=>o.id==='scaffold:passage:in');
    const physicalCommand=resolveInteraction(r.game.state,door);
    const exit=sceneExits('scaffold',r.game.state,r.game.rooms).find(x=>x.target===WABE_MESA);
    assert.equal(physicalCommand,'enter white door');
    assert.equal(exit.command,physicalCommand);
    await r.step(leave==='in'?leave:physicalCommand,/fades away into the texture/,cost);
    assert.equal(r.game.state.room,WABE_MESA);
    assert.equal(r.game.state.chapter,'wabe');
    await r.step('time',/digits are flashing randomly/,0);
    const consumed=await session(r.game.serialize());
    await consumed.step('examine white door',/gone now/,0);
    await consumed.step('in',/gone now/,0);
    await consumed.step('s',/across the fallen oak/);
    await consumed.step('n',/onto the mesa/);
    assert.ok(mesaDoorView(consumed.game.state).gone);
  }
});

test('移动影尖的两次入门机会不同；在脚手架上目睹门消失或在楼梯下过拍时门态分别保存',async()=>{
  const base=await mesaWithPortal();
  // Start the existing moving dial one beat before the observed opening;
  // the crossing and closure below both advance through the normal engine.
  base.state.counters.vertex_shadow_tick=82;
  base.state.flags.push('vertex_lever_up');
  const prep=await session(base);
  await prep.step('in',/door is closed/,0);
  await prep.step('look');
  assert.equal(mesaDoorView(prep.game.state).open,true);
  const first=prep.game.serialize();
  const r=await session(first);
  await r.step('in',/cross the brink/);
  assert.equal(mesaDoorView(r.game.state).insideOpen,true);
  await r.step('in',/hesitate for a moment/,0);
  const last=await session(first);
  await last.step('look');
  await last.step('in',/door shimmers and fades/);
  assert.ok(mesaDoorView(last.game.state).gone);
  await last.step('in',/gone now/,0);
  const away=await session(first);
  await away.step('in');
  await away.step('s');
  await away.step('u');
  assert.ok(mesaDoorView(away.game.state).insideClosed);
  await away.step('in',/door is closed/,0);
  const resumed=await session(away.game.serialize());
  await resumed.step('examine white door',/closed white door is of stately/);
  await resumed.step('enter white door',/door is closed/);
});
