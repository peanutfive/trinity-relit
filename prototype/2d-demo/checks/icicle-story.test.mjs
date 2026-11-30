import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {icicleView} from '../icicle-story.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';

function session(){
  const lines=[];
  const ui=Object.fromEntries(['text','system','location','inventory','userInput'].map(id=>[id,(...parts)=>lines.push(parts.join(' '))]));
  const game=createPrologueSession({ui});
  return {game,async step(input,pattern,moves=1,points=0){
    const {score,turns}=game.state;
    lines.length=0;
    await game.processInput(input);
    assert.equal(game.state.dead,false,input);
    if(pattern)assert.match(lines.join('\n'),pattern,input);
    assert.equal(game.state.score,score+points,input);
    assert.equal(game.state.turns,turns+moves,input);
    return lines.join('\n');
  },async go(inputs){
    for(const input of inputs){
      await game.processInput(input);assert.equal(game.state.dead,false,input);
    }
  }};
}

const early=['e','take ball','nw','unscrew gnomon','take gnomon','n','take paper bird','open paper bird','w','buy crumbs','feed birds','take ruby','n','push pram','push pram','wait','throw ball at tree','take umbrella','push pram','open pram','enter pram','open umbrella','take paper bird','take gnomon','enter water','enter door','n','ne'];

async function cave(){
  const run=session();
  run.game.moveTo(run.game.state.room);
  await run.go([...early,'w','look behind waterfall','w']);
  assert.equal(run.game.state.room,'ice_cavern');
  return run;
}

async function reload(game){
  const fresh=session();await fresh.game.deserialize(game.serialize());
  assert.deepEqual(game.state.serialize(),fresh.game.state.serialize());
  return fresh;
}

async function carrying(){
  const t=await cave();
  await t.step('hit icicles with umbrella',/breaks one/);
  await t.step('take icicle',/pick up the icicle/,1,1);
  return t;
}

test('公园原有的伞可在冰穴打落一根冰锥，撑伞和收伞都可，地面实物单独拾取和保存',async()=>{
  for(const open of [true,false]){
    const t=await cave(),s=t.game.state;
    assert.equal(s.carrying('umbrella'),true);
    await t.step('examine icicle',/ceiling of the cavern, high out of reach/);
    await t.step('touch icicles',/high out of reach/);
    await t.step('take ice',/high out of reach/);
    await t.step('hit icicles with spade',/not holding/,0);
    await t.step('open umbrella',/open the umbrella/);
    if(!open)await t.step('close umbrella',/close the umbrella/);
    await t.step('用伞扫落冰簇',/quick swipe/);
    assert.equal(s.carrying('umbrella'),true);
    assert.equal(s.hasFlag('umbrella_open'),open);
    assert.deepEqual(icicleView(s.serialize()),{location:'ice_cavern',carried:false,loose:true,dislodged:true,warmTurns:0,melted:false});
    const r=await reload(t.game);
    await r.step('examine icicles',/ceiling of the cavern/);
    await r.step('examine ice',/crystal needle, eighteen inches long/);
    await r.step('take ice',/score just went up by 1 point/,1,1);
    await r.step('hit icicles with umbrella',/aren't any more/);
    await r.step('put icicle in pocket',/too big/);
    await r.step('drop icicle',/put down/);
    await r.step('take icicle',/pick up/);
    assert.equal(r.game.state.carrying('icicle'),true);
  }
});

test('日本游乐场取得的铲经过土冢滑坡到冰穴，投铲后铲和单根冰可分别捡起',async()=>{
  const t=session(),s=t.game.state;t.game.moveTo(s.room);
  await t.go([...early,'move log','take splinter','e','u']);
  await installCarriedGnomon(t.game);
  for(let n=0;n<7 && s.sundialSymbol!==1;n++)await t.go(['turn ring']);
  await t.go(['d','e','e','in','wait','give umbrella to girl','e','take spade','give paper to girl','w','ride bird','n','nw','sw','sw','w','n','n','n','search bones','take key','s','put key in hole','turn key','d']);
  assert.equal(s.room,'ice_cavern');
  await t.step('hit icicles with spade',/spade isn't long enough/);
  assert.equal(s.carrying('spade'),true);
  await t.step('throw splinter at icicles',/splinter strikes the icicles/);
  assert.equal(icicleView(s).dislodged,false);
  await t.step('throw spade at icicles',/An icicle breaks off/);
  assert.equal(s.itemAt('spade'),'ice_cavern');
  await t.step('take ice',/went up by 1 point/,1,1);
  assert.equal(s.inRoom('spade'),true);
  await t.step('take spade');
  await t.step('throw spade at icicles',/useless ice fragments/);
  assert.equal(s.carrying('icicle'),true);
  assert.equal(s.inRoom('spade'),true);
});

test('携冰出洞六个暖回合；免费观察与菜单保留计时，重载后融尽也不再生',async()=>{
  const t=await carrying();
  await t.step('e',/Waterfall/);
  assert.equal(icicleView(t.game.state).warmTurns,1);
  await t.step('examine waterfall',/white curtain/,0);
  await t.step('score',/当前分数/,0);
  await t.step('examine icicle',/The icicle looks like/);
  await t.step('look',/warm air makes the icicle glisten/);
  const r=await reload(t.game);
  assert.match(await r.step('examine icicle',/The melting icicle looks like/),/getting hard to hold the slippery icicle/);
  await r.step('look',/almost too slippery/);
  await r.step('look',/slips from your grasp and shatters/);
  assert.equal(icicleView(r.game.state).melted,true);
  await r.step('take icicle',/can't see any icicle/,0);
  await r.step('w',/Ice Cavern/);
  await r.step('hit icicles with umbrella',/aren't any more/);
  await r.step('take ice',/high out of reach/);
  assert.equal(r.game.state.itemAt('icicle'),'destroyed');
});

test('冰留在洞里保冷，留在瀑布可在玩家离开后消失且不向玩家播报',async()=>{
  const t=await cave();
  await t.step('hit icicles with umbrella',/breaks one/);
  await t.go(['e',...Array(9).fill('look'),'w']);
  assert.equal(icicleView(t.game.state).warmTurns,0);
  await t.step('take ice',/pick up/,1,1);
  await t.go(['e','drop icicle','look','look']);
  assert.equal(icicleView(t.game.state).warmTurns,4);
  const r=await reload(t.game);
  await t.step('look',/melting away as you watch/);
  await t.step('look',/nothing left of it/);
  assert.equal(t.game.state.itemAt('icicle'),'destroyed');
  assert.doesNotMatch(await r.step('w',/Ice Cavern/),/melting away|hardens/);
  assert.doesNotMatch(await r.step('wait',undefined,4),/nothing left of it/);
  assert.equal(r.game.state.itemAt('icicle'),'destroyed');
});

test('冰穴与日晷顶台使随身冰重新变硬，重新离开完整计时；WAIT停在下一次变化',async()=>{
  const t=await carrying();
  // Freeze the existing dial shadow to isolate the ice's wait interruption.
  await t.go(['e','e','e','u','push lever','d','w','w','w']);
  assert.equal(t.game.state.room,'ice_cavern');
  assert.equal(icicleView(t.game.state).warmTurns,0);
  await t.step('e',/Waterfall/);
  await t.step('wait',/glisten/,2);
  await t.step('wait',/getting hard to hold/,1);
  await t.step('wait',/almost too slippery/,1);
  await t.step('w',/hardens in the frosty air/);
  await t.go(['e','e','e']);
  await t.step('u',/thin, frosty air/);
  await t.step('examine ice',/The icicle looks like/);
  assert.equal(icicleView(t.game.state).warmTurns,0);
});

test('旧档尊重已有冰锥的物位或销毁记载，早期未生成的冰仍可正常取得',async()=>{
  const base=await cave();
  for(const loc of ['inventory','pocket','ice_cavern','cupboard','destroyed',null]){
    const old=base.game.serialize();
    if(loc)old.state.itemLoc.icicle=loc;
    const r=session();await r.game.deserialize(old);
    assert.equal(icicleView(r.game.state).location,loc);
    assert.equal(r.game.state.score,old.state.score);
    if(loc)await r.step('hit icicles with umbrella',/aren't any more/);
    else await r.step('hit icicles with umbrella',/breaks one/);
    if(!loc || loc==='ice_cavern')await r.step('take ice',/pick up/,1,loc?0:1);
    if(loc==='pocket')await r.step('take ice',/out of your pocket/);
  }
});
