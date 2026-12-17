import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getRanchHotspots} from '../ranch-actions.js';
import {resolveInteraction} from '../interaction-intent.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {sealedWindowChoices} from '../ranch-sealed-window.js';
import {closetView} from '../ranch-closet-story.js';

async function assemble(safe){
  const g=createPrologueSession();
  await g.transitionChapter({to:'ranch',roomCandidates:['front_yard']});
  for(const flag of ['roadrunner_entered_white_door','roadrunner_at_your_side','cottage_magpie_escaped',
    'cottage_cage_rules','cage_has_lemming','tundra_lemming_rules'])g.state.setFlag(flag);
  g.state.take('cage');g.state.placeItem('lemming','cage');
  const act=async(command,cost=1)=>{
    const t=g.state.turns,lines=[];
    g.ui.text=g.ui.system=t=>lines.push(t);
    await g.processInput(command);
    assert.equal(g.state.turns-t,cost,command);
    return lines.join(' ');
  };
  for(const command of ['w','open right door','nw'])await act(command);
  if(safe)for(const command of ['n','close door','open cage','open door','s'])await act(command);
  return {g,act};
}

test('两扇窗各自发现，封条、玻璃和窗扇独立响应；靠近任一侧都能仔细看胶带',async()=>{
  const {g,act}=await assemble(true),s=g.state;
  const objects=getRanchHotspots(s),observed=new Set();
  const target=(x,y)=>pointerTarget(objects,{x,y},{padding:8});
  for(const x of [125,354]){
    const glass=target(x,37),tape=target(x-13,38),sash=target(x,52);
    for(const face of ['left','right','up','down']){
      for(const dx of [-2,0,2])
        assert.equal(nearbyTarget(objects,{x:x+dx,y:94,face})?.id,glass.id);
      assert.equal(nearbyTarget(objects,{x:x-12,y:95,face})?.id,tape.id);
      assert.equal(nearbyTarget(objects,{x:x+12,y:95,face})?.id,sash.id);
    }
    const inspect=resolveInteraction(s,glass,{observed});
    assert.equal(inspect,'examine window');
    assert.equal(resolveInteraction(s,tape),'examine tape');
    assert.equal(resolveInteraction(s,sash),'open window');
    assert.match(await act(inspect),/sealed with tape/);
    observed.add(glass.id);
    assert.equal(resolveInteraction(s,glass,{observed}),'look through window');
    const choices=sealedWindowChoices(s,inspect);
    for(const [id,reply] of [['sealed-listen',/windows are silent/],['sealed-knock',/no point/],['sealed-tape',/about the tape/]])
      assert.match(await act(choices.find(c=>c.id===id).command),reply);
    const touch=sealedWindowChoices(s,'examine tape')[0];
    assert.equal(touch.id,'sealed-touch');
    assert.match(await act(touch.command,0),/refer to the tape/);
    assert.equal(s.has('tape'),false);
  }
  assert.equal(observed.size,2);
  assert.match(await act('look through glass'),/Little can be seen/);
  assert.match(await act('open window'),/tape on the windows/);
  assert.match(await act('close window'),/already closed/);
  assert.match(await act('examine floor'),/roadrunner on the floor/);
  assert.equal(closetView(s).snake,'absent');
  const score=s.score;
  for(const cmd of ['e','nw','s','n'])await act(cmd);
  await g.deserialize(structuredClone(g.serialize()));
  assert.equal(g.state.room,'assembly_room');assert.equal(g.state.score,score);
  assert.equal(closetView(g.state).snake,'absent');
});

test('遇蛇时没有安全状态的追问，胶带拒绝不扣逃生时机，敲窗仍会推进危险',async()=>{
  const {g,act}=await assemble(false);
  assert.deepEqual(sealedWindowChoices(g.state,'examine window'),[]);
  for(const c of ['touch tape','pull tape','take tape','listen to tape','look under tape'])
    assert.match(await act(c,0),/refer to the tape/);
  assert.equal(closetView(g.state).snake,'warning');
  assert.match(await act('knock on glass'),/no point.*strikes your ankle/s);
  assert.equal(closetView(g.state).snake,'bitten');
});
