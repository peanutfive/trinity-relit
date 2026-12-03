import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {ROOMS as original} from '../../js/data/pacific.js';
import {pacificCoastView} from '../pacific-coast.js';

async function session({save,legacy=false}={}){
  const lines=[],autosaves=[];
  const game=createPrologueSession({
    ui:{text:t=>lines.push(t),system:t=>lines.push(t),inventory(){},userInput(){},location(){}},
    onAutosave:s=>autosaves.push(s)
  });
  if(save)await game.deserialize(save);
  else{
    await game.activateChapter('pacific');
    game.state.chapter='pacific';
    game.state.setFlag(legacy?'wabe_to_pacific_used':'mesa_scaffold_crossed');
    game.moveTo('scaffold',true);
  }
  async function step(command,cost,reply,room){
    const {turns,score}=game.state;
    lines.length=0;
    await game.processInput(command);
    assert.equal(game.state.turns-turns,cost,command);
    assert.equal(game.state.score,score,command);
    if(reply)assert.match(lines.join('\n'),reply,command);
    if(room)assert.equal(game.state.room,room,command);
  }
  return {game,step,autosaves};
}

async function south(){
  const run=await session();
  await run.step('d',1,/descend the stairway/,'bottom_scaffold');
  await run.step('open box',1,/swing the box open/);
  await run.step('push red button',1,/slide open/);
  await run.step('out',1,null,'south_beach');
  return run;
}

test('盒盖与电动门各自保存；从外侧合门、再次打开，N/IN 回到原楼梯',async()=>{
  const {game,step}=await session();
  await step('d',1,null,'bottom_scaffold');
  await step('push button',0,/any button here/);
  await step('out',0,/doors are closed/);
  await step('open box',1,/swing the box open/);
  await step('examine button',1,/isn't labeled/);
  await step('push red button',1,/electric whirr.*slide open/s);
  await step('close box',1,/swing the box shut/);
  assert.deepEqual(pacificCoastView(game.state.serialize()),{modern:true,boxOpen:false,doorsOpen:true,buttonVisible:false});
  assert.match(game.currentRoom().desc(game.state),/an open set of sliding doors/);
  const resumed=await session({save:game.serialize()});
  await resumed.step('s',1,null,'south_beach');
  assert.ok(pacificCoastView(resumed.game.state).buttonVisible);
  await resumed.step('push red button',1,/slide shut/);
  await resumed.step('n',0,/doors are closed/);
  await resumed.step('in',0,/doors are closed/);
  assert.match(resumed.game.currentRoom().desc(resumed.game.state),/closed sliding doors/);
  await resumed.step('push red button',1,/slide open/);
  await resumed.step('in',1,null,'bottom_scaffold');
  await resumed.step('examine box',1,/box is closed/);
  await resumed.step('u',1,/ascend the stairway/,'scaffold');
});

test('两种别名顺、逆走完整个海岸，东岸没有凭空出现的椰子，各处可听潮闻潟湖',async()=>{
  for(const sequence of [
    ['ne','nw','sw','se','nw','ne','se','sw'],
    ['e','n','w','s','w','n','e','s'],
  ]){
    const {game,step}=await south();
    await step('listen',1,/roar of surf/);
    await step('smell',1,/fresh and salty/);
    await step('look in lagoon',1,/fiery reflections/);
    await step('examine lagoon',1,/tide is slowly rising/);
    const destinations=['east','north','west','south','west','north','east','south'];
    for(const [i,cmd] of sequence.entries()){
      await step(cmd,1,/curve of the shore/,destinations[i]+'_beach');
      await step('listen to lagoon',1,/distant roar of surf/);
      await step('闻潟湖',1,/lagoon smells fresh and salty/);
    }
    assert.equal(game.state.itemAt('coconut'),undefined);
  }
});

test('各岸工棚的背墙封闭，涉水原地退回，零回合的两次首次发现会自动保存',async()=>{
  const {game,step,autosaves}=await south();
  const priorSaves=autosaves.length;
  await step('se',0,/hastily return to the shore/);
  assert.ok(autosaves.length>priorSaves);
  await step('s',0,/change your mind/);
  await step('e',1,null,'east_beach');
  await step('w',0,/shed blocks your path/);
  await step('n',1,null,'north_beach');
  await step('s',0,/shed blocks your path/);
  await step('w',1,null,'west_beach');
  await step('e',0,/shed blocks your path/);
  await step('examine islet',1,/barren crescent of sand/);
  const beforeCrabs=autosaves.length;
  await step('w',0,/big, fat crab/);
  assert.ok(autosaves.length>beforeCrabs);
  const restored=await session({save:game.serialize()});
  await restored.step('w',0,/snapping crabs/,'west_beach');
  await restored.step('se',1,null,'south_beach');
  await restored.step('s',0,/change your mind/,'south_beach');
});

test('早期已玩太平洋的存档保留原先各岸、已放置的物品和旧海滩的来源',async()=>{
  const {game,step}=await session({legacy:true});
  await step('d',1,null,'bottom_scaffold');
  const s=game.state;
  for(const id of ['bottom_scaffold','south_beach','north_beach','east_beach','west_beach']){
    game.moveTo(id,true);
    assert.deepEqual(game.currentRoom().exits(s),original[id].exits(s));
    assert.equal(game.currentRoom().desc(s),original[id].desc(s));
  }
  assert.equal(s.itemAt('coconut'),'east_beach');
  const modern=await south();
  modern.game.state.placeItem('coconut','west_beach');
  const restored=await session({save:modern.game.serialize()});
  await restored.step('ne',1,null,'east_beach');
  assert.equal(restored.game.state.itemAt('coconut'),'west_beach');
});
