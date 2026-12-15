import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveGlasses,restore,atTower} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {stairChoices} from '../reservoir-stairs.js';
import {roadrunnerView} from '../roadrunner-story.js';

const shore='south_reservoir',rim='edge_reservoir',pool='reservoir';
async function act(g,cmd,re,to=g.state.room,cost=1){
  const turn=g.state.turns,clock=desertClockView(g.state).seconds;
  const inventory=g.state.inventoryList().map(o=>o.id),score=g.state.score,lines=[];
  g.ui.text=t=>lines.push(t);
  await g.processInput(cmd);
  const s=g.state;
  assert.equal(s.room,to,cmd);assert.equal(s.turns-turn,cost,cmd);
  assert.equal(desertClockView(s).seconds-clock,cost*15,cmd);
  assert.equal(s.score,score);assert.equal(roadrunnerView(s).birdRoom,shore);
  assert.deepEqual(s.inventoryList().map(o=>o.id),inventory);
  assert.match(lines.join(' '),re,cmd);
}
const climb=/climb the stairway/,down=/descend the stairway/;

test('南岸与池沿共用台阶，读档后按所在一端上下行，不走反方向',async()=>{
  let g=await retrieveGlasses();
  for(const [up,back] of [['n','s'],['u','d'],['use stairs','use stairs'],['ascend stairs','go down stairs'],
    ['climb up stairway','descend stairs'],['走上台阶','走下台阶'],['使用石阶','climb down the stairs']]){
    await act(g,up,climb,rim);g=await restore(g.serialize());
    await act(g,back,down,shore);
  }
  await act(g,'look up',/leads up/);
  await act(g,'descend stairs',/already at the bottom/);
  await act(g,'go down',/go that way/,shore,0);
  await act(g,'u',climb,rim);
  await act(g,'climb stairs',/already at the top/);
  await act(g,'go up',/go that way/,rim,0);
  await act(g,'out',/already outside/,rim,0);
  await act(g,'look down',/murky water/);
  await act(g,'look up',/anything unusual/);
  for(const dir of ['ne','e','se','sw','w','nw'])await act(g,dir,/tumble over the edge/,rim,0);
});
test('从池壁细看台阶，听、摸、看与举镜有各自反馈，来回不会重复对焦',async()=>{
  const g=await retrieveGlasses();
  for(const room of [shore,rim,shore]){
    const up=room===shore,s=g.state;
    const [inspect]=stairChoices(s,'look in reservoir');
    await act(g,inspect.command,up?/leads up/:/leads down/);
    const [listen,travel]=stairChoices(s,inspect.command);
    await act(g,listen.command,/stairway is silent/);
    await act(g,'触摸台阶',/Fiddling/);
    await act(g,'look in stairs',/inside a stairway/);
    await act(g,'enter stairs',/impossible/);
    await act(g,'examine staircase',/vocabulary/,room,0);
    await act(g,'examine steps',/any steps/,room,0);
    await act(g,'look at steps through binoculars',/any steps/,room,0);
    await act(g,'用望远镜看台阶',s.cnt('binoculars_shore_target')===13?/^It appears/:/focus the binoculars on the stairway/);
    await act(g,'look at ground through binoculars',/focus that closely/);
    assert.equal(s.cnt('binoculars_shore_target'),13);
    await act(g,travel.command,up?climb:down,up?rim:shore);
  }
  await act(g,'n',/SPLASH/,pool);
  assert.deepEqual(stairChoices(g.state,'examine reservoir'),[]);
});
test('两端八方向视野不改变脚下位置，首次入池之前没有望远镜',async()=>{
  const g=await atTower();
  for(const cmd of ['run se','run se','run e','s','se'])await g.processInput(cmd);
  for(const [room,sights] of [[shore,{north:'stairway',northeast:'windmill',northwest:'ranch house'}],
    [rim,{north:'reservoir',south:'stairway',west:'ranch house'}]]){
    if(room===rim)await act(g,'go up',climb,room);
    await act(g,'look at stairs through binoculars',/any binoculars/,room,0);
    for(const dir of ['north','northeast','east','southeast','south','southwest','west','northwest']){
      await act(g,'look '+dir,new RegExp((sights[dir]||'desert')+' that way'));
      await act(g,'look in '+dir,/inside a direction/);
    }
  }
});
