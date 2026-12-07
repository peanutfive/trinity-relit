import assert from 'node:assert/strict';
import {join} from 'node:path';

export async function checkMapControls({load,state,menu,click,page,device,evidence,shot,records}){
  const touch=device==='touch';
  const file=join(evidence,'t133-tower-north-accepted',device+'-tower-north-from-west.json');
  await load(file);records.push({playedSave:file});
  const start=await state();
  if(touch){await menu();await click('#tab-controls');await click('#menu-map');}
  else await page.keyboard.press('m');
  const dimensions=touch?[[390,844],[320,568],[844,390]]:[[1440,900]];
  for(const [width,height] of dimensions){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const portrait=width<height;
    const tools=await page.locator('.chapter-map-tools').boundingBox();
    const viewport=await page.locator('.chapter-map-viewport').boundingBox();
    if(portrait)assert.ok(tools.y>=viewport.y+viewport.height-1,'竖屏控制栏应位于地图绘制区域下方');
    else assert.ok(tools.x>viewport.x&&tools.y>viewport.y&&tools.y+tools.height<viewport.y+viewport.height,'横屏沿用图内右下的位置');
    await click('.map-recenter[aria-label="定位当前位置"]');
    await shot('map-controls-'+width);
    if(portrait){
      const markers=await page.locator('.chapter-map-viewport').evaluate(frame=>{
        const bounds=frame.getBoundingClientRect();
        return [...frame.querySelectorAll('.map-marker')].map(marker=>{
          const b=marker.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
          const id=marker.parentNode.dataset.roomId;
          return {id,x,y,inside:x>bounds.left&&x<bounds.right&&y>bounds.top&&y<bounds.bottom,
            hit:document.elementFromPoint(x,y)?.closest('[data-room-id]')?.dataset.roomId};
        }).filter(marker=>marker.inside);
      });
      assert.ok(markers.length>=3);
      for(const marker of markers)assert.equal(marker.hit,marker.id,'屏幕上可见的地点应可以点中');
      const other=markers.find(marker=>marker.id==='tower_landing')||markers.find(marker=>marker.id!==start.room);
      await page.touchscreen.tap(other.x,other.y);
      assert.equal((await state()).map.selected,other.id);
      records.push({width,reachable:markers.map(marker=>marker.id),selected:other.id});
    }
    await click('[aria-label="恢复全图"]');assert.equal((await state()).map.zoom,1);
    await click('[aria-label="放大地图"]');assert.equal((await state()).map.zoom,1.25);
    if(touch){
      const p=await page.locator('.chapter-map-viewport').evaluate(frame=>{
        const b=frame.getBoundingClientRect();
        for(const fx of [.23,.4,.55,.75])for(const fy of [.45,.6,.3]){
          const x=b.x+b.width*fx,y=b.y+b.height*fy,hit=document.elementFromPoint(x,y);
          if(hit?.closest('svg')&&!hit.closest('[data-room-id]'))return {x,y};
        }
      });
      assert.ok(p);
      const before=(await state()).map.pan;
      const cdp=await page.context().newCDPSession(page);
      try{
        for(const [type,dx] of [['touchStart',0],['touchMove',18],['touchMove',42],['touchEnd',0]])
          await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:p.x+dx,y:p.y}]});
      }finally{await cdp.detach();}
      assert.notDeepEqual((await state()).map.pan,before,'触屏横拖应平移地图');
    }
    await click('[aria-label="缩小地图"]');assert.equal((await state()).map.zoom,1);
    await click('[aria-label="定位当前位置"]');
    assert.ok((await state()).map.zoom>=1.5);
    records.push({width,height,zoomAndLocate:true,drag:touch,placement:portrait?'below-chart':'lower-right'});
  }
  await click('.chapter-map-close');
  const after=await state();assert.equal(after.mode,'exploring');assert.equal(after.turns,start.turns);
  for(const key of ['x','y','facing'])assert.equal(after.player[key],start.player[key]);
  assert.deepEqual(after.inventory,start.inventory);
}
