import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {craterMetalView} from '../crater-metal.js';
import {icicleView} from '../icicle-story.js';

function session(){
  const output=[];
  const game=createPrologueSession({ui:{text:line=>output.push(line),system:line=>output.push(line),
    userInput(){},inventory(){},location(){}}});
  return {game,state:game.state,async command(input,pattern,moves=1,points=0){
    output.length=0;
    const {turns,score}=game.state;
    await game.processInput(input);
    const receipt=output.join('\n');
    if(pattern)assert.match(receipt,pattern,input);
    assert.equal(game.state.turns,turns+moves,input);
    assert.equal(game.state.score,score+points,input);
    assert.equal(game.state.dead,false,input);
    return receipt;
  }};
}

const routeToCave=['e','take ball','nw','unscrew gnomon','take gnomon','n','take paper bird','open paper bird',
  'w','buy crumbs','feed birds','take ruby','n','push pram','push pram','wait','throw ball at tree',
  'take umbrella','push pram','open pram','enter pram','open umbrella','take paper bird','take gnomon',
  'enter water','enter door','n','ne','w','look behind waterfall','w'];

async function restore(save){
  const t=session();
  assert.equal(await t.game.deserialize(save),true);
  return t;
}

async function takeIce(){
  const t=session(),{game}=t;
  game.moveTo(game.state.room);
  for(const command of routeToCave)await game.processInput(command);
  assert.equal(game.state.room,'ice_cavern');
  await t.command('hit icicles with umbrella',/breaks one of the icicles/);
  await t.command('take ice',/pick up the icicle/,1,1);
  return t;
}

async function lastMoment(){
  const t=await takeIce();
  for(const input of ['e','e','e','u'])await t.command(input);
  assert.equal(t.game.state.room,'vertex');
  assert.equal(icicleView(t.game.state).warmTurns,0);
  // One drawn staircase covers the original Halfway Down and Bottom of Stairs.
  // The ice feels both warm flights, while the game records one crossing.
  for(const [input,room,warmth] of [['d','bottom_of_stairs',2],['ne','under_cliff',3],['e','craters_edge',4],['e','crater',5]]){
    await t.command(input);
    assert.equal(t.game.state.room,room);
    assert.equal(icicleView(t.game.state).warmTurns,warmth);
  }
  return t.game.serialize();
}

test('由公园原有的伞取得冰，顶台回冻之后沿两段暖梯下坑，未经观察也可立即使用',async()=>{
  const t=await restore(await lastMoment()),s=t.game.state;
  assert.equal(craterMetalView(s).embedded,true);
  for(const input of ['n','ne','e','se','s','sw','nw'])await t.command(input,/only way up is to the west/,0);
  for(const input of ['d','in'])await t.command(input,/can.t go that way/,0);
  assert.equal(icicleView(s).warmTurns,5);
  const text=await t.command('put icicle on lump',/hissing cloud/,1,3);
  assert.doesNotMatch(text,/shatters|nothing left/);
  assert.equal(s.itemAt('icicle'),'destroyed');
  assert.deepEqual(craterMetalView(s.serialize()),{location:'crater',hot:false,cooled:true,held:false,embedded:true,taken:false});
  await t.command('look',/dark lump of metal lies half-buried/);
  await t.command('examine metal',/surface is black and scorched/);
  const cooled=await restore(t.game.serialize());
  await cooled.command('take lump',/score just went up by 1 point/,1,1);
  const portable=await restore(cooled.game.serialize());
  await portable.command('drop lump',/Dropped/);
  assert.equal(craterMetalView(portable.game.state).embedded,false);
  await portable.command('u',/scramble out of the crater/);
  await portable.command('in',/There's a lump of metal here/);
  await portable.command('take lump',/Taken|pick up the lump/);
  await portable.command('out',/scramble out/);
  await portable.command('drop metal',/Dropped/);
  const onRim=await restore(portable.game.serialize());
  assert.equal(craterMetalView(onRim.game.state).location,'craters_edge');
  await onRim.command('take metal',/Taken|pick up the lump/);
  await onRim.command('put lump in pocket',/too big to fit/);
});

test('冰在坑内的最后一拍不能被观察、碰触和拿取延长，捷径直抵坑底时已经失冰',async()=>{
  const checkpoint=await lastMoment();
  for(const [input,feedback] of [['look',/glowing lump/],['examine lump',/surface glows with heat/],
    ['touch lump',/burn your fingers/],['take lump',/burn your fingers/],['push lump',/burn your fingers/],
    ['touch ground',/Fiddling with the ground/],['examine rubble',/lump of metal on the ground/]]){
    const t=await restore(checkpoint);
    assert.match(await t.command(input,feedback),/slips from your grasp and shatters/);
    assert.equal(craterMetalView(t.game.state).hot,true);
    await t.command('put icicle on lump',/not holding/,0);
  }
  const direct=await takeIce();
  for(const cmd of ['e','e','e','ne','e'])await direct.command(cmd);
  await direct.command('d',/shatters/);
  assert.equal(direct.game.state.room,'crater');
  await direct.command('take lump',/burn your fingers/);
  assert.equal(craterMetalView(direct.game.state).held,false);
});

test('凉亭翻面后的陨坑西坡、上下和进出各指向同一条坡，崖下旧路未被下坡覆盖',async()=>{
  const t=session(),s=t.game.state;
  await t.game.transitionChapter({to:'wabe',roomCandidates:['south_bog']});
  for(const cmd of ['move log','take splinter','e','s','se','w','n','u','s','d'])await t.game.processInput(cmd);
  assert.equal(s.flipped,true);
  // Approach the rim via the established reflected cottage/bluff route.
  for(const cmd of ['e','nw','w','n','ne','nw','sw'])await t.game.processInput(cmd);
  assert.equal(s.room,'craters_edge');
  for(const [down,up] of [['w','e'],['d','u'],['in','out']]){
    await t.command(down,/climb down into the crater/);
    assert.equal(s.room,'crater');
    await t.command('w',/only way up is to the east/,0);
    await t.command(up,/scramble out/);
    assert.equal(s.room,'craters_edge');
  }
  await t.command('e');
  assert.equal(s.room,'under_cliff');
});

test('已有档中拿过或移走的同一金属块保留位置与原分，光顾坑底不能把热块变成冷块',async()=>{
  const t=session();
  await t.game.transitionChapter({to:'wabe',roomCandidates:['crater']});
  for(const location of ['crater','inventory','craters_edge','cupboard','orbit_satellite','destroyed']){
    const legacy=t.game.serialize();
    legacy.state.flags=legacy.state.flags.filter(flag=>!flag.startsWith('crater_metal_'));
    legacy.state.itemLoc.lump=location;
    const r=await restore(legacy),s=r.game.state;
    assert.equal(craterMetalView(s).location,location);
    assert.equal(craterMetalView(s).hot,location==='crater');
    assert.equal(s.score,legacy.state.score);
    assert.equal(s.turns,legacy.state.turns);
    const roundTrip=await restore(r.game.serialize());
    assert.deepEqual(craterMetalView(roundTrip.game.state),craterMetalView(s));
    if(location==='inventory'){
      await r.command('drop lump',/Dropped/);
      await r.command('take lump',/Taken|pick up the lump/);
    }
  }
});
