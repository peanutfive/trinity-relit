import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {createPrologueSession} from '../engine-adapter.js';
import {gardenHerbChoices,parseGardenHerbs} from '../garden-herbs.js';

async function garden(){
  const e=createPrologueSession(),lines=[];e.ui.text=t=>lines.push(t);
  await e.transitionChapter({to:'wabe',roomCandidates:['herb_garden']});
  e.state.setFlag('cottage_back_open');
  const run=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  return {e,run};
}

test('现场三处气味各异，仅观察相应物件后出现嗅闻；观察、闻与翻看草行均不揭出蒜',async()=>{
  const {e,run}=await garden();const s=e.state,start=s.turns,score=s.score,clove=s.itemAt('garlic');
  for(const [noun,term,smell] of [
    ['herbs',/parallel rows/,/distinctly rancid/],
    ['thyme',/before the toadstool ruined it/,/vaguely aromatic/],
    ['refuse',/dry heap of discarded stalks/,/just like a pile of refuse/],
  ]){
    const observe='examine '+noun;
    assert.match(await run(observe),term);
    const choices=gardenHerbChoices(s,observe);
    assert.deepEqual(choices,[{id:'garden-smell',label:'闻一闻',command:'smell '+noun}]);
    assert.match(await run(choices[0].command),smell);
    assert.deepEqual(gardenHerbChoices(s,choices[0].command),[]);
  }
  assert.match(await run('look inside the herbs'),/parallel rows/);
  assert.match(await run('look under herbs'),/nice and symmetrical/);
  assert.match(await run('闻一闻百里香'),/vaguely aromatic/);
  assert.match(await run('smell air'),/distinctly rancid/);
  assert.match(await run('take thyme'),/much thyme left/);
  assert.match(await run('smell garlic'),/smell any garlic/);
  assert.equal(s.hasFlag('garden_refuse_searched'),false);assert.equal(s.itemAt('garlic'),clove);
  assert.equal(s.turns,start+11);assert.equal(s.score,score);
  assert.equal(gardenHerbChoices(s,'take herbs')[0].command,'smell herbs');
  assert.equal(gardenHerbChoices(s,'take thyme')[0].command,'smell thyme');
  assert.equal(gardenHerbChoices(s,'search refuse')[0].command,'smell refuse');
});

test('真正翻堆后可取蒜并按原版得分；拿走它、存取档再闻，空气与百里香仍有各自的气味',async()=>{
  const {e,run}=await garden();
  const score=e.state.score;assert.match(await run('search refuse'),/rotten clove/);
  assert.equal(gardenHerbChoices(e.state,'search refuse')[0].command,'smell refuse');
  assert.match(await run('take garlic'),/off the pile/);
  assert.equal(e.state.score,score+1);await e.deserialize(e.serialize());
  for(const [cmd,line] of [['smell',/distinctly rancid/],['smell herbs',/distinctly rancid/],
    ['smell refuse',/pile of refuse/],['smell patch of thyme',/vaguely aromatic/]])
    assert.match(await run(cmd),line);
  assert.equal(e.state.score,score+1);assert.ok(e.state.carrying('garlic'));
});

test('小屋中闻空气、闻整座园子及指明不可见的草株有不同回合；其他章节物品不匹配',async()=>{
  const {e,run}=await garden();await run('w');const s=e.state,start=s.turns;
  assert.equal(s.room,'cottage');
  for(const [cmd,res] of [['smell herbs',/smell any herbs/],['sniff thyme',/smell any thyme/],
    ['smell stalks',/smell any stalks/],['search herbs',/see any herbs/],['smell air',/see the sky/]])
    assert.match(await run(cmd),res);
  assert.equal(s.turns,start);assert.deepEqual(gardenHerbChoices(s,'examine herbs'),[]);
  assert.match(await run('smell'),/hot, greasy/);
  await run('close back door');assert.match(await run('smell garden'),/distinctly rancid/);
  assert.equal(s.turns,start+3);
  const old=new GameState();old.room='cottage';old.take('thyme');
  assert.equal(parseGardenHerbs(old,'examine thyme'),null);
  old.room='bluff';assert.equal(parseGardenHerbs(old,'smell air'),null);
  old.room='herb_garden';assert.deepEqual(gardenHerbChoices(old,'take thyme'),[]);
});
