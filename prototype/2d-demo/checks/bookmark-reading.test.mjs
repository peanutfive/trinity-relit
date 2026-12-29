import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {positionWaterTarget} from '../ranch-actions.js';
import {withinReach} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {printedLegend,bookmarkDetail,bookmarkChoices,versePages} from '../bookmark-story.js';

async function enter(){
  const g=createPrologueSession();
  await g.transitionChapter({to:'islet',roomCandidates:['islet']});
  g.state.setFlag('river_ferry_crossed');setShadowSymbol(g.state,7);
  await g.processInput('enter door');
  assert.equal(g.state.room,'shack');
  return g;
}
async function replay(data){
  const g=createPrologueSession();
  await g.deserialize(structuredClone(data));return g;
}
async function step(g,cmd,cost=1,score=0){
  const a=g.state.turns,points=g.state.score,clock=desertClockView(g.state).seconds;
  const lines=[];g.ui.system=g.ui.text=t=>lines.push(t);
  await g.processInput(cmd);
  assert.equal(g.state.turns,a+cost,cmd);
  assert.equal(desertClockView(g.state).seconds,clock+cost*15,cmd);
  assert.equal(g.state.score,points+score,cmd);
  return lines.join('\n');
}
test('入塔时确定图例，初读诗不推时，首次读图得分，等车空档下两段梯子',async()=>{
  const g=await enter(),s=g.state;
  const legend=printedLegend(s);
  assert.ok(legend);
  for(const x of [326,385]){
    const player={x,y:156};
    const book=positionWaterTarget(getHotspots(s).find(o=>o.itemId==='paperback'),player);
    assert.ok(withinReach(player,book)&&withinReach(player,book.alternate));
    assert.equal(resolveInteraction(s,book),'examine book');
    assert.equal(resolveInteraction(s,book.alternate),'take book');
  }
  await step(g,'take book');await step(g,'open book');
  assert.equal(bookmarkDetail(s,'examine slip').canSeeBack,false);
  assert.equal(resolveInteraction(s,getHotspots(s).find(o=>o.itemId==='slip').alternate),'take slip');
  assert.equal(bookmarkDetail(s,'examine diagram'),null);
  await step(g,'take slip',1,1);await step(g,'read bookmark');
  assert.equal(bookmarkDetail(s,'read bookmark').legend,'');
  const verse=await step(g,'read poem',0);
  const full=versePages(verse.split(/\n+/).filter(Boolean),1400);
  assert.ok(full.some(p=>p.includes('1945')&&p.split('\n').length===5));
  assert.ok(full.some(p=>p.includes('一九四五年')&&p.split('\n').length===5));
  const read=await replay(g.serialize());
  assert.equal(printedLegend(read.state),legend);
  assert.ok((await step(g,'examine diagram',1,3)).includes(legend));
  assert.equal(bookmarkDetail(s,'examine diagram').legend,legend);
  assert.equal(desertClockView(s).seconds,18000);
  for(const cmd of ['w','d','d'])await step(g,cmd);
  assert.equal(s.room,'base_of_tower');
  assert.equal(desertClockView(s).seconds,18045);
  const r=await replay(g.serialize());
  assert.ok((await step(r,'read diagram')).includes(legend));
  assert.doesNotMatch(await step(r,'读诗句'),/一九四五年/);
  assert.ok((await step(read,'查看图样',1,3)).includes(legend));
});
test('取前只可读诗，口袋中不可看，放回地上或夹回书中仍认得反面，隔室不可看',async()=>{
  const g=await enter();
  assert.match(await step(g,'examine diagram',0),/没见过/);
  assert.match(await step(g,'examine poem',0),/一九四五年/);
  await step(g,'open book');
  assert.ok(!bookmarkChoices(g.state,'examine slip').some(a=>a.command==='examine diagram'));
  await step(g,'take bookmark',1,1);
  await step(g,'turn bookmark over');
  await step(g,'put bookmark in pocket');
  for(const cmd of ['read poem','read diagram'])assert.match(await step(g,cmd),/口袋/);
  assert.equal(bookmarkDetail(g.state,'read bookmark'),null);
  await step(g,'take bookmark');
  const r=await replay(g.serialize());
  await step(g,'drop bookmark');
  await step(g,'read diagram',1,3);
  await step(r,'put bookmark in book');await step(r,'close book');
  await step(r,'read diagram',1,3);
  await step(r,'w');
  assert.match(await step(r,'read diagram',0),/看不到/);
  assert.match(await step(r,'read poetry',0),/看不到/);
});
test('四个标记逐项对应；旧入门档在初看前多次读档，图例也不会变化',async()=>{
  const g=await enter();
  const examples=new Set();
  for(let i=1;i<=24;i++){
    const legend=printedLegend({cnt:()=>i});
    assert.deepEqual(legend.split(' ').map(x=>x.split('=')[1]).sort(),['DET','GND','INF','POS']);
    examples.add(legend);
  }
  assert.equal(examples.size,24);
  const data=g.serialize();
  delete data.state.counters.bookmark_printing;
  const result=new Set();
  for(let i=0;i<4;i++){
    const r=await replay(data);
    await step(r,'open book');await step(r,'take bookmark',1,1);
    await step(r,'examine diagram',1,3);
    result.add(printedLegend(r.state));
  }
  assert.equal(result.size,1);
  assert.ok(examples.has([...result][0]));
});
