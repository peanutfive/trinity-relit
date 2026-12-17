import assert from 'node:assert/strict';

const west='west_of_tower',base='base_of_tower';
const visit=[
  ['climb framework',[118,124],[105,146],/没办法爬上钢架/],
  ['examine framework',[150,76],[119,142],/五十英尺/],
  ['look under barrel',[137,130],[131,145],/悬筒底下没什么异样/],
  ['examine barrel',[143,107],[143,141],/开口、窗户或标记/],
  ['listen to framework',[160,118],[165,143],/钢架没有发出声响/],
];
const feet=o=>[o.x,o.y];
function check(s,room,turns){
  assert.equal(s.turns,turns);assert.equal(s.room,room);assert.equal(s.score,30);
  assert.equal(s.roadrunner.visible,true);assert.equal(s.roadrunner.birdRoom,room);
  const birds=s.objects.filter(o=>o.kind==='companion_bird');
  assert.equal(birds.length,1);
  return {player:feet(s.player),bird:feet(birds[0]),seconds:s.desertClock.seconds};
}

export async function playWestDetail({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch}){
  async function save(name,room,turns){
    const before=check(await state(),room,turns);
    const data=await checkpoint(name);
    assert.deepEqual(check(await state(),room,turns),before);
    records.push({name,...before});await shot(name);return data;
  }
  async function east(){
    await tick(560);await point(429,155);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='e','抵达东出口');
    await shot('east-marker');
    const x=m.left+m.width/2,y=m.top+m.height/2;
    if(!touch){
      await page.keyboard.down('Shift');
      try{await point(x,y);}finally{await page.keyboard.up('Shift');}
      return;
    }
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
      await page.waitForTimeout(625);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }

  const start=await load(entry);
  assert.equal(start.counters.desert_flare_count,1);
  check(await state(),west,271);
  for(const [index,[command,hit,stand,caption]] of visit.entries()){
    const name=command.replaceAll(' ','-');
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        await point(...stand);
        const near=await until(s=>!s.navigation.path.length,'走近 '+command);
        records.push({approach:name,player:feet(near.player),nearby:near.nearby,facing:near.player.facing});
        await shot('near-'+name);assert.equal(near.mode,'exploring');
        await page.keyboard.press('f');
      }
      await until(s=>s.mode==='dialogue',command);
      if(index===0||index===2)await shot(name+'-start');
      await tick(900);
    },{to:west,delta:1,screenshot:name});
    assert.match(lines.join(''),caption);
    records.push({inspected:name,...check(s,west,272+index)});
    if(index===1)await save('west-after-frame',west,273);
  }
  await save('west-after-listening',west,276);
  const {s,lines}=await perform('run e',east,{to:base,delta:10});
  assert.match(lines.join(''),/提前熄灭.*第三道亮光/s);
  assert.equal(lines.join('').match(/第三道亮光/g).length,1);
  assert.deepEqual(check(s,base,286).player,[54,176]);
  const end=await save('tower-after-frame',base,286);
  assert.equal(end.counters.desert_flare_count,3);
  assert.equal(end.counters.desert_flare_seen,3);
  await watch(5*3600+29*60,'tower-time');
}
