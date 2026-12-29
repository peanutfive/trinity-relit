import assert from 'node:assert/strict';

const base='base_of_tower',north='north_of_tower',east='east_of_tower',west='west_of_tower';
const south='south_of_tower',nw='nw_of_tower',ne='ne_of_tower',sw='sw_of_tower';
const inner='tower_nw_road',outer='tower_outer_road',crater='shallow_crater';
const approaches={
  [base]:{nw:[46,143],n:[172,151],e:[425,194],ne:[314,137],w:[45,179],s:[219,231]},
  [nw]:{nw:[72,104],se:[422,221],e:[432,142],s:[161,244]},
  [inner]:{nw:[78,122],se:[407,237]},[outer]:{se:[410,235]},
  [east]:{n:[239,167],s:[237,229],w:[59,175],nw:[106,154],sw:[113,224]},
  [ne]:{w:[433,196],s:[235,195],sw:[345,175]},
  [north]:{e:[58,180],se:[99,148],s:[256,152],w:[412,176],sw:[355,147]},
  [west]:{n:[240,140],e:[431,157],ne:[364,135],se:[337,243]},
  [south]:{w:[64,171],e:[416,171],ne:[351,149],nw:[125,156],n:[241,151]},
  [sw]:{e:[416,163]},[crater]:{w:[55,154],n:[286,118]},
  ne_ranch:{w:[57,88]},nw_ranch:{nw:[43,46]},
};
const clock=t=>18045+(t-173)*15;
const feet=s=>[s.player.x,s.player.y];

export async function playTowerRing({page,touch,entry,bank,load,checkpoint,point,until,state,shot,records,
  perform,tick,watch,road}){
  const covered=new Set();
  const session=touch?await page.context().newCDPSession(page):null;
  const profile=()=>page.evaluate(()=>({points:navigator.maxTouchPoints,coarse:matchMedia('(pointer: coarse)').matches}));
  records.push({profile:await profile()});
  async function run(dir,target){
    // A two-finger menu session detaches after save/load. Renew the coarse pointer profile.
    if(touch){
      const current=await profile();
      if(!current.points&&!current.coarse){
        records.push({detached:current});
        await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      }
    }
    const before=await state(),at=approaches[before.room][dir];
    await tick(560);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(...at);
    const near=await until(s=>!s.navigation.path.length,before.room+' '+dir);
    const m=near.routeMarker;
    assert.equal(m?.exit.dir,dir,before.room+' '+dir+' @ '+feet(near));
    assert.equal(m.exit.target,target);
    const left=(5*3600+29*60+45-before.desertClock.seconds)/15;
    if(target===base && [west,south,nw].includes(before.room) && left>=20 && left<30){
      assert.match(m.text,touch?/来回都要长按跑/:/来回都得赶路/);
    }else if(touch)assert.match(m.text,/长按(?:赶路|跑 2分30秒)/);
    if(!covered.has(before.room))await shot(before.room+'-'+dir);
    const {s,lines}=await perform('run '+dir,async()=>{
      const x=m.left+m.width/2,y=m.top+m.height/2;
      if(!touch){
        await page.keyboard.down('Shift');
        try{await point(x,y);}finally{await page.keyboard.up('Shift');}
        return;
      }
      const b=await page.locator('canvas').boundingBox();
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
      await page.waitForTimeout(620);
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    },{to:target,delta:10});
    assert.match(lines.join(''),/你跑了几分钟/);
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(s.turns));
    records.push({from:before.room,via:feet(near),profile:await profile(),marker:m.text,to:target,arrival:feet(s),time:s.desertClock.seconds});
    covered.add(before.room);
  }
  async function save(name,turn,withGlass=false){
    const before=await state(),data=await checkpoint(name);
    assert.equal(data.turns,turn);
    if(withGlass)assert.equal(data.itemLoc.binoculars,'inventory');
    assert.deepEqual(feet(await state()),feet(before));
    await watch(clock(turn));await shot(name);
  }
  const start=await load(bank);assert.equal(start.turns,221);
  await road('nw','front_yard',{to:'front_yard',delta:1});
  await road('n','ne_ranch',{to:'ne_ranch',delta:1});
  await run('w','nw_ranch');await run('nw',crater);
  await run('w',south);await save('south-with-glass',253,true);
  assert.equal(clock(253),5*3600+20*60+45);
  await run('n',base);await save('tower-with-glass',263,true);

  // Each circuit starts from the same early save, before the desert deadline.
  const circuits={
    pavement:[['nw',nw],['nw',inner],['nw',outer],['se',inner],['se',nw],['e',north],['w',nw],['se',base]],
    eastern:[['e',east],['n',ne],['w',north],['s',base],['n',north],['e',ne],['s',east],['w',base],['ne',ne],['sw',base]],
    western:[['w',west],['ne',north],['se',east],['nw',north],['sw',west],['n',nw],['s',west],['se',south],['nw',west],['e',base]],
    southern:[['s',south],['ne',east],['s',crater],['w',south],['w',sw],['e',south],['e',crater],['n',east],['sw',south],['n',base]],
  };
  for(const [name,route] of Object.entries(circuits)){
    await load(entry);
    for(const [dir,to] of route){
      if(name==='eastern'&&dir==='sw'){
        const [,handle]=await Promise.all([
          run(dir,to),
          page.waitForFunction(()=>{
            const s=JSON.parse(window.render_game_to_text());
            return s.desertFlareDrawn&&s.desertFlareFrame&&{frame:s.desertFlareFrame,player:s.player};
          },null,{timeout:15000})
        ]);
        const {frame:f,player:p}=await handle.jsonValue();
        records.push({flare:f,observer:[p.x,p.y]});
        assert.ok(p.x+16<f.x||p.x-16>f.x+f.w||p.y-55>f.y+f.h,'天光遮挡玩家');
      }else await run(dir,to);
      if(to===outer)await save('outer-road',203);
    }
    await save(name+'-return',173+route.length*10);
  }
  await load(entry);
  for(const [dir,destination] of [['nw',nw],['se',base]]){
    const before=await state(),exit=before.exits.find(e=>e.dir===dir);
    await point(exit.x,exit.y);
    const near=await until(s=>s.routeMarker?.exit.dir===dir&&!s.navigation.path.length,'公路预览 '+dir);
    assert.equal(near.turns,before.turns);
    assert.deepEqual(near.desertClock,before.desertClock);
    await road(dir,destination,{to:destination,delta:20});
  }
  await save('walked-northwest-and-back',213);
  await session?.detach();
}
