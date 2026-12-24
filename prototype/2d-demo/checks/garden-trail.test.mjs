import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativeDirector,setStorySpriteRenderer} from '../narrative.js';
import {gardenFrameObjects} from '../garden-cinematic.js';
import {drawTrail,runnerPose,trailPrints,leavingAfterTheft} from '../garden-trail.js';
import {lakeSequence,missileAt} from '../garden-lake.js';
import {umbrellaScene} from '../umbrella-motion.js';
import {boardPose,tryHandle} from '../garden-cart.js';
import {sailPose} from '../garden-acting.js';

const flags=['ruby_snatched','wind_changed'];
const avenue={room:'broad_walk',flags,turns:7};
const pond={...avenue,room:'round_pond',turns:8};
const cart={x:240,y:195},player={x:219,y:202};
const visual={player,hotspots:[{kind:'pram',...cart},{kind:'door',x:278,y:225}]};
const lake=phase=>({room:'wading',flags:[...flags,'missile_visible','white_door_visible'],visual,
  counters:{long_water_phase:phase},turns:20+phase});
const meadow={room:'meadow',chapter:'wabe',flags:['prologue_done']};

test('只在夺宝后直接从大道追到池塘时看见跑远的走鹃，旧存档、逆向和绕路不重放',()=>{
  const visit=(before,after)=>createNarrativeDirector().onCommand(before,after,'e');
  assert.deepEqual(visit(avenue,pond),['pond_dash']);
  assert.deepEqual(visit({...avenue,flags:[]},{...pond,flags:[]}),[]);
  assert.deepEqual(visit(pond,avenue),[]);
  assert.deepEqual(visit({...avenue,visual:{trailSpent:true}},pond),[]);
  assert.deepEqual(visit(avenue,{...pond,visual:{effects:false}}),[]);
  assert.ok(leavingAfterTheft(avenue,{room:'black_lion_gate'}));
  assert.ok(!leavingAfterTheft(avenue,avenue));
  const director=createNarrativeDirector();
  director.onCommand(avenue,pond,'e');director.skip();
  assert.equal(director.getState().shot,null);
  assert.deepEqual(director.onCommand(avenue,pond,'e'),[]);
});

test('夺宝前没有足迹，跑过后才出现，足迹止于草坪，未生成可拾取的第二颗红宝石',()=>{
  for(const room of ['broad_walk','round_pond','lancaster_walk']){
    assert.deepEqual(trailPrints(room,false),[]);
    assert.ok(trailPrints(room,true).length>10);
  }
  assert.equal(trailPrints('long_water',true).length,0);
  assert.ok(trailPrints('lancaster_walk',true).at(-1).x<322);
  const mid=runnerPose('pond_dash',.42);
  assert.ok(mid.ruby);
  assert.ok(trailPrints('round_pond',true,mid).every(p=>p.x<mid.x));
  assert.ok(runnerPose('pond_dash',1).x>480);
  const director=createNarrativeDirector();
  const before={...avenue,flags:['ruby_visible'],visual:{hotspots:[{kind:'ruby',x:211,y:186}]}};
  director.onCommand(before,avenue,'take ruby');
  director.update(3.25*.4);
  assert.equal(director.getState().runner.x,211-13);
  assert.ok(director.getState().runner.ruby);
  assert.ok(director.getState().hiddenKinds.includes('ruby'));
  assert.doesNotThrow(()=>drawTrail({},'round_pond',{hasFlag:()=>false},{}));
});

test('镜头推近和回落始终在场景内，跳过不改回合或把镜头留给玩家',()=>{
  for(const [from,to] of [[avenue,pond],[lake(3),lake(4)],[lake(4),lake(5)],[lake(5),lake(6)],[lake(6),meadow]]){
    const d=createNarrativeDirector(),original=JSON.stringify([from,to]);
    d.onCommand(from,to);
    const duration=d.getState().duration;
    let peak=1;
    for(let i=0;i<100;i++){
      const {scale,left,top}=d.getState().shot;
      assert.ok(left<=0 && top<=0 && left+480*scale>=479.999 && top+288*scale>=287.999);
      peak=Math.max(peak,scale);
      d.update(duration*.0099);
    }
    assert.ok(peak>1.35);
    d.skip();assert.equal(d.getState().shot,null);
    assert.equal(JSON.stringify([from,to]),original);
  }
});

test('湖面动物按实际阶段各过一次，走鹃和红宝石在圆木与穿门中二选一',()=>{
  const c=new Proxy({globalAlpha:1},{get:(o,k)=>o[k]??(()=>{})});
  for(const last of [3,4,5,6]){
    const d=createNarrativeDirector(),birds=[];
    setStorySpriteRenderer((ctx,object)=>{if(object.kind==='roadrunner')birds.push(object.visualOptions);return true;});
    try{
      for(let i=4;i<=last;i++){
        const kind=['lake_ravens','lake_swans','lake_log'][i-4];
        assert.equal(lakeSequence(lake(i-1),lake(i)),kind);
        assert.equal(lakeSequence(lake(i),lake(i)),null);
        d.onCommand(lake(i-1),lake(i),'wait');
        d.update(d.getState().duration*.45);d.draw(c,'wading');d.skip();
        assert.ok(missileAt('wading',i).y>missileAt('wading',i-1).y);
      }
      d.onCommand(lake(last),meadow,'enter door');d.update(.9);d.draw(c,'wading');
      assert.equal(birds.length,1);
      assert.ok(birds[0].ruby);
      assert.equal(Boolean(birds[0].flying),last<6);
    }finally{setStorySpriteRenderer(null);}
  }
});

test('坐姿裙摆在椅面之前，伞脱手时继承妇人滑步后的真实握点',()=>{
  const vendor={id:'broad_walk:woman',y:166};
  assert.equal(gardenFrameObjects([vendor],{},'broad_walk')[0].depthY,172);
  assert.equal(vendor.y,166);
  const anchors={umbrellaWoman:{x:194,y:159},tree:{x:314,y:138},umbrella:{x:325,y:120}};
  const start=umbrellaScene(4,anchors),hold=umbrellaScene(4.899,anchors),release=umbrellaScene(4.9,anchors);
  assert.ok(hold.body.x-start.body.x>16);
  assert.ok(Math.abs(hold.umbrella.x-release.umbrella.x)<.1);
});

test('试伞会回弹，入座、下车、再入座完整衔接，手不离伞，车轮不自行移动',()=>{
  const initial=structuredClone([player,cart]);
  const trial=tryHandle(player,cart,.6);
  assert.ok(trial.rock);
  assert.deepEqual(trial.hero.hand,{x:trial.x,y:trial.y});
  assert.equal(tryHandle(player,cart,1.41),null);
  assert.deepEqual([player,cart],initial);
  const start=boardPose(player,cart,0),seated=boardPose(player,cart,1);
  assert.deepEqual([start.x,start.y],[player.x,player.y]);
  assert.deepEqual([seated.x,seated.y],[cart.x-3,cart.y-5]);
  assert.equal(seated.rock,0);
  assert.deepEqual(boardPose(player,cart,1,true),start);
  for(const t of [0,.3,.7,1.2]){
    const {hero,grip}=sailPose(t);
    assert.ok(Math.hypot(hero.hand.x-grip.x,hero.hand.y-grip.y)<.01);
  }
  const d=createNarrativeDirector(),walk={room:'lancaster_walk',visual,flags:[],turns:12};
  const aboard={...walk,flags:['in_pram'],turns:13};
  assert.deepEqual(d.onCommand(walk,aboard,'enter pram'),['pram_board']);d.skip();
  assert.deepEqual(d.onCommand(aboard,{...walk,turns:14},'exit pram'),['pram_exit']);d.skip();
  assert.deepEqual(d.onCommand(walk,{...aboard,turns:15},'enter pram'),['pram_board']);
});
