import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {canRunRanchDirection,runningText} from '../ranch-running.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {RANCH_FOOTHILLS as north,SOUTHERN_FOOTHILLS as south,steepFoothillText} from '../southern-foothills-story.js';

const northwest=['run se','run se'],northeast=[...northwest,'run e'];
const bank=[...northeast,'s','se'];
const roads=[
  ['nw_ranch',northwest,north,['n','ne'],['s','sw']],
  ['sw_ranch',[...northwest,'run s'],south,['se'],['nw']],
  ['ne_ranch',northeast,north,['n','ne','nw'],['se','s','sw']],
  ['north_reservoir',[...northeast,'s','ne'],north,['n','ne','e','nw'],['se','s','sw','w']],
  ['se_ranch',[...northeast,'s','s'],south,['s','se'],['n','nw']],
  ['south_reservoir',bank,south,['e','se','s','sw'],['n','ne','nw']],
  ['under_windmill',[...bank,'run ne'],south,['s','se'],['n','nw']],
  ['under_windmill',[...bank,'run ne'],north,['n','ne','e'],['s','sw','w']],
];
async function depart(commands){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d',...commands])await game.processInput(cmd);
  return game;
}
async function restore(save){
  const game=createPrologueSession();await game.deserialize(save);return game;
}
async function act(game,cmd,room,turns) {
  const count=game.state.turns,seconds=desertClockView(game.state).seconds,lines=[];
  game.ui.text=line=>lines.push(line);
  await game.processInput(cmd);
  assert.equal(game.state.room,room,cmd);
  assert.equal(game.state.turns-count,turns,cmd);
  assert.equal(desertClockView(game.state).seconds-seconds,turns*15,cmd);
  assert.equal(game.state.dead,false);
  return lines;
}
for(const [origin,commands,to,enters,returns] of roads){
  test(origin+' 到 '+to+' 双向赶路、陡坡拒绝与读档',async()=>{
    const initial=await depart(commands);assert.equal(initial.state.room,origin);
    const st=initial.serialize();
    for(const dir of enters){
      const entry=await restore(st);
      assert.ok((await act(entry,'run '+dir,to,10)).includes(runningText));
      assert.equal(entry.state.chapter,'desert');
      const onSlope=entry.serialize();
      const blocked=await act(entry,'跑向东',to,0);assert.ok(blocked.includes(steepFoothillText));
      for(const back of returns){
        const game=await restore(onSlope);
        assert.ok((await act(game,'run '+back,origin,20)).includes(runningText));
        assert.equal(game.state.chapter,'ranch');
        assert.equal(roadrunnerView(game.state).birdRoom,origin);
        assert.ok(game.state.has('spade') && game.state.wearing('watch'));
      }
    }
    const walk=await restore(st);
    assert.equal((await act(walk,enters[0],to,20)).includes(runningText),false);
    assert.equal((await act(walk,returns[0],origin,30)).includes(runningText),false);
  });
}
test('山麓跑步的截止分别按去程和返程结算，预览不会抽取随机分支',async()=>{
  for(const [cmd,commands,threshold,arrived,source] of [
    ['run n',northwest,5*3600+27*60+30,north,'nw_ranch'],
    ['run s',[...northwest,'run n'],5*3600+25*60,'nw_ranch',north],
  ]){
    const game=await depart(commands);
    if(source===north){
      const save=game.serialize().state;
      assert.equal(canRunRanchDirection(game.state,game.currentRoom(),'w'),false);
      assert.deepEqual(game.serialize().state,save);
    }
    while(desertClockView(game.state).seconds<threshold)await game.processInput('look');
    const onTime=game.serialize();
    await game.processInput(cmd);
    assert.equal(game.state.room,arrived);
    assert.ok(game.state.dead);
    const late=await restore(onTime);await late.processInput('look');await late.processInput(cmd);
    assert.equal(late.state.room,source);
    assert.ok(late.state.dead);
  }
});
