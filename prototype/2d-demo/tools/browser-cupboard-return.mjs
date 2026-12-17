import assert from 'node:assert/strict';
import {resolve} from 'node:path';

const assembly='assembly_room',kitchen='kitchen',tool='screwdriver',knife='knife',shelf='cupboard',hand='inventory';
const toKitchen=[['w','nw_room',[73,161],[32,160]],['s',kitchen,[229,219],[229,255]]];
const toAssembly=[['n','nw_room',[225,103],[225,67]],['e',assembly,[392,146],[426,143]]];
const cupboard=[[285,117],[287,55]],sheet=[[313,113],[301,70]];
const shelves=s=>s.objects.filter(o=>o.visualOptions?.onShelf);

export async function playCupboardReturn({start,save,load,state,page,device,action,inspect,clear,click,
  menu,shot,records,watch,crossRooms}){
  const touch=device==='touch';
  const source=process.env.PLAYED_WORKTABLE_DIR?resolve(process.env.PLAYED_WORKTABLE_DIR):'t262-main';
  async function resume(){
    const origin=await start(source,'collected-after-closet',assembly,'windmill');
    assert.equal(origin.turns,289);assert.equal(origin.score,35);
    assert.equal(origin.counters.desert_clock_arrival_turn,201);
    records.push({loaded:source+'/'+device+'-collected-after-closet.json',turns:origin.turns});
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function hold(id){
    await clear();await bag();
    const button=page.getByRole('button',{name:id===tool?'螺丝刀':/^(牛排)?刀$/,exact:true});
    if(touch)await button.tap();else await button.click();
    assert.equal((await state()).heldItem,id);
  }
  async function checkpoint(name,knifeAt,toolAt,score){
    const positions=s=>shelves(s).map(o=>[o.itemId,o.drawAt]);
    const before=await state();
    const file=await save(name,{knife:knifeAt,screwdriver:toolAt});
    const s=await state();
    assert.equal(s.score,score);assert.ok(!s.dead&&s.roadrunner.visible&&s.flags.includes('ranch_snake_gone'));
    assert.deepEqual(positions(s),positions(before));
    assert.deepEqual(shelves(s).map(o=>o.itemId).sort(),[knife,tool].filter(id=>(id===knife?knifeAt:toolAt)===shelf));
    await shot(name);return file;
  }
  async function store(id){
    await hold(id);
    await inspect('put '+id+' in cupboard',...cupboard,{lost:[id],caption:/橱柜/});
    await clear();
  }
  async function take(id,score){
    const item=shelves(await state()).find(o=>o.itemId===id);
    assert.ok(item);
    await inspect('take '+id+' from cupboard',[item.x,item.y],[item.pointerShape.x,item.pointerShape.y],
      {gained:[id],score},[item.x,item.y+25]);
    await clear();
  }
  async function gather(score){
    await inspect('examine cupboard',...cupboard,{next:'#cupboard-gather',caption:/螺丝刀.*牛排刀/s});
    await shot(score?'first-cupboard-choices':'cupboard-choices');
    const [canvas,panel]=await Promise.all(['canvas','#dialogue'].map(id=>page.locator(id).boundingBox()));
    assert.ok(panel.y>=canvas.y+151*canvas.height/288,'柜内两件物品不应被对白挡住');
    const visible=await page.locator('#cupboard-gather').evaluate(button=>{
      const b=button.getBoundingClientRect();
      return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===button;
    });
    assert.ok(visible,'柜中物品收取按钮可直接点击');
    await action('take all from cupboard',()=>click('#cupboard-gather'),{gained:[tool,knife],score,caption:/螺丝刀.*牛排刀/s});
  }

  await resume();await hold(tool);await bag();
  await action('put screwdriver in pocket',()=>click('#inventory-screwdriver-pocket'),{caption:/口袋/});
  await crossRooms(toKitchen);await hold(tool);
  assert.match(await page.locator('#held-item').innerText(),/口袋.*螺丝刀/);
  await inspect('examine cupboard',...cupboard,{caption:/牛排刀/});
  await checkpoint('pocket-beside-cupboard',shelf,'pocket',35);

  await resume();await watch();await crossRooms(toKitchen);
  await inspect('examine cupboard',...cupboard,{next:'#cupboard-inside',caption:/牛排刀/});
  await action('look in cupboard',()=>click('#cupboard-inside'),{next:'#cupboard-knife',caption:/牛排刀/});
  await shot('inside-cupboard');
  await action('examine knife',()=>click('#cupboard-knife'),{caption:/锋利/,animation:()=>shot('knife-in-cupboard')});
  await store(tool);
  const first=await checkpoint('untouched-knife-and-driver',shelf,shelf,35);
  const viewport=page.viewportSize();
  if(touch)await page.setViewportSize({width:320,height:640});
  await gather(1);await checkpoint('first-knife-by-gather',hand,hand,36);
  if(touch){
    await crossRooms(toAssembly.slice(0,1));
    await shot('north-door-at-320');
    await page.setViewportSize(viewport);
  }
  await load(first);records.push({restored:'untouched-knife-and-driver',turns:(await state()).turns});
  const slot=shelves(await state()).find(o=>o.itemId===tool).drawAt;
  await take(knife,1);
  assert.deepEqual(shelves(await state()).find(o=>o.itemId===tool).drawAt,slot);
  await take(tool,0);await checkpoint('cupboard-emptied',hand,hand,36);
  await store(knife);await store(tool);
  await checkpoint('cupboard-refilled',shelf,shelf,36);
  await gather(0);
  await checkpoint('cupboard-collected',hand,hand,36);
  const bird=(await state()).objects.find(o=>o.id==='companion:roadrunner');
  records.push({kitchenDoor:toAssembly[0][2],bird:[bird.x,bird.y]});
  await crossRooms(toAssembly);await hold(knife);
  await inspect('put knife on paper',...sheet,{lost:[knife]});await clear();
  await checkpoint('knife-on-paper','assembly_paper',hand,36);
  await inspect('examine paper',...sheet,{next:'#bench-take-knife',caption:/刀/});
  await shot('knife-closeup');
  await action('take knife from paper',()=>click('#bench-take-knife'),{gained:[knife]});
  await checkpoint('assembly-with-knife',hand,hand,36);await watch();
}
