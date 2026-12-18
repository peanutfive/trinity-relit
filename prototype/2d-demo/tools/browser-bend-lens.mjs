import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const bend='tower_crossroads_highway',crossing='tower_desert_crossroads',fork='tower_far_south_highway';
const sights={
  [crossing]:{'southeast road':[[325,172],[319,179],76],tower:[[426,62],[371,129],18],mountains:[[331,70],[276,129],10]},
  [fork]:{road:[[136,133],[136,142],62]},
  [bend]:{road:[[273,201],[270,210],77,/西北.*东南|东南.*西北/],
    tower:[[290,97],[291,147],18,/灰色的手指/],mountains:[[398,100],[378,145],10,/东方/]},
};
const clock=t=>19740+15*(t-286);
const feet=s=>[s.player.x,s.player.y];

export async function playBendLens(context){
  const {page,touch,entry,southern,focused,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press}=context;
  const {label}=journeyActions(context);
  async function save(name,focus,turn){
    const saved=await checkpoint(name);
    assert.equal(saved.turns,turn);assert.equal(saved.itemLoc.binoculars,'inventory');
    assert.equal(saved.counters.binoculars_shore_target,focus);
    if(saved.room===bend)assert.equal(saved.counters.desert_flare_count,3);
    records.push({name,focus,turn,feet:feet(await state())});
  }
  async function equip(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
  }
  async function inspect(target,branch,adjust=true,bare=false){
    const before=await state(),room=before.room,turn=before.turns+1;
    const [hit,stand,code,caption]=sights[room][target];
    const name=branch+'-'+target.replace(' ','-')+'-'+turn;
    if(!bare)await equip();
    const command=bare?'examine '+target:'look at '+target+' through binoculars';
    const objects=(await state()).objects;
    const obj=objects.find(o=>o.id===room+':'+target.replace(' ','-'));
    assert.equal(obj?.actions[0].command,command);
    if(room===bend)assert.ok(!objects.some(o=>o.id===bend+':lines'||o.id===bend+':dirt-road'));
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        if((await state()).nearby!==obj.label)await point(...stand);
        const near=await until(v=>!v.navigation.path.length,'走近 '+name);
        assert.equal(near.turns,before.turns);assert.equal(near.nearby,obj.label,name);
        await page.keyboard.press('f');
      }
      await until(v=>v.lastCommand===command&&(bare?v.mode==='dialogue':
        v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05),name);
      await shot(name);
    },{to:room,delta:1});
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(turn));
    const text=lines.join('');
    assert.equal(text.includes('调好焦距'),!bare&&adjust);
    if(bare){assert.match(text,caption);return;}
    assert.match(text,({tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/}[target]??/近了许多/));
    await save(name,code,turn);
  }
  async function travel(branch,focus,reverse=false){
    const [dir,at,arrival,turn]=reverse?['nw',[88,124],[382,247],287]:['se',[422,239],[148,142],286];
    const {s,lines}=await perform('run '+dir,()=>label(dir,at),{to:bend,delta:10});
    assert.match(lines.join(''),/提前熄灭.*第三道亮光/s);
    assert.deepEqual(feet(s),arrival);assert.equal(s.score,reverse?31:30);
    await save('arrived-'+branch,focus,turn);
    const back=await state();
    assert.deepEqual(feet(back),arrival);
    assert.equal(back.routeMarker?.exit.dir,reverse?'se':'nw');
    await shot('arrived-'+branch);
  }
  for(const target of ['southeast road','tower','mountains']){
    const branch=target==='southeast road'?'crossing':target;
    assert.equal((await load(entry)).turns,275);
    await inspect(target,branch);
    await travel(branch,sights[crossing][target][2]);
    const same=branch==='crossing'?'road':target;
    await inspect(same,branch,branch==='crossing');
    await inspect(same,branch,false);
    await inspect(same,branch+'-bare',false,true);
    await watch(clock(289));
  }
  assert.equal((await load(southern)).turns,276);
  await inspect('road','fork');await travel('fork',62,true);
  await inspect('road','fork');await inspect('road','fork',false);await watch(clock(289));

  // Close focus fails without replacing the last successful setting.
  const saved=await load(focused);
  assert.equal(saved.counters.binoculars_shore_target,77);
  const gravel=s=>s.objects.find(o=>o.id===bend+':gravel');
  assert.equal(gravel(await state()),undefined);
  await equip();
  const target=gravel(await state());
  assert.deepEqual([target.x,target.y],[209,211]);
  const {lines}=await perform('look at ground through binoculars',async()=>{
    if(touch)return point(209,211);
    await point(209,188);
    await until(s=>!s.navigation.path.length,'走到砂砾地北侧');
    await page.keyboard.down('ArrowDown');
    try{await until(s=>s.nearby===target.label,'靠近砂砾地');}
    finally{await page.keyboard.up('ArrowDown');}
    await page.keyboard.press('f');
  },{to:bend,delta:1,screenshot:'gravel-near'});
  assert.match(lines.join(''),/这么近.*对焦/);
  await save('after-gravel',77,288);
  await inspect('road','after-gravel',false);
  await watch(clock(289));
}
