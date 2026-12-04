import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {restoreRanchCarry} from '../ranch-carry-story.js';

async function arrive(room='south_reservoir',{light=true}={}){
  const engine=createPrologueSession(),lines=[];
  engine.ui.text=t=>lines.push(t);
  await engine.transitionChapter({to:room==='shallow_crater'?'desert':'ranch',roomCandidates:[room]});
  const s=engine.state;
  s.take('cage');s.take('spade');s.wear('watch');s.toPocket('credit_card');
  s.placeItem('lemming','cage');s.setFlag('cage_has_lemming');s.setFlag('cottage_magpie_escaped');s.clearFlag('cottage_cage_open');
  if(light)s.take('splinter');
  const act=async(...commands)=>{
    lines.length=0;
    for(const cmd of commands){await engine.processInput(cmd);assert.equal(engine.state.dead,false,cmd);}
    return lines.join('\n');
  };
  return {engine,act};
}

test('闭笼走浅坑往返，原版浅坑、西北、南岸及北岸开笼当拍跑走',async()=>{
  const trip=await arrive('shallow_crater');
  await trip.act('se','nw');assert.equal(trip.engine.state.room,'shallow_crater');assert.equal(trip.engine.state.itemAt('lemming'),'cage');
  for(const room of ['shallow_crater','nw_ranch','north_reservoir','south_reservoir']){
    const {engine,act}=await arrive(room);
    assert.match(await act('take lemming'),/closed/);
    assert.match(await act('open cage'),/scurries out of sight/);
    assert.equal(engine.state.itemAt('lemming'),'destroyed');assert.ok(!engine.state.itemAt('dead_lemming')||engine.state.itemAt('dead_lemming')==='destroyed');
    assert.match(await act('look in cage'),/nothing unusual/);
  }
});

test('伸手取镜时立即翻折，留在台上的最后一次观察照常计时',async()=>{
  for(const reach of [true,false]){
    const {engine,act}=await arrive();
    await act('ne','u');
    const s=engine.state;
    if(!reach)await act('look','look');
    assert.equal(s.room,'windmill');
    const turns=s.turns;
    await act(reach?'拿望远镜':'look');
    assert.equal(s.room,'reservoir');
    assert.equal(s.turns,turns+(reach?0:1));
  }
});

test('携笼翻板后实物落底，灯光照见笼中溺死的旅鼠，取镜、捡笼上岸后仍可取出放回',async()=>{
  const {engine,act}=await arrive();
  await act('ne','u','take binoculars');const s=engine.state;
  assert.equal(s.room,'reservoir');assert.equal(s.itemAt('lemming'),'destroyed');assert.equal(s.itemAt('dead_lemming'),'cage');
  for(const id of ['cage','spade','splinter','binoculars'])assert.equal(s.itemAt(id),'underwater');
  assert.ok(s.wearing('watch'));assert.ok(s.inPocket('credit_card'));
  await act('d','take binoculars','take cage','u','out');assert.equal(s.room,'edge_reservoir');
  assert.match(await act('look in cage'),/dead lemming/);assert.match(await act('take lemming'),/closed/);
  await act('open cage');assert.equal(s.itemAt('dead_lemming'),'cage');
  assert.match(await act('take drowned lemming'),/out of the birdcage/);assert.match(await act('examine lemming'),/Drowned/);
  await act('把溺死的旅鼠放回鸟笼');assert.equal(s.itemAt('dead_lemming'),'cage');assert.ok(s.has('binoculars'));
  await engine.deserialize(engine.serialize());assert.match(await act('look in cage'),/dead lemming/);
});

test('木台先开笼，旅鼠先坠入水下，玩家仍站在木台，之后可在水底独立捡起',async()=>{
  const {engine,act}=await arrive();await act('ne','u');const s=engine.state;
  assert.match(await act('open cage'),/faint splash/);assert.equal(s.room,'windmill');assert.equal(s.itemAt('dead_lemming'),'underwater');
  await act('take binoculars','d');assert.equal(s.room,'underwater');
  assert.match(await act('take drowned lemming'),/pick up the dead lemming/);assert.ok(s.carrying('dead_lemming'));assert.equal(s.itemAt('cage'),'underwater');
});

test('岸边放笼和掷进水库不同，主动游泳保留手持物；水面松手使闭笼沉底',async()=>{
  const {engine,act}=await arrive();const s=engine.state;await act('u','drop cage','in');
  assert.equal(s.itemAt('lemming'),'cage');assert.equal(s.itemAt('cage'),'edge_reservoir');await act('out','take cage','in');
  assert.ok(s.carrying('cage'));assert.ok(s.carrying('spade'));assert.equal(s.itemAt('dead_lemming'),'cage');
  assert.match(await act('放下鸟笼'),/disappears beneath the dark water/);assert.equal(s.itemAt('cage'),'underwater');
  for(const room of ['south_reservoir','north_reservoir','under_windmill','edge_reservoir']){
    const other=await arrive(room);assert.match(await other.act('put cage in water'),/Splash!/);
    assert.equal(other.engine.state.itemAt('cage'),'underwater');assert.equal(other.engine.state.itemAt('dead_lemming'),'cage');
  }
});

test('无光水底不能隔水摸笼或看旅鼠，拒绝不扣气；旧档只在笼确实入水时更正',async()=>{
  const {engine,act}=await arrive('south_reservoir',{light:false});
  await act('ne','u','take binoculars','d');const s=engine.state;assert.equal(s.room,'underwater');
  const prior=[s.turns,s.cnt('reservoir_breath')];
  for(const command of ['look in cage','examine dead lemming','take cage','take binoculars','look']){
    assert.match(await act(command),/too dark and murky/);assert.deepEqual([s.turns,s.cnt('reservoir_breath')],prior);
  }
  const old=await arrive('edge_reservoir');const legacy=old.engine.state;
  restoreRanchCarry(legacy);assert.equal(legacy.itemAt('lemming'),'cage');
  legacy.placeItem('cage','underwater');restoreRanchCarry(legacy);assert.equal(legacy.itemAt('dead_lemming'),'cage');
  legacy.take('dead_lemming');restoreRanchCarry(legacy);assert.equal(legacy.itemAt('dead_lemming'),'inventory');
});

test('无光但持笼时可摸到笼门，不可目视内容；有耗时的触摸和免费观察分开',async()=>{
  const {engine,act}=await arrive('south_reservoir',{light:false});
  await act('u','in','d');const s=engine.state;
  const turns=s.turns;assert.equal(s.cnt('reservoir_breath'),3);
  assert.match(await act('look in cage'),/too dark/);assert.equal(s.turns,turns);assert.equal(s.cnt('reservoir_breath'),3);
  assert.match(await act('take lemming'),/closed/);assert.equal(s.turns,turns+1);assert.equal(s.cnt('reservoir_breath'),2);
  assert.match(await act('打开笼子'),/hold your breath much longer/);assert.equal(s.turns,turns+2);assert.equal(s.cnt('reservoir_breath'),1);
  assert.match(await act('take dead lemming'),/surface as your breath gives out/);
  assert.equal(s.itemAt('dead_lemming'),'inventory');assert.equal(s.room,'reservoir');assert.equal(s.turns,turns+3);assert.equal(s.cnt('reservoir_breath'),0);
});
