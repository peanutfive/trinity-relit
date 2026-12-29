import assert from 'node:assert/strict';
import {playVault} from './browser-vault.mjs';
import {playPool} from './browser-pool.mjs';
import {playShoreKey} from './browser-shore-key.mjs';
import {journeyActions} from './browser-tower-journey.mjs';

const shed='tower_roadside_shed',book='paperback',key='key_padlock',slip='slip';
const prop=(s,id)=>s.objects.find(o=>o.itemId===id);
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');

export async function playProtectedPages(ctx,route){
  const {act,choose,original,mark,saved,state,tick,touch,touchSession,shot,point,until,page}=ctx;
  const folded=route==='--track-protect-book',id=folded?book:slip;
  assert.equal(original.itemLoc[id],'inventory');
  assert.equal(original.itemLoc[slip],folded?book:'inventory');
  const snapshots=new Set(['ashore','two','three','diagram','cover','poem','together','fork']);
  const light={...ctx,shot:name=>snapshots.has(name)?shot(name):undefined,
    mark:async name=>{
      const s=await state(),save=await saved();
      assert.equal(save.itemLoc[id],'roadrunner_beak',name);
      assert.ok(!prop(s,id));
      if(name==='over-silt'){
        assert.ok(!bird(s));
        assert.equal(save.itemLoc[book],folded?'roadrunner_beak':'underwater');
        assert.equal(save.itemLoc[slip],folded?book:'roadrunner_beak');
      }else if(name==='ashore'){
        assert.equal(bird(s).visualOptions.beakItem,id);await shot('ashore');
      }
      return mark(name);
    }};
  const gesture=async(target,label)=>{
    const s=await state(),o=prop(s,target);
    assert.ok(o,target);
    if(touch){
      const b=await page.locator('canvas').boundingBox();
      const finger={id:0,x:b.x+o.x*b.width/480,y:b.y+(o.y-3)*b.height/288};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(640);await tick(30);
      assert.ok((await page.locator('#hint').innerText()).includes(label),label);
      await shot(label==='翻开书'?'cover':'together');
      return touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    for(let i=0;i<16&&(await state()).nearby!==label;i++)await page.keyboard.press('Tab');
    assert.equal((await state()).nearby,label);
    await page.keyboard.press('f');
  };
  await choose(folded?/^平装书/:/^硬纸书签/);
  const b=bird(await state());
  await act(folded?'give book to roadrunner':'give bookmark to roadrunner',[b.x,b.y-9],original.room);
  await light.mark('trusted');
  await playVault(light,'--track-vault-direct',15);
  await playPool(light,'--track-pool-gather',15);
  const bank=await saved();
  assert.equal(bank.score,original.score+1);
  await playShoreKey({...light,original:bank},route,15);
  const group=async ids=>{
    const s=await state(),save=await saved();
    for(const item of ids){
      assert.equal(save.itemLoc[item],shed);
      const o=prop(s,item);
      assert.ok(o,item);
      assert.ok(Math.hypot(o.x-s.player.x,o.y-s.player.y)<o.radius,item+' 应在伸手范围');
      for(const other of ids)if(item!==other){
        const p=prop(s,other);
        assert.ok(Math.hypot(p.x-o.x,p.y-o.y)>=17,item+' 与 '+other+' 太近');
      }
    }
  };
  await group([id,key]);await shot('two');await mark('two');
  if(folded){
    await act('open book',()=>gesture(book,'翻开书'),shed);
    await mark('three');
    await group([book,slip,key]);await shot('three');
    const results=await act('take all',()=>gesture(key,'一起拾起'),shed,{score:2,choice:'#leaf-poem'});
    assert.equal(results.length,1,'一次同时拾取不逐件阻塞');
    assert.match(results.join(' '),/硬纸.*平装书.*钢钥匙/s);
    await tick(500);await shot('poem');
    assert.ok(await page.locator('#dialogue').evaluate(panel=>{
      const box=panel.getBoundingClientRect();
      return ['leaf-poem','leaf-diagram','next'].every(id=>{
        const button=document.getElementById(id),r=button.getBoundingClientRect();
        return r.width>0&&r.top>=box.top&&r.bottom<=box.bottom&&r.bottom<=innerHeight;
      });
    }),'三件同页，读诗、看图和收起都应完整可见');
    await act('read poem',touch?()=>point(217,73):'#leaf-poem',shed,{cost:0,choice:'#leaf-diagram'});
    await tick(550);
    const lines=await act('examine diagram',touch?()=>point(297,81):'#leaf-diagram',shed,{score:3,choice:'#leaf-poem'});
    assert.match(lines.join(' '),/RD=\w+ BL=\w+ ST=\w+ WH=\w+/);
    await tick(600);await shot('diagram');await ctx.drain();await tick(500);
  }else{
    const o=prop(await state(),id);
    await act('take bookmark',[o.x,o.y-3],shed);
    const k=prop(await state(),key);
    await act('take steel key',[k.x,k.y-3],shed,{score:1});
  }
  for(const item of [book,slip,key,'binoculars'])assert.equal((await saved()).itemLoc[item],'inventory');
  assert.equal((await state()).desertClock.seconds,folded?19380:19365);
  assert.equal((await saved()).score,original.score+(folded?12:8));
  await mark('collected');
  const print=(await saved()).counters.bookmark_printing;
  assert.ok(print>=1&&print<=24);
  const {label}=journeyActions(ctx);
  await act('run n',()=>label('n',[215,151]),'tower_far_south_highway',{cost:10});
  await mark('fork');
  assert.equal((await saved()).counters.bookmark_printing,print);
}
