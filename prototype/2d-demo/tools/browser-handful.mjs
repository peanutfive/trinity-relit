import assert from 'node:assert/strict';
import {playVault} from './browser-vault.mjs';
import {playPool} from './browser-pool.mjs';
import {playShoreKey} from './browser-shore-key.mjs';

const travellers=['paper_bird','splinter','slip','paperback','spade','bandage','ruby'];
const full=[...travellers,'binoculars'];
const shed='tower_roadside_shed';

function cargo(s,items,location){
  assert.deepEqual(Object.keys(s.itemLoc).filter(id=>s.itemLoc[id]===location).sort(),[...items].sort(),s.room);
  assert.equal(s.itemLoc.shroud,'worn');
  assert.equal(s.itemLoc.watch,'worn');
}

export async function playHandful(ctx,route){
  const {act,mark,state,saved,touch,touchSession,page,point,until,shot,tick,original}=ctx;
  assert.equal(original.itemLoc.ruby,'tower_ruby_box');
  cargo(original,travellers.filter(id=>id!=='ruby'),'inventory');
  await act('take ruby',async()=>{
    if(touch){
      const b=await page.locator('canvas').boundingBox();
      const finger={id:0,x:b.x+190*b.width/480,y:b.y+159*b.height/288};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(625);await tick(30);
      return touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await point(214,180);await until(s=>!s.navigation.path.length,'走近箱盖');
    for(let i=0;i<12&&(await state()).nearby!=='拿起红宝石';i++)await page.keyboard.press('Tab');
    assert.equal((await state()).nearby,'拿起红宝石');
    await page.keyboard.press('f');
  },'base_of_tower',{score:1});
  const tower=await saved();
  cargo(tower,travellers,'inventory');
  await mark('tower-ruby');
  const delay=15;
  await playVault(ctx,'--track-vault-direct',delay);
  cargo(await saved(),travellers,'inventory');
  await playPool({...ctx,mark:async name=>{
    if(name==='over-silt'){
      cargo(await saved(),full,'underwater');
      await shot('full-gather');
    }
    return mark(name);
  }},'--track-pool-gather',delay);
  const bank=await saved();
  cargo(bank,full,'inventory');
  assert.equal(bank.score,tower.score+1);
  assert.equal(bank.counters.bookmark_printing,tower.counters.bookmark_printing);

  await playShoreKey({...ctx,original:bank},route,delay);
  const ready=await saved();
  cargo(ready,full,'inventory');
  assert.equal(ready.score,bank.score+6);
  assert.equal(ready.itemLoc.key_padlock,shed);
  assert.ok(!ready.flags.includes('shelter_key_collected'));
  const key=()=>state().then(s=>s.objects.find(o=>o.itemId==='key_padlock'));
  const at=(await key()).drawAt;
  const ground=await mark('full-key-ground');await shot('full-key-ground');
  assert.deepEqual((await key()).drawAt,at);
  const lines=await act('take steel key',async()=>{
    if(touch)return point(at[0],at[1]-3);
    const target=await key();
    if((await state()).nearby!==target.label){
      await page.keyboard.down('a');
      try{await until(s=>s.nearby===target.label,'靠近钢钥匙');}
      finally{await page.keyboard.up('a');}
    }
    await page.keyboard.press('f');
  },shed);
  assert.match(lines.join(' '),/手里已经拿了太多东西/);
  const denied=await saved();
  cargo(denied,full,'inventory');
  assert.equal(denied.itemLoc.key_padlock,shed);
  assert.deepEqual((await key()).drawAt,at);
  assert.equal(denied.score,ready.score);
  const refused=await mark('full-key-refused');await shot('full-key-refused');
  return {ground,refused};
}
