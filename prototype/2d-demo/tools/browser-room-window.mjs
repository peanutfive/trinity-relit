import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const deck='front_deck',inside='se_room',doorOpen='front_deck_left_door_open';
const glass={stand:[344,94],point:[344,40]};
const windows={
  se_room:glass,bedroom:{stand:[104,71],point:[104,30],approach:[85,135]},
  kitchen:{stand:[168,98],point:[168,40]},nw_room:{stand:[325,79],point:[325,31]},
  spare_room:{stand:[168,79],point:[168,31]},
  bathroom:{stand:[280,108],point:[280,56]},
};
const door={stand:[404,158],open:[435,154],closed:[442,140]};
const towardBedroom=[
  ['w','kitchen',[78,164],[35,164]],['n','nw_room',[225,103],[225,67]],
  ['n','spare_room',[232,95],[232,55]],['e','bedroom',[382,147],[423,146]],
];
const towardFrontDoor=[
  ['w','spare_room',[76,157],[39,157]],['s','nw_room',[230,235],[230,270]],
  ['s','kitchen',[229,219],[229,255]],['e',inside,[394,158],[438,158]],
];

export async function playRoomWindow({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys,walk,approaches,cross,watch,tick,markerAt}){
  const touch=device==='touch';
  let baseline;
  async function start(folder,name,room=deck,glasses='inventory',{shared=false,...options}={}){
    const file=resolve(evidence,folder,(shared?'':device+'-')+name+'.json');
    baseline=JSON.parse(await readFile(file)).engine.state;
    assert.equal(baseline.room,room);
    assert.equal(baseline.itemLoc.binoculars,glasses??undefined);
    await load(file,options);
    return baseline;
  }
  const save=(name,firstVisitItems={})=>saveReload(name,undefined,firstVisitItems,baseline);
  const isOpen=async()=>(await state()).flags.includes(doorOpen);
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function equip(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const target=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await target.tap();else await target.click();
  }
  async function action(expected,input,{to,next,caption,focus,photo,cost=1,score=0,gained=[],lost=[],animation}={}){
    const before=await state();
    await input();
    const after=await until(s=>s.room===(to||before.room)&&s.lastCommand===expected&&s.turns===before.turns+cost,expected);
    if(baseline.counters.desert_clock_arrival_turn==null){
      assert.equal(before.desertClock,null);assert.equal(after.desertClock,null);
    }else assert.equal(after.desertClock.seconds,before.desertClock.seconds+15*cost);
    assert.equal(after.score,before.score+score);
    assert.deepEqual([...after.inventory].sort(),[...before.inventory.filter(id=>!lost.includes(id)),...gained].sort());
    if(after.room==='closet'||after.room==='assembly_room'&&!after.flags.includes('ranch_snake_gone')){
      assert.equal(after.roadrunner.visible,false);
      assert.equal(after.roadrunner.birdRoom,before.roadrunner.birdRoom);
    }else assert.equal(after.roadrunner.birdRoom,after.room);
    if(animation)await animation();
    if(focus!==undefined){
      await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.10,'看见镜中实景');
      assert.equal(await page.locator('.location').isVisible(),false);
    }
    if(photo&&focus!==undefined)await shot(photo);
    let lines=[];
    if(next){
      await until(s=>s.mode==='dialogue'&&!s.narrative.busy,'打开观察操作页');
      for(let i=0;i<8;i++){
        const current=await state();if(current.dialogue)lines.push(current.dialogue.text);
        if(await page.locator(next).isVisible())break;
        await click('#next');
      }
      assert.ok(await page.locator(next).isVisible(),next);
      if(photo){
        const canvas=await page.locator('canvas').boundingBox(),panel=await page.locator('#dialogue').boundingBox();
        const pane=windows[before.room]??glass;
        const x=canvas.x+pane.point[0]*canvas.width/480,y=canvas.y+pane.point[1]*canvas.height/288;
        assert.ok(x<panel.x||x>panel.x+panel.width||y<panel.y||y>panel.y+panel.height,'观察窗户时仍看得见玻璃');
        await shot(photo);
      }
    }else lines=await drain();
    if(caption)assert.match(lines.join(' '),caption,expected);
    if(focus!==undefined){
      assert.match(lines.join(' '),/近了许多/);
      assert.equal(lines.some(l=>l.includes('调好焦距')),focus,expected);
    }
    records.push({from:before.room,to:after.room,command:expected,turn:after.turns,delta:cost,time:after.desertClock?.display??null,lines});
  }
  async function inspect(expected,stand,tap,opts,approach=stand){
    const s=await state();
    const obj=s.objects.find(o=>o.actions?.some(a=>a.command===expected));
    assert.ok(obj,s.room+' 实景应有 '+expected);
    await action(expected,async()=>{
      if(touch)return point(...tap);
      const sharedLabel=s.objects.some(other=>other.id!==obj.id&&other.label===obj.label);
      if(sharedLabel||(await state()).nearby!==obj.label){
        await point(...approach);await until(s=>!s.navigation.path.length,'靠近观察处');
        if(sharedLabel||(await state()).nearby!==obj.label)await walkWithKeys(s.room,[stand]);
      }
      assert.equal((await state()).nearby,obj.label);await page.keyboard.press('f');
    },opts);
  }
  async function toggle(open){
    await clear();
    const here=await state(),outside=here.room===deck;
    assert.equal(await isOpen(),!open);
    const knob=outside?(open?[74,191]:[68,201]):(open?[444,161]:[438,178]);
    await action((open?'open ':'close ')+(outside?'left door':'front door'),()=>point(...knob));
    assert.equal(await isOpen(),open);
  }
  async function pass(){
    const outside=(await state()).room===deck;
    assert.ok(await isOpen());
    await action(outside?'sw':'e',()=>point(...(outside?[79,186]:[438,142])),{to:outside?inside:deck});
    const s=await state();assert.deepEqual([s.player.x,s.player.y],outside?[398,175]:[117,204]);
  }
  async function windowChoice(id,cmd,answer,photo){
    await clear();
    const window=windows[(await state()).room];
    await inspect('examine window',window.stand,window.point,{next:id,caption:/关|闭/,photo},window.approach);
    await action(cmd,()=>click(id),{caption:answer});
  }
  async function knock(open){
    await clear();assert.equal(await isOpen(),open);
    await inspect('examine front door',door.stand,open?door.open:door.closed,{next:'#room-front-knock',caption:open?/开/:/关|闭/});
    await action('knock on front door',()=>click('#room-front-knock'),{caption:open?/开/:/回应|应答|应声|应门|回答/});
    assert.equal(await isOpen(),open);
  }
  async function windowLens(refocus,photo){
    await equip();
    const window=windows[(await state()).room];
    await inspect('look at window through binoculars',window.stand,window.point,{focus:refocus,photo},window.approach);
  }
  async function crossRooms(route){
    for(const [dir,to,near,threshold] of route){
      const before=await state();
      await action(dir,async()=>{
        await point(...near);await until(s=>!s.navigation.path.length,'走到门槛');
        if(touch)await point(...threshold);else await walkWithKeys(before.room,[threshold]);
      },{to});
    }
  }
  if(process.argv.includes('--tower-reclimb')){
    const {playTowerReclimb}=await import('./browser-tower-reclimb.mjs');
    return playTowerReclimb({start,save,load,state,page,device,click,point,shot,records,watch,menu,
      walkWithKeys,tick,until,drain});
  }
  if(process.argv.includes('--tower-case')){
    const {playTowerCase}=await import('./browser-tower-case.mjs');
    return playTowerCase({start,save,state,page,device,action,inspect,clear,click,point,shot,records,watch,
      menu,tick,until,drain});
  }
  if(process.argv.includes('--ranch-return')){
    const {playRanchReturn}=await import('./browser-ranch-return.mjs');
    return playRanchReturn({start,save,state,page,device,action,inspect,clear,click,point,shot,records,watch,
      crossRooms,cross,tick,until,markerAt});
  }
  if(process.argv.includes('--cupboard-return')){
    const {playCupboardReturn}=await import('./browser-cupboard-return.mjs');
    return playCupboardReturn({start,save,load,state,page,device,action,inspect,clear,click,menu,shot,records,watch,crossRooms});
  }
  if(process.argv.includes('--worktable')){
    const {playWorktable}=await import('./browser-worktable.mjs');
    return playWorktable({start,save,load,state,page,device,action,clear,point,until,walkWithKeys,
      click,menu,shot,records,watch});
  }
  if(process.argv.includes('--workbench')){
    const {playWorkbench}=await import('./browser-workbench.mjs');
    return playWorkbench({start,save,state,page,device,action,inspect,clear,point,until,walkWithKeys,
      click,menu,shot,records,watch});
  }
  if(process.argv.includes('--sealed-window')){
    const {playSealedWindow}=await import('./browser-sealed-window.mjs');
    return playSealedWindow({start,save,state,page,device,action,point,until,walkWithKeys,click,shot,records,watch});
  }
  if(process.argv.includes('--kitchen-window')){
    const {playKitchenWindow}=await import('./browser-kitchen-window.mjs');
    return playKitchenWindow({towardBedroom,towardFrontDoor,start,save,load,state,action,inspect,windowLens,
      windowChoice,clear,click,shot,point,crossRooms,page});
  }
  if(process.argv.includes('--screen-hall')){
    const {playScreenHall}=await import('./browser-screen-hall.mjs');
    return playScreenHall({towardBedroom,start,save,load,state,action,inspect,windowLens,equip,clear,
      click,shot,point,crossRooms});
  }
  if(process.argv.includes('--closet-cage')||process.argv.includes('--timed-closet')){
    const {playClosetCage}=await import('./browser-closet-cage.mjs');
    return playClosetCage({start,save,load,state,action,shot,page,click,device,point,until,walkWithKeys,
      crossRooms,menu,clear,walk,approaches,cross,watch,timed:process.argv.includes('--timed-closet')});
  }
  if(process.argv.includes('--closet-light')){
    const {playClosetLight}=await import('./browser-closet-light.mjs');
    return playClosetLight({start,save,load,state,action,shot,page,click,device,point,until,walkWithKeys,
      walk,approaches,menu});
  }
  if(process.argv.includes('--closet-listen')){
    const {playClosetListen}=await import('./browser-closet-listen.mjs');
    return playClosetListen({start,save,load,state,action,shot,page,click,device,point,until,walkWithKeys});
  }
  if(process.argv.includes('--bird-encounter')){
    const {playBirdEncounter}=await import('./browser-bird-encounter.mjs');
    return playBirdEncounter({start,save,load,state,shot,device,point,until,walkWithKeys,drain,records,crossRooms});
  }
  if(process.argv.includes('--pocket-floor')){
    const {playPocketFloor}=await import('./browser-pocket-floor.mjs');
    return playPocketFloor({start,save,load,state,action,inspect,clear,click,shot,page,device,menu,until});
  }
  if(process.argv.includes('--bird-cloth')){
    const {playBirdCloth}=await import('./browser-bird-cloth.mjs');
    return playBirdCloth({start,save,load,state,action,clear,click,shot,page,device,point,
      until,menu,walkWithKeys});
  }
  if(process.argv.includes('--basin-detail')){
    const {playBasinDetail}=await import('./browser-basin-detail.mjs');
    return playBasinDetail({start,save,load,state,action,inspect,equip,clear,click,shot,page,device,point,
      crossRooms,menu,walkWithKeys});
  }
  if(process.argv.includes('--wall-map')){
    const {playWallMap}=await import('./browser-wall-map.mjs');
    return playWallMap({start,save,load,state,action,inspect,equip,clear,click,shot,page,
      crossRooms,towardBedroom,towardFrontDoor,windowLens});
  }
  if(process.argv.includes('--interior-detail')){
    const {playInteriorDetail}=await import('./browser-interior-detail.mjs');
    return playInteriorDetail({start,save,load,state,action,inspect,equip,clear,click,shot,point,page,device,
      crossRooms,towardBedroom,windowChoice,windowLens,walkWithKeys});
  }
  if(process.argv.includes('--basin-fetch')){
    const {playBasinFetch}=await import('./browser-basin-fetch.mjs');
    return playBasinFetch({start,save,load,state,action,inspect,equip,clear,click,shot,point,page,device,menu,until,
      toggle,pass,crossRooms,towardBedroom,walk,approaches,walkWithKeys});
  }
  if(process.argv.includes('--yard-gates')){
    const {playYardGates}=await import('./browser-yard-gates.mjs');
    return playYardGates({start,save,load,state,action,inspect,equip,clear,click,shot,point,page});
  }
  await start('t224-ui-final','front-deck-after-bird-gestures');
  await toggle(true);await pass();
  const arrival=await save('southeast-before-window');
  await windowChoice('#room-window-push','push window',/推|动|放弃/,'closed-window-inspection');
  await windowChoice('#room-window-through','look through window',/看不|看清|看见|看到/);
  await load(arrival);
  await windowChoice('#room-window-listen','listen to window',/静|声音/);
  await knock(true);
  await load(arrival);await toggle(false);await knock(false);
  await load(arrival);await toggle(false);await toggle(true);await pass();
  await save('deck-after-reopening');

  await start('t220-verified','front-deck-ruby-recovered');
  if(!await isOpen())await toggle(true);
  await pass();const early=await save('early-room-with-glasses');
  await pass();await save('early-deck-with-open-left-door');
  await load(early);
  await windowLens(true,'first-window-focus');
  const focused=await save('early-window-in-focus');
  await load(focused);
  await windowLens(false,'window-focus-after-reload');
  await inspect('look at front door through binoculars',door.stand,door.open,{focus:true,photo:'front-door-in-focus'});
  await windowLens(true,'window-after-front-door');
  await knock(true);await toggle(false);await knock(false);await toggle(true);await pass();
  await save('early-deck-after-window');

  await load(early);await windowLens(true);
  await crossRooms(towardBedroom);await shot('bedroom-window-from-doorway');
  await windowLens(false,'bedroom-window-same-focus');
  // Entering the kitchen initializes the cupboard contents in older saves.
  const firstKitchenVisit={knife:'cupboard'};
  await save('bedroom-window-after-southeast-room',firstKitchenVisit);
  await crossRooms(towardFrontDoor);await windowLens(false,'southeast-window-after-bedroom');
  await save('southeast-after-bedroom-window',firstKitchenVisit);
}
