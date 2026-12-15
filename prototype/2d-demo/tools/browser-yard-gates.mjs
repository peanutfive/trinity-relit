import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const yard='back_yard',outside='nw_ranch';
const ironFlag='back_yard_iron_gate_open',screenFlag='back_yard_screen_door_open';
const iron={
  back_yard:{feet:[142,73],closed:[90,31],open:[121,38],openHandle:[90,53],closeHandle:[121,61],passage:[88,54]},
  nw_ranch:{feet:[205,112],closed:[229,122],open:[254,126],openHandle:[229,135],closeHandle:[254,142],passage:[230,132]},
};
const screen={feet:[368,133],open:[395,125],closed:[408,122]};

export async function playYardGates({start,save,load,state,action,inspect,equip,clear,click,shot,point,page}){
  const mode=async flag=>(await state()).flags.includes(flag);
  async function checkpoint(name,id){
    const file=await save(name);
    if(id!==undefined)assert.equal(JSON.parse(await readFile(file)).engine.state.counters.binoculars_shore_target,id);
    return file;
  }
  async function gateDetails(secondary,id,text,caption,follow){
    await clear();
    const s=await state(),gate=secondary?screen:iron[s.room],noun=secondary?'screen door':'iron gate';
    const flags=[await mode(ironFlag),await mode(screenFlag)],open=flags[secondary?1:0];
    await inspect('examine '+noun,gate.feet,open?gate.open:gate.closed,{next:id,caption:open?/开/:/关|闭/});
    await shot(s.room+'-'+id.slice(1)+'-'+(open?'open':'closed'));
    await action(text,()=>click(id),{caption,next:follow?.id});
    if(follow)await action(follow.command,()=>click(follow.id),{caption:follow.caption});
    assert.deepEqual([await mode(ironFlag),await mode(screenFlag)],flags,'观察和敲击不会改动任何一扇门');
  }
  async function knock(secondary){
    const open=await mode(secondary?screenFlag:ironFlag);
    await gateDetails(secondary,secondary?'#room-screen-knock':'#yard-gate-knock',
      secondary?'knock on screen door':'knock on iron gate',open?/开/:/应门|回应|应答/);
  }
  async function toggle(open){
    await clear();const s=await state(),gate=iron[s.room],screenMode=await mode(screenFlag);
    assert.equal(await mode(ironFlag),!open);
    await action((open?'open':'close')+' iron gate',()=>point(...(open?gate.openHandle:gate.closeHandle)));
    assert.equal(await mode(ironFlag),open);
    assert.equal(await mode(screenFlag),screenMode);
  }
  async function cross(){
    const s=await state(),inside=s.room===yard;assert.ok(await mode(ironFlag));
    await action(inside?'nw':'se',()=>point(...iron[s.room].passage),{to:inside?outside:yard});
    const next=await state();assert.deepEqual([next.player.x,next.player.y],inside?[200,110]:[120,92]);
  }
  async function focus(secondary,change,photo){
    await equip();const s=await state(),gate=secondary?screen:iron[s.room],open=await mode(secondary?screenFlag:ironFlag);
    const noun=secondary?'screen door':'gate';
    await inspect('look at '+noun+' through binoculars',gate.feet,open?gate.open:gate.closed,{focus:change,photo});
  }

  await start('t230-final','spare-room-before-screen','spare_room');
  await clear();assert.equal(await mode(screenFlag),false);
  await action('open screen door',()=>point(52,155));
  await action('w',()=>point(49,146),{to:yard});
  assert.deepEqual([await mode(ironFlag),await mode(screenFlag)],[false,true]);
  const inside=await checkpoint('early-back-yard-screen-open');
  const canvas=await page.locator('canvas').boundingBox(),card=await page.locator('.location').boundingBox();
  for(const [left,top,right,bottom] of [[60,12,135,78],[388,109,418,179]]){
    assert.ok(card.x+card.width<=canvas.x+left*canvas.width/480||card.x>=canvas.x+right*canvas.width/480||
      card.y+card.height<=canvas.y+top*canvas.height/288||card.y>=canvas.y+bottom*canvas.height/288,
      '地名卡应当避开后院两处门扇');
  }
  await shot('back-yard-visible-gates');
  await knock(false);await knock(true);
  await gateDetails(false,'#gate-peek','look through iron gate',/关|闭/,
    {id:'#yard-gate-under',command:'look under gate',caption:/特别|异常|异样/});
  await gateDetails(true,'#screen-peek','look through screen door',/看不清/);

  await load(inside);await focus(false,true,'yard-closed-iron-focus');await toggle(true);await cross();
  const exterior=await checkpoint('early-west-outside-iron-gate',21);
  await focus(false,false,'west-same-iron-focus');await toggle(false);await knock(false);
  await toggle(true);await cross();await focus(false,false,'yard-returned-iron-focus');
  await focus(true,true,'yard-switch-to-screen');await checkpoint('returned-yard-screen-in-focus',22);
  await focus(false,true,'yard-switch-back-to-iron');

  await load(exterior);await knock(false);
  await start('t230-final','back-yard-after-screen',yard);
  assert.deepEqual([await mode(ironFlag),await mode(screenFlag)],[false,true]);
  await focus(true,false,'same-screen-after-import');await focus(false,true,'iron-from-screen');
  await checkpoint('yard-iron-after-screen',21);
}
