import assert from 'node:assert/strict';
import test from 'node:test';
import {GameEngine} from '../../js/engine.js';
import {Parser} from '../../js/parser.js';
import {ITEMS} from '../../js/data/items.js';
import {ROOMS} from '../ranch-story.js';
import {drawRanchMotion,ranchMotion,ranchMotionRoom} from '../ranch-art.js';
import {createNarrativeDirector} from '../narrative.js';

function scene(state,x,y){
  return {...state.serialize(),visual:{player:{x,y,face:'left'},effects:true}};
}
function sample(m,seconds){
  const calls=[];
  const ctx=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])});
  drawRanchMotion(ctx,m,seconds/m.duration);
  return calls;
}
test('木台三次受力后下梯，再登梯会在梯顶翻落，人物与镜头经过同一个上层落脚点',async()=>{
  const ui={text(){},system(){},userInput(){},inventory(){},location(){}};
  const engine=new GameEngine({rooms:ROOMS,items:ITEMS,parser:new Parser(),ui,preloadedChapters:['ranch']});
  engine.state.chapter='ranch';engine.moveTo('south_reservoir',true);
  for(const command of ['ne','u','d','u','look','d'])await engine.processInput(command);
  const before=scene(engine.state,269,165);
  await engine.processInput('u');
  const after=scene(engine.state,230,171);
  assert.equal(after.room,'reservoir');
  const m=ranchMotion(before,after,'u');
  const director=createNarrativeDirector();
  director.onCommand(before,after,'u');
  assert.equal(director.getState(after).currentEvent,'ranch_fall');
  const roomAt=time=>ranchMotionRoom(m,time/m.duration);
  assert.equal(roomAt(.4),'under_windmill');
  assert.equal(roomAt(.95),'windmill');
  assert.equal(roomAt(2.1),'windmill');
  assert.equal(roomAt(2.7),'reservoir');
  const atLanding=call=>call[0]==='translate' && call[1]===273 && call[2]===117;
  assert.ok(sample(m,.95).some(atLanding));
  assert.ok(sample(m,1.03).some(atLanding));
  assert.ok(sample(m,2.7).some(c=>c[0]==='ellipse'&&c[1]===230&&c[2]===171));
  assert.equal(ranchMotion(before,{...after,flags:[]},'u'),null);
  assert.equal(ranchMotion({...before,counters:{windmill_strain:2}},after,'u'),null);
  assert.equal(ranchMotion(before,{...after,room:'windmill'},'u').kind,'ladder');
  const onDeck={...before,room:'windmill'};
  for(const [cmd,reaches] of [['take binoculars',true],['look',false]]){
    const fall=ranchMotion(onDeck,after,cmd);
    assert.equal(ranchMotionRoom(fall,0),'windmill');
    assert.equal(fall.duration,2.25);
    assert.equal(fall.reaching,reaches);
  }
});
