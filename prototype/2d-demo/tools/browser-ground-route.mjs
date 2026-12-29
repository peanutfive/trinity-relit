import assert from 'node:assert/strict';
import {playYardRoute,roadSprint} from './browser-yard-route.mjs';
import {towerGroundView} from '../tower-frame-art.js';

const base='base_of_tower',pit='shallow_crater',gate='nw_ranch';
export async function playGroundRoute(ctx,route){
  const {state,act,shot,mark,point,touch,page,tick,until}=ctx;
  const first=await state();
  const id=route.endsWith('ruby')?'ruby':'bandage';
  assert.ok(first.objects.some(o=>o.itemId===id));
  await act('look down',[198,181],base,{choice:'#tower-ground-listen'});
  await tick(720);await shot('down');
  const s=await state();
  const canvas=await page.locator('canvas').boundingBox(),pane=await page.locator('#dialogue').boundingBox();
  const sceneY=v=>Math.max(0,Math.min(288,(v-canvas.y)*288/canvas.height));
  const free=pane.y>=canvas.y+canvas.height/2?[0,sceneY(pane.y)-3]:[sceneY(pane.y+pane.height)+3,288];
  const {x,y,zoom,props}=towerGroundView(s.objects,free);
  const item=props.find(o=>o.itemId===id);
  assert.ok(item);
  for(const o of props){
    const [px,py]=o.drawAt||[o.x,o.y];
    const a=x+zoom*px,b=y+zoom*py;
    assert.ok(a>0&&a<480&&b>=free[0]&&b<=free[1],JSON.stringify({a,b,free,kind:o.kind}));
    const exposed=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,
      [canvas.x+a/480*canvas.width,canvas.y+(b-3)/288*canvas.height]);
    assert.equal(exposed,'CANVAS');
  }
  const p=item.pointerShape;
  await act('examine '+id,[x+zoom*p.x,y+zoom*p.y],base,{choice:'#next'});
  await shot('examine');
  await ctx.drain();await tick(540);
  if(id==='ruby')return;
  const near=await state();
  assert.match(await page.locator('#hint').innerText(),/拾起绷带/);
  assert.equal(near.nearby,'绷带');
  await act('take bandage',touch?[p.x,p.y]:'f',base);
  const back=await state();
  assert.equal(back.turns-first.turns,3);assert.equal(back.score,first.score);
  assert.ok(back.inventory.includes('bandage'));
  assert.ok(!back.objects.some(o=>o.itemId==='bandage'));
  await mark('cloth');
  if(route.endsWith('look'))return;
  const sprint=roadSprint(ctx);
  await sprint('se',[438,275],pit);await mark('crater');
  await sprint('se',[422,275],gate);await mark('ranch');
  assert.equal((await state()).desertClock.seconds,19065);
  await point(107,90);
  const standing=await until(s=>!s.navigation.path.length,'走过鸟脚下的路');
  assert.equal(standing.mode,'exploring');
  assert.equal(standing.turns,first.turns+23);
  await shot('underfoot');
  await playYardRoute(ctx,route);
}
