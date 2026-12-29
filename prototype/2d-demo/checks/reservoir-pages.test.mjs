import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {bookmarkDetail,bookmarkChoices} from '../bookmark-story.js';
import {desertClockView} from '../desert-clock.js';

const pool='reservoir',floor='underwater',book='paperback',card='slip';
const loose=['open book','take bookmark'];
async function dive(pack=[],lit=true){
  const g=createPrologueSession(),s=g.state;
  await g.transitionChapter({to:'islet',roomCandidates:['islet']});
  s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);
  s.take('spade');s.take('bandage');s.wear('watch');s.wear('shroud');
  if(lit)s.take('splinter');
  await g.processInput('enter door');
  const start=s.turns;
  for(const cmd of ['take book',...pack])await g.processInput(cmd);
  for(let i=s.turns-start;i<5;i++)await g.processInput('look');
  for(const cmd of ['w','d','d','run se','run se','jump over wall','s','s','e','n','e','se','run ne','u','take binoculars','d'])
    await g.processInput(cmd);
  assert.equal(s.room,floor);assert.equal(s.cnt('reservoir_breath'),3);
  assert.equal(desertClockView(s).seconds,18630);
  return g;
}
async function act(g,cmd,{to=floor,ticks=1,score=0}={}){
  const s=g.state,t=s.turns,points=s.score,at=desertClockView(s).seconds,lines=[];
  g.ui.system=g.ui.text=text=>lines.push(text);
  await g.processInput(cmd);
  assert.equal(s.room,to,cmd);assert.equal(s.turns-t,ticks,cmd);
  assert.equal(desertClockView(s).seconds-at,15*ticks,cmd);
  assert.equal(s.score-points,score,cmd);
  return lines.join(' ');
}

test('亮处的书和卡各有落点，单捡不弹观察动作，第三拍先抓住镜再浮出',async()=>{
  const g=await dive(loose),s=g.state;
  for(const [id,cmd] of [[book,'take book'],[card,'take slip']]){
    const objects=getHotspots(s),spot=objects.find(o=>o.itemId===id);
    assert.equal(pointerTarget(objects,{x:spot.x,y:spot.y-3}),spot);
    assert.equal(keyboardInteraction(s,spot).command,cmd);
    assert.equal(keyboardInteraction(s,spot.alternate).command,'take all');
    await act(g,cmd);
    assert.ok(s.carrying(id));
  }
  const h=await restore(g.serialize());
  assert.match(await act(h,'take binoculars',{to:pool,score:1}),/claw your way/);
  for(const id of [book,card,'binoculars'])assert.ok(h.state.carrying(id));
});

test('闭书整捞保留夹页，开书整捞分开，先单取开书则只捞余物',async()=>{
  const closed=await dive();
  const lines=await act(closed,'take all',{score:1});
  assert.match(lines,/The book: Taken.*binoculars:/);
  assert.doesNotMatch(lines,/cardboard/);assert.equal(closed.state.itemAt(card),book);
  const open=await dive([...loose,'put bookmark in book']),copy=await restore(open.serialize());
  assert.match(await act(open,'打捞散物',{score:1}),/The book: Taken.*cardboard: Taken.*binoculars:/);
  assert.ok(open.state.carrying(card));
  await act(copy,'take book');
  await act(copy,'take all',{score:1});
  assert.equal(copy.state.itemAt(card),book);
});

test('开书落卡只按当时深度落位，主动丢书签才沉，第一次捞到的夹页只加一次',async()=>{
  const g=await dive(),h=await restore(g.serialize());
  assert.match(await act(g,'take bookmark'),/closed/);
  for(const cmd of ['put bookmark in pocket','put bookmark in book','put book in pocket'])
    assert.match(await act(g,cmd,{ticks:0}),/not holding/);
  assert.equal(g.state.cnt('reservoir_breath'),2);
  await act(g,'open book');
  assert.equal(g.state.itemAt(card),floor);
  const r=await restore(g.serialize());
  assert.match(await act(r,'take all',{to:pool,score:2}),/cardboard: Taken.*book: Taken.*binoculars:/);
  await act(r,'drop slip',{to:pool});await act(r,'drop book',{to:pool});
  await act(r,'d');assert.match(await act(r,'take all'),/book: Taken.*cardboard: Taken/);
  await act(h,'take all',{score:1});await act(h,'u',{to:pool});
  await act(h,'open book',{to:pool});assert.equal(h.state.itemAt(card),pool);
  await act(h,'take bookmark',{to:pool,score:1});
});

test('木片照亮池底时可读诗和图，暗处不会泄露图例或消耗初读，盲捞三次反而会浮起',async()=>{
  const g=await dive(loose);
  assert.match(await act(g,'read poem',{ticks:0}),/Los Alamos/);
  assert.match(await act(g,'examine diagram',{score:3}),/RD=/);
  const h=await dive(loose,false);
  for(const cmd of ['read poem','read bookmark','turn bookmark over','examine diagram','open book','take slip']){
    assert.match(await act(h,cmd,{ticks:0}),/dark and murky/);
    assert.equal(bookmarkDetail(h.state,cmd),null);assert.deepEqual(bookmarkChoices(h.state,cmd),[]);
  }
  assert.ok(!h.state.hasFlag('bookmark_poem_read')&&!h.state.hasFlag('bookmark_diagram_read'));
  assert.match(await act(h,'take all'),/dark and murky/);
  assert.match(await act(h,'打捞散物'),/hold your breath/);
  assert.match(await act(h,'take all',{to:pool}),/claw your way/);
  for(const id of [book,card,'binoculars'])assert.equal(h.state.itemAt(id),floor);
});

test('口袋里的书签不沉，暗处可摸出和翻面，仍看不清图样',async()=>{
  const h=await dive([...loose,'put slip in pocket'],false);
  assert.ok(h.state.inPocket(card));
  await act(h,'take bookmark');assert.ok(h.state.carrying(card));
  assert.match(await act(h,'read bookmark',{ticks:0}),/dark and murky/);
  assert.match(await act(h,'turn bookmark over'),/hold your breath/);
  assert.match(await act(h,'examine diagram',{ticks:0}),/dark and murky/);
  assert.match(await act(h,'put slip in pocket',{to:pool}),/claw your way/);
  assert.ok(h.state.inPocket(card));
});
