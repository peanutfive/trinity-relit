import assert from 'node:assert/strict';
import {roadSprint} from './browser-yard-route.mjs';
import {playReservoir} from './browser-ranch-trail.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

// A single journey from the cottage. The luminous splinter stayed behind
// at the fissure, and the lamp has only the charge the traveller saved.
export async function playSavedLight(ctx){
  const {state,act,mark,shot,touch,page,saved,original,help,click}=ctx;
  const sprint=roadSprint(ctx);
  assert.equal((await state()).desertClock.seconds,18045);
  assert.equal(original.counters.lantern_charge,touch?8:6);
  assert.ok(!original.flags.includes('lantern_on'));
  assert.equal(original.itemLoc.lemming,'cage');
  assert.notEqual(original.itemLoc.splinter,'inventory');
  await sprint('se',[438,275],'shallow_crater');
  await sprint('se',[422,275],'nw_ranch');
  await act('open iron gate',[230,132],'nw_ranch');
  await act('se',touch?[230,129]:'f','back_yard');
  await act('s',[236,253],'hallway');
  await act('s',[236,273],'sw_yard');
  await act('e',[465,92],'se_yard');
  await act('n',[181,16],'front_deck');
  await act('e',[370,146],'front_yard');
  await act('se',[476,279],'south_reservoir');
  await shot('shore');
  if(touch)await sprint('ne',[435,44],'under_windmill');
  else await act('run ne',async()=>{
    await page.keyboard.down('Shift');
    try{await ctx.point(466,4);}finally{await page.keyboard.up('Shift');}
  },'under_windmill',{cost:10});
  await help(/干燥/,'dry');
  await mark('at-ladder');
  assert.equal((await state()).desertClock.seconds,18615);
  assert.equal((await saved()).counters.lantern_charge,original.counters.lantern_charge);
  const packet=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const checkTime=(a,b,cost)=>{
    assert.equal(b.turns,a.turns+cost);
    assert.equal(b.desertClock.seconds,a.desertClock.seconds+15*cost);
  };
  const lamp=async()=>{
    await help(/灯|光/,'dark-below');
    await ctx.choose(/^灯笼/);
    await act('turn on lantern',()=>click('#held-item'),'under_windmill');
    assert.equal((await saved()).counters.lantern_charge,original.counters.lantern_charge-1);
    await shot('lit');
    if(await page.locator('#clear-hand').isVisible())await click('#clear-hand');
  };
  await playReservoir(ctx,{lamp,packet,help,checkTime,light:true});
  const south=await saved();
  assert.equal(south.itemLoc.lemming,'cage');
  assert.equal(south.itemLoc.cage,'under_windmill');
  assert.equal(south.itemLoc.lantern,'underwater');
  assert.equal(south.itemLoc.binoculars,'inventory');
  assert.equal(south.itemLoc.skink,'pocket');
  assert.equal((await state()).desertClock.seconds,18735);
  await mark('ashore');
}
