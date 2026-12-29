import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {shackDoorOpen} from '../shack-door.js';
import {parseDoorThrow} from '../shack-throw.js';

const beyond='beyond_shack_door';
async function enter(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  await game.processInput('enter door');
  assert.equal(game.state.room,'shack');
  return game;
}
async function act(game,input,turns,points=0){
  const s=game.state,t=s.turns,n=s.score,lines=[];
  game.ui.text=game.ui.system=line=>lines.push(line);
  await game.processInput(input);
  assert.equal(s.turns-t,turns,input);assert.equal(s.score-n,points,input);
  return lines.join('\n');
}
async function restore(game){
  const copy=createPrologueSession();
  await copy.deserialize(game.serialize());return copy;
}

test('投整本书仅改变书的物位，独立夹页仍留原位；合书、夹回和过门均可存读',async()=>{
  const setup=[
    {cmds:[],inside:true,open:false},
    {cmds:['open book'],card:'shack',open:true},
    {cmds:['open book','take bookmark'],card:'inventory',open:true},
    {cmds:['open book','take bookmark','put bookmark in book'],inside:true,open:true},
    {cmds:['open book','take bookmark','put bookmark in book','close book'],inside:true,open:false},
  ];
  for(const closed of [false,true])for(const entry of setup){
    const game=await enter();await act(game,'take book',1);
    for(const cmd of entry.cmds)await act(game,cmd,1,cmd==='take bookmark'?1:0);
    if(closed)await act(game,'e',0);
    await act(game,'throw the paperback through the white door',1);
    const copy=await restore(game);
    const s=copy.state;
    assert.equal(s.itemAt('paperback'),closed?'shack':beyond);
    assert.equal(s.itemAt('slip'),entry.inside?'paperback':entry.card);
    assert.equal(s.hasFlag('paperback_open'),entry.open);
    assert.equal(shackDoorOpen(s),!closed);
    if(closed){
      if(entry.inside){
        const result=await act(copy,'take bookmark',1);
        if(entry.open)assert.ok(s.carrying('slip'));else assert.match(result,/书合着/);
      }
      await act(copy,'take book',1);
      assert.ok(s.carrying('paperback'));
    }else{
      await act(copy,'take book',0);
      if(entry.inside){
        await act(copy,'take bookmark',0);
        await act(copy,'read poem',0);
        await act(copy,'examine diagram',0);
      }
      await act(copy,'e',0);
      await act(copy,'w',1);await act(copy,'e',1);
      assert.equal(s.room,'shack');assert.equal(s.itemAt('paperback'),beyond);
      assert.equal(s.itemAt('slip'),entry.inside?'paperback':entry.card);
    }
  }
});

test('未开书时可单独投夹页，首次捡取才得分；敞门另一侧的夹页在棚内不可发现',async()=>{
  for(const closed of [true,false]){
    const game=await enter(),s=game.state;
    await act(game,'throw book through door',0);
    await act(game,'throw bookmark through door',0);
    await act(game,'take book',1);
    if(closed)await act(game,'e',0);
    await act(game,'把夹页投向白门',1);
    assert.equal(s.itemAt('paperback'),'inventory');
    assert.equal(s.itemAt('slip'),closed?'shack':beyond);
    assert.ok(!s.hasFlag('paperback_open'));assert.ok(!s.hasFlag('paperback_bookmark_scored'));
    const copy=await restore(game);
    if(closed){
      await act(copy,'take bookmark',1,1);await act(copy,'throw bookmark at door',1);
      await act(copy,'read poem',0);await act(copy,'examine diagram',1,3);
      await act(copy,'take bookmark',1);
    }else{
      for(const cmd of ['take bookmark','read poem','examine diagram','put bookmark in door'])
        await act(copy,cmd,0);
    }
  }
});

test('地面及口袋不能被当作手中，口袋中的拒绝与双手未持有的拒绝分别计时',async()=>{
  const game=await enter(),s=game.state;
  await act(game,'take book',1);await act(game,'put book in pocket',1);
  assert.match(await act(game,'throw book at door',1),/先把它从口袋里拿出来/);
  await act(game,'throw bookmark at door',0);assert.ok(s.inPocket('paperback'));
  await act(game,'take book',1);await act(game,'open book',1);await act(game,'take bookmark',1,1);
  await act(game,'put bookmark in pocket',1);await act(game,'put bookmark in door',1);
  assert.ok(s.inPocket('slip'));
  await act(game,'take bookmark',1);await act(game,'put bookmark in door',1);
  assert.equal(s.itemAt('slip'),beyond);
  assert.equal(parseDoorThrow(s,'put bookmark in book'),null);
  assert.equal(parseDoorThrow(s,'throw credit card through door'),null);
  await act(game,'w',1);
  assert.equal(parseDoorThrow(s,'throw book through door'),null);
});
