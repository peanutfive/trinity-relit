import assert from 'node:assert/strict';

const base='base_of_tower',west='west_of_tower',bend='nw_of_tower',
  south='south_of_tower',pit='shallow_crater',flank='sw_of_tower';
// Screen-space endpoints on the painted paths and the feet on each return.
// Start from a real export. A destination is never assigned by the test.
const roads={
  [base]:{
    w:[16,187,west,418,157],nw:[16,131,bend,407,212],
    se:[438,275,pit,42,140],s:[218,275,south,241,151],sw:[100,275,flank,403,117],
  },
  [pit]:{nw:[55,110,base,382,250],w:[16,144,south,424,171]},
  [south]:{
    n:[240,115,base,218,238],e:[464,171,pit,61,159],
    nw:[93,122,west,337,243],w:[16,171,flank,426,163],
  },
  [west]:{
    n:[241,120,bend,175,239],e:[466,153,base,54,176],
    s:[164,276,flank,217,135],se:[361,274,south,123,149],
  },
  [bend]:{s:[156,274,west,228,147],se:[461,236,base,56,146]},
  [flank]:{n:[221,99,west,191,231],ne:[440,96,base,146,243],e:[464,164,south,56,171]},
};

export async function playTowerJunctions(ctx,route){
  const {page,state,load,point,until,act,sign,tick,mark,shot,sprint,preview,check,follow,touch}=ctx;
  const first=await state();
  const path=route.slice('--track-ring-'.length);
  const price=touch?/长按跑 2分30秒/:/步行 5分/;
  const turn=async(dir,match=price)=>{
    const s=await state(),[x,y]=roads[s.room][dir],name=s.room+'-'+dir;
    const panel=await preview(dir,[x,y],match,name);
    const sights=s.room===base?[[119,138],[55,92],[80,104],[107,201],[175,169],[238,202],[16,131],[16,187],[100,275],[218,275],[438,275]]:
      s.room===pit?[[112,35],[153,117],[16,144],[55,110]]:
      s.room===west?[[140,107],[161,129],[177,229],[438,66]]:[];
    for(const [px,py] of sights)assert.ok(px<panel.left||py<panel.top||
      px>panel.left+panel.width||py>panel.top+panel.height,name+' 盖住 '+[px,py]);
    const hint=await page.locator('#hint').boundingBox();
    if(hint && hint.width && hint.height){
      const view=await page.locator('canvas').boundingBox();
      const left=view.x+panel.left*view.width/480,top=view.y+panel.top*view.height/288;
      assert.ok(left>=hint.x+hint.width || left+panel.width*view.width/480<=hint.x ||
        top>=hint.y+hint.height || top+panel.height*view.height/288<=hint.y,name+' 与互动提示重叠');
    }
    return panel;
  };
  const travel=async(dir,method='sprint')=>{
    await tick(550);
    const s=await state(),[x,y,next,fx,fy]=roads[s.room][dir];
    if(method==='sprint')await sprint(dir,null,next,10);
    if(method==='hold')await act('run '+dir,follow(x,y),next,{cost:10});
    if(method==='walk')await act(dir,[x,y],next,{cost:20});
    await check(s.desertClock.seconds+(method==='walk'?300:150),fx,fy);
    assert.ok((await state()).roadrunner.visible);
  };
  const center=async()=>{
    await tick(550);await point(238,202);
    const s=await until(s=>!s.navigation.path.length,'回到梯前的路口');
    assert.equal(s.room,base);assert.equal(s.turns,first.turns);
    assert.equal(s.routeMarker,null);
  };
  const spokes={crater:['se','nw'],south:['s','n'],west:['w','e']};
  if(path==='glass'||spokes[path]){
    const late=path==='glass';
    await check(late?19395:18795);
    for(const [out,back] of late?Object.values(spokes):[spokes[path]]){
      await load();await center();
      if(path==='south'){
        await turn('sw');
        assert.match(await page.locator('#hint').textContent(),/观察/);
        await center();
      }
      await turn(out,late?/来回都/:price);
      if(out==='se'){
        await center();
        await turn(out,late?/来回都/:price);
      }
      await travel(out,late?'sprint':'walk');
      await sign(back,late?/来不及折返/:price);
      await mark('via-'+out);
      await travel(back,late?'hold':'sprint');
      await sign(out,late?/赶路也来不及/:/往返至少/);
      await mark('back-'+out);
      if(late){
        await load();await center();await turn(out,/来回都/);
        await travel(out,'walk');
        await sign(back,/赶路也来不及/);
        await shot('late-'+out);
      }
    }
    return;
  }
  if(path==='switch'){
    await sign('nw',price);
    await turn('w');await turn('nw');await turn('w');
    await travel('w');await turn('n');await travel('n','hold');
    await mark('to-tower');await turn('se');await travel('se');
    await mark('crater');
    return;
  }
  const steps=path==='fork'?['w','n','s','se','nw','e','nw','se']:['sw','n','s','e','w','ne','s','e'];
  if(path==='fork'){
    await turn('nw');await turn('w');await turn('nw');
  }
  for(const [i,dir] of steps.entries()){
    const before=await state(),m=before.routeMarker;
    if(!m||m.exit.dir!==dir)await turn(dir);
    else await sign(dir,price);
    await travel(dir,i%2?'hold':'sprint');
    if(i===3||i===steps.length-1)await mark(path+'-'+i);
  }
}
