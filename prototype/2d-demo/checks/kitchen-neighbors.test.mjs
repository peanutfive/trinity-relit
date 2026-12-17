import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {birdChoices} from '../ranch-bird-offer.js';
import {rememberCompanionDrops,settleAfterExchange,clearBirdSightline} from '../roadrunner-layout.js';
import {rubyExchange} from '../roadrunner-exchange.js';
import {SCENES} from '../scene-manifest.js';
import {ranchDoorDetailNoun,ranchDoorObservationChoices,drawRanchDoorDetail} from '../ranch-door-inspection.js';

async function fromKitchen(){
  const g=await atTower();
  g.state.take('bandage');
  for(const cmd of ['take ruby','run se','run se','run e','s','se','nw','w','open left door','sw','w'])
    await g.processInput(cmd);
  assert.equal(g.state.room,'kitchen');
  return g;
}
async function play(g,input,cost=1,to=g.state.room){
  const s=g.state,t=s.turns,clock=desertClockView(s).seconds,score=s.score,lines=[];
  g.ui.text=v=>lines.push(v);
  await g.processInput(input);
  assert.equal(s.room,to,input);assert.equal(s.score,score,input);
  assert.equal(s.turns,t+cost,input);
  assert.equal(desertClockView(s).seconds,clock+cost*15,input);
  return lines.join(' ');
}
const pack=s=>({...s.serialize(),visual:{player:{x:181,y:146,face:'right'},hotspots:getHotspots(s),effects:true}});
const cloth=objects=>objects.find(o=>o.itemId==='bandage');
const bird=objects=>objects.find(o=>o.id==='companion:roadrunner');

test('从门口靠近观察走鹃时，它会从帽子后侧移，沿途避开地面物，读档不再移动',async()=>{
  const g=await fromKitchen();
  await play(g,'n',1,'nw_room');
  const s=g.state,scene=SCENES.nw_room;
  const player={x:260,y:231};
  s.setCnt('runner_foot_x_nw_room',260);s.setCnt('runner_foot_y_nw_room',214);
  const objects=getHotspots(s);
  objects.push({itemId:'bandage',x:282,y:225});
  const motion=clearBirdSightline(s,scene,player,objects);
  assert.deepEqual(motion.path,[[260,214],[238,225]]);
  const h=await restore(g.serialize()),spots=getHotspots(h.state);
  assert.deepEqual(bird(spots).drawAt,[238,225]);
  assert.equal(clearBirdSightline(h.state,scene,player,spots),null);
});

test('西北房从厨房北上，示意、吩咐与开口索回同一卷地上绷带，计时及走鹃脚程分开',async()=>{
  const g=await fromKitchen();
  await play(g,'n',1,'nw_room');
  const scene=SCENES.nw_room;
  await play(g,'drop bandage');
  const s=g.state,commands=birdChoices(s,'examine roadrunner').map(c=>c.command);
  assert.ok(commands.includes('point at bandage')&&commands.includes('roadrunner, take bandage'));
  for(const input of ['point at bandage','point to bandage','指向绷带','roadrunner, take bandage','tell roadrunner to take bandage','走鹃，叼取绷带','ask roadrunner for bandage']){
    const f=await restore(g.serialize()),st=f.state;
    const before=pack(st);
    const point=/^(point|指)/.test(input),order=!point&&!input.startsWith('ask');
    assert.match(await play(f,input,point?1:0),order?/nods brightly.*deposits/:/picks up.*drops/);
    assert.equal(st.cnt('runner_fetch_count'),s.cnt('runner_fetch_count')+1);
    rememberCompanionDrops(before,st,scene);
    settleAfterExchange(before,st,scene,before.visual.player,getHotspots(st));
    const after=pack(st),motion=rubyExchange(before,after,input);
    assert.equal(motion?.mode,'fetch',input);
    assert.equal(motion.verb,point?'point':order?'order':'ask');
    assert.ok(motion.duration>motion.contact);
    assert.equal(rubyExchange(before,{...after,visual:{...after.visual,effects:false}},input),null);
    const item=cloth(after.visual.hotspots),runner=bird(after.visual.hotspots);
    assert.equal(item.x,motion.ground.x);
    assert.equal(item.y,motion.ground.y);
    assert.ok(Math.hypot(item.x-runner.x,item.y-runner.y)>=18);
    const h=await restore(f.serialize());
    assert.deepEqual(cloth(getHotspots(h.state)),item);
    assert.match(await play(h,keyboardInteraction(h.state,item).command),/pick up the bandage/);
    assert.ok(h.state.carrying('bandage'));
    await play(h,'s',1,'kitchen');
  }
});

test('西北房手上与鸟喙里的绷带不能被当成地面绷带重复叼取',async()=>{
  const g=await fromKitchen();
  await play(g,'n',1,'nw_room');
  await play(g,'show bandage to roadrunner');
  assert.match(await play(g,'roadrunner, take bandage',0),/couldn't reach/);
  await play(g,'give bandage to roadrunner');
  assert.match(await play(g,'roadrunner, take bandage',0),/already has/);
  assert.match(await play(g,'point at bandage'),/drops the bandage/);
  assert.ok(g.state.inRoom('bandage'));
  assert.match(await play(g,'show bandage to roadrunner',0),/not holding/);
});

test('东南房门后视野与门底按真实门扇取景，开合不改变房间，门外再走西南回同一位置',async()=>{
  const g=await fromKitchen();
  await play(g,'e',1,'se_room');
  const s=g.state,flag='front_deck_left_door_open';
  await play(g,'close front door');
  const crops=[];
  const ctx=new Proxy({drawImage(img,...args){crops.push(args.slice(0,4));}},{get:(o,k)=>o[k]??(()=>{})});
  for(const open of [false,true]){
    if(open)await play(g,'open front door');
    const choices=ranchDoorObservationChoices(s,'look through front door');
    assert.deepEqual(choices.map(o=>o.id),['front-behind','front-under']);
    for(const {id,command} of choices){
      assert.equal(ranchDoorDetailNoun(s,command),'front door');
      const behind=id==='front-behind';
      assert.match(await play(g,command),behind?(open?/Little can be seen/:/front door is closed/):/under the front door/);
      assert.equal(s.hasFlag(flag),open);
      assert.ok(drawRanchDoorDetail(ctx,()=>({naturalWidth:480,naturalHeight:288}),s,'front door',true,!behind,404,behind));
      if(open)assert.deepEqual(crops.at(-1),crops.at(-2));
    }
    assert.match(await play(g,'看门后'),open?/Little can be seen/:/front door is closed/);
    if(!open)await play(g,'e',0);
  }
  assert.equal(new Set(crops.map(a=>a.join(','))).size,4);
  await play(g,'e',1,'front_deck');
  const saved=await restore(g.serialize());
  await play(saved,'sw',1,'se_room');
  assert.ok(saved.state.hasFlag(flag));
});
