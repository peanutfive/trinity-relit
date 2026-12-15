import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater';
const spot=(safe,feet,hit)=>({safe,feet,hit});
const deckDown=spot([285,122],[299,132],[313,174]);
const deckGlasses=spot([204,114],[189,112],[174,110]);
const submergedGlasses=spot([290,184],[309,173],[320,161]);
const reflection=spot([71,100],[58,83],[26,85]);
const shore=spot([236,185],[236,202],[236,222]);
const fromRim=spot([236,165],[236,140],[236,129]);
const downstairs=spot([239,185],[234,197],[234,222]);
const upstairs=spot([233,151],[235,139],[235,128]);
const rimWater=spot([187,159],[170,143],[146,63]);
const rimWall=spot([317,155],[335,140],[369,127]);
const bankWater=spot([166,165],[181,159],[240,48]);
const bankWall=spot([291,151],[307,145],[309,98]);
const mill=spot([360,131],[377,110],[409,81]);
const optics='look at reservoir through binoculars';

export async function playReservoirViews({cross,load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,shot,walkWithKeys}){
  const touch=device==='touch';
  const file=join(process.env.PLAYED_LANDING_DIR||join(evidence,'t183-landing-inspection-played'),device+'-intact-landing-before-inspection.json');
  const initial=JSON.parse(await readFile(file)).engine.state;
  assert.equal(initial.room,'windmill');assert.equal(initial.itemLoc.splinter,'inventory');
  assert.equal(initial.itemLoc.binoculars,'windmill');
  async function move(x,y){
    const before=await state();
    await point(x,y);
    await until(s=>!s.navigation.path.length&&Math.hypot(s.player.x-x,s.player.y-y)<5,'走到地面 '+[x,y]);
    assert.equal((await state()).turns,before.turns);
  }
  async function use(at,command,{to,cost=1,pattern,name,focus,warningPage}={}){
    const before=await state(),target=to??before.room;
    const obj=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(obj,before.room+' 应有 '+command);
    if(touch){await point(...(at?.hit??[obj.pointerShape.x,obj.pointerShape.y]));}
    else{
      if(at){
        await point(...at.safe);await until(s=>!s.navigation.path.length,'走近'+obj.label);
        await walkWithKeys(before.room,[at.feet]);
      }
      assert.equal((await state()).nearby,obj.label,'F 应选中'+obj.id);
      await page.keyboard.press('f');
    }
    const after=await until(s=>s.room===target&&s.lastCommand===command&&s.turns===before.turns+cost&&
      (focus===undefined||s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.05),before.room+' '+command);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,cost*15);
    if(touch&&[pool,bottom].includes(target)&&after.mode==='dialogue'){
      const stage=await page.locator('canvas').boundingBox();
      const dialog=await page.locator('#dialogue').boundingBox();
      assert.ok(dialog.y>=stage.y+stage.height-1,'竖屏的水下对白应在画面下方');
    }
    if(focus!==undefined)assert.equal(await page.locator('.location').isVisible(),false);
    if(name)await shot(name);
    const lines=[];
    if(warningPage){
      lines.push((await state()).dialogue.text);
      await click('#next');
      await until(s=>s.mode==='dialogue'&&s.dialogue.text.includes('憋不住'),'翻到呼吸警告');
      await shot('last-breath-warning');
    }
    lines.push(...await drain());
    if(pattern)assert.match(lines.join(' '),pattern);
    if(focus!==undefined){
      assert.equal(lines.some(l=>l.includes('调好焦距')),focus);
      assert.ok(await page.locator('.location').isVisible());
    }
    records.push({from:before.room,to:target,input:touch?'touch':'F',command,delta:cost,time:after.desertClock.display,lines});
    return after;
  }
  async function selectGlasses(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const btn=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await btn.tap();else await btn.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function lookAtWall(at){
    await use(at,'examine reservoir',{pattern:/长六十英尺/});
    await use(at,'look in reservoir',{pattern:/黑沉浑浊/});
  }

  if(process.argv.includes('--submerged-views')){
    const glow=spot([282,104],[300,86],[300,86]);
    const sediment=spot([249,204],[265,222],[265,222]);
    await load(file,{birdVisible:false});
    await use(deckGlasses,'take binoculars',{to:pool,cost:0});
    await use(null,'d',{to:bottom});
    assert.ok((await state()).objects.some(o=>o.itemId==='splinter'));
    await use(glow,'look up',{pattern:/从这里往上看，几乎什么也看不清/,name:'first-look-up'});
    assert.doesNotMatch(records.at(-1).lines.join(' '),/憋不住/);
    await use(sediment,'examine bottom',{pattern:/快憋不住气了/,name:'second-look-bottom',warningPage:true});
    assert.match(records.at(-1).lines.join(' '),/几英尺外便什么也看不清/);
    await shot('bottom-after-reading-warning');
    const lost=Object.fromEntries(Object.entries(initial.itemLoc)
      .filter(([,v])=>v==='inventory'||v==='windmill').map(([k])=>[k,'underwater']));
    await saveReload('bottom-last-breath',undefined,lost,initial);
    await use(glow,'look up',{to:pool,pattern:/拼命划回了水面/,name:'surface-on-third-look'});
    await saveReload('surface-after-last-breath',undefined,lost,initial);
    await use(null,'d',{to:bottom});
    const firstDiveScore=(await state()).score;
    await use(submergedGlasses,'take binoculars',{pattern:/拾起/,name:'retrieved-after-resurfacing'});
    assert.equal((await state()).score,firstDiveScore+1);
    await move(357,181);
    await use(null,'u',{to:pool});
    await use(null,'d',{to:bottom});
    const dive=await state();
    assert.ok(dive.inventory.includes('binoculars'));
    assert.ok(!dive.objects.some(o=>o.itemId==='binoculars'));
    assert.ok(dive.objects.some(o=>o.itemId==='splinter'));
    await shot('returned-to-cleared-bottom');
    await use(null,'u',{to:pool});
    return;
  }

  await load(file,{birdVisible:false});
  await use(deckDown,'d',{to:'under_windmill'});
  await cross('sw',bank,'ne',[428,62],10,true,[87,261],[[79,269],[69,275]]);
  await saveReload('south-bank-before-glasses',undefined,{},initial);
  await use(bankWater,'examine water',{pattern:/踮起脚/,name:'shore-water-before-glasses'});
  await use(mill,'examine windmill',{pattern:/方形木台/,name:'shore-windmill-intact'});
  await lookAtWall(bankWall);
  await use(upstairs,'u',{to:rim,pattern:/台阶/});
  await use(downstairs,'d',{to:bank,pattern:/台阶/});

  await load(file,{birdVisible:false});
  await use(deckGlasses,'take binoculars',{to:pool,cost:0});
  await use(reflection,'examine water',{pattern:/浑浊的水下几乎什么也看不清/,name:'swimmer-reflection'});
  await move(283,156);
  await use(null,'d',{to:bottom});
  assert.ok((await state()).objects.some(o=>o.itemId==='splinter'));
  const before=await state();
  await use(submergedGlasses,'take binoculars',{name:'glasses-on-bottom'});
  assert.equal((await state()).score,before.score+1);
  await move(357,181);
  await use(null,'u',{to:pool});
  await selectGlasses();
  await use(reflection,optics,{pattern:/近了许多/,focus:true,name:'swimmer-lens'});
  await use(shore,'s',{to:rim});
  await use(rimWater,optics,{pattern:/近了许多/,focus:false,name:'rim-lens'});
  await lookAtWall(rimWall);
  await click('#clear-hand');
  await use(rimWater,'examine water',{pattern:/浑浊的水下几乎什么也看不清/,name:'rim-water'});
  await use(fromRim,'n',{to:pool});
  await use(shore,'s',{to:rim});
  await use(downstairs,'d',{to:bank,pattern:/台阶/});
  const fallen=Object.fromEntries(Object.entries(initial.itemLoc).filter(([,v])=>v==='inventory').map(([k])=>[k,'underwater']));
  await saveReload('south-bank-after-recovery',undefined,{...fallen,binoculars:'inventory'},initial);
  assert.ok(!(await state()).heldItem);
  await use(bankWater,optics,{pattern:/近了许多/,focus:false,name:'south-bank-lens'});
  await lookAtWall(bankWall);
  await use(mill,'look at windmill through binoculars',{pattern:/近了许多/,focus:true,name:'south-bank-windmill-lens'});
}
