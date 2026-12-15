import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const south='southern_foothills', north='ranch_foothills', mill='under_windmill';
const intake={
  [south]:{mountains:[418,56],foothills:[373,142]},
  [north]:{mountains:[375,55],foothills:[263,97]},
  tower_eastern_foothills:{mountains:[412,60],foothills:[399,129]},
  highway_eastern_desert:{mountains:[433,99]}, southern_dirt_road:{mountains:[437,98]},
};

export async function playMountainOptics({cross,load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,watch,shot,source,walk,approaches}){
  const touch=device==='touch';
  if(process.argv.includes('--mountain-optics-approach')){
    await load(source);
    const origin=await state();
    assert.ok(origin.inventory.includes('splinter'));
    await cross('se','shallow_crater','nw',[42,140],10,true,[411,258],[[423,266],[438,275]]);
    await cross('se','nw_ranch','nw',[82,71],10,true,[389,256],[[406,267],[422,275]]);
    await cross('e','ne_ranch','w',[57,88],10,true,[426,88],[[446,88],[464,88]]);
    approaches.ne_ranch={s:[[254,201],[249,228],[249,248],[249,275]]};
    approaches.front_yard={se:[[309,194],[352,213],[389,230],[424,246],[446,255],[462,267]]};
    await walk('s','front_yard','n',{moves:1});
    await walk('se','south_reservoir','nw',{moves:1});
    await cross('ne',mill,'sw',[110,247],10,true,[435,45],[[446,32],[455,18]]);
    const early=await state();
    assert.equal(early.turns-origin.turns,42);
    assert.ok(early.inventory.includes('splinter'));
    await saveReload('early-windmill-for-recovery',undefined,{binoculars:'windmill'});
    return;
  }
  async function selectGlasses(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const glasses=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await glasses.tap();else await glasses.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function observe(room,target,shouldFocus,name){
    await selectGlasses();
    const before=await state(),command='look at '+target+' through binoculars';
    const landmark=before.objects.find(o=>o.id===room+':'+target);
    assert.ok(landmark,room+':'+target);
    if(touch){
      const [x,y]=intake[room][target],marker=before.routeMarker;
      if(marker)assert.ok(x<marker.left||x>marker.left+marker.width||y<marker.top||y>marker.top+marker.height,
        '路标遮住实景：'+room+':'+target+' '+JSON.stringify(marker));
      await point(x,y);
    }
    else{
      await point(landmark.x,landmark.y);
      await until(s=>!s.navigation.path.length&&s.nearby===landmark.label,'走到'+landmark.label);
      await page.keyboard.press('f');
    }
    const result=await until(s=>s.lastCommand===command&&s.turns===before.turns+1&&s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.05,command);
    assert.equal(result.room,room);assert.deepEqual(result.inventory,before.inventory);
    assert.equal(result.score,before.score);assert.equal(result.roadrunner.visible,true);
    if(before.desertClock)assert.equal(result.desertClock.seconds-before.desertClock.seconds,15);
    else assert.equal(result.desertClock,null);
    if(touch){
      const canvas=await page.locator('canvas').boundingBox(),dialogue=await page.locator('#dialogue').boundingBox();
      assert.ok(dialogue&&dialogue.y>=canvas.y+canvas.height-1,'竖屏对白留出镜内风景');
    }
    assert.equal(await page.locator('.location').isVisible(),false,'举镜时地名让出取景范围');
    assert.equal(await page.locator('#hand-kit').isVisible(),false,'手中物让出取景范围');
    assert.equal(await page.locator('#foothills-climb').isVisible(),false,'举镜时不应提示攀爬');
    await shot(name+'-'+room+'-'+target);
    const pages=await drain();
    assert.ok(await page.locator('.location').isVisible(),'收镜后恢复地名');
    assert.ok(pages.some(line=>line.includes('一片荒芜')));
    assert.equal(pages.some(line=>line.includes('调好焦距')),shouldFocus);
    await watch();
    records.push({input:touch?'地标触摸':'F',command,room,turn:result.turns,time:result.desertClock?.display??null,refocused:shouldFocus});
  }
  if(process.argv.includes('--mountain-optics-continuation')){
    const path=process.env.PLAYED_EARLY_OPTICS_BANK||join(evidence,'t179-'+device+'-early-recovery','south-bank-played.json');
    const baseline=JSON.parse(await readFile(path)).engine.state;
    assert.equal(baseline.room,'south_reservoir');assert.equal(baseline.itemLoc.binoculars,'inventory');
    assert.ok(Number.isInteger(baseline.counters.desert_clock_arrival_turn));
    const save=name=>saveReload(name,undefined,{},baseline);
    const plain='highway_eastern_desert',dirt='southern_dirt_road',east='tower_eastern_foothills',northeast='ne_of_tower';
    await load(path);
    await cross('e',south,'nw',[73,195],10,true,[428,150],[[445,150],[462,152]]);
    await observe(south,'mountains',true,'before-crossing');
    const hill=await save('early-south-target');
    for(const target of [plain,dirt]){
      for(let i=0;i<24;i++){
        await load(hill);
        if(target===plain){
          await cross('w',[plain,dirt],{[plain]:'se',[dirt]:'e'},{[plain]:[367,239],[dirt]:[421,171]},20,true,[49,201],[[35,204],[18,205]]);
        }else await cross('s',dirt,'ne',[359,147],20,true,[241,244],[[240,256],[237,273]]);
        if((await state()).room===target)break;
      }
      assert.equal((await state()).room,target);
      assert.ok(!(await state()).objects.some(o=>o.id===target+':foothills'));
      await observe(target,'mountains',false,'cross-room-memory');
      await save('early-'+target+'-memory');
      await observe(target,'mountains',false,'restored');
    }
    await load(path);
    await cross('ne',mill,'sw',[110,247],10,true,[435,45],[[446,32],[455,18]]);
    await cross('n',north,'s',[228,236],10,true,[221,66],[[225,52],[232,34]]);
    await observe(north,'mountains',true,'before-crossing');
    await cross('n',east,'s',[235,237],20,true,[145,162],[[134,149],[128,139]]);
    const eastern=await save('early-eastern-with-mountains');
    await observe(east,'mountains',false,'cross-room-memory');
    await observe(east,'foothills',true,'switch');
    await save('eastern-with-foothills');
    await observe(east,'foothills',false,'restored');
    const seen=new Set();
    for(let i=0;i<24&&seen.size<2;i++){
      await load(eastern);
      await cross('s',[north,northeast],'n',{[north]:[130,177],[northeast]:[227,234]},20,true,[235,245],[[235,259],[235,274]]);
      const room=(await state()).room;
      if(!seen.has(room))await save('early-eastern-return-'+room);
      seen.add(room);
    }
    assert.deepEqual(seen,new Set([north,northeast]));
    return;
  }
  for(const [era,folder,rooms] of [['t104','t104-final-portrait-optics',[south]],['timed','t161-windmill-return',[south,north]]]){
    const path=join(evidence,folder,'south-bank-played.json'),baseline=JSON.parse(await readFile(path)).engine.state;
    assert.equal(baseline.room,'south_reservoir');assert.equal(baseline.itemLoc.binoculars,'inventory');
    assert.equal(typeof baseline.counters.desert_clock_arrival_turn==='number',era==='timed');
    for(const room of rooms){
      await load(path);
      if(room===south)await cross('e',room,'nw',[73,195],10,true,[428,150],[[445,150],[462,152]]);
      else{
        await cross('ne',mill,'sw',[110,247],10,true,[435,45],[[446,32],[455,18]]);
        await cross('n',room,'s',[228,236],10,true,[221,66],[[225,52],[232,34]]);
      }
      await observe(room,'mountains',true,era+'-first');
      const file=await saveReload(era+'-'+room+'-focused',undefined,{},baseline);
      const saved=JSON.parse(await readFile(file)).engine.state;
      assert.equal(saved.counters.binoculars_shore_target,10);
      await observe(room,'mountains',false,era+'-restored');
      await observe(room,'foothills',true,era+'-switch');
      await observe(room,'foothills',false,era+'-repeat');
      await click('#clear-hand');
      const before=await state();
      if(touch)await point(...intake[room].foothills);else await page.keyboard.press('f');
      const unaided=await until(s=>s.lastCommand==='examine foothills'&&s.turns===before.turns+1,'收镜后直接看山麓');
      assert.notEqual(unaided.narrative.currentEvent,'ranch_focus');
      const pages=await drain();
      assert.doesNotMatch(pages.join(' '),/调好焦距/);
      records.push({room,command:unaided.lastCommand,turn:unaided.turns});
    }
  }
}
