import assert from 'node:assert/strict';
import {alleyView,marks} from '../arbor-ground.js';

export async function playAlley(ctx,route,{step,road}){
  const {page,state,touch,touchSession,point,click,mark,choose,shot,until,saved,records}=ctx;
  const room='arborvitaes_n',arch='trellises',stairs='bottom_of_stairs',garden='arboretum';
  const key=k=>page.keyboard.press(k),go=(dir,to)=>step(dir,()=>road(dir),to);
  const names=['bandage','spade','splinter','silver coin'],labels=[/^绷带/,/^铲子/,/^木片/,/^银币/];
  const separate=route.endsWith('-one');
  async function inspect(id){
    const p=(await state()).objects.find(o=>o.itemId===id).pointerShape;
    if(touch){
      const b=await page.locator('canvas').boundingBox();
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{id:0,x:b.x+p.x*b.width/480,y:b.y+p.y*b.height/288}]});
      await page.waitForTimeout(640);
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      return;
    }
    for(let i=0;i<12;i++){
      if((await state()).nearby==='俯身查看')return key('f');
      await key('Tab');
    }
    assert.fail('没有找到路面');
  }
  async function study(id){
    const a=await state();
    await inspect(id);
    const b=await until(s=>s.mode==='dialogue'&&!s.narrative.busy,'查看地面');
    assert.equal(b.turns,a.turns+1);assert.equal(b.lastCommand,'look down');
    assert.equal(b.room,room);assert.equal(b.score,a.score);
    assert.ok(await page.locator('#leaf-gather').isVisible());
    records.push({from:room,to:room,command:b.lastCommand,turns:b.turns,score:b.score,lines:[b.dialogue.text]});
    return b;
  }
  async function gather(){
    if(touch)return click('#leaf-gather');
    await key('ArrowRight');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'leaf-gather');
    await key('f');
  }
  await go('nw',stairs);await go('s',arch);await go('se',room);
  await point(185,90);
  await until(s=>Math.hypot(s.player.x-185,s.player.y-90)<5,'崖柏弯道');
  for(let i=0;i<4;i++){
    await choose(labels[i]);
    await step('drop '+names[i],()=>touch?click('#put-down'):key('g'),room);
    assert.equal((await saved()).itemLoc[marks[i]],room);
  }
  await mark('placed');
  if(!separate){
    await go('w',garden);await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d',garden);await go('w',room);
    assert.ok((await state()).flipped);
    await point(295,90);await until(s=>Math.hypot(s.player.x-295,s.player.y-90)<5,'翻面后的弯道');
  }
  const b=await study('bandage');
  assert.match(b.dialogue.text,/银币.*木片.*铲子.*绷带/);
  await shot('study');
  if(separate){
    const rows=await page.locator('canvas').evaluate(canvas=>{
      const r=canvas.getBoundingClientRect(),d=document.querySelector('#dialogue').getBoundingClientRect();
      if(d.bottom<=r.top||d.top>=r.bottom)return [0,288];
      return d.top>r.top+r.height/2?[0,288*(d.top-r.top)/r.height-3]:[288*(d.bottom-r.top)/r.height+3,288];
    });
    const {items}=alleyView(b.objects,rows);
    assert.equal(items.length,4);
    const first=items[0];
    await step(first.command,async()=>{
      if(touch)return point(first.x,first.y);
      await key('ArrowRight');await key('ArrowRight');
      assert.equal(await page.locator('#leaf-gather').getAttribute('data-item'),first.id);
      await key('f');
    },room);
    const data=await saved();
    for(const {id} of items)assert.equal(data.itemLoc[id],id===first.id?'inventory':room);
    await mark('single');await study(items[1].id);
  }
  const success=await step('take all',gather,room);
  assert.match(success,/拾起/);
  const bag=await saved();
  for(const id of marks)assert.equal(bag.itemLoc[id],'inventory');
  assert.ok(!(await state()).objects.some(o=>o.trace));
  await go(separate?'nw':'ne',arch);await go('n',stairs);await go(separate?'se':'sw','the_river');
  assert.equal((await state()).turns,separate?169:173);
  await mark('returned');
}
