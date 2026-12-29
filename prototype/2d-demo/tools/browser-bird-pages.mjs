import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const shed='tower_roadside_shed',fork='tower_far_south_highway',road='tower_south_highway';
const key='key_padlock',bill='roadrunner_beak',hand='inventory';
const runner=s=>s.objects.find(o=>o.kind==='companion_bird');
const name=id=>id==='slip'?'bookmark':id==='paperback'?'book':'steel key';
export async function playBirdPages(ctx,route){
  const {act,choose,mark,original,state,saved,point,shot,page,touch,touchSession,tick,until}=ctx;
  const {label}=journeyActions(ctx);
  const check=async(id,where)=>{
    const s=await state(),save=await saved();
    assert.equal(save.itemLoc[id],where,id);
    assert.equal(runner(s).visualOptions.beakItem===id,where===bill,id);
    assert.equal(s.inventory.includes(id),where===hand||where==='pocket',id);
    assert.equal(s.objects.filter(o=>o.itemId===id).length,Number(where===s.room),id);
    assert.equal(save.counters.bookmark_printing,original.counters.bookmark_printing);
  };
  const tapBird=async()=>{
    const b=runner(await state());
    return point(b.x,b.y-9);
  };
  async function give(id,choice){
    await choose(id==='slip'?/^硬纸书签/:id==='paperback'?/^平装书/:/^钢钥匙/);
    await act('give '+name(id)+' to roadrunner',tapBird,(await state()).room,{choice});
    await check(id,bill);
  }
  async function pick(id,score=0){
    const s=await state(),o=s.objects.find(o=>o.itemId===id);
    assert.ok(o,id);
    await act('take '+name(id),[o.x,o.y-3],s.room,{score});
    await check(id,hand);
  }
  if(route==='--track-page-book'){
    await give('paperback','#bird-inspect-paperback');
    await act('examine book','#bird-inspect-paperback',shed,{choice:'#leaf-insert'});
    await act('put slip in book','#leaf-insert',shed);
    await check('slip','paperback');await mark('open-bill');
    await act('examine roadrunner',tapBird,shed,{choice:'#bird-request-paperback'});
    await act('ask roadrunner for book','#bird-request-paperback',shed,{cost:0});
    await check('paperback',shed);await check(key,shed);
    await shot('two');await mark('together');
    const book=(await state()).objects.find(o=>o.itemId==='paperback');
    await act('take all',async()=>{
      if(touch){
        const b=await page.locator('canvas').boundingBox();
        const finger={x:b.x+book.x*b.width/480,y:b.y+(book.y-3)*b.height/288,id:0};
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
        await page.waitForTimeout(625);await tick(30);
        return touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      for(let n=0;n<12&&(await state()).nearby!=='一起拾起';n++)await page.keyboard.press('Tab');
      assert.equal((await state()).nearby,'一起拾起');
      await page.keyboard.press('f');
    },shed);
    await check('paperback',hand);await check('slip',hand);await check(key,shed);
    await mark('book-first');
    return;
  }
  if(route==='--track-page-card'){
    await give('slip');
    await pick(key,1);await mark('full');
    await act('examine roadrunner',tapBird,shed,{choice:'#bird-take-slip'});
    const response=await act('take bookmark from roadrunner','#bird-take-slip',shed,{choice:'#travel-pack'});
    assert.match(response.join(' '),/手里已经拿了太多/);
    await check('slip',bill);await shot('full-bill');
    await ctx.click('#travel-pack');
    await act('put book in pocket','#pack-book',shed);
    await act('examine roadrunner',tapBird,shed,{choice:'#bird-take-slip'});
    await act('take bookmark from roadrunner','#bird-take-slip',shed);
    await check('slip',hand);await check(key,hand);await check('paperback','pocket');
    await mark('returned');
    return;
  }
  await give('slip');await pick(key,1);
  await act('run n',()=>label('n',[215,151]),fork,{cost:10});
  await check('slip',bill);await shot('north');await mark('fork');
  await act('run n',()=>label('n',[240,142]),road,{cost:10});
  await check('slip',bill);
  await act('examine roadrunner',tapBird,road,{choice:'#bird-inspect-slip'});
  await act('examine bookmark','#bird-inspect-slip',road,{choice:'#leaf-diagram'});
  await act('examine diagram','#leaf-diagram',road);
  await give(key);await check('slip',road);
  await pick('slip');await check(key,bill);
  await mark('road');await shot('recovered');
}
