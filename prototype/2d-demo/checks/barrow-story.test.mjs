import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {BARROW_SOCKET,barrowView} from '../barrow-story.js';
import {riverEndingResult,riverEndingLead} from '../river-ending-story.js';
import {lockPortalShadow} from './vertex-install-fixture.mjs';

function play(){
  const lines=[];
  const game=createPrologueSession({ui:Object.fromEntries(['system','text','location','inventory','userInput'].map(k=>[k,(...parts)=>lines.push(parts.join(' '))]))});
  return {game,lines,async step(input,expected,moves=1,points=0){
    const {turns,score}=game.state;lines.length=0;
    await game.processInput(input);
    const output=lines.join('\n');
    if(expected)assert.match(output,expected,input);
    assert.equal(game.state.turns,turns+moves,input);
    assert.equal(game.state.score,score+points,input);
    return output;
  },async route(steps){for(const input of steps)await game.processInput(input);}};
}

async function cemetery({lit=true,lamp=false}={}){
  const run=play(),g=run.game;
  await g.transitionChapter({to:'wabe',roomCandidates:['south_bog']});
  if(lit || lamp)await run.route(['move log','take splinter']);
  if(lamp){
    // The angle of the transported prologue gnomon is checked during the normal arbor crossing.
    g.state.take('gnomon');await run.route(['e','u']);
    await lockPortalShadow(g,'third');
    assert.equal(g.state.flipped,true);
    await run.route(['d','e','e','n']);
  }else await run.route(['w','n']);
  assert.equal(g.state.room,'cemetery');return run;
}

async function ossuary(lamp=false){
  const run=await cemetery({lamp});
  await run.route(['n','n']);
  if(lamp)await run.route(['in','take lantern','out']);
  assert.equal(run.game.state.room,'ossuary');
  if(lamp)assert.equal(run.game.state.itemAt('lantern'),'inventory');
  return run;
}

async function resumed(game){
  const run=play();await run.game.deserialize(game.serialize());
  assert.deepEqual(run.game.state.serialize(),game.state.serialize());return run;
}

test('南铁门与墙孔分开，钥匙可取回，转动才开滑坡，完整回环后可以再用',async()=>{
  const t=await cemetery(),s=t.game.state;
  await t.step('in',/spiked door crashes down/);
  assert.equal(barrowView(s).gateClosed,true);
  await t.step('s',/blocks your path/,0);
  await t.step('out',/Which way/,0);
  await t.step('in',/Which way/,0);
  await t.step('examine hole',/quite small/);
  await t.step('examine door',/bristles with iron spikes/);
  await t.step('open door',/to no avail/);
  await t.step('d',/don't see any exit/,0);
  await t.step('n',/Ossuary/);
  await t.step('out',/already outside/,0);
  await t.step('search bones',/long-dead hand/);
  await t.step('take key',/pry/,1,1);
  assert.doesNotMatch(await t.step('enter opening',/Barrow/),/crashes down/);
  await t.step('put key in door',/isn't open/);
  assert.equal(s.carrying('key_barrow'),true);
  await t.step('turn key',/wouldn't do anything useful/);
  await t.step('put key in pocket',/in your pocket/);
  await t.step('put key in hole',/out of your pocket first/);
  await t.step('take key',/out of your pocket/);
  await t.step('把骸骨钥匙插入墙孔',/slides into/);
  assert.equal(s.itemAt('key_barrow'),BARROW_SOCKET);
  await t.step('examine hole',/skeleton key in it/);
  await t.step('look in hole',/blocking the hole/);
  await t.step('put key in hole',/not holding/,0);
  const r=await resumed(t.game);
  await r.step('拔出钥匙',/out of the hole/);
  await r.step('put key in hole',/satisfying click/);
  await r.step('转动钥匙',/hidden slope/,1,1);
  const open=await resumed(r.game);
  await open.step('take key',/firmly locked/);
  await open.step('turn key',/won't turn anymore/);
  await open.step('s',/blocks your path/,0);
  await open.step('n',/Ossuary/);
  assert.doesNotMatch(await open.step('s',/Barrow/),/crashes down/);
  await open.step('examine slope',/leads down into darkness/);
  await open.step('d',/retracts into the ceiling/);
  assert.equal(open.game.state.room,'ice_cavern');
  assert.equal(barrowView(open.game.state).slopeOpen,false);
  await open.step('u',/slope you saw here before is gone/,0);
  await open.step('examine slope',/slope you saw here before is gone/,0);
  await open.route(['e','n']);
  await open.step('n',/spiked door crashes down/);
  await open.step('take key',/out of the hole/);
  await open.step('put key in hole',/satisfying click/);
  await open.step('turn key',/hidden slope/,1,0);
});

for(const light of ['splinter','lantern']){
  test('地面光可以开坡，只有拿着光才能向北越过守卫：'+light,async()=>{
    const t=await ossuary(light==='lantern');
    await t.route(['search bones','take key']);
    if(light==='lantern')await t.route(['drop splinter','turn on lantern']);
    await t.step('put '+light+' in opening',/disappears into the dark opening/);
    assert.equal(t.game.state.itemAt(light),'barrow');
    await t.step('s',/Barrow/);
    assert.equal(barrowView(t.game.state).light,light);
    assert.equal(barrowView(t.game.state).carriedLight,null);
    await t.step('n',new RegExp('shadow blocks the '+light),0);
    const branch=await resumed(t.game);
    await branch.step('take '+light); await branch.step('n',/Ossuary/);
    await t.step('put key in hole',/slides into/);
    await t.step('turn key',/hidden slope/,1,1);
    await t.step('d',/Ice Cavern/);
    assert.equal(t.game.state.itemAt(light),'barrow');
  });
}

test('黑暗入墓时仍能及时点灯，原先留在孔内的同一把钥匙已在守卫手里',async()=>{
  const t=await ossuary(true);
  await t.route(['search bones','take key','s','put key in hole','turn key','d','w','n','drop splinter']);
  await t.step('n',/key being drawn from a hole/);
  assert.equal(barrowView(t.game.state).keyOnWight,true);
  assert.equal(barrowView(t.game.state).dark,true);
  const r=await resumed(t.game);
  await r.step('turn on lantern',/clutching a skeleton key/);
  assert.equal(barrowView(r.game.state).light,'lantern');
  await r.step('take key',/uncomfortably close/);
  await r.step('turn key',/uncomfortably close/);
  assert.equal(barrowView(r.game.state.serialize()).keyOnWight,true);
  await r.step('n',/Ossuary/);
});

async function terminal(t,cmd,expected){
  const before=t.game.state.serialize();
  const text=await t.step(cmd,expected,0);
  const after=t.game.state.serialize();
  assert.equal(after.dead,true);
  const ending=riverEndingResult(before,after);
  assert.equal(ending.cause,'barrow');
  assert.equal(ending.turns,before.turns);
  assert.equal(ending.pages.length,3);
  assert.deepEqual(riverEndingLead(t.lines,ending).filter(line=>line===ending.intro),[ending.intro]);
  assert.equal(riverEndingResult(after,after),null);
  return text;
}

test('从墓地无光进门能留两拍；黑暗中察看、受阻方向、查分和背包均不催近呼吸',async()=>{
  const t=await cemetery({lit:false});
  await t.step('n',/breathing in the darkness/);
  await t.step('look',/too dark to see/,0);
  await t.step('examine door',/too dark to see/,0);
  await t.step('take key',/too dark to see/,0);
  await t.step('s',/Something hard blocks/,0);
  await t.step('d',/don't see any exit/,0);
  await t.step('score',/当前分数/,0);
  await t.step('inventory',undefined,0);
  const straight=await resumed(t.game);await terminal(straight,'n',/lightless tunnel/);
  await t.step('wait',/breathing is getting closer/);
  const last=await resumed(t.game);
  await last.step('wait',/few feet/);
  await terminal(last,'wait',/Something sharp/);
});

test('无光从纳骨堂回来或在土冢灭掉唯一光源当拍触发河岸；另有木片时不受影响',async()=>{
  const t=await ossuary(true);
  await t.route(['drop splinter']);
  const dark=await resumed(t.game);
  await dark.step('put lantern in opening',/disappears/);
  await terminal(dark,'enter opening',/completely dark/);
  await t.route(['take splinter','turn on lantern','s']);
  await t.step('look',/lantern's faltering beam/);
  const withWood=await resumed(t.game);
  await withWood.step('turn off lantern',/turn off/);
  await withWood.step('look',/splinter's ghostly flicker/);
  await t.route(['n','drop splinter','s']);
  await terminal(t,'turn off lantern',/completely dark/);
});

test('旧版本在墓道或地下的存档仍有一次南返原路，钥匙的旧物位和得分不变',async()=>{
  const t=await ossuary(true),old=t.game.serialize();
  old.state.flags=old.state.flags.filter(f=>f!=='barrow_passage_rules');
  old.state.itemLoc.key_barrow='destroyed';
  old.state.itemLoc.splinter='south_bog';
  const legacy=play();await legacy.game.deserialize(old);
  assert.equal(barrowView(legacy.game.state).legacyEscape,true);
  await legacy.step('out',/Darkness/);
  await legacy.step('s',/Cemetery/);
  assert.equal(barrowView(legacy.game.state).legacyEscape,false);
  assert.equal(legacy.game.state.itemAt('key_barrow'),'destroyed');
  assert.equal(legacy.game.state.score,old.state.score);
  await legacy.step('n',/crashes down/);
  await legacy.step('s',/Something hard blocks/,0);
});
