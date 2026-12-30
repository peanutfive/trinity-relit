import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {ferryView} from '../ferry-state.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {pointerTarget} from '../interaction-targets.js';

const payment='give silver coin to oarsman';
const tick=s=>s.cnt('vertex_shadow_tick');
const shade=s=>getHotspots(s).find(o=>o.id===s.room+':shadow');

async function bank({at=149,reflected=false,installed=true}={}){
  const lines=[];
  const game=createPrologueSession({ui:{
    text:t=>lines.push(t),system:t=>lines.push(t),location(){},inventory(){},userInput(){},
  }});
  async function input(cmd){
    lines.length=0;
    await game.processInput(cmd);
    return lines.join('\n');
  }
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(reflected)for(const dir of 's se w n u s d e nw n'.split(' '))await input(dir);
  await input(reflected?'w':'e');
  const s=game.state;
  assert.equal(s.room,'the_bend');
  // Prepare a fare and a known instant. Boarding, reaching the berth and
  // spending the fare below use public commands.
  if(installed)s.placeItem('gnomon','vertex_socket');else s.take('gnomon');
  s.toPocket('silver_coin');s.wear('shroud');
  s.setCnt('vertex_shadow_tick',at-1);
  const arrival=await input(at===149?'follow shadow':'s');
  assert.equal(s.room,'the_river');
  assert.equal(tick(s),at);
  assert.equal(ferryView(s).phase,0);
  return {game,input,s,arrival};
}

async function board(run){
  for(const cmd of ['wait','wait','enter dory'])await run.input(cmd);
  assert.ok(ferryView(run.game.state).onboard);
}

test('初抵河岸的影带在船期之间截断等候，换日后不再可见',async()=>{
  const {game,s,input,arrival}=await bank({installed:false});
  assert.match(arrival,/影子.{0,8}边缘[\s\S]*向南/);
  const first=s.turns,score=s.score,initial=game.serialize();
  for(const cmd of ['s','examine point','examine tip'])await input(cmd);
  assert.equal(s.turns,first);
  assert.match(await input('follow shadow'),/向南|southward/i);
  assert.equal(s.turns,first+1);
  assert.equal(s.room,'the_river');
  assert.equal(ferryView(s).onboard,false);
  await game.deserialize(structuredClone(initial));
  const r=game.state;
  for(const next of [150,151,152,153,154,155,159,161,162,163,164,165,166,167,0]){
    const reply=await input('wait');
    assert.equal(tick(r),next);
    if(next===154 || next===164)assert.match(reply,/船[\s\S]*影子.{0,12}向南/);
    if(next===0){
      assert.match(reply,/地平线/);
      assert.doesNotMatch(reply,/影子.{0,10}消失在南/);
    }
  }
  assert.equal(r.turns,first+20);
  assert.equal(shade(r),undefined);
  await input('examine shadow');
  assert.equal(r.turns,first+20);
  await input('follow shadow');
  assert.equal(r.turns,first+21);
  assert.equal(r.room,'the_river');
  assert.equal(r.score,score);
});

test('船中追影会催资，恢复同一刻仍须在下一拍付费，迟一步就被送回岸上',async()=>{
  for(const reflected of [false,true]){
    const run=await bank({reflected});
    await board(run);
    const {s,input,game}=run;
    assert.equal(tick(s),152);
    assert.ok(shade(s));
    const start=s.turns,score=s.score;
    await input('examine tip');
    assert.equal(s.turns,start);
    assert.match(await input('follow shadow'),/在船上[\s\S]*不耐烦/);
    assert.equal(ferryView(s).onboard,true);
    assert.equal(s.turns,start+1);
    const lastChance=game.serialize();
    assert.match(await input('examine shadow'),/向南[\s\S]*岸上/);
    assert.equal(ferryView(s).onboard,false);
    assert.equal(s.room,'the_river');
    assert.equal(s.turns,start+2);
    assert.ok(s.inPocket('silver_coin'));
    assert.ok(shade(s));
    await game.deserialize(structuredClone(lastChance));
    const r=game.state;
    assert.equal(ferryView(r).onboard,true);
    await input(payment);
    assert.equal(r.room,'sand_bar');
    assert.equal(r.turns,start+2);
    assert.equal(r.score,score);
    assert.equal(r.itemAt('silver_coin'),'destroyed');
    assert.equal(shade(r)?.id,'sand_bar:shadow');
    await input('follow shadow');
    assert.equal(r.room,'islet');
  }
});

test('付款入沙洲只报到达地的影，两岸共有的可见刻不会混用',async()=>{
  for(const [at,paidAt] of [[145,149],[146,150],[151,155],[152,156]]){
    const run=await bank({at});
    await board(run);
    const {s,input}=run;
    const receipt=await input(payment);
    assert.equal(tick(s),paidAt);
    assert.equal(s.room,'sand_bar');
    assert.doesNotMatch(receipt,/影子.{0,8}边缘.{0,8}移入/);
    if(paidAt===150)assert.match(receipt,/空船[\s\S]*影子.{0,10}向南/);
    const visible=paidAt<=155;
    assert.equal(Boolean(shade(s)),visible);
    await input('follow shadow');
    assert.equal(s.room,visible?'islet':'sand_bar');
  }
});

test('影带刚进入视野时先催船资；日晷锁住时船期照常，追静影不能换岸',async()=>{
  const moving=await bank({at:145});
  await board(moving);
  assert.equal(tick(moving.s),148);
  assert.equal(shade(moving.s),undefined);
  const wait=await moving.input('wait');
  assert.match(wait,/不耐烦[\s\S]*影子.{0,8}边缘[\s\S]*向南/);
  assert.ok(shade(moving.s));

  const fixed=await bank({at:168});
  const {s,input}=fixed;
  s.clearFlag('vertex_lever_up');
  assert.match(await input('examine shadow'),/静静|不动|motionless/i);
  await input('follow shadow');
  assert.ok(ferryView(s).docked);
  await input('enter dory');
  assert.match(await input('follow shadow'),/不动[\s\S]*不耐烦/);
  assert.ok(ferryView(s).onboard);
  await input(payment);
  assert.equal(tick(s),168);
  assert.equal(s.room,'sand_bar');
  assert.equal(shade(s),undefined);
});

test('河岸和船内均按当地刻度显示影带，影子、船身与船夫可以分别点中',async()=>{
  for(const reflected of [false,true]){
    const run=await bank({reflected});
    await run.input('wait');await run.input('wait');
    const {s,input}=run;
    for(const aboard of [false,true]){
      if(aboard)await input('enter dory');
      for(const phase of [148,149,155,156,168,0]){
        s.setCnt('vertex_shadow_tick',phase);
        const spots=getHotspots(s),band=shade(s);
        assert.equal(Boolean(band),phase>=149);
        if(band){
          const [x,y]=band.focusPoint??[band.x,band.y];
          assert.equal(pointerTarget(spots,{x,y},{padding:10})?.id,band.id);
          assert.equal(keyboardInteraction(s,band).command,'examine shadow');
        }
        for(const id of ['the_river:ferry','the_river:oarsman']){
          const poly=spots.find(o=>o.id===id).pointerShape.points;
          const center=poly.reduce((p,[x,y])=>({x:p.x+x/poly.length,y:p.y+y/poly.length}),{x:0,y:0});
          assert.equal(pointerTarget(spots,center,{padding:10})?.id,id);
        }
      }
      s.setCnt('vertex_shadow_tick',151);
    }
  }
});
