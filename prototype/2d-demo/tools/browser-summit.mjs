import assert from 'node:assert/strict';

// Reach the reverse face through the pergola from the same river save.
export async function playRidge(ctx,route,{step,road}){
  const {point,mark,state,page,shot,touch,until,tick}=ctx;
  const stairs='bottom_of_stairs',wood='forest_clearing',hill='summit',bog='south_bog';
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const turned=!route.endsWith('normal');
  const x=u=>turned?480-u:u;
  const [up,down,fern,track,head,dip,river]=turned?
    ['e','w','se','nw','nw','se','sw']:['w','e','sw','ne','ne','sw','se'];
  await go('nw',stairs);
  if(turned){
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
  }
  assert.equal((await state()).flipped,turned);
  if(route.endsWith('bend')){
    await go('w','the_bend');await shot('bend');await mark('bank');
    await go('se','trellises');await go('ne',bog);await go('w',stairs);
    await go('e',bog);
  }else{
    await go(fern,wood);await shot('wood');
    await go(up,hill);
    assert.equal((await state()).navigation.arrival.entrance,down);
    await mark('ridge');
    for(const [u,v] of [[382,92],[351,50]]){
      await point(x(u),v);
      await until(s=>s.room===hill&&Math.hypot(s.player.x-x(u),s.player.y-v)<5,'山腰');
    }
    await shot('saddle');
    await step(head,async()=>{
      if(touch)return point(x(348),9);
      await page.keyboard.down('w');
      try{await tick(600);}finally{await page.keyboard.up('w');}
    },bog);
    assert.equal((await state()).navigation.arrival.entrance,dip);
  }
  const heap=(await state()).objects.find(o=>o.id==='south_bog:heap');
  assert.equal(heap?.x,x(322));
  await shot('mire');await mark('peat');
  await go(dip,hill);
  assert.equal((await state()).navigation.arrival.entrance,head);
  await go('s','meadow');await go('n',hill);
  assert.equal((await state()).navigation.arrival.entrance,'s');
  await go(down,wood);await go(track,stairs);await go(river,'the_river');
  await mark('home');
}
