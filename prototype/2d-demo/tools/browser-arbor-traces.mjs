import assert from 'node:assert/strict';

export async function playTrees(ctx,route,{step,road}){
  const {choose,mark,shot,click,point,touch,page,until,state,saved}=ctx;
  const arch='trellises',garden='arboretum',stairs='bottom_of_stairs';
  const right='arborvitaes_n',left='arborvitaes_s';
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const spots={};
  const cargo={bandage:['bandage',/^绷带/],spade:['spade',/^铲子/]};
  async function find(id){
    const s=await state(),list=s.objects.filter(o=>o.itemId===id);
    assert.equal(list.length,1);
    return list[0];
  }
  async function put(id,room){
    const [noun,label]=cargo[id];
    await choose(label);
    const at=await state();
    await step('drop '+noun,()=>touch?click('#put-down'):page.keyboard.press('g'),room);
    const item=await find(id);
    const gap=Math.hypot(item.x-at.player.x,item.y-at.player.y);
    assert.ok(gap>=14 && gap<=52,id+' '+gap);
    assert.equal((await saved()).itemLoc[id],room);
    spots[id]=item;
  }
  async function retrieve(id,room,flipped){
    const p=await find(id),q=spots[id];
    assert.equal(p.x,flipped?480-q.x:q.x);
    assert.equal(p.y,q.y);
    assert.equal((await state()).room,room);
    assert.equal((await state()).flipped,flipped);
    await shot('found-'+id);
    const loc=p.pointerShape;
    if(id==='bandage'&&flipped){
      const before=await state();
      await point(loc.x+15,loc.y-4);
      await until(s=>Math.hypot(s.player.x-loc.x-15,s.player.y-loc.y+4)<6,'物品旁边能走');
      assert.equal((await state()).turns,before.turns);
    }
    await step('take '+cargo[id][0],[loc.x,loc.y],room);
    assert.equal((await saved()).itemLoc[id],'inventory');
    assert.ok(!(await state()).objects.some(o=>o.itemId===id));
  }
  const cross=async (up,down)=>{
    await go(up,up==='n'?'north_arbor':'south_arbor');
    await go('u','top_of_arbor');
    await go(down,down==='n'?'north_arbor':'south_arbor');
    await go('d',garden);
  };
  const twice=route.endsWith('circle'),north=route.endsWith('north');
  await go('nw',stairs);await go('s',arch);await go('se',right);
  await point(185,90);
  await until(s=>Math.hypot(s.player.x-185,s.player.y-90)<5,'崖柏弯道');
  await put('bandage',right);await shot('placed');await mark('first');
  await go('w',garden);await go('w',left);
  assert.ok(!(await state()).objects.some(o=>o.itemId==='bandage'));
  await point(301,175);
  await until(s=>Math.hypot(s.player.x-301,s.player.y-175)<5,'树篱内侧');
  await put('spade',left);await go('e',garden);
  if(twice){
    await cross('n','n');
    assert.equal((await state()).flipped,false);
  }
  if(north)await cross('n','s');else await cross('s','n');
  assert.equal((await state()).flipped,true);
  await mark('opposite');
  if(twice){
    await cross('n','s');
    assert.equal((await state()).flipped,false);
  }
  await go(twice?'w':'e',left);
  await retrieve('spade',left,!twice);
  await go(twice?'e':'w',garden);await go(twice?'e':'w',right);
  await mark('revisit');
  await retrieve('bandage',right,!twice);
  await go(twice?'nw':'ne',arch);
  await go('n',stairs);await go(twice?'se':'sw','the_river');
  const end=await state();
  assert.equal(end.turns,twice?183:175);
  assert.ok(['spade','bandage','silver_coin'].every(id=>end.inventory.includes(id)));
  await mark('returned');
}
