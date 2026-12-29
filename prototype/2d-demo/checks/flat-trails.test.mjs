import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {isBlocked,approachingExit,screenBearing,exitDistance,pointInPolygon} from '../world.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {flatObstacle,northBend,ranchClue,sandApproach,sandForecast,needsSprint,isRanchTrail} from '../ranch-exploration.js';

const outer='tower_outer_road',inner='tower_nw_road',bend='nw_of_tower',base='base_of_tower';
const north='tower_northern_desert',east='tower_eastern_desert',ridge='tower_eastern_foothills';
const above='north_of_tower',corner='ne_of_tower';
const route=(s,dir)=>sceneExits(s.room,s).find(e=>e.dir===dir);

test('矮桩之间单按上，连续走到北口，离开窄道时不横移',async()=>{
  const g=await atTower();
  for(const room of [bend,inner,outer])await go(g,'run nw',room,10);
  const exit=route(g.state,'n');
  for(const [x,y] of [[240,132],[220,120],[230,130],[238,137],[248,131]]){
    let p={x,y},crossed=false;
    for(let i=0;i<60;i++){
      const dx=northBend(p),step=1.5/Math.hypot(dx,1);
      const next={x:p.x+dx*step,y:p.y-step};
      assert.ok(!isBlocked(SCENES[outer],next.x,next.y),JSON.stringify(next));
      if(approachingExit(exit,p,next)){crossed=true;break;}
      p=next;
    }
    assert.ok(crossed);
  }
  for(const [x,y] of [[210,165],[299,134],[182,122],[393,223]])assert.equal(northBend({x,y}),0);
});

test('灯光公路三个沙路入口先靠近，腕表区分两程赶路和来不及折返',async()=>{
  const g=await atTower();
  for(const room of [bend,inner,outer])await go(g,'run nw',room,10);
  const s=g.state;
  for(const dir of ['n','e','ne']){
    const e=route(s,dir),p=sandApproach(outer,e,{x:393,y:223});
    assert.ok(!isBlocked(SCENES[outer],p.x,p.y));
    assert.ok(exitDistance(e,p)>e.radius && exitDistance(e,p)<55);
    assert.equal(sandApproach(outer,e,p),null);
    for(const [left,forecast] of [[50,/步行 5分/],[40,/至少跑一程/],[36,/来回都得/],[26,/来不及折返/],[9,/赶路也来不及/]]){
      s.turns=s.counters.desert_clock_arrival_turn+124-left;
      const before=s.serialize();
      assert.match(sandForecast(s,e,false,false),forecast);
      if(left===40)assert.match(sandForecast(s,e,false,true),/长按赶路.*往返至少跑一程/);
      assert.equal(needsSprint(s,e),left===36);
      assert.deepEqual(s.serialize(),before);
    }
  }
  s.take('watch');
  assert.equal(sandForecast(s,route(s,'n'),false,false),'');
  assert.equal(flatObstacle(outer,route(s,'nw')),'');
});

test('读档后以真实来向预告北面荒地出口，拒行不扣表',async()=>{
  const g=await atTower();
  for(const room of [bend,inner,outer])await go(g,'run nw',room,10);
  await go(g,'run n',north,10);
  await g.deserialize(g.serialize());
  assert.match(ranchClue(g.state),/南边.*向东/);
  for(const dir of ['n','ne','w','nw','sw']){
    const e=route(g.state,dir);
    assert.equal(flatObstacle(north,e),'路迹消失');
    assert.equal(isRanchTrail(north,e),false);
    assert.equal(sandForecast(g.state,e,true,true),'');
    await go(g,dir,north,0);
  }
  for(const dir of ['s','e'])assert.equal(route(g.state,dir).target,outer);
  await go(g,'run e',outer,20);
});

test('从塔西北经东面荒地入山，随机岔口只报已知代价，向西返程清除原来向',async()=>{
  const g=await atTower();
  await go(g,'run nw',bend,10);
  await go(g,'run n',east,10);
  const s=g.state;
  assert.match(ranchClue(s),/塔西北/);
  assert.match(sandForecast(s,route(s,'w'),false,true),/去向不定/);
  const southWest=route(s,'sw');
  assert.equal(southWest.target,bend);
  // Both the diagonal and the final straight step past the stones must
  // cross. Turning around or walking horizontally must not send us back.
  const near={x:141,y:254};
  for(const [x,y,passes] of [[141,257,true],[139,256,true],[141,251,false],[139,254,false]]){
    assert.equal(approachingExit(southWest,near,{x,y}),passes);
  }
  await go(g,'run e',ridge,20);
  for(const dir of ['ne','e','se','n','nw']){
    const e=route(s,dir);
    assert.equal(flatObstacle(ridge,e),['n','nw'].includes(dir)?'路迹消失':'陡坡');
    await go(g,dir,ridge,0);
  }
  const canRun=canRunRanchDirection(s,g.currentRoom(),'sw');
  assert.equal(canRun,false);
  const before=s.serialize();
  const text=sandForecast(s,route(s,'sw'),true,true,canRun);
  assert.match(text,/去向不定.*步行/);
  assert.doesNotMatch(text,/长按|跑/);
  assert.deepEqual(s.serialize(),before);
  await go(g,'run w',east,20);
  assert.match(ranchClue(s),/未必/);
  assert.ok(route(s,'sw').possibleTargets.length>1);
});

test('朝南时八个出口的箭头随画面转向，进山返塔仍按实际方位',async()=>{
  const dirs=['n','ne','e','se','s','sw','w','nw'];
  for(const [dir,room,way,back,home] of [['n',above,'ne','sw','s'],['ne',corner,'n','s','sw'],['ne',corner,'ne','sw','sw']]){
    const g=await atTower();
    await go(g,'run '+dir,room,10);
    for(const [i,d] of dirs.entries()){
      assert.equal(screenBearing(SCENES[room],d),dirs[(i+4)%8]);
      assert.equal(screenBearing(SCENES[ridge],d),d);
    }
    assert.match(ranchClue(g.state),/北在下方/);
    await go(g,'run '+way,ridge,10);
    await g.deserialize(g.serialize());
    assert.match(ranchClue(g.state),room===corner?/塔东北/:/塔北/);
    await go(g,'run '+back,room,20);
    await go(g,'run '+home,base,10);
  }
});

const hill='ranch_foothills',eastTower='east_of_tower',crater='shallow_crater';
function walkFromPreview(s,dir){
  const e=route(s,dir),scene=SCENES[s.room];
  const screen=screenBearing(scene,dir),dx=Number(screen.includes('e'))-Number(screen.includes('w'));
  const dy=Number(screen.includes('s'))-Number(screen.includes('n'));
  const start={x:240,y:210};
  if(exitDistance(e,start)<55)start.x=130;
  let p=sandApproach(s.room,e,start);
  assert.ok(p && !isBlocked(scene,p.x,p.y),s.room+' '+dir);
  assert.ok(exitDistance(e,p)>e.radius && exitDistance(e,p)<55);
  assert.equal(sandApproach(s.room,e,p),null);
  for(let i=0;i<28;i++){
    const next={x:p.x+dx,y:p.y+dy};
    assert.ok(!isBlocked(scene,next.x,next.y),s.room+' '+dir);
    if(approachingExit(e,p,next))return;
    p=next;
  }
  assert.fail(s.room+' '+dir+' 靠近后沿画面方向走无法出发');
}

test('塔东北远点后顺着画面方向走，水平、斜向与背向画面的北口都能跨过',async()=>{
  const g=await atTower();
  await go(g,'run ne',corner,10);
  for(const e of sceneExits(corner,g.state))walkFromPreview(g.state,e.dir);
  assert.match(ranchClue(g.state),/左上.*牧场北麓.*左下.*东面山麓/);
});

test('北麓按来路辨别返程，走跑耗时不同，岔路不预选去处',async()=>{
  for(const [cmd,room,ways,back,hint] of [
    ['run ne',corner,['e','se'],['w','nw'],/西或西北.*塔东北/],
    ['run e',eastTower,['ne','e','se'],['sw','w','nw'],/西南.*西北.*塔东/],
    ['run se',crater,['ne','e'],['sw','w'],/西或西南.*浅坑/],
  ]){
    const g=await atTower();
    await go(g,cmd,room,10);
    const saved=g.serialize();
    for(const [i,way] of ways.entries()){
      await g.deserialize(saved);
      const e=route(g.state,way);
      assert.equal(sandForecast(g.state,e,false,false),'步行 5分');
      assert.equal(sandForecast(g.state,e,true,true),'长按跑 2分30秒');
      await go(g,'run '+way,hill,10);
      await g.deserialize(g.serialize());
      const s=g.state;
      assert.match(ranchClue(s),hint);
      for(const dir of ['e','ne','se']){
        assert.equal(flatObstacle(hill,route(s,dir)),'陡坡');
        assert.equal(sandForecast(s,route(s,dir),false,true),'');
        await go(g,dir,hill,0);
      }
      const before=s.serialize();
      for(const dir of ['s','sw','w','nw','n']){
        const out=route(s,dir);
        walkFromPreview(s,dir);
        const run=canRunRanchDirection(s,g.currentRoom(),dir);
        if(back.includes(dir)){
          assert.equal(out.target,room);
          assert.equal(sandForecast(s,out,false,false),'步行 7分30秒');
          assert.equal(sandForecast(s,out,false,true,run),'长按跑 5分');
        }else if(dir!=='n'){
          assert.ok(out.possibleTargets.length>1);
          assert.equal(run,false);
          assert.equal(sandForecast(s,out,true,true,run),'去向不定 · 步行 7分30秒');
        }
      }
      assert.deepEqual(s.serialize(),before);
      await go(g,'run '+back[i],room,20);
    }
  }
});

test('塔东八向与浅坑北坡远点后能沿画面方向穿过，路肩边缘没有重叠热区',async()=>{
  const g=await atTower();
  await go(g,'run e',eastTower,10);
  for(const e of sceneExits(eastTower,g.state))walkFromPreview(g.state,e.dir);
  await go(g,'run s',crater,10);
  for(const d of ['n','e','ne'])walkFromPreview(g.state,d);
  for(const [room,dir,x,y] of [
    [corner,'e',3,195],[corner,'w',479,211],[corner,'n',227,287],
    [eastTower,'s',218,284],[eastTower,'e',478,164],[eastTower,'w',4,168],
    [crater,'n',303,71],[crater,'ne',423,86],[crater,'e',478,124],
    [hill,'nw',40,125],[hill,'w',2,180],[hill,'s',221,287],
  ]){
    const hit=Object.entries(SCENES[room].exitPointerPolygons).filter(([,shape])=>pointInPolygon(x,y,shape));
    assert.deepEqual(hit.map(([id])=>id),[dir],room);
  }
});

test('牧场北麓西南路口允许两键错开，单按下、横过和折回都不会切场',async()=>{
  const g=await atTower();
  await go(g,'run e',eastTower,10);
  await go(g,'run ne',hill,10);
  const sw=route(g.state,'sw');
  const arrival=SCENES[hill].sourceArrivals[eastTower].byDirection.ne;
  for(const [leadX,leadY] of [[0,0],[30,0],[45,0],[0,20],[0,26]]){
    let p={x:arrival.x-leadX,y:arrival.y+leadY},crossed=false;
    for(let i=0;i<38 && p.y<276;i++){
      const q={x:p.x-1,y:p.y+1};
      assert.ok(!isBlocked(SCENES[hill],q.x,q.y));
      if(approachingExit(sw,p,q)){crossed=true;break;}
      p=q;
    }
    assert.ok(crossed,[leadX,leadY].join(','));
  }
  for(const x of [50,78,97]){
    const p={x,y:261};
    for(const [dx,dy] of [[0,1],[-1,0],[1,0],[1,-1]])
      assert.equal(approachingExit(sw,p,{x:x+dx,y:p.y+dy}),false);
  }
});
