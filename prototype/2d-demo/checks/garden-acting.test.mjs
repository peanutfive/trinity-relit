import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleGardenActing,drawGardenHero,drawGardenActingProps,clipGardenSellerBag} from '../garden-acting.js';
import {sampleCanopyImpact} from '../garden-cinematic.js';

const anchors={player:{x:176,y:181},woman:{x:143,y:166},birds:{x:185,y:185},ruby:{x:205,y:192}};
const hook={x:325,y:120},ground={x:264,y:210};
const durations={crumbs_purchase:1.65,feed_birds:2.5,ruby_snatch:3.25,umbrella_dislodged:2.15};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function sample(type,p,a=anchors){
  return sampleGardenActing({type,elapsed:p*durations[type],duration:durations[type],anchors:a,hook,ground});
}

test('纸袋留在递出的掌上，指尖接住后只画一袋并收向外套',()=>{
  const before=sample('crumbs_purchase',.55),received=sample('crumbs_purchase',.565);
  assert.equal(before.seller.give,true);
  assert.equal(before.seller.hideBag,false);
  assert.equal(before.bag,null);
  assert.equal(received.seller.hideBag,true);
  assert.ok(distance(received.bag,{x:anchors.woman.x+5.98,y:anchors.woman.y-11.8})<.01);
  assert.ok(distance(received.bag,received.hero.hand)<.01);
  assert.equal(sample('crumbs_purchase',.3).coin?.x,sample('crumbs_purchase',.3).hero.hand.x);
  assert.ok(sample('crumbs_purchase',.76).bag.y>received.bag.y+5);
  assert.equal(sample('crumbs_purchase',.95).bag,null);
  for(const t of [0,1])assert.ok(distance(sample('crumbs_purchase',t).hero,anchors.player)<.01);
});

test('两次撒食各出自当时的指尖，落点散在鸽群脚边',()=>{
  for(const t of [.265,.675]){
    const frame=sample('feed_birds',t+1e-10);
    assert.ok(frame.crumbs.some(crumb=>distance(crumb,frame.hero.hand)<.001));
  }
  const cast=sample('feed_birds',.27),settled=sample('feed_birds',.522);
  assert.ok(distance(cast.hero.hand,sample('feed_birds',.09).hero.hand)>9);
  assert.ok(settled.crumbs.length>=4);
  assert.ok(settled.crumbs.every(c=>distance(c,anchors.birds)<16));
  assert.deepEqual(sample('feed_birds',1).crumbs,[]);
});

test('两侧接近均屈膝，指尖在抢走前对齐宝石；稍后转身看离去方向',()=>{
  for(const x of [174,236]){
    const a={...anchors,player:{x,y:188}};
    const before=sample('ruby_snatch',.39,a),after=sample('ruby_snatch',.45,a);
    assert.equal(before.hero.pose,'pickup');assert.equal(after.hero.pose,'pickup');
    const s=before.hero.face==='right'?1:-1;
    assert.ok(distance({x:before.hero.x+12*s,y:before.hero.y-3},{x:a.ruby.x,y:a.ruby.y-4})<.01);
    assert.equal(sample('ruby_snatch',.55,a).hero.face,'down');
    assert.equal(sample('ruby_snatch',.70,a).hero.face,'right');
    assert.ok(distance(sample('ruby_snatch',1,a).hero,a.player)<.01);
  }
});

test('球在蓄力阶段始终贴掌，出手与枝头碰撞两端都连续',()=>{
  for(const x of [230,348]){
    const a={...anchors,player:{x,y:190}};
    for(const t of [0,.08,.13,.185,.234]){
      const {hero,ball}=sample('umbrella_dislodged',t,a);
      assert.ok(distance(hero.hand,{x:ball.x,y:ball.y-5})<.001);
    }
    const release=sample('umbrella_dislodged',.235,a);
    assert.ok(distance(release.hero.hand,{x:release.ball.x,y:release.ball.y-5})<.001);
    assert.ok(distance(sample('umbrella_dislodged',.26,a).ball,release.ball)>5);
    const onBranch=sampleCanopyImpact(.43,a.player,hook,ground).ball;
    assert.ok(distance(sample('umbrella_dislodged',.43,a).ball,onBranch)<.001);
    assert.ok(distance(sample('umbrella_dislodged',1,a).ball,onBranch)<.001);
  }
});

test('无图片缓存时道具和动作仍可绘制，裁切只影响伸出手里的纸包',()=>{
  const calls=[];
  const ctx=new Proxy({globalAlpha:1},{get:(obj,key)=>key in obj?obj[key]:(...args)=>calls.push([key,...args])});
  for(const [event,t] of [['crumbs_purchase',.32],['crumbs_purchase',.64],['feed_birds',.30],['umbrella_dislodged',.13]]){
    const frame=sample(event,t);
    assert.equal(drawGardenHero(ctx,frame),true);
    drawGardenActingProps(ctx,frame);
  }
  assert.ok(calls.filter(([method])=>method==='fill').length>16);
  clipGardenSellerBag(ctx,143,172,18,28.5);
  assert.deepEqual(calls.at(-1),['clip','evenodd']);
  assert.equal(drawGardenHero(ctx,null),false);
  assert.equal(sampleGardenActing(null),null);
  assert.equal(sampleGardenActing({type:'wind_reversal',elapsed:0,duration:1}),null);
});
