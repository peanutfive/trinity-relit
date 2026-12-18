import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const west='west_of_tower',nw='nw_of_tower',paved='tower_nw_road';
const focus={framework:72,barrel:73,tower:18,mountains:10,trail:74,road:62,lines:64};
const hits={
  [west]:{framework:[150,76],barrel:[143,107],tower:[439,68],mountains:[85,65],trail:[176,232],
    upright:[118,124],girder:[160,118],underside:[137,130]},
  [nw]:{tower:[384,65],mountains:[299,70],lines:[94,142],trail:[149,193],road:[142,148]},
  [paved]:{lines:[237,130],tower:[370,79],mountains:[432,84],road:[175,167]},
};
const clock=t=>19740+15*(t-286);

export async function playWestLens(context){
  const {entry,load,page,touch,state,checkpoint,point,until,shot,records,perform,menu,click,press,watch,tick}=context;
  const {label}=journeyActions(context);
  async function depart(dir){
    const start=await load(entry);assert.equal(start.turns,266);
    const [at,to]=dir==='w'?[[45,179],west]:[[46,143],nw];
    const {lines}=await perform('run '+dir,()=>label(dir,at),{to,delta:10});
    assert.match(lines.join(''),/远处的光照亮/);
  }
  async function inspect(target,adjust=true,bare=null){
    const before=await state(),room=before.room,turn=before.turns+1;
    const name=(bare?'bare-':'')+room+'-'+target+'-'+turn;
    if(!bare){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'望远镜',exact:true}));
    }
    const subject=({upright:'framework',girder:'framework',underside:'barrel'})[target]??target;
    const command=bare?.[0]||'look at '+subject+' through binoculars';
    const obj=(await state()).objects.find(o=>o.id===room+':'+target);
    assert.equal(obj?.actions[0].command,command);
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hits[room][target]);
      else{
        if((await state()).nearby!==obj.label)await point(obj.x,obj.y);
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'走近 '+name);
        assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
      }
      if(bare){
        await until(v=>v.mode==='dialogue'&&v.lastCommand===command,command);
        await tick(900);
      }else{
        await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&
          v.narrative.elapsed>1.05,'举镜 '+name);
        assert.ok(!await page.locator('.location').isVisible());
      }
      await shot(name);
    },{to:room,delta:1});
    assert.equal(s.score,30);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(turn));
    const text=lines.join('');
    assert.equal(text.includes('调好焦距'),!bare&&adjust);
    assert.match(text,bare?.[1]||({tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/}[target]??/近了许多/));
    if(bare)return;
    const saved=await checkpoint(name);
    assert.equal(saved.counters.binoculars_shore_target,focus[subject]);
    assert.equal(saved.itemLoc.binoculars,'inventory');
    records.push({room,turn,target,focus:focus[subject],adjust,feet:[s.player.x,s.player.y]});
  }
  await depart('w');
  for(const [target,command,caption] of [
    ['upright','climb framework',/没办法爬上钢架/],['framework','examine framework',/五十英尺/],
    ['underside','look under barrel',/悬筒底下没什么异样/],['barrel','examine barrel',/开口、窗户或标记/],
    ['girder','listen to framework',/钢架没有发出声响/],
  ]){
    await inspect(target,false,[command,caption]);
  }
  await depart('nw');
  await inspect('lines',false,['examine lines',/这些线缆看上去没什么特别/]);
  await inspect('tower');await inspect('mountains');
  await depart('w');
  for(const target of ['framework','barrel','tower','mountains','trail']){
    await inspect(target);await inspect(target,false);
  }
  // Same spots as the bare-hand checks, now holding the binoculars.
  await inspect('upright');await inspect('girder',false);await inspect('underside');
  for(const [dir,target,next] of [['w','trail','road'],['nw','lines','tower'],['nw','road','mountains']]){
    await depart(dir);await inspect(target);
    const [heading,at,to]=dir==='w'?['n',[240,140],nw]:['nw',[72,104],paved];
    const {lines}=await perform('run '+heading,()=>label(heading,at),{to,delta:10});
    assert.match(lines.join(''),/提前熄灭.*第三道亮光/s);
    const saved=await checkpoint(to+'-with-'+target);
    assert.equal(saved.turns,287);assert.equal(saved.counters.binoculars_shore_target,focus[target]);
    await inspect(target,false);await inspect(next);await watch(clock(289));
  }
}
