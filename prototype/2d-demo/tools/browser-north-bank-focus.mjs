import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const south='south_reservoir', north='north_reservoir', mill='under_windmill';
const points={
  [north]:{water:[[215,106],[234,178]],rim:[[302,107],[302,138]],windmill:[[409,158],[452,113]]},
  [south]:{water:[[181,159],[240,50]]},
};
export async function playNorthBankFocus({cross,load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,watch,shot,source}){
  const touch=device==='touch';
  async function selectGlasses(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const item=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await item.tap();else await item.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function examine(target,{glass=false,focus=false,action,pattern,name}){
    if(glass)await selectGlasses();
    else if((await state()).heldItem)await click('#clear-hand');
    const before=await state(),[ground,hit]=points[before.room][target];
    const water=target==='water'||target==='rim';
    const feet=glass&&water?points[before.room].water[0]:ground;
    const command=action??(glass?'look at '+(water?'reservoir':target)+' through binoculars':'examine '+target);
    const objects=before.objects.filter(o=>o.actions?.some(a=>a.command===command));
    assert.equal(objects.length,1,command);
    const landmark=objects[0];
    if(touch)await point(...hit);
    else{await point(...feet);await until(s=>!s.navigation.path.length&&s.nearby===landmark.label,'靠近实景'+target);await page.keyboard.press('f');}
    const viewed=await until(s=>s.turns===before.turns+1&&s.lastCommand===command&&
      (glass?s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.05:s.mode==='dialogue'),command);
    assert.equal(viewed.room,before.room);assert.deepEqual(viewed.inventory,before.inventory);
    assert.equal(viewed.score,before.score);assert.equal(viewed.desertClock.seconds-before.desertClock.seconds,15);
    if(glass){
      assert.equal(await page.locator('.location').isVisible(),false);
      if(touch){
        const stage=await page.locator('canvas').boundingBox(),dialog=await page.locator('#dialogue').boundingBox();
        assert.ok(dialog.y>=stage.y+stage.height-1);
      }
    }
    await shot(name);
    const lines=await drain();assert.match(lines.join(' '),pattern);
    if(glass)assert.equal(lines.some(l=>l.includes('调好焦距')),focus);
    const done=await state();assert.equal(done.mode,'exploring');assert.ok(await page.locator('.location').isVisible());
    await watch();
    records.push({room:done.room,command,turn:done.turns,time:done.desertClock.display,lines});
  }

  await load(source);
  await cross('se','shallow_crater','nw',[42,140],10,true,[411,258],[[423,266],[438,275]]);
  await cross('se','nw_ranch','nw',[82,71],10,true,[389,256],[[406,267],[422,275]]);
  await cross('e','ne_ranch','w',[57,88],10,true,[426,88],[[446,88],[464,88]]);
  await cross('e',north,'w',[59,92],10,true,[430,96],[[446,96],[461,96]]);
  assert.ok(!(await state()).inventory.includes('binoculars'));
  await examine('windmill',{pattern:/方形|方台/,name:'intact-landing'});
  await examine('water',{pattern:/浑浊/,name:'unaided-water'});
  await examine('rim',{action:'examine reservoir',pattern:/长六十英尺、宽三十英尺/,name:'concrete-rim'});
  await saveReload('north-bank-before-second-look');
  await examine('rim',{action:'look in reservoir',pattern:/盛满了黑沉浑浊的水/,name:'look-over-rim-after-reload'});
  await point(355,74);
  const shoulder=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit.dir==='ne','沿北边沙肩靠近东北出口');
  const marker=shoulder.routeMarker,[fanX,fanY]=points[north].windmill[1];
  assert.ok(fanX<marker.left||fanX>marker.left+marker.width||fanY<marker.top||fanY>marker.top+marker.height,
    '东北口名称遮住北岸风车扇心');
  await shot('northeast-shoulder-and-windmill');
  records.push({room:north,marker:marker.text,box:[marker.left,marker.top,marker.width,marker.height],fan:[fanX,fanY]});

  const played=process.env.PLAYED_EARLY_OPTICS_BANK||join(evidence,'t179-'+device+'-early-recovery','south-bank-played.json');
  const baseline=JSON.parse(await readFile(played)).engine.state;
  await load(played);assert.equal((await state()).room,south);
  await examine('water',{glass:true,focus:true,pattern:/近了许多/,name:'south-bank-water-focused'});
  await cross('ne',mill,'sw',[110,247],10,true,[435,45],[[446,32],[455,18]]);
  await cross('nw',north,'se',[448,231],10,true,[62,32],[[49,24],[36,18]]);
  await examine('water',{glass:true,focus:false,pattern:/近了许多/,name:'north-bank-water-retained'});
  const saved=await saveReload('north-bank-water-focused',undefined,{},baseline);
  const restored=JSON.parse(await readFile(saved)).engine.state;assert.equal(restored.counters.binoculars_shore_target,1);
  await examine('water',{glass:true,focus:false,pattern:/近了许多/,name:'north-bank-water-restored'});
  await examine('rim',{glass:true,focus:false,pattern:/近了许多/,name:'rim-shares-water-focus'});
  await examine('windmill',{glass:true,focus:true,pattern:/近了许多/,name:'north-bank-lens-mill'});
  await examine('windmill',{glass:true,focus:false,pattern:/近了许多/,name:'north-bank-lens-mill-repeat'});
  await examine('windmill',{pattern:/破|倾塌|坍塌/,name:'broken-landing'});
  await examine('water',{pattern:/浑浊/,name:'north-bank-water-close'});
  await saveReload('north-bank-after-rim-and-windmill',undefined,{},baseline);
}
