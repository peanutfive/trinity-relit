import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pointerTarget} from '../interaction-targets.js';

const north='ne_ranch',front='front_yard',deck='front_deck';
const observations={
  [north]:{road:[[101,89],[98,81]],reservoir:[[271,182],[322,180]],water:[[270,215],[378,203]],wall:[[163,94],[157,121]]},
  [front]:{road:[[208,185],[194,188]],deck:[[118,108],[79,102],[118,96]],ramp:[[177,121],[125,120],[187,119]],reservoir:[[345,209],[336,145]],water:[[388,230],[403,125]],wall:[[192,211],[142,215]],ground:[[236,145],[259,145]]},
};
export async function playFrontYardRoute({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys}){
  const touch=device==='touch';
  const source=join(process.env.PLAYED_NE_PERIMETER_DIR||join(evidence,'t202-final'),device+'-first-northeast-perimeter.json');
  const base=JSON.parse(await readFile(source)).engine.state;
  assert.equal(base.room,north);assert.equal(base.itemLoc.binoculars,'inventory');
  const save=(name,items={})=>saveReload(name,undefined,items,base);
  async function bag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function equip(){
    if((await state()).heldItem==='binoculars')return;
    await bag();const lens=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await lens.tap();else await lens.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function ground(feet){await point(...feet);await until(s=>!s.navigation.path.length,'走到地面采样处');}
  async function act(command,input,{to,foot,focus,answer,name,ramp=false}={}){
    const before=await state();await input();
    const end=await until(s=>s.room===(to??before.room)&&s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(end.score,before.score);assert.equal(end.desertClock.seconds-before.desertClock.seconds,15);
    assert.equal(end.roadrunner.birdRoom,end.room);
    if(to){assert.deepEqual(end.inventory,before.inventory);assert.deepEqual([end.player.x,end.player.y],foot);}
    if(focus!==undefined){
      await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.1,'举镜取景');
      assert.equal(await page.locator('.location').isVisible(),false);
    }
    if(ramp)await until(s=>s.narrative.currentEvent==='ranch_yard_ramp'&&s.narrative.sceneRoom===to,'沿坡道抵达');
    if(touch&&name&&await page.locator('#dialogue').isVisible()){
      const [canvas,panel]=await Promise.all([page.locator('canvas').boundingBox(),page.locator('#dialogue').boundingBox()]);
      assert.ok(panel.y>=canvas.y+canvas.height-1,name+' 对话框挡住实景');
      assert.ok(panel.y+panel.height<=page.viewportSize().height,name+' 对话框超出竖屏');
    }
    if(name)await shot(name);
    const lines=await drain();if(answer)assert.match(lines.join(' '),answer);
    if(focus!==undefined){assert.match(lines.join(' '),/近了许多/);assert.equal(lines.some(l=>l.includes('调好焦距')),focus);}
    records.push({from:before.room,to:end.room,command,turn:end.turns,time:end.desertClock.display,lines});
    return lines;
  }
  async function physical(command,[feet,hit,near],options){
    const before=await state(),target=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(target,before.room+' '+command);
    return act(command,async()=>{
      if(touch){await point(...hit);return;}
      await ground(near||feet);if(near)await walkWithKeys(before.room,[feet]);
      assert.equal((await state()).nearby,target.label);await page.keyboard.press('f');
    },options);
  }
  async function observe(noun,{focus,name,answer}={}){
    if(focus===undefined)await clear();else await equip();
    const room=(await state()).room,command=focus===undefined?'examine '+noun:'look at '+noun+' through binoculars';
    return physical(command,observations[room][noun],{focus,name,answer});
  }
  async function road(dir){
    const outward=dir==='s',before=await state(),near=outward?[249,237]:[207,49],end=outward?[249,275]:[209,16];
    const candidates=[near,...(outward?[[248,246],[262,235],[239,249],[268,245]]:[[216,43],[199,43],[213,53]])];
    await act(dir,async()=>{
      if(!touch){await ground(near);await walkWithKeys(before.room,[end]);return;}
      const at=candidates.find(([x,y])=>!pointerTarget(before.objects,{x,y},{padding:10}));
      assert.ok(at,'出口旁应有能踩的地面');await ground(at);
      const marker=(await state()).routeMarker;
      if(marker?.exit.dir===dir)await point(marker.left+marker.width/2,marker.top+marker.height/2);
      else await point(...end);
    },
      {to:outward?front:north,foot:outward?[201,56]:[255,236]});
  }
  async function ramp(up){
    await clear();const dir=up?'w':'e',to=up?deck:front;
    await act(dir,()=>point(...(up?[142,113]:[310,136])),{to,foot:up?[267,125]:[183,124],name:up?'walk-up-ramp':'walk-down-ramp',ramp:true});
  }

  await load(source);
  await observe('road',{focus:true,name:'perimeter-road'});await road('s');
  const yardFile=await save('first-front-yard-from-north');
  await observe('road',{focus:false,name:'front-yard-same-road'});
  await observe('road',{answer:/北/,name:'northward-road'});
  await observe('reservoir',{focus:true,name:'front-yard-reservoir'});await observe('water',{focus:false,name:'front-yard-water'});await road('n');
  await observe('water',{focus:false,name:'northeast-same-water'});
  await observe('reservoir',{focus:false,name:'north-corner-same-reservoir'});
  await observe('wall',{focus:true});await road('s');await observe('wall',{focus:false});
  await load(yardFile);
  await observe('deck',{name:'deck-from-road'});await observe('ramp',{name:'side-of-ramp'});
  await ramp(true);await save('first-deck-from-front');await ramp(false);
  await ground([225,170]);await equip();await bag();await act('drop binoculars',()=>click('#inventory-drop'));
  await ramp(true);const deckFile=await save('on-deck-with-glasses-left-in-yard',{binoculars:front});
  await load(deckFile);await ramp(false);
  const lines=await observe('ground',{name:'ground-after-return'});
  const listing=lines.find(x=>x.includes('望远镜'));assert.ok(listing);
  assert.equal(listing.match(/望远镜/g)?.length,1);assert.equal(listing.match(/走鹃/g)?.length,1);
  const item=(await state()).objects.find(o=>o.itemId==='binoculars');assert.ok(item);
  await physical('take binoculars',[[item.x,item.y],[item.pointerShape.x,item.pointerShape.y],[item.x+18,item.y+12]]);
  assert.doesNotMatch((await observe('ground',{answer:/走鹃/})).join(' '),/望远镜/);
  await save('front-yard-with-binoculars-recovered');await road('n');await save('returned-northeast-on-foot');
}
