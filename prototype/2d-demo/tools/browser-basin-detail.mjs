import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const north=['n','bathroom',[228,83],[228,45]],south=['s','spare_room',[236,205],[236,252]];
const spareWall=[[378,78],[378,32]],wall=[[331,111],[331,51]];
const spareFloor=[[311,225],[311,242]],floor=[[314,201],[311,220]],sink=[[215,111],[199,78]];

export async function playBasinDetail({start,save,load,state,action,inspect,equip,clear,click,shot,page,device,point,
  crossRooms,menu,walkWithKeys}){
  async function checkpoint(name,focus,bandage='inventory'){
    const path=await save(name,{bandage});
    assert.equal(JSON.parse(await readFile(path)).engine.state.counters.binoculars_shore_target,focus,name);
    return path;
  }
  async function lens(subject,place,focus,photo){
    await equip();
    await inspect('look at '+subject+' through binoculars',...place,{focus,photo});
  }
  async function bowl(next,caption=/霉斑/){
    await clear();
    await inspect('examine sink',...sink,{next,caption});
  }
  async function surface(next){
    await bowl('#basin-surface');
    await action('examine mildew',()=>click('#basin-surface'),{next,caption:/霉斑/});
  }
  async function deposit(){
    const touch=device==='touch';
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const cloth=page.getByRole('button',{name:'绷带',exact:true});
    if(touch)await cloth.tap();else await cloth.click();
    await action('put bandage in sink',async()=>{
      if(touch)return point(...sink[1]);
      await walkWithKeys('bathroom',[sink[0]]);
      assert.equal((await state()).nearby,'洗手池');
      await page.keyboard.press('f');
    },{lost:['bandage']});
  }

  await start('t238-verified','spare-before-map','spare_room');
  await lens('wall',spareWall,true);await crossRooms([north]);
  await lens('wall',wall,false,'bathroom-retains-wall');
  await checkpoint('bathroom-at-wall',28);
  await lens('floor',floor,true,'bathroom-floor');
  await checkpoint('bathroom-at-floor',24);await crossRooms([south]);
  await lens('floor',spareFloor,false,'spare-retains-floor');
  await crossRooms([north]);await lens('floor',floor,false);
  await checkpoint('bathroom-after-return',24);

  await start('t234-final','early-bathroom-with-bandage','bathroom');
  const entry=await checkpoint('bathroom-before-porcelain',1);
  await bowl('#basin-under');await shot('bathroom-basin-first-look');
  await action('look under sink',()=>click('#basin-under'),{next:'#basin-behind',caption:/异样|异常|特别/});
  await shot('bathroom-basin-under');
  await action('look behind sink',()=>click('#basin-behind'),{caption:/没|无|空/});
  await surface('#basin-smell');await shot('bathroom-mildew');
  await action('smell mildew',()=>click('#basin-smell'),{caption:/洗手池|水池|气味/});
  await surface('#basin-drain');
  await action('look at drain through binoculars',()=>click('#basin-drain'),{focus:true,photo:'bathroom-drain'});
  await checkpoint('bathroom-at-drain',42);
  await bowl('#basin-focus');
  await action('look at sink through binoculars',()=>click('#basin-focus'),{focus:false});

  await load(entry);await deposit();
  await bowl('#basin-inspect-bandage',/绷带/);await shot('bathroom-cloth-before-inspection');
  await action('examine bandage',()=>click('#basin-inspect-bandage'),{caption:/灰布/,next:'#basin-focus-bandage'});
  await shot('bathroom-cloth-inspection');
  await action('look at bandage through binoculars',()=>click('#basin-focus-bandage'),{focus:true,photo:'bathroom-cloth-focus'});
  await checkpoint('bathroom-after-cloth-inspection',46,'ranch_basin');
  await surface('#basin-drain');
  await action('look at drain through binoculars',()=>click('#basin-drain'),{focus:true,photo:'bathroom-cloth-and-drain'});
  await checkpoint('bathroom-cloth-after-drain',42,'ranch_basin');
  await bowl('#basin-take-bandage',/绷带/);
  await action('take bandage from sink',()=>click('#basin-take-bandage'),{gained:['bandage']});
  await checkpoint('bathroom-after-cloth-recovery',42);
}
