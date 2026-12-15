import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {OUTER_ROAD_ENDING,outerRoadEndingIntro,outerJeepDoorOpen,EASTERN_DESERT,easternDesertOrigin,NORTHERN_DESERT} from '../tower-west-story.js';
import {departingRanchRoad} from '../ranch-road-time.js';
import {riverEndingResult} from '../river-ending-story.js';

async function atTower(){
  const engine=createPrologueSession(),lines=[];
  engine.ui.text=line=>lines.push(line);
  await engine.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=engine.state;s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);
  s.take('spade');s.wear('watch');
  const act=async(command,room,turns=1)=>{
    const before=engine.state.turns;lines.length=0;await engine.processInput(command);
    assert.equal(engine.state.room,room,command);
    assert.equal(engine.state.turns-before,turns,command);assert.ok(!engine.state.dead);
    return lines.join('\n');
  };
  await act('enter door','shack');await act('w','tower_platform');
  await act('d','tower_landing');await act('d','base_of_tower');
  assert.equal(roadrunnerView(s).birdRoom,'base_of_tower');
  return {engine,act};
}

test('塔西和塔西北三边按两个方向均可实走，来去各五分钟，读档后走鹃和手中物随行',async()=>{
  for(const loop of [
    [['w','west_of_tower'],['n','nw_of_tower'],['se','base_of_tower']],
    [['nw','nw_of_tower'],['s','west_of_tower'],['e','base_of_tower']],
  ]){
    const {engine,act}=await atTower();
    for(const [direction,destination] of loop){
      const clock=desertClockView(engine.state).seconds;
      assert.match(await act(direction,destination,20),/several minutes/);
      assert.equal(desertClockView(engine.state).seconds,clock+300);
      assert.equal(roadrunnerView(engine.state).birdRoom,destination);
      assert.equal(roadrunnerView(engine.state).visible,true);
      assert.ok(engine.state.visited.has(destination)&&engine.state.has('spade'));
      await engine.deserialize(engine.serialize());
      assert.ok(roadrunnerView(engine.state).visible);
      assert.equal(desertClockView(engine.state).seconds,clock+300);
    }
    assert.equal(engine.state.visited.has('sw_of_tower'),false);
  }
});

test('同一座远塔与山脊可以辨认，公路和土路按照观察者所在的位置给出各自方向',async()=>{
  const {engine,act}=await atTower();
  await act('w','west_of_tower',20);
  assert.match(await act('examine tower','west_of_tower'),/gray finger on the horizon/);
  assert.match(await act('观察远山','west_of_tower'),/mountains loom on the eastern horizon/);
  assert.match(await act('examine trail','west_of_tower'),/bends north and south/);
  assert.match(await act('examine road','west_of_tower'),/framework of steel/);
  assert.match(await act('examine framework','west_of_tower'),/barrel hanging inside/);
  assert.match(await act('查看悬筒','west_of_tower'),/openings, windows or markings/);
  await act('n','nw_of_tower',20);
  assert.match(await act('examine trail','nw_of_tower'),/bends south/);
  assert.match(await act('examine road','nw_of_tower'),/southeast towards the tower, and northwest/);
  assert.match(await act('examine tower','nw_of_tower'),/gray finger/);
  assert.match(await act('examine roadrunner','nw_of_tower'),/gray pheasant/);
  assert.equal(engine.state.itemAt('ruby'),'tower_ruby_box');
});

test('走鹃随玩家从塔西北走到独立的西北公路并折返，旧岔口存档可沿其余老路继续',async()=>{
  const {engine,act}=await atTower();
  await act('nw','nw_of_tower',20);
  const start=desertClockView(engine.state).seconds;
  await act('nw','tower_nw_road',20);
  assert.equal(desertClockView(engine.state).seconds,start+300);
  assert.ok(roadrunnerView(engine.state).visible);
  assert.match(await act('examine road','tower_nw_road'),/southeast towards the tower, and northwest into the desert/);
  assert.match(await act('examine lines','tower_nw_road'),/unusual about the instrument lines/);
  assert.match(await act('examine mountains','tower_nw_road'),/eastern horizon/);
  assert.match(await act('examine tower','tower_nw_road'),/gray finger on the horizon/);
  const saved=engine.serialize();await engine.deserialize(saved);
  assert.equal(roadrunnerView(engine.state).birdRoom,'tower_nw_road');
  await act('se','nw_of_tower',20);assert.ok(!engine.state.visited.has('paved_road_1'));
  const historical=createPrologueSession();
  await historical.transitionChapter({to:'desert',roomCandidates:['paved_road_1']});
  const old=historical.serialize();await historical.deserialize(old);
  assert.deepEqual(historical.currentRoom().exits(historical.state),{n:'paved_road_2',s:'crossroads',nw:'behind_shed'});
  await historical.processInput('se');assert.equal(historical.state.room,'paved_road_1');
  assert.ok(!historical.state.visited.has('nw_of_tower'));
  await historical.processInput('n');assert.equal(historical.state.room,'paved_road_2');
});

async function atOuterRoad(){
  const session=await atTower();
  const {act,engine}=session;
  await act('nw','nw_of_tower',20);await act('nw','tower_nw_road',20);
  const before=desertClockView(engine.state).seconds;
  await act('nw','tower_outer_road',20);
  assert.equal(desertClockView(engine.state).seconds,before+300);
  assert.ok(roadrunnerView(engine.state).visible);
  return session;
}

test('109到534往返带走鹃与持物，公路、灯光、吉普各自对应原版景物',async()=>{
  const {engine,act}=await atOuterRoad();
  const r='tower_outer_road';
  assert.match(await act('examine jeep',r),/caked with mud.*door facing you is closed/);
  assert.match(await act('examine road',r),/northwest into the desert/);
  assert.match(await act('examine lines',r),/instrument lines/);
  assert.match(await act('examine roadrunner',r),/gray pheasant/);
  const clock=desertClockView(engine.state).seconds;
  const saved=engine.serialize();await engine.deserialize(saved);
  assert.equal(desertClockView(engine.state).seconds,clock);
  assert.equal(roadrunnerView(engine.state).birdRoom,r);
  await act('se','tower_nw_road',20);await act('nw',r,20);
  assert.ok(engine.state.has('spade'));
  assert.match(await act('nw',r,0),/Perhaps you should take a moment/);
});

test('首次向灯光走会原地提醒，提醒可原地保存；再走或先主动观察再走都会进河岸',async()=>{
  for(const start of ['nw','examine shelters','examine searchlights']){
    const {engine,act}=await atOuterRoad();
    let saved;engine.onAutosave=copy=>{saved=copy;};
    const response=await act(start,'tower_outer_road',start==='nw'?0:1);
    assert.match(response,start==='nw'?/take a moment/:/brightly illuminated/);
    assert.equal(saved.state.dead,false);
    await engine.deserialize(saved);
    const before=engine.serialize();
    await engine.processInput('nw');
    const after=engine.state;
    assert.ok(after.dead);
    assert.equal(after.room,before.state.room);
    assert.equal(after.turns,before.state.turns);
    assert.equal(after.score,before.state.score);
    assert.deepEqual([...after.visited],before.state.visited);
    assert.equal(saved.state.dead,false);
    const result=riverEndingResult(before.state,after.serialize());
    assert.equal(result.intro,outerRoadEndingIntro);
    assert.equal(result.turns,before.state.turns);
  }
});

test('最后一刻先查看再前行，房舍结局先于当地倒计时，离开再来仍记得已观察',async()=>{
  const {engine,act}=await atOuterRoad();
  await act('观察房舍','tower_outer_road');
  await act('se','tower_nw_road',20);await act('nw','tower_outer_road',20);
  while(desertClockView(engine.state).display!=='5:29:45 am')await act('look','tower_outer_road');
  const before=engine.state.turns;await engine.processInput('nw');
  assert.ok(engine.state.hasFlag(OUTER_ROAD_ENDING));
  assert.ok(!engine.state.hasFlag(DESERT_ENDING));
  assert.equal(engine.state.turns,before);
});

test('534的车门可开可关，重复尝试照常耗时，门态在返回与读档后仍与车的外观一致',async()=>{
  const {engine,act}=await atOuterRoad(),road='tower_outer_road';
  assert.match(await act('examine jeep door',road),/door is closed/);
  assert.match(await act('close door',road),/already closed/);
  assert.match(await act('open door',road),/You open the door/);
  assert.match(await act('open door',road),/already open/);
  assert.ok(outerJeepDoorOpen(engine.state));
  const snapshot=engine.serialize();assert.ok(outerJeepDoorOpen(snapshot.state));
  await engine.deserialize(snapshot);
  assert.match(await act('观察吉普车',road),/facing you is still open/);
  await act('se','tower_nw_road',20);await act('nw',road,20);
  assert.match(await act('examine door',road),/door is open/);
  assert.match(await act('关闭车门',road),/You close the door/);
  assert.match(await act('观察吉普车',road),/facing you is closed/);
  assert.equal(outerJeepDoorOpen(engine.state),false);
  assert.match(await act('nw',road,0),/take a moment to examine the shelters/);
  assert.ok(!engine.state.visited.has('jeep'));
});

test('534从关门上车会先把门打开，493内外是一扇门，闭门方向与主动下车各按原版计时',async()=>{
  const {engine,act}=await atOuterRoad();
  const road='tower_outer_road',inside='parked_jeep_interior';
  const start=desertClockView(engine.state).seconds;
  assert.match(await act('enter jeep',inside),/opening the door first[\s\S]*climb into the jeep/);
  assert.equal(desertClockView(engine.state).seconds,start+15);
  assert.ok(!roadrunnerView(engine.state).visible);
  assert.match(await act('in',inside,0),/as far as you can go/);
  assert.match(await act('enter jeep',inside),/already in the jeep/);
  assert.match(await act('examine seat',inside),/seat is narrow and hard/);
  assert.match(await act('examine radio',inside),/firmly bolted/);
  await act('close door',inside);await engine.deserialize(engine.serialize());
  assert.match(await act('out',inside,0),/door is closed/);
  assert.match(await act('exit jeep',inside),/door is closed/);
  await act('open door',inside);
  assert.match(await act('out',road),/clamber out/);
  assert.ok(roadrunnerView(engine.state).visible);
  const again=await act('in',inside);
  assert.doesNotMatch(again,/opening the door first/);
  assert.match(again,/climb into the jeep/);
  assert.ok(!engine.state.visited.has('jeep'));
});

test('493钱包与夹在其中的相片各自持久化，携出、分离后重看、原地放回均按物位',async()=>{
  const {engine,act}=await atOuterRoad();
  const road='tower_outer_road',inside='parked_jeep_interior';
  const legacy=engine.serialize();delete legacy.state.itemLoc.wallet;delete legacy.state.itemLoc.snapshot;
  await engine.deserialize(legacy);
  assert.match(await act('open wallet',road,0),/any wallet here/);
  assert.match(await act('in',inside),/wallet on the floor/);
  assert.match(await act('examine wallet',inside),/wallet is closed/);
  assert.match(await act('examine photograph',inside,0),/any photograph here/);
  assert.match(await act('look in wallet',inside),/wallet is closed/);
  assert.match(await act('打开钱包',inside),/see a snapshot inside/);
  assert.match(await act('open wallet',inside),/already open/);
  assert.match(await act('look in wallet',inside),/a snapshot in the wallet/);
  assert.match(await act('观察黑白照片',inside),/boy staring at the camera/);
  await act('take wallet',inside);await engine.deserialize(engine.serialize());
  assert.doesNotMatch(await act('look',inside),/wallet on the floor/);
  await act('out',road);
  assert.match(await act('take snapshot',road),/out of the wallet/);
  assert.match(await act('look inside wallet',road),/nothing unusual/);
  await act('close wallet',road);
  assert.match(await act('put snapshot in wallet',road),/isn't open/);
  assert.match(await act('examine photo',road),/black-and-white/);
  await act('open wallet',road);await act('put snapshot in wallet',road);
  assert.match(await act('put wallet in pocket',road),/closing the wallet first/);
  assert.match(await act('examine wallet',road),/out of your pocket first/);
  await act('take wallet',road);await act('drop wallet',road);
  await act('enter jeep',inside);await engine.deserialize(engine.serialize());
  assert.match(await act('examine wallet',inside,0),/any wallet here/);
  assert.match(await act('examine photo',inside,0),/any photo here/);
  await act('out',road);
  await act('open wallet',road);assert.match(await act('examine photo',road),/boy staring/);
  assert.equal(engine.state.itemAt('snapshot'),'wallet');
  assert.equal(engine.state.itemAt('wallet'),road);
});

test('闭笼旅鼠与钱包内的照片都占负重，放下红宝石仍重，再放下绷带恰能拾起',async()=>{
  const {engine,act}=await atOuterRoad(),inside='parked_jeep_interior';
  await act('in',inside);
  const s=engine.state;
  for(const id of ['ruby','bandage','splinter','spade','cage'])s.take(id);
  s.placeItem('lemming','cage');s.wear('watch');s.wear('shroud');s.toPocket('credit_card');
  await act('close door',inside);
  assert.match(await act('take wallet',inside),/Your load is too heavy/);
  s.drop('ruby');
  assert.match(await act('take wallet',inside),/Your load is too heavy/);
  s.drop('bandage');
  assert.match(await act('take wallet',inside),/You take the wallet/);
  assert.equal(s.itemAt('snapshot'),'wallet');
});

test('车内能从相片细看眼熟的男孩，带出后明确指向照片才触发，合上钱包藏住线索',async()=>{
  const {engine,act}=await atOuterRoad();
  const road='tower_outer_road',inside='parked_jeep_interior';
  await act('in',inside);
  assert.match(await act('examine boy',inside,0),/any boy here/);
  assert.match(await act('examine wand',inside,0),/any wand here/);
  await act('open wallet',inside);
  assert.match(await act('examine boy',inside),/boy in the snapshot seems familiar/);
  assert.match(await act('观察魔杖',inside),/wand he's holding/);
  await act('take wallet',inside);await act('out',road);
  await engine.deserialize(engine.serialize());
  assert.match(await act('examine boy in snapshot',road),/boy in the snapshot seems familiar/);
  assert.match(await act('查看照片里的魔杖',road),/wand he's holding/);
  await act('close wallet',road);
  assert.match(await act('examine boy in snapshot',road,0),/any boy here/);
  const {parseParkedJeep}=await import('../parked-jeep-story.js');
  assert.equal(parseParkedJeep(engine.state,'examine boy'),null);
  assert.equal(parseParkedJeep(engine.state,'examine wand'),null);
});

test('荒地按真实来向保留返程，查看地图不会抽签，只有行走一次才决定分岔',async()=>{
  const {departingRanchRoad,ranchRoadTurns}=await import('../ranch-road-time.js');
  const {SOUTHWEST_DESERT:sand,southwestDesertOrigin,TOWER_WEST_ROOMS}=await import('../tower-west-story.js');
  const road='tower_nw_road',outer='tower_outer_road',nw='nw_of_tower',west='west_of_tower',flank='sw_of_tower';
  const sessions=[
    [road,['s','sw','w'],[road],[road],[road],[west,flank]],
    [outer,['s','sw'],[outer],[outer],[nw,road],[west,flank]],
    [nw,['w','sw'],[outer,'tower_northern_desert'],[nw],[nw],[west,flank]],
    [west,['w','nw'],[outer,'tower_northern_desert'],[road,nw],[west],[west]],
    [flank,['nw'],[outer,'tower_northern_desert'],[road,nw],[nw,road],[flank]],
  ];
  for(const [origin,inputs,...candidates] of sessions){
    const engine=createPrologueSession();await engine.transitionChapter({to:'desert',roomCandidates:[origin]});
    for(const input of inputs){
      const enter=departingRanchRoad(engine.state,engine.currentRoom(),input);
      assert.equal(enter.to,sand);assert.equal(enter.turns,20);
    }
    await engine.processInput(inputs[0]);
    assert.equal(engine.state.room,sand);
    await engine.deserialize(engine.serialize());
    assert.equal(southwestDesertOrigin(engine.state),origin);
    const saved=engine.serialize().state;
    for(const [i,dir] of ['n','ne','e','se'].entries()){
      const targets=candidates[i],room=TOWER_WEST_ROOMS[sand],state=engine.state;
      if(!targets.length){
        assert.equal(room.exits(state)[dir],undefined);
        continue;
      }
      const route=room.exits(state)[dir];assert.deepEqual(route.possibleTargets??[route.to],targets);
      for(const [draw,expected] of [[0,targets[0]],[.99,targets.at(-1)]]){
        let draws=0;const leg=departingRanchRoad(state,room,dir,()=>{draws++;return draw;});
        assert.equal(leg.to,expected);assert.equal(leg.turns,30);
        assert.equal(draws,targets.length>1?1:0);
      }
      for(const target of targets)assert.equal(route.walkTurns ?? ranchRoadTurns(sand,target),30);
    }
    const south=departingRanchRoad(engine.state,engine.currentRoom(),'s');
    assert.equal(south.to,'tower_southern_desert');assert.equal(south.turns,30);
    assert.deepEqual(engine.serialize().state,saved);
  }
});

test('两条公路实际进入荒地，原版三段边界原地轮换并可读档，沿北方向带回钱包与走鹃',async()=>{
  for(const [origin,from,to] of [['tower_nw_road','s','n'],['tower_outer_road','sw','ne']]){
    const {engine,act}=await atTower(),sand='tower_southwest_desert';
    await act('nw','nw_of_tower',20);await act('nw','tower_nw_road',20);
    if(origin==='tower_outer_road'){
      await act('nw',origin,20);await act('in','parked_jeep_interior');
      await act('take wallet','parked_jeep_interior');await act('out',origin);
    }
    const clock=desertClockView(engine.state).seconds;
    assert.match(await act(from,sand,20),/monotony of the barren desert/);
    assert.ok(roadrunnerView(engine.state).visible);
    assert.match(await act('w',sand,0),/nothing but trackless desert in that direction/i);
    await engine.deserialize(engine.serialize());
    assert.match(await act('nw',sand,0),/Nothing but trackless desert lies that way/);
    assert.match(await act('sw',sand,0),/Little else but desert/);
    assert.match(await act('sw',sand,0),/nothing but trackless desert in that direction/i);
    assert.match(await act('u',sand,0),/can't go that way/);
    assert.match(await act('out',sand,0),/already outside/);
    assert.equal(desertClockView(engine.state).seconds,clock+300);
    await act(to,origin,30);
    assert.equal(desertClockView(engine.state).seconds,clock+750);
    assert.ok(roadrunnerView(engine.state).visible);
    if(origin==='tower_outer_road'){
      assert.ok(engine.state.carrying('wallet'));assert.equal(engine.state.itemAt('snapshot'),'wallet');
    }
  }
});

test('塔西南土路通向塔西，公路东北向抵达塔底，途中过时不会改变所在房间或来路',async()=>{
  const {engine,act}=await atTower(),flank='sw_of_tower',sand='tower_southwest_desert';
  await act('w','west_of_tower',20);await act('s',flank,20);
  assert.match(await act('examine road',flank),/leads northeast towards the tower/);
  assert.match(await act('examine trail',flank),/bends north around the tower/);
  const landmark=engine.serialize();
  await act('n','west_of_tower',20);
  await engine.deserialize(landmark);await act('ne','base_of_tower',20);
  await act('sw',flank,20);
  await engine.deserialize(landmark);await act('nw',sand,20);
  const arrived=engine.serialize();await act('se',flank,30);
  await engine.deserialize(arrived);
  while(desertClockView(engine.state).seconds<5*3600+23*60)await act('look',sand);
  const origin=engine.state.cnt('southwest_desert_origin');
  await engine.processInput('se');assert.ok(engine.state.dead&&engine.state.hasFlag(DESERT_ENDING));
  assert.equal(engine.state.room,sand);assert.equal(engine.state.cnt('southwest_desert_origin'),origin);
});

test('北面荒地记得公路入口，去往另一片荒地会清除来路；尝试五个无路方位不耗时',async()=>{
  const {engine,act}=await atTower(),north='tower_northern_desert',sand='tower_southwest_desert',road='tower_outer_road';
  await act('nw','nw_of_tower',20);await act('nw','tower_nw_road',20);await act('nw',road,20);
  const shoulder=engine.serialize();
  for(const entrance of ['n','w']){
    await engine.deserialize(shoulder);
    await act(entrance,north,20);
    assert.equal(engine.state.cnt('northern_desert_from_road'),1);
    const saved=engine.serialize(),time=desertClockView(engine.state).seconds;
    for(const dir of ['n','ne','nw','w','sw'])assert.match(await act(dir,north,0),/desert/);
    await engine.deserialize(engine.serialize());
    assert.equal(desertClockView(engine.state).seconds,time);
    await act('s',road,30);
    await engine.deserialize(saved);await act('e',road,30);
    await engine.deserialize(saved);await act('se',sand,30);
    assert.equal(engine.state.cnt('southwest_desert_origin'),0);
    assert.deepEqual(engine.currentRoom().exits(engine.state).n.possibleTargets,[road,north]);
    assert.equal(roadrunnerView(engine.state).birdRoom,sand);
  }
});

test('三条塔西北公路的七个路肩都能步入东面荒地；读档后，能否原路返回取决于此前离开的公路',async()=>{
  const nw='nw_of_tower',road='tower_nw_road',outer='tower_outer_road';
  const {engine,act}=await atTower();
  for(const [origin,inputs] of [[nw,['n','ne']],[road,['n','ne','e']],[outer,['ne','e']]]){
    await act('nw',origin,20);
    const shoulder=engine.serialize();
    for(const input of inputs){
      await engine.deserialize(shoulder);
      await act(input,EASTERN_DESERT,20);
      const east=engine.serialize();await engine.deserialize(east);
      assert.equal(easternDesertOrigin(engine.state),origin);
      assert.ok(engine.state.has('spade')&&roadrunnerView(engine.state).visible);
      const room=engine.currentRoom(),exits=room.exits(engine.state);
      assert.deepEqual(exits.se.possibleTargets,['north_of_tower','ne_of_tower']);
      if(origin===outer)assert.deepEqual(exits.s.possibleTargets,['north_of_tower',nw]);
      else assert.equal(exits.s.to,origin);
      assert.equal(exits.sw.to,origin);
      if(origin===nw){
        assert.deepEqual(exits.w.possibleTargets,[outer,NORTHERN_DESERT]);
        for(const [i,dst] of exits.w.possibleTargets.entries()){
          assert.equal(departingRanchRoad(engine.state,room,'w',()=>i*.5).to,dst);
        }
      }else assert.equal(exits.w.to,origin);
      assert.deepEqual(engine.serialize().state,east.state);
      await act('sw',origin,30);
    }
    await engine.deserialize(shoulder);
  }
});

test('东面荒地的拒绝在刷新后继续轮换，沿西进入北面荒地再往东能回到脚下这片荒地',async()=>{
  const {engine,act}=await atTower();
  await act('nw','nw_of_tower',20);await act('ne',EASTERN_DESERT,20);
  assert.match(await act('n',EASTERN_DESERT,0),/nothing but trackless/);
  await engine.deserialize(engine.serialize());
  assert.match(await act('ne',EASTERN_DESERT,0),/Nothing but trackless/);
  assert.match(await act('nw',EASTERN_DESERT,0),/Little else/);
  assert.match(await act('examine mountains',EASTERN_DESERT),/eastern horizon/);
  assert.match(await act('examine tower',EASTERN_DESERT),/gray finger/);
  assert.match(await act('examine desert',EASTERN_DESERT),/utterly barren/);
  assert.match(await act('向东看',EASTERN_DESERT),/You see the desert/);
  assert.match(await act('examine foothills',EASTERN_DESERT,0),/can't see any foothills/);
  const random=Math.random;
  try{Math.random=()=>.99;await act('w',NORTHERN_DESERT,30);}
  finally{Math.random=random;}
  await act('e',EASTERN_DESERT,30);
  await engine.deserialize(engine.serialize());
  assert.equal(easternDesertOrigin(engine.state),null);
  const exits=engine.currentRoom().exits(engine.state);
  assert.deepEqual(exits.sw.possibleTargets,['tower_nw_road','nw_of_tower']);
  assert.deepEqual(exits.w.possibleTargets,['tower_outer_road',NORTHERN_DESERT]);
  assert.deepEqual(exits.s.possibleTargets,['north_of_tower','nw_of_tower']);
  assert.deepEqual(exits.se.possibleTargets,['north_of_tower','ne_of_tower']);
});

test('两片荒地随机走到公路时保留上一次北面荒地的来路，实际回到北面荒地才清除',async()=>{
  const road='tower_outer_road',sand='tower_southwest_desert',nw='nw_of_tower';
  const engine=createPrologueSession();
  await engine.transitionChapter({to:'desert',roomCandidates:[road]});
  await engine.processInput('n');
  assert.equal(engine.state.room,NORTHERN_DESERT);
  await engine.processInput('e');
  assert.equal(engine.state.room,road);
  await engine.processInput('se');await engine.processInput('se');
  assert.equal(engine.state.room,nw);
  const saved=engine.serialize();
  for(const [dir,flat,across] of [['n',EASTERN_DESERT,'w'],['w',sand,'n']]){
    await engine.deserialize(saved);await engine.processInput(dir);
    assert.equal(engine.state.room,flat);
    const before=engine.serialize(),random=Math.random;
    for(const [draw,destination,remembered] of [[0,road,1],[.99,NORTHERN_DESERT,0]]){
      await engine.deserialize(before);
      try{Math.random=()=>draw;await engine.processInput(across);}
      finally{Math.random=random;}
      assert.equal(engine.state.room,destination);
      assert.equal(engine.state.cnt('northern_desert_from_road'),remembered);
    }
  }
});

test('从塔脚抬头辨认塔北的南方地标，再绕山麓、西侧土路和塔东北返回',async()=>{
  const {engine,act}=await atTower(),north='north_of_tower',foot='tower_eastern_foothills';
  await act('n',north,20);
  assert.match(await act('朝南看',north),/see the tower/);
  assert.match(await act('look east',north),/see the desert/);
  assert.match(await act('examine road',north),/only landmark/);
  assert.match(await act('examine tower',north),/gray finger/);
  assert.match(await act('examine mountains',north),/eastern horizon/);
  assert.match(await act('out',north,0),/already outside/);
  assert.equal(engine.currentRoom().exits(engine.state).se.to,'east_of_tower');
  const here=engine.serialize();
  for(const [direction,neighbor,back] of [
    ['ne',foot,'sw'],['w','nw_of_tower','e'],['sw','west_of_tower','ne'],['e','ne_of_tower','w'],
  ]){
    await engine.deserialize(here);
    await act(direction,neighbor,20);
    assert.equal(roadrunnerView(engine.state).birdRoom,neighbor);
    await engine.deserialize(engine.serialize());
    if(neighbor===foot)assert.deepEqual(engine.currentRoom().exits(engine.state).s.possibleTargets,['ranch_foothills','ne_of_tower']);
    await act(back,north,neighbor===foot?30:20);
    await act('s','base_of_tower',20);
    assert.ok(engine.state.has('spade')&&roadrunnerView(engine.state).visible);
  }
});

test('从塔北或塔东北步入荒地和山麓，原版返程在读档后仍区分地形与来向',async()=>{
  const north='north_of_tower',east='ne_of_tower',foot='tower_eastern_foothills';
  for(const [entrance,origin,intoFlat] of [['n',north,'n'],['ne',east,'nw']]){
    const {engine,act}=await atTower();await act(entrance,origin,20);
    assert.match(await act('examine foothills',origin,0),/can't see any foothills/);
    assert.match(await act('examine hills',origin,0),/can't see any hills/);
    const towerSave=engine.serialize();
    assert.match(await act(intoFlat,EASTERN_DESERT,20),/You walk for several minutes/);
    await engine.deserialize(engine.serialize());
    const flatSave=engine.serialize(),exits=engine.currentRoom().exits(engine.state);
    assert.equal(easternDesertOrigin(engine.state),origin);
    assert.equal(exits.se.to,origin);
    assert.deepEqual(exits.sw.possibleTargets,['tower_nw_road','nw_of_tower']);
    if(origin===north)assert.equal(exits.s.to,north);
    else assert.deepEqual(exits.s.possibleTargets,[north,'nw_of_tower']);
    await act('se',origin,30);
    await engine.deserialize(towerSave);
    assert.match(await act('ne',foot,20),/You walk for several minutes/);
    await engine.deserialize(engine.serialize());
    if(origin===east)assert.equal(engine.currentRoom().exits(engine.state).s.to,east);
    else assert.deepEqual(engine.currentRoom().exits(engine.state).s.possibleTargets,['ranch_foothills','ne_of_tower']);
    await act('sw',origin,30);
    await engine.deserialize(flatSave);
    await act('e',foot,30);
    assert.deepEqual(engine.currentRoom().exits(engine.state).s.possibleTargets,['ranch_foothills','ne_of_tower']);
    assert.deepEqual(engine.currentRoom().exits(engine.state).sw.possibleTargets,[north,east]);
    await act('w',EASTERN_DESERT,30);
    assert.equal(easternDesertOrigin(engine.state),null);
    assert.deepEqual(engine.currentRoom().exits(engine.state).se.possibleTargets,[north,east]);
  }
});

test('旧山脊公路存档可以沿南边原路退回，北侧不连接实际的塔北',async()=>{
  const engine=createPrologueSession();
  await engine.transitionChapter({to:'desert',roomCandidates:['paved_road_6']});
  await engine.deserialize(engine.serialize());
  assert.deepEqual(engine.currentRoom().exits(engine.state),{s:'paved_road_5'});
  await engine.processInput('s');assert.equal(engine.state.room,'paved_road_5');
});

test('从塔脚正常走向塔东，辨认西塔和东山，经浅坑、塔北、塔东北往返均为五分钟',async()=>{
  const {engine,act}=await atTower(),east='east_of_tower',base='base_of_tower';
  await act('e',east,20);
  assert.match(await act('朝西看',east),/see the tower/);
  assert.match(await act('look east',east),/see the desert/);
  assert.match(await act('examine mountains',east),/eastern horizon/);
  assert.match(await act('examine trail',east),/tower to the west/);
  for(const noun of ['crater','foothills','hills'])assert.match(await act('examine '+noun,east,0),/can't see any/);
  const eastSave=engine.serialize();
  for(const [dir,there,back] of [['s','shallow_crater','n'],['nw','north_of_tower','se'],['n','ne_of_tower','s'],['w',base,'e']]){
    await engine.deserialize(eastSave);
    const before=desertClockView(engine.state).seconds;
    await act(dir,there,20);
    await engine.deserialize(engine.serialize());
    assert.equal(roadrunnerView(engine.state).birdRoom,there);
    await act(back,east,20);
    assert.equal(desertClockView(engine.state).seconds,before+600);
    assert.ok(engine.state.has('spade')&&roadrunnerView(engine.state).visible);
  }
});

test('经浅坑去牧场的旧进度可原路出院，再从浅坑北行进入真正的塔东',async()=>{
  const {engine,act}=await atTower();
  await act('se','shallow_crater',20);await act('se','nw_ranch',20);
  await engine.deserialize(engine.serialize());
  await act('nw','shallow_crater',20);
  await act('n','east_of_tower',20);
  await act('w','base_of_tower',20);
  assert.ok(engine.state.has('spade')&&roadrunnerView(engine.state).visible);
});
