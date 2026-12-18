import assert from 'node:assert/strict';
import {shackPassages} from './browser-islet-route.mjs';
import {journeyActions} from './browser-tower-journey.mjs';

const base='base_of_tower',landing='tower_landing';
export async function playLandingView(context){
  const {entry,load,checkpoint,shot,perform,tick,prop}=context;
  const {check}=journeyActions(context);
  const from=await load(entry);
  if(from.room!==landing){
    assert.equal(from.turns,169);
    await returnWithGlasses(context);
  }
  await check(landing,265,30);
  const data=await checkpoint('landing-with-glass');
  assert.equal(data.counters.tower_exposure,3);
  assert.equal(data.itemLoc.binoculars,'inventory');
  await shot('landing-with-glass');
  for(const target of ['light','cables','below'])await watchFromLanding(context,target);
  await tick(560);
  const {s}=await perform('d',()=>prop(landing+':passage:d'),{to:base,delta:1});
  assert.equal(s.mode,'exploring');assert.equal(s.towerHeadlightsDrawn,false);
  await check(base,266,30);
  const returned=await checkpoint('direct-return');
  assert.equal(returned.itemLoc.binoculars,'inventory');await shot('direct-return');
}

async function returnWithGlasses(context){
  const {checkpoint,perform,tick,prop,clockShortcut}=context;
  const {check,travel,retrieveGlasses}=journeyActions(context);
  await perform('wait',()=>clockShortcut(true),{to:'shack',delta:1});
  for(const {dir,to,from} of shackPassages){
    await tick(560);await perform(dir,()=>prop(from+':passage:'+dir),{to,delta:1});
  }
  await check(base,173,29);
  assert.equal((await checkpoint('after-late-descent')).counters.tower_exposure,2);
  await travel('se',[411,258],'shallow_crater',183,29);
  await travel('se',[389,256],'nw_ranch',193,29);
  await retrieveGlasses();
  await travel('nw',null,'front_yard',222,30);
  await travel('n',null,'ne_ranch',223,30);
  await travel('w',[57,88],'nw_ranch',233,30);
  await travel('nw',[43,46],'shallow_crater',243,30);
  await travel('w',[55,154],'south_of_tower',253,30,'south-return');
  await travel('n',[241,151],base,263,30);
  await tick(560);
  await perform('u',()=>prop(base+':passage:u'),{to:landing,delta:2});
}

const views={
  light:['searchlight',[173,85],/探照灯.*刺眼/],
  cables:['ropes',[97,93],/绳索和缆线.*近/],
  below:['ground',[263,123],/这么近.*对焦/],
};

async function watchFromLanding({page,touch,point,until,state,shot,records,perform,menu,click,press,tick,finishEnding},target){
  const before=await state(),[noun,hit,caption]=views[target];
  assert.equal(before.room,landing);assert.equal(before.turns,265);
  if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
  else await page.keyboard.press('i');
  await press(page.getByRole('button',{name:'望远镜',exact:true}));
  const command='look at '+noun+' through binoculars';
  const obj=(await state()).objects.find(o=>o.id==='landing:'+target);
  assert.equal(obj.actions[0].command,command);
  const {s,lines}=await perform(command,async()=>{
    if(touch)await point(...hit);
    else{
      await point(obj.x,obj.y);
      const near=await until(v=>!v.navigation.path.length,'走到'+obj.label);
      assert.equal(near.nearby,obj.label);
      await page.keyboard.press('f');
    }
    const first=await until(v=>v.mode==='dialogue'&&v.lastCommand===command,'观察'+target);
    assert.match(first.dialogue.text,caption);assert.equal(first.towerHeadlightsDrawn,false);
    if(target!=='below')await until(v=>v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>.95,'举镜观察');
    await shot(target+'-first');
    records.push({target,feedback:first.dialogue.text,turn:first.turns});
    await click('#next');
    const lights=await until(v=>v.towerHeadlightsDrawn,'车灯');
    assert.match(lights.dialogue.text,/车灯/);
    assert.notEqual(lights.narrative.currentEvent,'ranch_focus','车灯页仍显示望远镜');
    assert.equal(await page.locator('#skip-event').isVisible(),false);
    await tick(800);await shot(target+'-headlights');
  },{to:landing,delta:0});
  assert.equal(s.mode,'ending');assert.equal(s.score,30);assert.match(lines.join(''),/车灯/);
  assert.ok(s.flags.includes('tower_lights_terminal_river'));
  await finishEnding(s,before,target);
  const back=await state();
  assert.equal(back.towerHeadlightsDrawn,false);assert.deepEqual(back.inventory,before.inventory);
  assert.equal(back.turns,265);assert.equal(back.room,landing);
}
