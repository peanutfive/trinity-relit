import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {sceneExits,SCENES} from '../scene-manifest.js';
import {ranchRoadTurns} from '../ranch-road-time.js';
import {approachingExit,exitDistance,isSegmentWalkable} from '../world.js';
import {isRanchTrail,sandApproach,sandForecast,needsSprint} from '../ranch-exploration.js';

const base='base_of_tower',west='west_of_tower',northwest='nw_of_tower';
const south='south_of_tower',crater='shallow_crater',flank='sw_of_tower';
const pairs=[
  [base,'se',crater,'nw'],[base,'s',south,'n'],[base,'w',west,'e'],
  [base,'sw',flank,'ne'],[base,'nw',northwest,'se'],[west,'n',northwest,'s'],
  [west,'se',south,'nw'],[west,'s',flank,'n'],[south,'w',flank,'e'],[south,'e',crater,'w'],
];
function leg(s,from,dir,to){
  s.room=from;
  const e=sceneExits(from,s).find(r=>r.dir===dir);
  assert.equal(e.target,to);
  assert.equal(e.walkTurns??ranchRoadTurns(from,to),20);
  assert.ok(isRanchTrail(from,e),from+' '+dir);
  return e;
}

test('塔底和周围十对路能从两头探路。落脚点在路口内侧，正确朝向可走出且不穿墙',async()=>{
  const {state:s}=await atTower();
  for(const [a,out,b,back] of pairs)for(const [from,dir,to] of [[a,out,b],[b,back,a]]){
    const e=leg(s,from,dir,to),before=s.serialize();
    const p=sandApproach(from,e,{x:233,y:189},e);
    assert.ok(p && exitDistance(e,p)>e.radius && exitDistance(e,p)<55,from+' '+dir);
    assert.ok(isSegmentWalkable(SCENES[from],p,e),from+' '+dir);
    assert.ok(approachingExit(e,p,e));
    assert.equal(sandApproach(from,e,p),null);
    assert.ok(sceneExits(from,s).every(r=>r.dir===dir||r.interactionOnly||exitDistance(r,p)>exitDistance(e,p)));
    assert.deepEqual(s.serialize(),before);
  }
});

test('塔区以相同的走跑耗时核算往返，含正好足够的最后一拍。没有腕表则不显示倒计时',async()=>{
  const {state:s}=await atTower();
  for(const [a,dir,b] of pairs){
    s.wear('watch');
    const e=leg(s,a,dir,b);
    for(const [remaining,re] of [[40,/步行 5分/],[39,/至少跑一程/],[30,/至少跑一程/],
      [29,/来回都得赶路/],[20,/来回都得赶路/],[19,/来不及折返/],[10,/来不及折返/],[9,/赶路也来不及/]]){
      s.turns=s.counters.desert_clock_arrival_turn+124-remaining;
      assert.match(sandForecast(s,e,false,false),re);
      assert.equal(needsSprint(s,e),remaining>=10&&remaining<30);
    }
    s.take('watch');
    assert.equal(sandForecast(s,e,false,true),'');
    assert.equal(needsSprint(s,e),false);
  }
});

test('浅坑西北和西共享弯道时只换路牌，不把旧版西行岔路或上梯纳入公路用时',async()=>{
  const {state:s}=await atTower();
  const nw=leg(s,crater,'nw',base),w=leg(s,crater,'w',south);
  for(const [a,b] of [[nw,w],[w,nw]]){
    const p=sandApproach(crater,a,{x:202,y:189},a);
    assert.ok(exitDistance(b,p)<55);
    const q=sandApproach(crater,b,p,b,a.dir);
    assert.ok(q && exitDistance(b,q)<exitDistance(a,q));
  }
  s.setCnt('crater_west_route',2);
  const old=sceneExits(crater,s).find(e=>e.dir==='w');
  assert.equal(old.target,'desert_5');
  assert.equal(isRanchTrail(crater,old),false);
  assert.equal(sandApproach(crater,old,{x:238,y:190}),null);
  const up=sceneExits(base,s).find(e=>e.dir==='u');
  assert.equal(isRanchTrail(base,up),false);
});

test('实走塔西经塔西北回塔底以及塔南经浅坑回塔底；中途读档后仍按同一段路计时',async()=>{
  const at=await atTower();
  for(const [dir,via,out,dest,back] of [['w',west,'n',northwest,'se'],['s',south,'e',crater,'nw']]){
    const g=await restore(at.serialize());
    await go(g,'run '+dir,via,10);
    await go(g,out,dest,20);
    const resumed=await restore(g.serialize());
    await go(resumed,'run '+back,base,10);
  }
});
