import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const sw='sw_of_tower',paved='tower_southwest_road',west='west_of_tower',nw='nw_of_tower';
const focus={trail:74,road:75,mountains:10,lines:64,tower:18};
const hits={
  [sw]:{road:[168,181],trail:[216,130],lines:[301,120],tower:[421,62],mountains:[340,69]},
  [paved]:{road:[186,188],lines:[278,129],tower:[430,68],mountains:[376,70]},
  [west]:{trail:[176,232]},[nw]:{road:[142,148]},
};
const clock=t=>19740+15*(t-286);
const first=['sw',[136,252],sw,[403,117]],second=['sw',[60,233],paved,[399,104]];
const toWest=['n',[226,138],west,[191,231]];

export async function playSouthwestLens(context){
  const {page,touch,entry,south,load,point,until,state,tick,shot,records,perform,menu,click,press,checkpoint,watch}=context;
  const {label}=journeyActions(context);
  const session=touch?await page.context().newCDPSession(page):null;
  async function run(dir,at,to,feet){
    // The detached two-finger menu session can reset Chromium's device profile.
    if(touch){
      const profile=await page.evaluate(()=>[navigator.maxTouchPoints,matchMedia('(pointer: coarse)').matches]);
      if(!profile[0]&&!profile[1]){
        records.push({detached:profile});
        await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      }
    }
    const before=await state();
    await tick(560);
    if((await state()).routeMarker?.exit.dir!==dir)await point(...at);
    const near=await until(v=>!v.navigation.path.length&&v.routeMarker?.exit.dir===dir,'靠近 '+before.room+' '+dir);
    assert.equal(near.turns,before.turns);assert.equal(near.routeMarker.exit.target,to);
    if(touch)assert.match(near.routeMarker.text,/长按赶路/);
    records.push({room:near.room,turn:near.turns,marker:near.routeMarker.text,dir,to});
    await shot('route-'+before.room+'-'+dir+'-'+before.turns);
    const {s,lines}=await perform('run '+dir,()=>label(dir,at),{to,delta:10});
    assert.deepEqual([s.player.x,s.player.y],feet);
    assert.equal(s.desertClock.seconds,clock(s.turns));
    if(s.turns>=286)assert.match(lines.join(''),/提前熄灭.*第三道亮光/s);
  }
  async function inspect(target,adjust=true,bare=false){
    const before=await state(),room=before.room,turn=before.turns+1;
    const name=(bare?'bare-':'')+room+'-'+target+'-'+turn;
    if(!bare){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'望远镜',exact:true}));
    }
    const command=bare?'examine lines':'look at '+target+' through binoculars';
    const obj=(await state()).objects.find(o=>o.id===room+':'+target);
    assert.equal(obj?.actions[0].command,command);
    if(room===sw&&target==='lines'){
      const mountains=before.objects.find(o=>o.id===sw+':mountains');
      assert.ok(Math.hypot(obj.x-mountains.x,obj.y-mountains.y)>obj.radius+mountains.radius);
    }
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hits[room][target]);
      else{
        // Stand just beyond the painted ground targets; clicking them would bypass F.
        const stand=room===sw&&target==='trail'?[224,137]:room===paved&&target==='road'?[197,176]:[obj.x,obj.y];
        if((await state()).nearby!==obj.label)await point(...stand);
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'走近 '+name);
        assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
      }
      await until(v=>v.lastCommand===command&&(bare?v.mode==='dialogue':
        v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05),name);
      await shot(name);
    },{to:room,delta:1});
    assert.equal(s.desertClock.seconds,clock(turn));assert.equal(s.score,30);
    assert.deepEqual(s.inventory,before.inventory);
    const text=lines.join('');
    assert.equal(text.includes('调好焦距'),!bare&&adjust);
    if(bare){assert.match(text,/这些线缆看上去没什么特别/);return;}
    assert.match(text,({tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/}[target]??/近了许多/));
    if(target==='road')assert.match(text,room===nw?/西北公路/:/西南公路/);
    const data=await checkpoint(name),code=room===nw?62:focus[target];
    assert.equal(data.counters.binoculars_shore_target,code);assert.equal(data.itemLoc.binoculars,'inventory');
    records.push({room,turn,target,adjust,code});
  }
  for(const legs of [1,2]){
    await load(entry);await run(...first);if(legs===2)await run(...second);
    await inspect('lines',false,true);
  }
  for(const target of Object.keys(focus)){
    await load(entry);await run(...first);await inspect(target);
    await run(...(target==='trail'?toWest:second));
    const data=await checkpoint('carried-'+target);
    assert.equal(data.turns,287);assert.equal(data.counters.binoculars_shore_target,focus[target]);
    await inspect(target,false);await watch(clock(288));
  }
  assert.equal((await load(south)).turns,253);
  await run('w',[64,171],sw,[426,163]);await inspect('road');
  await run(...toWest);await run('n',[240,140],nw,[175,239]);
  await inspect('road');await watch(clock(285));
  await session?.detach();
}
