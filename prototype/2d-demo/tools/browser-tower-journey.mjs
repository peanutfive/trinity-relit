import assert from 'node:assert/strict';

const shed='tower_roadside_shed',fork='tower_far_south_highway',highway='tower_south_highway';
const clock=turn=>18045+15*(turn-173);
const key='key_padlock';

export function journeyActions({page,touch,checkpoint,point,until,state,shot,records,perform,tick,watch,road}){
  async function check(room,turn,score,name){
    const s=await state();
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,score);
    assert.equal(s.desertClock.seconds,clock(turn));
    const feet=[s.player.x,s.player.y];
    records.push({room,turn,score,feet,seconds:s.desertClock.seconds});
    if(!name)return;
    await shot(name);
    const data=await checkpoint(name);
    if(turn>=218)assert.equal(data.itemLoc.binoculars,'inventory');
    if(turn>=263)assert.equal(data.itemLoc[key],turn===263?shed:'inventory');
    const {player}=await state();assert.deepEqual([player.x,player.y],feet);
    await watch(clock(turn));
  }
  async function label(dir,at,run=true){
    await tick(560);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(...at);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'赶路 '+dir);
    const x=m.left+m.width/2,y=m.top+m.height/2;
    if(!run)return point(x,y);
    if(!touch){
      await page.keyboard.down('Shift');
      try{await point(x,y);}finally{await page.keyboard.up('Shift');}
      return;
    }
    const b=await page.locator('canvas').boundingBox(),session=await page.context().newCDPSession(page);
    try{
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
      await page.waitForTimeout(620);
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await session.detach();}
  }
  async function previewLateWalk(dir){
    const before=await state();
    const exit=before.exits.find(e=>e.dir===dir);
    await point(exit.x,exit.y);
    const near=await until(s=>s.routeMarker?.exit.dir===dir&&!s.navigation.path.length,'临近时限先看路 '+dir);
    assert.equal(near.room,before.room);
    assert.equal(near.turns,before.turns);
    assert.deepEqual(near.desertClock,before.desertClock);
    assert.deepEqual(near.inventory,before.inventory);
    assert.match(near.routeMarker.text,/只[够能].*跑去.*来不及折返/);
    await shot('late-warning');
    return near;
  }
  async function travel(dir,at,room,turn,score,name){
    if(at)await perform('run '+dir,()=>label(dir,at));
    else await road(dir,room);
    await check(room,turn,score,name);
  }
  async function retrieveGlasses(){
    await travel('e',[426,88],'ne_ranch',203,29);
    await travel('s',null,'front_yard',204,29);
    await travel('se',null,'south_reservoir',205,29);
    await travel('ne',[430,56],'under_windmill',215,29,'windmill-foot');

    async function pool(command,at,room,turn,score,name){
      await tick(560);
      await perform(command,async()=>{
        await point(...at);
        if(room==='reservoir'&&command==='take binoculars'){
          await until(v=>v.narrative.currentEvent==='ranch_fall'&&v.narrative.elapsed>=.9,'翻板');
          await shot('fall');
        }
      });
      await check(room,turn,score,name);
    }
    await pool('u',[274,110],'windmill',216,29);
    await pool('take binoculars',[174,110],'reservoir',216,29);
    await pool('d',[333,141],'underwater',217,29);
    await pool('take binoculars',[320,161],'underwater',218,30);
    await shot('glasses-recovered');
    await point(357,181);await until(s=>!s.navigation.path.length,'离开淤泥');
    await pool('u',[357,181],'reservoir',219,30);
    await pool('s',[236,222],'edge_reservoir',220,30);
    await pool('d',[234,222],'south_reservoir',221,30,'south-with-glasses');
  }
  return {check,label,travel,retrieveGlasses,previewLateWalk};
}

export async function playTowerJourney(context){
  const {page,touch,entry,load,point,until,state,shot,records,click,press,perform,menu,tick,finishEnding}=context;
  const {check,label,travel,retrieveGlasses}=journeyActions(context);
  async function north(at,stage){
    const [result,handle]=await Promise.all([
      perform('run n',()=>label('n',at)),
      page.waitForFunction(id=>{
        const v=JSON.parse(window.render_game_to_text());
        if(v.desertFlare!==id||!v.desertFlareDrawn)return false;
        const canvas=document.querySelector('canvas').getBoundingClientRect();
        const box=document.querySelector('#dialogue').getBoundingClientRect();
        const panel={x:(box.left-canvas.left)*480/canvas.width,y:(box.top-canvas.top)*288/canvas.height,
          w:box.width*480/canvas.width,h:box.height*288/canvas.height};
        const {x,y}=v.player,bird=v.objects.find(o=>o.kind==='companion_bird');
        return {stage:id,sky:v.desertFlareFrame,panel,player:[x,y],bird:bird&&[bird.x,bird.y]};
      },stage,{timeout:20000})
    ]);
    const view=await handle.jsonValue();records.push(view);
    const {panel,sky,player,bird}=view;
    const clear=(a,b)=>a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y;
    assert.ok(clear(sky,panel),'对白遮挡第 '+stage+' 道亮光');
    for(const [[x,y],w,h] of [[player,20,36],[bird,24,16]]){
      const body={x:x-w/2,y:y-h,w,h};
      assert.ok(clear(sky,body)&&clear(panel,body),'第 '+stage+' 道亮光遮挡人物或走鹃');
    }
    return result;
  }
  async function arrows(keys,done){
    for(const k of keys)await page.keyboard.down(k);
    try{
      const s=await until(done,'东南坡道 '+keys.join('+'));
      records.push({keys,room:s.room,feet:[s.player.x,s.player.y]});
    }finally{for(const k of keys)await page.keyboard.up(k);}
  }
  async function firstRoads(keepRunning){
    const turn=keepRunning?193:203;
    await load(entry);await check('base_of_tower',173,29);
    records.push({secondRoad:touch?(keepRunning?'long-press':'tap'):(keepRunning?'Shift held':'Shift released')});
    if(touch){
      await travel('se',[411,258],'shallow_crater',183,29);
      await perform(keepRunning?'run se':'se',()=>label('se',[389,256],keepRunning));
    }else{
      await tick(560);await point(411,258);
      await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='se','接近塔脚东南口');
      const diagonal=['ArrowRight','ArrowDown'];
      await page.keyboard.down('Shift');
      try{
        await perform('run se',()=>arrows(diagonal,v=>v.room!=='base_of_tower'));
        await check('shallow_crater',183,29);
        if(!keepRunning)await page.keyboard.up('Shift');
        await tick(560);
        await arrows(['ArrowRight'],v=>v.player.x>=270);
        await arrows(['ArrowDown'],v=>v.player.y>=186);
        await arrows(['ArrowRight'],v=>v.player.x>=v.player.y+119);
        await arrows(diagonal,v=>v.player.y>=234);
        await arrows(['ArrowRight'],v=>v.player.x>=v.player.y+132||v.player.x>=379);
        await perform(keepRunning?'run se':'se',()=>arrows(diagonal,v=>v.room!=='shallow_crater'));
      }finally{if(keepRunning)await page.keyboard.up('Shift');}
    }
    await check('nw_ranch',turn,29,keepRunning?undefined:'walk-after-sprint');
    if(keepRunning)await shot('continuous-sprint');
  }
  // No time, bag, save or other command between the two movements.
  await firstRoads(false);
  await firstRoads(true);
  await retrieveGlasses();
  await travel('sw',[121,226],'southern_foothills',231,30);
  await travel('s',[237,240],'southern_dirt_road',251,30);
  await travel('nw',null,fork,252,30);
  await travel('s',[236,240],shed,262,30,'before-shelter');

  if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
  else await page.keyboard.press('i');
  await press(page.getByRole('button',{name:'望远镜',exact:true}));
  assert.equal((await state()).turns,262);
  if(touch)await point(404,120);
  else{
    await point(370,157);await until(s=>!s.navigation.path.length&&s.nearby==='覆土掩体','靠近掩体');
    await page.keyboard.press('f');
  }
  let v=await until(s=>s.mode==='dialogue','看掩体');
  assert.equal(v.lastCommand,'look at shelter through binoculars');
  const lines=[];
  while(v.mode==='dialogue'){
    lines.push(v.dialogue.text);
    if(v.dialogue.page===v.dialogue.total)break;
    await click('#next');v=await state();
  }
  assert.match(lines.join(''),/钢钥匙/);records.push({command:v.lastCommand,lines});
  await check(shed,263,33);
  await perform('ask roadrunner for key',()=>click('#shed-key-ask'),{delta:0});
  await check(shed,263,36,'key-delivered');
  const item=(await state()).objects.find(o=>o.itemId===key);
  await perform('take steel key',async()=>{
    if(touch)return point(...(item.drawAt??[item.x,item.y]));
    await page.keyboard.down('a');
    try{await until(v=>v.nearby===item.label,'靠近钥匙');}finally{await page.keyboard.up('a');}
    await page.keyboard.press('f');
  });
  await check(shed,264,37,'key-in-hand');
  await north([215,151],1);await check(fork,274,37,'northbound-fork');
  await north([240,142],2);await check(highway,284,37,'last-highway');
  const last=await state();
  const {s,lines:end}=await north([154,147],3);
  assert.equal(s.mode,'ending');assert.equal(s.turns,289);assert.equal(s.room,highway);assert.equal(s.score,37);
  assert.equal(s.desertClock.seconds,clock(289));assert.match(end.join(''),/第三道亮光/);
  for(const id of [key,'binoculars'])assert.ok(s.inventory.includes(id));
  assert.ok(s.flags.includes('desert_time_terminal_river'));
  await finishEnding(s,last,'northbound');
  await check(highway,284,37,'after-ending');
}
