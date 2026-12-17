import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {basinContents,basinChoices} from '../ranch-basin.js';

async function enterWashroom(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=text=>lines.push(text);
  await e.transitionChapter({to:'ranch',roomCandidates:['spare_room']});
  const s=e.state;
  s.take('binoculars');s.take('cage');s.placeItem('dead_lemming','cage');
  s.setFlag('cottage_magpie_escaped');s.wear('shroud');s.toPocket('credit_card');
  async function play(input,turns=1){
    const before=e.state.turns;lines.length=0;
    await e.processInput(input);assert.equal(e.state.turns-before,turns,input);return lines.join('\n');
  }
  await play('n');assert.equal(s.room,'bathroom');
  return {e,play};
}

test('从备用房间走进浴室，瓷池可放镜、拒绝满笼、离开后读档取镜',async()=>{
  const {e,play}=await enterWashroom();
  function intention(heldItem){
    const sink=getHotspots(e.state,{heldItem}).find(o=>o.kind==='ranch_sink');
    return resolveInteraction(e.state,sink,{heldItem,observed:new Set([sink.id])});
  }
  assert.equal(intention(null),'examine sink');
  assert.equal(intention('binoculars'),'put binoculars in sink');
  assert.match(await play(intention('binoculars')),/pair of binoculars in the sink/);
  const score=e.state.score;
  assert.match(await play(intention('cage')),/isn't enough room/);
  assert.equal(e.state.itemAt('cage'),'inventory');
  assert.match(await play(intention(null)),/pair of binoculars lying in the bowl/);
  await play('s');await e.deserialize(e.serialize());
  assert.ok(!getHotspots(e.state).some(o=>o.itemId==='binoculars'));
  assert.match(await play('take binoculars from sink',0),/aren't here/);
  await play('n');assert.match(await play('take binoculars from sink'),/out of the sink/);
  assert.equal(e.state.itemAt('binoculars'),'inventory');assert.equal(e.state.score,score);
});

test('池容量计入笼中动物；取出笼中旅鼠后能同时放下空笼和望远镜',async()=>{
  const {e,play}=await enterWashroom();
  await play('put cage in sink');assert.match(await play('look in cage'),/dead lemming/);
  assert.match(await play('put binoculars in sink'),/enough room/);
  assert.match(await play('put shroud in sink'),/taking off the burial shroud first/);
  assert.equal(e.state.itemAt('shroud'),'inventory');
  await play('take cage');await play('open cage');await play('take dead lemming');
  await play('put binoculars in sink');await play('put cage in sink');
  assert.deepEqual(basinContents(e.state),['cage','binoculars']);
  assert.match(await play('examine drain'),/a birdcage and a pair of binoculars lying in the bowl/);
});

test('放在口袋里的信用卡需先取出，滑入排水口后无法找回',async()=>{
  const {e,play}=await enterWashroom();await play('put credit card in sink');
  assert.equal(e.state.itemAt('credit_card'),'pocket');
  assert.match(await play('take credit card from pocket'),/credit card out of your pocket/);
  assert.match(await play('把信用卡放入洗手池'),/slips down the drain/);
  assert.equal(e.state.itemAt('credit_card'),'destroyed');
  assert.match(await play('take credit card from sink',0),/see any credit card/);
  assert.match(await play('look under sink'),/anything unusual under/);
});

test('池中旅鼠可观察并以简称取回，腕表摘下后滑入排水口',async()=>{
  const {e,play}=await enterWashroom();
  await play('open cage');await play('take dead lemming');await play('put lemming in sink');
  assert.match(await play('examine lemming'),/Drowned/);
  await play('take lemming');assert.equal(e.state.itemAt('dead_lemming'),'inventory');
  e.state.wear('watch');
  const result=await play('put watch in sink');
  assert.match(result,/taking off the wristwatch first/);assert.match(result,/slips down the drain/);
  await e.deserialize(e.serialize());assert.equal(e.state.itemAt('watch'),'destroyed');
  assert.deepEqual(basinContents(e.state),[]);
});

test('空池、单件和两件分别取物，每次只扣一拍，倒空只处理最上面一件',async()=>{
  const {e,play}=await enterWashroom();
  assert.match(await play('empty sink'),/nothing in the sink/);
  assert.match(await play('从洗手池里全部取出'),/To what are you referring/);
  e.state.take('bandage');
  await play('put binoculars in sink');await play('put bandage in sink');
  const full=e.serialize();
  await e.deserialize(full);
  assert.match(await play('倒空洗手池'),/The bandage: Taken\./);
  assert.deepEqual(basinContents(e.state),['binoculars']);
  assert.match(await play('take all from the sink'),/The pair of binoculars: Taken\./);
  await e.deserialize(full);
  assert.match(await play('take all from sink'),/The bandage: Taken\.[\s\S]+The pair of binoculars: Taken\./);
  assert.deepEqual(basinContents(e.state),[]);
});

for(const first of ['bandage','binoculars']){
  test('洗手池先放入'+first+'，负重只够拿最后放进的一件，单取失败不改变池中物',async()=>{
    const {e,play}=await enterWashroom(),s=e.state;
    const second=first==='binoculars'?'bandage':'binoculars';
    s.wear('watch');s.take('bandage');s.take('splinter');s.take('spade');
    await play('put '+first+' in sink');await play('put '+second+' in sink');
    const result=await play('take all from sink');
    assert.match(result,/Taken\.[\s\S]+Your load is too heavy\./);
    assert.ok(s.carrying(second));assert.ok(s.carryCount()<8);
    assert.deepEqual(basinContents(s),[first]);
    assert.match(await play('empty sink'),/The .*: Your load is too heavy\./);
    const denied=await play('take '+first+' from sink');
    assert.match(denied,/Your load is too heavy\./);assert.doesNotMatch(denied,/: Your load/);
    assert.deepEqual(basinContents(s),[first]);
    await play('drop splinter');
    assert.match(await play('take '+first+' from sink'),/out of the sink/);
    assert.ok(s.carrying(first));
  });
}

test('浴室瓷面与池底分层观察，试推、擦拭、敲击不改池中物，原版不识别洗手',async()=>{
  const {e,play}=await enterWashroom();
  const choices=cmd=>basinChoices(e.state,cmd).map(choice=>choice.command);
  const first=choices('examine sink');
  assert.ok(first.includes('examine mildew')&&first.includes('look under sink'));
  assert.ok(!first.includes('examine bandage')&&!first.includes('smell mildew'));
  assert.ok(choices('examine mildew').includes('smell mildew'));
  assert.ok(choices('look under sink').includes('look behind sink'));
  await play('put binoculars in sink');
  assert.ok(!choices('examine mildew').includes('look at drain through binoculars'));
  for(const [cmd,re]of [
    ['看看池底',/unusual under/],['look behind sink',/nothing behind/],
    ['触摸霉斑',/Fiddling/],['clean sink',/Cleaning/],['smell mildew',/smells just like/],
    ['turn on sink',/turn that on/],['敲洗手池',/no point/],['敲墙',/affected/],
    ['push sink',/firmly attached/],['pull sink',/firmly attached/],
  ])assert.match(await play(cmd),re,cmd);
  assert.match(await play('wash hands',0),/vocabulary/);
  assert.deepEqual(basinContents(e.state),['binoculars']);
});

test('霉斑、排水口和瓷池共焦，池中布条单独对焦，读档及观察不会替玩家拾取',async()=>{
  const {e,play}=await enterWashroom();
  e.state.take('bandage');await play('put bandage in sink');
  assert.match(await play('look at sink through binoculars'),/focus the binoculars on the sink/);
  await e.deserialize(e.serialize());
  for(const cmd of ['用望远镜看霉斑','look at drain through binoculars'])
    assert.doesNotMatch(await play(cmd),/focus the binoculars/);
  assert.equal(e.state.cnt('binoculars_shore_target'),42);
  assert.match(await play('查看绷带'),/broad strip/);
  assert.match(await play('look under bandage'),/gray cloth/);
  assert.match(await play('read bandage'),/read a bandage/);
  assert.match(await play('触摸绷带'),/Fiddling/);
  assert.match(await play('wear bandage'),/not holding/);
  const commands=()=>basinChoices(e.state,'examine bandage').map(c=>c.command);
  assert.ok(commands().includes('look at bandage through binoculars'));
  assert.match(await play('look at bandage through binoculars'),/focus the binoculars on the bandage/);
  assert.equal(e.state.cnt('binoculars_shore_target'),46);
  assert.doesNotMatch(await play('用望远镜看绷带'),/focus the binoculars/);
  assert.deepEqual(basinContents(e.state),['bandage']);
  await play('drop binoculars');
  assert.ok(!commands().includes('look at bandage through binoculars'));
  assert.match(await play('look at bandage through binoculars'),/holding the pair/);
  await play('take bandage from sink');
  assert.deepEqual(commands(),[]);assert.ok(e.state.carrying('bandage'));
});

test('经备用房折返，浴室墙面和地板保焦，近处地面不抢焦',async()=>{
  const {e,play}=await enterWashroom();
  assert.match(await play('用望远镜看墙面'),/focus the binoculars on the wall/);
  await play('s');assert.doesNotMatch(await play('look at wall through binoculars'),/focus the binoculars/);
  await play('look at floor through binoculars');await play('n');
  assert.match(await play('look at ground through binoculars'),/focus that closely/);
  assert.doesNotMatch(await play('用望远镜看地板'),/focus the binoculars/);
  assert.equal(e.state.cnt('binoculars_shore_target'),24);
  assert.match(await play('look at ceiling through binoculars'),/focus the binoculars on the ceiling/);
});

test('口袋收纳、重复收纳、取回与离开浴室后取回始终只保留一条绷带',async()=>{
  const {e,play}=await enterWashroom();e.state.take('bandage');
  await play('把绷带收进口袋');assert.ok(e.state.inPocket('bandage'));
  assert.match(await play('put bandage in pocket'),/already in your pocket/);
  assert.match(await play('take all'),/what are you referring/);
  await play('take bandage');assert.ok(e.state.carrying('bandage'));
  await play('put bandage in sink');
  assert.match(await play('put bandage in pocket',0),/not holding a bandage/);
  await play('take all');assert.ok(e.state.carrying('bandage'));
  await play('put bandage in pocket');await e.deserialize(e.serialize());
  await play('s');await play('take bandage from pocket');
  assert.ok(e.state.carrying('bandage'));
  assert.equal(e.state.inventoryList().filter(o=>o.id==='bandage').length,1);
});

test('整间浴室收取按最近落物、池中物、看过的地面物依次尝试，观察后存读保留分组',async()=>{
  const {e,play}=await enterWashroom();
  e.state.take('bandage');e.state.take('ruby');
  await play('put binoculars in sink');await play('drop bandage');
  const dropped=e.serialize();
  assert.match(await play('take all'),/The bandage: Taken\.[\s\S]*The pair of binoculars: Taken\./);
  await e.deserialize(dropped);await play('examine floor');
  await e.deserialize(e.serialize());await play('drop ruby');
  const mixed=e.serialize();
  assert.match(await play('全部拾取'),/The ruby: Taken\.[\s\S]*The pair of binoculars: Taken\.[\s\S]*The bandage: Taken\./);
  await e.deserialize(mixed);await play('look down');
  assert.match(await play('take all'),/The pair of binoculars: Taken\.[\s\S]*The ruby: Taken\.[\s\S]*The bandage: Taken\./);
  assert.equal(e.state.itemAt('dead_lemming'),'cage');
  assert.deepEqual(basinContents(e.state),[]);
  assert.equal(basinChoices(e.state,'examine floor').length,0);
});

test('整间收取只花一拍，先拾笼再按笼门处理旅鼠，超重的镜子留在原位',async()=>{
  const {e,play}=await enterWashroom(),s=e.state;
  s.wear('watch');s.take('splinter');s.take('spade');s.take('bandage');
  await play('put binoculars in sink');await play('drop cage');
  const closed=e.serialize();
  const text=await play('take all');
  assert.match(text,/birdcage: Taken\.[\s\S]*binoculars: Your load is too heavy/);
  assert.doesNotMatch(text,/dead lemming: Taken/);
  assert.equal(s.itemAt('dead_lemming'),'cage');assert.deepEqual(basinContents(s),['binoculars']);
  await e.deserialize(closed);await play('open cage');
  assert.match(await play('take all'),/birdcage: Taken\.[\s\S]*dead lemming: Taken\.[\s\S]*binoculars: Your load is too heavy/);
  assert.ok(e.state.carrying('dead_lemming'));assert.deepEqual(basinContents(e.state),['binoculars']);
  await play('put bandage in pocket');await play('take all');
  await play('take bandage from pocket');
  assert.ok(e.state.carrying('binoculars')&&e.state.carrying('bandage'));
});

test('选中的螺丝刀收进口袋后，洗手池恢复观察，取出后才能直接放入',async()=>{
  const {e,play}=await enterWashroom(),s=e.state;
  const cmd=()=>{
    const selected={heldItem:'screwdriver'};
    return resolveInteraction(s,getHotspots(s,selected).find(o=>o.kind==='ranch_sink'),selected);
  };
  s.take('screwdriver');await play('put screwdriver in pocket');
  assert.equal(cmd(),'examine sink');await play(cmd());
  assert.ok(s.inPocket('screwdriver'));
  await play('take screwdriver from pocket');
  assert.equal(cmd(),'put screwdriver in sink');
  await play(cmd());assert.equal(s.itemAt('screwdriver'),'ranch_basin');
});
