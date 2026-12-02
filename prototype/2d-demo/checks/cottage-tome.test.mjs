import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {tomeView} from '../cottage-tome.js';

function session() {
  const output=[];
  const ui={text:x=>output.push(x),system:x=>output.push(x),location(){},inventory(){},userInput(){}};
  const e=createPrologueSession({ui});
  async function step(cmd,expected,cost=1) {
    const start=output.length, t=e.state.turns;
    await e.processInput(cmd);
    assert.equal(e.state.turns-t,cost,cmd);
    const text=output.slice(start).join('\n');
    if(expected)assert.match(text,expected,cmd);
    return text;
  }
  return {e,step};
}
async function fromGarden(){
  const g=session(),s=g.e.state;
  await g.e.transitionChapter({to:'wabe',roomCandidates:['herb_garden']});
  s.setFlag('cottage_back_open');s.setFlag('cottage_magpie_escaped');s.setFlag('cage_has_lemming');
  s.placeItem('cage','inventory');s.placeItem('lemming','cage');
  await g.step('w'); assert.equal(s.room,'cottage');
  return g;
}
const arrows=text=>text.split('\n').filter(line=>line.startsWith('>'));

test('基座承重、摊开的书不能合上或带走；翻页不提前消耗首次阅读',async()=>{
  const {e,step}=await fromGarden(),s=e.state,score=s.score,items={...s.itemLoc};
  await step('examine tome',/vellum leaves/);
  await step('examine pedestal',/sags under the weight/);
  await step('open tome',/already open/);await step('close book',/Cleveland telephone/);
  await step('move pedestal',/pedestal can't be budged/);
  await step('take tome',/muscular librarians/);
  await step('翻页',/flip aimlessly/);
  assert.deepEqual(tomeView(s),{read:false,reads:0});
  const first=await step('read book',/happens upon a Book of Hours/);
  assert.deepEqual(arrows(first),['>TAKE TOME','>翻页','>READ BOOK']);
  assert.deepEqual(tomeView(s.serialize()),{read:true,reads:1});
  assert.equal(s.score,score);assert.deepEqual(s.itemLoc,items);
});
test('箭头只列真实发出的三条输入，包含当前阅读、免费信息、解析失败和来向',async()=>{
  const {e,step}=await fromGarden();
  await step('examine pedestal');
  assert.deepEqual(arrows(await step('read tome')),['>W','>EXAMINE PEDESTAL','>READ TOME']);
  await step('turn page'); assert.deepEqual(arrows(await step('read page',/puzzles over the Book of Hours/)),['>READ TOME','>TURN PAGE','>READ PAGE']);
  await step('score',undefined,0);await step('inventory',undefined,0);
  assert.deepEqual(arrows(await step('阅读大书')),['>SCORE','>INVENTORY','>阅读大书']);
  await step('nonesuch',undefined,0);await step('look');
  assert.deepEqual(arrows(await step('look in book')),['>NONESUCH','>LOOK','>LOOK IN BOOK']);
  await step('e');await step('w');
  assert.deepEqual(arrows(await step('search book')),['>E','>W','>SEARCH BOOK']);
  assert.equal(e.state.hasFlag('cage_has_lemming'),true);
});
test('恢复手动保存与自动保存的既有输入，不把存档和查询伪造成玩家的输入',async()=>{
  const {e,step}=await fromGarden();
  await step('examine pedestal');
  const packet=e.serialize();assert.deepEqual(packet.tomeInputs,['w','examine pedestal']);
  for(let i=0;i<4;i++) {e.serialize();tomeView(e.state);}
  const restored=session();await restored.e.deserialize(packet);
  assert.deepEqual(arrows(await restored.step('read tome',/happens upon/)),['>W','>EXAMINE PEDESTAL','>READ TOME']);
  const repeat=session();await repeat.e.deserialize(restored.e.serialize());
  assert.deepEqual(arrows(await repeat.step('examine page',/puzzles over/)),['>EXAMINE PEDESTAL','>READ TOME','>EXAMINE PAGE']);
  const old=structuredClone(packet);delete old.tomeInputs;
  await repeat.e.deserialize(old);assert.deepEqual(arrows(await repeat.step('read tome',/happens upon/)),['>READ TOME']);
  assert.deepEqual(e.serialize().tomeInputs,packet.tomeInputs);
});
test('同处的随身平装本继续能从原有按钮打开，大书命令仅在小屋有效',async()=>{
  const {e,step}=await fromGarden();e.state.placeItem('paperback','inventory');e.state.placeItem('slip','paperback');
  await step('examine book',/cheap paperback/);
  await step('open book',/cardboard/);assert.equal(e.state.itemAt('slip'),'cottage');
  assert.deepEqual(tomeView(e.state),{read:false,reads:0});
  await step('examine tome',/vellum leaves/);await step('read tome',/happens upon/);
  await step('close paperback',/close the book/);
  await step('e');await e.processInput('read tome');
  assert.equal(tomeView(e.state).reads,1);
});

test('连续研读的页题在第三、第六、第九次变化，书页示例每六次循环',async()=>{
  const {e,step}=await fromGarden();
  const expected=[/happens upon/,/puzzles over/,/yet again/,/yet again/,/yet again/,/intently/,/intently/,/intently/,/great devotion/];
  const pages=[];
  for(const match of expected)pages.push(await step('read tome',match));
  assert.match(pages[6],/meets a Keeper of Birds/);
  assert.equal(tomeView(e.state).reads,9);
  e.recordTomeInput('inventory');
  const saves=e.serialize();saves.tomeInputs.push('outside copy');assert.equal(e.tomeInputs.at(-1),'inventory');
  assert.deepEqual(arrows(await step('read tome')),['>READ TOME','>INVENTORY','>READ TOME']);
});
