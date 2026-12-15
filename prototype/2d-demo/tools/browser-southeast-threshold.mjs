import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const deck='front_deck',room='se_room',gate='front_deck_left_door_open';
const doors={
  [deck]:{noun:'left door',feet:[106,192],closed:[74,171],open:[69,179],handle:[[74,191],[68,201]],opening:[79,186],dir:'sw',arrival:[398,175]},
  [room]:{noun:'front door',feet:[404,158],closed:[442,140],open:[435,154],handle:[[444,161],[438,178]],opening:[438,142],dir:'e',arrival:[117,204]},
};
export async function playSoutheastThreshold({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys}){
  const touch=device==='touch';
  const file=join(process.env.PLAYED_FRONT_ROUTE_DIR||join(evidence,'t203-front-yard-verified'),device+'-first-deck-from-front.json');
  const base=JSON.parse(await readFile(file)).engine.state;
  assert.equal(base.room,deck);assert.equal(base.itemLoc.binoculars,'inventory');
  const save=(name,items={})=>saveReload(name,undefined,items,base);
  async function bag(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');
  }
  async function equip(){
    if((await state()).heldItem==='binoculars')return;
    await bag();const lens=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await lens.tap();else await lens.click();
  }
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function ground(at){await point(...at);await until(s=>!s.navigation.path.length,'靠近观察点');}
  async function perform(command,send,{focus,answer,name,to,foot,choice}={}){
    const before=await state();await send();
    const end=await until(s=>s.room===(to??before.room)&&s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(end.score,before.score);assert.equal(end.desertClock.seconds-before.desertClock.seconds,15);
    assert.equal(end.roadrunner.birdRoom,end.room);
    if(foot){assert.deepEqual([end.player.x,end.player.y],foot);assert.deepEqual(end.inventory,before.inventory);}
    if(focus!==undefined){
      await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.1,'实物取景');
      assert.equal(await page.locator('.location').isVisible(),false);
    }
    if(touch&&name&&await page.locator('#dialogue').isVisible()){
      const [canvas,panel]=await Promise.all([page.locator('canvas').boundingBox(),page.locator('#dialogue').boundingBox()]);
      assert.ok(panel.y>=canvas.y+canvas.height-1,name+' 对话框挡住实景');
      assert.ok(panel.y+panel.height<=page.viewportSize().height,name+' 对话框超出竖屏');
    }
    if(name)await shot(name);
    if(choice){
      const lines=[];for(let i=0;i<8;i++){
        const here=await state();if(here.dialogue?.text)lines.push(here.dialogue.text);
        if(await page.locator(choice.id).isVisible())break;
        await click('#next');
      }
      if(answer)assert.match(lines.join(' '),answer);
      records.push({from:before.room,to:end.room,command,turn:end.turns,lines});
      return perform(choice.command,()=>click(choice.id),{answer:choice.answer});
    }
    const lines=await drain();
    if(focus!==undefined){assert.match(lines.join(' '),/近了许多/);assert.equal(lines.some(s=>s.includes('调好焦距')),focus);}
    if(answer)assert.match(lines.join(' '),answer);
    records.push({from:before.room,to:end.room,command,turn:end.turns,time:end.desertClock.display,lines});return lines;
  }
  async function use(command,feet,hit,options={},near){
    const before=await state(),target=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(target,before.room+' 可观察 '+command);
    return perform(command,async()=>{
      if(touch){await point(...hit);return;}
      await ground(near||feet);if(near)await walkWithKeys(before.room,[feet]);
      assert.equal((await state()).nearby,target.label);await page.keyboard.press('f');
    },options);
  }
  async function door(focus,choice){
    if(focus===undefined)await clear();else await equip();
    const {room:side,flags}=await state(),d=doors[side],open=flags.includes(gate);
    return use(focus===undefined?'examine '+d.noun:'look at '+d.noun+' through binoculars',
      d.feet,open?d.open:d.closed,{focus,choice,answer:focus===undefined?(open?/开着|敞开/:/关着/):undefined,name:side+'-'+(open?'open':'closed')+'-'+(focus===undefined?'door':'lens')});
  }
  async function toggle(open){
    await clear();const s=await state(),d=doors[s.room];assert.equal(s.flags.includes(gate),!open);
    await perform((open?'open ':'close ')+d.noun,()=>point(...d.handle[open?0:1]));
    assert.equal((await state()).flags.includes(gate),open);
  }
  async function crossGate(){
    const s=await state(),d=doors[s.room];assert.ok(s.flags.includes(gate));
    await perform(d.dir,()=>point(...d.opening),{to:s.room===deck?room:deck,foot:d.arrival});
  }
  async function floor(focus,name){
    if(focus===undefined)await clear();else await equip();
    return use(focus===undefined?'examine floor':'look at floor through binoculars',[155,226],[155,246],{focus,name});
  }
  await load(file);assert.ok(!(await state()).flags.includes(gate));
  await door(undefined,{id:'#left-peek',command:'look through left door',answer:/关着/});await door(true);await toggle(true);await door(false);await crossGate();
  await save('first-southeast-room-from-deck');await door(true);await door(false);await toggle(false);
  assert.ok(!(await state()).exits.some(e=>e.dir==='e'&&!e.locked));
  await door(undefined,{id:'#front-listen',command:'listen to front door',answer:/静|动静/});await door(false);await save('southeast-inside-with-closed-door');
  await clear();await use('examine kitchen',[65,142],[42,126],{answer:/看不清|远/});
  await floor(true,'floor-in-focus');await floor(false);
  await ground([235,170]);await bag();await perform('drop binoculars',()=>click('#inventory-drop'));
  await toggle(true);await crossGate();const outside=await save('outside-with-glasses-on-southeast-floor',{binoculars:room});
  await load(outside);await crossGate();
  const listing=(await floor(undefined,'floor-after-return')).find(l=>l.includes('望远镜'));assert.ok(listing);
  assert.equal(listing.match(/望远镜/g)?.length,1);assert.equal(listing.match(/走鹃/g)?.length,1);
  const item=(await state()).objects.find(o=>o.itemId==='binoculars');assert.ok(item);
  await use('take binoculars',[item.x,item.y],[item.pointerShape.x,item.pointerShape.y],{},[item.x+18,item.y+12]);
  const cleared=await floor();assert.match(cleared.join(' '),/走鹃/);assert.doesNotMatch(cleared.join(' '),/望远镜/);
  await save('southeast-room-glasses-recovered');await crossGate();await door(true);
  await clear();await perform('e',()=>point(310,136),{to:'front_yard',foot:[183,124]});
  await save('returned-front-yard');
}
