import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {garlicView} from '../cottage-cauldron.js';
import {SCENES} from '../scene-manifest.js';
import {makeVisualSave,restoreVisualSave} from '../save.js';

function session() {
  const lines = [];
  const engine = createPrologueSession({ui: {
    text: t => lines.push(t), system: t => lines.push(t), inventory(){}, location(){}, userInput(){},
  }});
  return {engine, async step(input, pattern, moves = 1, points = 0) {
    const {turns, score} = engine.state;
    lines.length = 0;
    await engine.processInput(input);
    assert.match(lines.join('\n'),pattern,input);
    assert.equal(engine.state.turns,turns+moves,input);
    assert.equal(engine.state.score,score+points,input);
  }};
}

async function atCottage() {
  const game = session();
  await game.engine.transitionChapter({to:'wabe',roomCandidates:['cottage']});
  return game;
}
async function reload(game) {
  const fresh = session();
  await fresh.engine.deserialize(game.engine.serialize());
  assert.deepEqual(fresh.engine.state.serialize(),game.engine.state.serialize());
  return fresh;
}

test('铁锅、液面和蒸汽各有原版观察，每次只过一回合',async()=>{
  const {engine,step} = await atCottage();
  const items = {...engine.state.itemLoc};
  await step('examine cauldron',/White coils.*depths\.\n\n白色蒸汽/);
  await step('look in cauldron',/filled to the brim with dark, boiling liquid\.\n\n黑沉沉/);
  await step('examine steam',/twist in unspeakable shapes.*\n\n蒸汽/);
  await step('往锅里看',/filled to the brim/);
  await step('look in liquid',/Little can be seen/);
  await step('smell pot',/makes your head spin/);
  await step('闻蒸汽',/smell hot and greasy/);
  assert.deepEqual(engine.state.itemLoc,items);
});

test('只看不揭示；翻出唯一蒜瓣，放回、保存、投入后均保持物位与两个独立得分',async()=>{
  let game = await atCottage();
  await game.step('open back door',/open the back door/);
  await game.step('e',/tall fence/i);
  await game.step('examine refuse',/discarded stalks and dirt/);
  assert.equal(garlicView(game.engine.state).location,'cottage_refuse');
  for(const cmd of ['take garlic','examine garlic','take garlic from pile'])
    await game.step(cmd,/can't see any garlic/,0);
  await game.step('look under pile',/except a rotten clove/);
  assert.deepEqual(garlicView(game.engine.state.serialize()),{location:'herb_garden',searched:true,onPile:true,held:false,offered:false});
  game = await reload(game);
  await game.step('examine pile',/On it you see a clove/);
  await game.step('搜索枯枝堆',/Further sifting/);
  await game.step('闻蒜瓣',/distinctly rancid odor/);
  await game.step('examine clove of garlic',/at least a year old/);
  await game.step('take garlic from pocket',/isn't in your pocket/);
  await game.step('take garlic from refuse',/off the pile of refuse/,1,1);
  assert.equal(garlicView(game.engine.state).onPile,false);
  await game.step('put garlic on pile',/on the pile of refuse/);
  await game.step('take garlic',/off the pile/);
  await game.step('w',/iron cauldron/);
  game = await reload(game);
  await game.step('put garlic on cauldron',/no good surface/);
  await game.step('把蒜瓣放在锅上',/no good surface/);
  await game.step('put garlic in pocket',/in your pocket/);
  await game.step('put garlic in cauldron',/take it out of your pocket first/);
  await game.step('take garlic from pocket',/out of your pocket/);
  await game.step('drop garlic',/Dropped/);
  game = await reload(game);
  await game.step('put garlic into cauldron',/not holding a clove of garlic/,0);
  await game.step('take garlic',/Taken/);
  await game.step('put garlic in cauldron',/disappears into the cauldron/,1,1);
  game = await reload(game);
  assert.equal(garlicView(game.engine.state).offered,true);
  await game.step('put garlic in cauldron',/not holding that/,0);
  await game.step('take garlic',/can't see any garlic/,0);
  await game.step('look in cauldron',/dark, boiling liquid/);
  await game.step('e',/tall fence/i);
  await game.step('search refuse',/Further sifting/);
  assert.equal(game.engine.state.itemAt('garlic'),'destroyed');
});

test('仅访问过园子的旧档保留搜索流程；已观察的旧蒜、已挪动或消失的旧蒜按实物继承',async()=>{
  const {engine} = await atCottage();
  await engine.processInput('open back door');
  await engine.processInput('e');
  const save = engine.serialize();
  save.state.flags = save.state.flags.filter(f => !f.startsWith('garden_garlic_'));
  const score = save.state.score;
  const [x,y] = SCENES.herb_garden.spawn;
  for(const [savedLocation, observed, expected, wasDropped] of [
    ['herb_garden',[],'cottage_refuse'],['herb_garden',['completion:item:garlic'],'herb_garden'],
    ['herb_garden',['completion:item:garlic'],'herb_garden',true],
    ['inventory',[],'inventory'],['pocket',[],'pocket'],['cottage',[],'cottage'],['cupboard',[],'cupboard'],['destroyed',[],'destroyed'],
  ]) {
    const game=session();
    save.tomeInputs=wasDropped ? ['inventory','inventory','drop garlic'] : ['e'];
    save.state.itemLoc.garlic=savedLocation;
    const packet=makeVisualSave(save,{room:'herb_garden',x,y,face:'up',knowledge:{observed,paper:{observed:[],identified:[]}}});
    await restoreVisualSave(game.engine,packet);
    assert.equal(game.engine.state.itemAt('garlic'),expected,savedLocation);
    assert.equal(game.engine.state.score,score);
    assert.equal(garlicView(game.engine.state).offered,false);
    if(expected==='cottage_refuse') await game.step('search refuse',/except a rotten clove/);
    else await game.step('search refuse',/Further sifting/);
    if(expected==='herb_garden') await game.step('take garlic',/Taken/,1,wasDropped?0:1);
    if(expected==='inventory') {
      await game.step('drop garlic',/Dropped/);
      await game.step('take garlic',/Taken/);
    }
    await reload(game);
  }
});

test('手上的蜂蜜可舔去或带进锅里，只有带蜜入锅得一分', async()=>{
  for (const taste of [false,true]) {
    const g=await atCottage();
    g.engine.state.take('honey');
    await g.step('put honey in cauldron',/sticks stubbornly/);
    const saved=await reload(g);
    if(taste)await saved.step('eat honey',/lick all the honey/);
    await saved.step('put hand in cauldron',taste?/boiling liquid\. Ouch!\n\n/:/got that honey off/,1,taste?0:1);
    assert.equal(saved.engine.state.has('honey'),false);
    const done=await reload(saved);
    await done.step('把手伸进锅里',/boiling liquid\. Ouch!\n\n/);
    assert.equal(done.engine.state.hasFlag('cottage_honey_offered'),!taste);
  }
});
