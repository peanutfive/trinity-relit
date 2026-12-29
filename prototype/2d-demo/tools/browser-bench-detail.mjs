import assert from 'node:assert/strict';
import {benchView} from '../workbench-detail.js';

const room='assembly_room';
export async function playBenchDetail(ctx,route){
  const {state,act,shot,mark,page,tick,touch,choose,saved,click}=ctx;
  const start=await state();
  assert.equal(start.room,room);
  assert.ok((await saved()).flags.includes('ranch_snake_gone'));
  const checkHidden=async()=>{
    assert.ok(!(await saved()).flags.includes('assembly_paper_lifted'));
    assert.ok(!(await state()).objects.some(o=>o.itemId==='screwdriver'));
  };
  await checkHidden();
  async function detail(x,y){
    await tick(250);
    const pane=await page.locator('#dialogue').boundingBox();
    const box=await page.locator('canvas').boundingBox();
    const bottom=pane.y>=box.y+box.height?288:(pane.y-box.y)*288/box.height-3;
    const v=benchView((await state()).lastCommand,[0,bottom]);
    assert.ok(v&&v.top>0&&v.top+v.height<bottom);
    const a=v.x+x*v.zoom,b=v.y+y*v.zoom;
    const exposed=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,
      [box.x+a/480*box.width,box.y+b/288*box.height]);
    assert.equal(exposed,'CANVAS');
    return [a,b];
  }
  const bench=()=>act('examine workbench',[280,82],room,{choice:'#bench-paper'});
  const paper=()=>act('examine paper',[310,71],room,{choice:'#paper-edge'});
  const clear=async()=>{if((await state()).heldItem)await click('#clear-hand');};
  if(route==='--track-bench-inspect'){
    await bench();await shot('under');
    await act('look under workbench',await detail(300,86),room);
    await checkHidden();await bench();
    await act('examine debris',await detail(283,69),room);
    await checkHidden();await mark('still-covered');
    return;
  }
  if(route==='--track-bench-items'){
    if(!(await state()).heldItem)await choose(/^鸟笼/);
    assert.equal((await state()).heldItem,'cage');
    await act('put cage on paper',[310,71],room);
    await clear();await choose(/^绷带/);
    await act('put bandage on paper',[310,71],room);await clear();
    await checkHidden();await mark('two-items');
    await paper();await shot('two-items');
    await act('take bandage from paper',await detail(308,67),room);
    assert.equal((await saved()).itemLoc.cage,'assembly_paper');
    assert.ok((await state()).inventory.includes('bandage'));
    await clear();await bench();await shot('cage-alone');
    await act('take cage from paper',await detail(300,63),room);
    assert.ok((await state()).inventory.includes('cage'));
    await checkHidden();await mark('both-back');return;
  }
  await mark('before-bench');
  await bench();await shot('wood');
  await act('examine paper',await detail(300,70),room,{choice:'#paper-edge'});
  await checkHidden();await shot('corner');
  await act('look under paper',await detail(299,74),room,{frame:['ranch_paper_roll',.48,'rolling']});
  await mark('discovered');
  const s=await state(),tool=s.objects.find(o=>o.itemId==='screwdriver');
  assert.ok(tool);
  assert.equal(s.score,start.score);
  assert.equal(s.turns,start.turns+3);
  if(!touch){
    for(let i=0;i<8&&(await state()).nearby!=='螺丝刀';i++)await page.keyboard.press('Tab');
    assert.equal((await state()).nearby,'螺丝刀');
  }
  await shot('tool-ready');
  const p=tool.pointerShape;
  await act('take screwdriver',touch?[p.x,p.y]:'f',room,{score:1});
  assert.ok((await state()).inventory.includes('screwdriver'));
}
