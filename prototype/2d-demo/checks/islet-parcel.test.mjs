import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {ferryView} from '../ferry-state.js';
import {isletDoorView,vertexShadowView} from '../islet-shadow.js';
import {isletParcelDoor,parseDoorThrow} from '../shack-throw.js';
import {returnWithJapanSpade} from './japan-route-fixture.mjs';

const goods=['bandage','spade','splinter'];
const arrival=4*3600+58*60+45;
async function play(g,inputs){
  for(const cmd of inputs){
    await g.processInput(cmd);
    assert.equal(g.state.dead,false,cmd);
  }
}
async function reload(game){
  const copy=createPrologueSession();
  assert.equal(await copy.deserialize(structuredClone(game.serialize())),true);
  return copy;
}
async function act(g,cmd,beats){
  const {turns,score}=g.state,lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(cmd);
  assert.equal(g.state.turns-turns,beats,cmd);
  assert.equal(g.state.score,score,cmd);
  return lines.join('\n');
}

// The three items are earned before the ferry. Replay that common prefix once.
async function reachDial(){
  const g=createPrologueSession();
  g.moveTo(g.state.room);
  await play(g,['e','take ball','nw','unscrew gnomon','take gnomon','n','take paper bird',
    'open paper bird','w','buy crumbs','feed birds','take ruby','n','push pram','push pram',
    'wait','throw ball at tree','take umbrella','push pram','open pram','enter pram',
    'open umbrella','take paper bird','take gnomon','enter water','enter door',
    'n','ne','move log','take splinter','e','u']);
  await returnWithJapanSpade(g);
  await play(g,['n','ne','se','sw','w','n','open crypt with spade','take shroud','wear shroud',
    'take bandage','take silver coin','s','e','e','u']);
  assert.equal(g.state.room,'vertex');
  for(const id of goods)assert.ok(g.state.carrying(id),id);
  return g;
}
let dial;
async function reachIsland(symbol,drifting=false){
  dial??=reachDial();
  const g=await reload(await dial);
  await play(g,['pull lever','turn ring to second symbol','turn ring to '+symbol+' symbol']);
  if(!drifting)await play(g,['push lever']);
  await play(g,['d','se']);
  for(let i=0;i<12&&!ferryView(g.state).docked;i++)await play(g,['look']);
  await play(g,['enter dory','give silver coin to oarsman','s']);
  assert.equal(g.state.room,'islet');assert.equal(isletParcelDoor(g.state),true);
  return g;
}
function at(g,ids,where){
  for(const id of ids)assert.equal(g.state.itemAt(id),where,id);
}

test('小岛闭门三次投递；脚边物不能代投，穿戴和口袋区分，返岛后一次全取',async()=>{
  let g=await reachIsland('first');
  await act(g,'put bandage in pocket',1);
  assert.match(await act(g,'put bandage in door',1),/pocket first/);
  at(g,['bandage'],'pocket');
  await act(g,'take bandage',1);await act(g,'wear bandage',1);
  assert.match(await act(g,'把绷带投向白门',1),/taking off.*strikes/s);
  assert.match(await act(g,'put bandage in door',0),/not holding a bandage/);
  await act(g,'put the spade in the white door',1);
  await act(g,'throw splinter through door',1);
  at(g,goods,'islet');assert.equal(desertClockView(g.state),null);
  await play(g,['n','s']);g=await reload(g);
  const msg=await act(g,'take all',1);
  assert.match(msg,/The splinter: Taken\.[\s\S]*The spade: Taken\.[\s\S]*The bandage: Taken\./);
  at(g,goods,'inventory');assert.equal(desertClockView(g.state),null);
});

test('敞门投递永久离开岛上视野；单取及批取均为十五秒，书和夹页保持独立物位',async()=>{
  let island=await reachIsland('seventh');
  assert.equal(isletDoorView(island.state).open,true);
  for(const id of goods){
    assert.match(await act(island,'throw '+id+' through door',1),/disappears through/);
    assert.match(await act(island,'throw '+id+' through door',0),/not holding that/);
    assert.match(await act(island,'examine '+id,0),/can't see any/);
    assert.match(await act(island,'take '+id,0),/can't see any/);
  }
  island=await reload(island);
  at(island,goods,'shack');assert.equal(desertClockView(island.state),null);
  await act(island,'enter door',1);
  const single=await reload(island),bulk=await reload(island);
  for(const g of [single,bulk]){
    assert.equal(g.state.room,'shack');assert.equal(desertClockView(g.state).seconds,arrival);
    assert.equal(g.state.hasFlag('shack_bulb_lit'),false);
    at(g,['slip'],'paperback');
  }
  await act(single,'take bandage',1);at(single,['bandage'],'inventory');at(single,['spade','splinter','paperback'],'shack');
  assert.equal(desertClockView(single.state).seconds,arrival+15);
  assert.match(await act(single,'take bandage',1),/already holding/);
  await act(single,'take splinter',1);assert.equal(single.state.hasFlag('shack_bulb_lit'),false);
  await act(single,'pull chain',1);assert.ok(single.state.hasFlag('shack_bulb_lit'));
  const msg=await act(bulk,'take all',1);
  assert.match(msg,/The book: Taken\.[\s\S]*The splinter: Taken\.[\s\S]*The spade: Taken\.[\s\S]*The bandage: Taken\./);
  assert.equal(desertClockView(bulk.state).seconds,arrival+15);
  const copy=await reload(bulk);at(copy,[...goods,'paperback'],'inventory');at(copy,['slip'],'paperback');
  assert.match(await act(copy,'take all',1),/To what are you referring/);
});

test('影尖从岛上经过时，投出和闭门落地各按动作前门态结算',async()=>{
  let g=await reachIsland('sixth',true);
  for(let i=0;i<169;i++){
    const shadow=vertexShadowView(g.state);
    if(shadow.sector===12&&shadow.phase===4)break;
    await g.processInput('look');
  }
  assert.equal(vertexShadowView(g.state).phase,4);
  await act(g,'throw bandage through door',1);
  at(g,['bandage'],'islet');assert.ok(isletDoorView(g.state).open);
  await act(g,'put spade in door',1);await act(g,'put splinter in door',1);
  assert.equal(isletDoorView(g.state).open,false);at(g,['spade','splinter'],'shack');
  g=await reload(g);
  for(let i=0;i<169&&!isletDoorView(g.state).open;i++)await g.processInput('look');
  assert.equal(isletDoorView(g.state).open,true);
  await act(g,'enter door',1);at(g,['bandage'],'islet');
  await act(g,'take all',1);at(g,['spade','splinter','paperback'],'inventory');at(g,['bandage'],'islet');
});

test('旧渡船捷径不处理投递，别处的物品和批取不创建寄件',async()=>{
  const g=await reachIsland('first');
  const old=g.serialize();
  old.state.flags=old.state.flags.filter(flag=>flag!=='river_ferry_crossed');
  old.state.flags.push('ferry_paid');
  const legacy=createPrologueSession();await legacy.deserialize(old);
  assert.equal(isletParcelDoor(legacy.state),false);
  assert.equal(parseDoorThrow(legacy.state,'throw spade through door'),null);
  await act(g,'drop bandage',1);await play(g,['n']);
  assert.equal(parseDoorThrow(g.state,'put spade in door'),null);
  await play(g,['s']);await act(g,'take all',1);
  at(g,goods,'inventory');assert.equal(desertClockView(g.state),null);
});

test('绷带放口袋跨门或下梯，点名取出使用同一件、同一拍',async()=>{
  const island=await reachIsland('seventh');
  await act(island,'put bandage in pocket',1);
  for(const route of [[],['enter door'],['enter door','w','d','d']]){
    const g=await reload(island);await play(g,route);
    at(g,['bandage'],'pocket');
    assert.match(await act(g,'take bandage from pocket',1),/out of your pocket/);
    at(g,['bandage'],'inventory');
    if(g.state.room==='shack'){
      assert.match(await act(g,'take all',1),/The book: Taken/);
      at(g,['paperback'],'inventory');at(g,['slip'],'paperback');
    }
  }
});

test('部分取回时每拿一件重算负重和手数，留在地上的物品可腾手再取',async()=>{
  const island=await reachIsland('seventh');
  for(const id of goods)await act(island,'put '+id+' in door',1);
  await act(island,'enter door',1);
  // This isolated capacity boundary uses the same room and deliveries; no
  // changes to the real-play routes above or the recorded item positions.
  for(const [packing,reason] of [
    [['ruby','credit_card','silver_coin','small_coin','emerald','key_padlock','key_barrow'],/holding too much/],
    [['lump','binoculars','lantern'],/too heavy/],
  ]){
    const g=await reload(island),s=g.state;
    for(const id of packing){
      if(s.carryCount()===7)break;
      s.take(id);
    }
    assert.match(await act(g,'take all',1),reason);
    assert.ok(s.carrying('paperback'),s.inventoryList().map(o=>o.id).join(' '));at(g,['spade'],'shack');
    const copy=await reload(g);
    await play(copy,['put book in pocket','drop '+packing[0].replaceAll('_',' ')]);
    assert.match(await act(copy,'take spade',1),/Taken/);
    at(copy,['spade'],'inventory');at(copy,['slip'],'paperback');
  }
});

test('棚屋反投使用掷出前的门态，闭门一拍取回，敞门后重返不复制物件',async()=>{
  const g=await reachIsland('seventh');
  for(const id of goods)await act(g,'throw '+id+' through door',1);
  await act(g,'enter door',1);
  await act(g,'take all',1);
  const score=g.state.score;
  for(const open of [true,false]){
    const h=await reload(g);
    if(!open)await act(h,'e',0);
    for(const id of goods)await act(h,'throw '+id+' through door',1);
    const place=open?'beyond_shack_door':'shack';
    at(h,goods,place);
    assert.equal(desertClockView(h.state).seconds,arrival+60);
    const after=await reload(h);
    if(open){
      await act(after,'take spade',0);
      await play(after,['w','e']);
      assert.equal(after.state.room,'shack');
      at(after,goods,place);
    }else{
      await act(after,'take all',1);at(after,goods,'inventory');
      assert.equal(desertClockView(after.state).seconds,arrival+75);
    }
    assert.equal(after.state.score,score);
  }
});

test('棚屋的绷带可从袋内直接缠上或取出，佩戴入袋同拍解下',async()=>{
  const g=await reachIsland('seventh');
  await act(g,'enter door',1);
  assert.equal(g.state.room,'shack');
  await act(g,'put bandage in pocket',1);
  const pocket=await reload(g);
  for(const cmd of ['take bandage','remove bandage','take bandage out of pocket']){
    const branch=await reload(pocket);
    assert.match(await act(branch,cmd,1),/out of your pocket/);
    at(branch,['bandage'],'inventory');
  }
  assert.match(await act(g,'wear bandage',1),/put on the bandage/);
  at(g,['bandage'],'worn');
  assert.match(await act(g,'put bandage in pocket',1),/taking off the bandage first/);
  at(g,['bandage'],'pocket');
  await act(g,'take bandage from pocket',1);at(g,['bandage'],'inventory');
  await act(g,'wear bandage',1);at(g,['bandage'],'worn');
  assert.equal(desertClockView(g.state).seconds,18000);
});
