import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';

async function atSouth(){
  const engine=createPrologueSession(),lines=[];
  engine.ui.text=t=>lines.push(t);
  await engine.transitionChapter({to:'ranch',roomCandidates:['south_reservoir']});
  const s=engine.state;s.take('binoculars');s.wear('watch');
  const play=async(raw,turns=1)=>{
    lines.length=0;const before=engine.state.turns;await engine.processInput(raw);
    assert.equal(engine.state.turns-before,turns,raw);
    assert.ok(!engine.state.dead,raw);return lines.join('\n');
  };
  return {engine,play};
}

test('循坡从南岸走到前平台再返回，近处才看清屋门，蓄水池外壁与石墙是独立对象',async()=>{
  const {engine,play}=await atSouth();await play('nw');const s=engine.state;assert.equal(s.room,'front_yard');
  assert.match(await play('观察房屋'),/A deck is attached to the front/);
  assert.match(await play('examine stone wall'),/three or four feet high/);
  assert.match(await play('examine wall of the reservoir'),/sixty feet long and thirty across/);
  assert.match(await play('examine water'),/stand on tiptoe/);
  assert.match(await play('look in reservoir'),/filled to the brim/);
  assert.match(await play('examine deck'),/Little can be seen/);
  assert.match(await play('examine right door',0),/can't see any right door/);
  assert.match(await play('examine ramp'),/up to the deck/);
  await play('w');assert.equal(s.room,'front_deck');
  assert.match(await play('examine house'),/Two doors lead inside/);
  assert.match(await play('examine ramp'),/down to the front yard/);
  assert.match(await play('look in reservoir',0),/can't see any reservoir/);
  await play('e');await play('se');assert.equal(s.room,'south_reservoir');
});

test('右门题字随开合更新；开门后倾听和透过门观察各有反馈；读档保留两门独立状态',async()=>{
  const {engine,play}=await atSouth();await play('nw');await play('w');
  assert.match(await play('read sign',0),/see any sign here/);
  assert.match(await play('read door',0),/right door or the left door/);
  assert.match(await play('examine right door'),/PLEASE WIPE FEET.*closed right door/);
  assert.match(await play('look through right door'),/right door is closed/);
  assert.match(await play('listen to left door'),/left door is silent/);
  assert.match(await play('open right door'),/right door/);
  await engine.deserialize(engine.serialize());
  assert.match(await play('阅读右门'),/PLEASE WIPE FEET.*open right door/);
  assert.match(await play('倾听右门'),/right door is silent/);
  assert.match(await play('look through right door'),/Little can be seen/);
  assert.match(await play('examine left door'),/left door is closed/);
  assert.match(await play('close right door'),/right door/);
  assert.match(await play('read right door'),/closed right door/);
});

test('望远镜焦点由南岸延续至前院；同一水体与普通观察不改焦，重新对准不同物体才出现调焦句',async()=>{
  const {engine,play}=await atSouth();const s=engine.state;
  assert.match(await play('look at reservoir through binoculars'),/focus the binoculars on the reservoir/);
  await play('nw');assert.doesNotMatch(await play('look at water through binoculars'),/focus the binoculars/);
  assert.match(await play('用望远镜观察房屋'),/focus the binoculars on the ranch house/);
  await play('examine stone wall');assert.doesNotMatch(await play('look through binoculars at the house'),/focus the binoculars/);
  await engine.deserialize(engine.serialize());
  assert.match(await play('look at stone wall through binoculars'),/focus the binoculars on the stone wall/);
  await play('se');assert.match(await play('look at reservoir through binoculars'),/focus the binoculars on the reservoir/);
  assert.equal(s.score,engine.state.score);
});

test('放下望远镜后留在本房仍能看见它，离开后同一请求不扣回合',async()=>{
  const {engine,play}=await atSouth();await play('nw');await play('drop binoculars');
  assert.match(await play('look at house through binoculars'),/holding the pair of binoculars/);
  await play('w');assert.match(await play('look at ramp through binoculars',0),/see any binoculars/);
  assert.equal(engine.state.itemAt('binoculars'),'front_yard');
});

test('穿过西北铁门可看公路并重复取景，回来时纱门与铁门的状态各自保留',async()=>{
  const engine=createPrologueSession(),lines=[];
  engine.ui.text=text=>lines.push(text);
  await engine.transitionChapter({to:'ranch',roomCandidates:['bathroom']});
  engine.state.take('binoculars');
  async function play(command,turns=1){
    const before=engine.state.turns;
    lines.length=0;
    await engine.processInput(command);
    assert.equal(engine.state.turns-before,turns,command);
    return lines.join('\n');
  }
  await play('s');await play('open screen door');await play('w');
  assert.match(await play('out',0),/iron gate is closed/);
  await play('open gate');await play('nw');
  assert.equal(engine.state.room,'nw_ranch');
  assert.match(await play('查看公路'),/paved road leads northeast/);
  assert.match(await play('look over wall'),/completely surrounds/);
  assert.doesNotMatch(await play('examine house'),/deck|doors lead inside/);
  assert.match(await play('look at road through binoculars'),/focus the binoculars on the paved road/);
  await engine.deserialize(engine.serialize());
  const refocused=await play('用望远镜观察公路');
  assert.match(refocused,/It appears much closer/);assert.doesNotMatch(refocused,/focus the binoculars/);
  assert.match(await play('用望远镜观察房屋'),/focus the binoculars on the ranch house/);
  await play('close iron gate');assert.match(await play('in',0),/iron gate is closed/);
  await play('open gate');await play('se');await play('e');await play('n');
  assert.equal(engine.state.room,'bathroom');
});
