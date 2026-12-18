import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {mountainLensMotion} from '../mountain-optics-art.js';

async function towerWithGlass(){
  const game=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw','run w','run n'])await game.processInput(cmd);
  assert.equal(game.state.room,'base_of_tower');
  // Align the short fixture with the late return from the tower landing.
  while(desertClockView(game.state).seconds<19440)await game.processInput('look');
  return game;
}
function command(game,noun,heldItem){
  const s=game.state,options={heldItem};
  const target=getHotspots(s,options).find(o=>o.id===s.room+':'+noun);
  return resolveInteraction(s,target,options);
}
async function view(game,noun,refocus,terminal=false){
  const before={...game.state.serialize(),visual:{player:{x:230,y:170},effects:true}};
  const lines=[];
  game.ui.text=text=>lines.push(text);
  const cmd=command(game,noun,'binoculars');
  assert.equal(cmd,'look at '+noun+' through binoculars');
  await game.processInput(cmd);
  const after={...game.state.serialize(),visual:before.visual},motion=mountainLensMotion(before,after,cmd);
  assert.equal(after.turns,before.turns+(terminal?0:1));
  assert.equal(after.room,before.room);
  assert.equal(after.score,before.score);
  assert.equal(after.counters.binoculars_shore_target,noun==='tower'?18:10);
  assert.equal(motion.target,noun);
  assert.equal(motion.still,!refocus);
  assert.equal(lines[0].includes('调好焦距'),refocus);
  assert.match(lines[0],noun==='tower'?/searchlight/:/barren and featureless/);
  assert.equal(game.state.hasFlag(DESERT_ENDING),terminal);
  if(terminal)assert.match(lines.slice(1).join(''),/闪光/);
}

test('塔北、塔东北和塔东均可裸眼观察或用望远镜，保存当前目标后只在换焦时再调焦',async()=>{
  const save=(await towerWithGlass()).serialize();
  for(const dir of ['n','ne','e']){
    const game=await restore(save);
    await game.processInput('run '+dir);
    assert.equal(command(game,'tower',null),'examine tower');
    assert.equal(command(game,'mountains',null),'examine mountains');
    assert.equal(game.parser.parse('用望远镜看远塔').noun,'tower');
    for(const [noun,focus] of [['tower',true],['tower',false],['mountains',true],['mountains',false],['tower',true]]){
      await view(game,noun,focus);
      await game.deserialize(game.serialize());
    }
  }
});

test('东面荒地的最后一次举镜仍有正文和镜头，跨区保留塔或山的焦点',async()=>{
  const game=await towerWithGlass();
  await game.processInput('run n');
  const start=game.serialize();
  for(const first of [null,'tower','mountains']){
    const copy=await restore(start);
    if(first)await view(copy,first,true);
    await copy.processInput('run n');
    assert.equal(copy.state.room,'tower_eastern_desert');
    assert.equal(desertClockView(copy.state).seconds,19740+(first?15:0));
    const noun=first||'tower',other=noun==='tower'?'mountains':'tower';
    await view(copy,noun,!first);
    await view(copy,other,true);
    if(!first)await view(copy,other,false);
    assert.equal(desertClockView(copy.state).seconds,19785);
    const last=copy.serialize();
    await view(copy,noun,true,true);
    await view(await restore(last),other,false,true);
  }
});
