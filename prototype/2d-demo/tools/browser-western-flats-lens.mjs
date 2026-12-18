import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const highway='highway_western_desert',junction='junction_western_desert';
const clock=t=>19740+15*(t-286);
const focus={tower:18,mountains:10,path:78};
const hits={
  [highway]:{tower:[354.5,98],mountains:[413,101]},
  [junction]:{tower:[283.5,101],mountains:[411,101]},
};
const bareText={tower:/灰色的手指/,mountains:/东方的地平线/,path:/辨认方向|四面望去/};

export async function playWesternFlatsLens(context){
  const {entry,crossing,arrival,page,touch,load,checkpoint,point,until,state,shot,records,perform,watch,menu,click,press,finishEnding}=context;
  const {label}=journeyActions(context);
  async function save(name,turn,code){
    const saved=await checkpoint(name);
    assert.equal(saved.turns,turn);assert.equal(saved.score,30);
    assert.equal(saved.itemLoc.binoculars,'inventory');
    if(saved.room===highway)assert.equal(saved.counters.western_highway_desert_origin,1);
    else assert.equal(saved.counters.junction_western_desert_origin,3);
    if(turn===289)assert.equal(saved.counters.desert_flare_count,3);
    if(code)assert.equal(saved.counters.binoculars_shore_target,code);
    assert.equal((await state()).desertClock.seconds,clock(turn));
    records.push({name,turn,focus:saved.counters.binoculars_shore_target});
  }
  async function arrive(file,dir,at,to,feet,turn,name){
    assert.equal((await load(file)).turns,turn-10);
    const {s}=await perform('run '+dir,()=>label(dir,at),{to,delta:10});
    assert.deepEqual([s.player.x,s.player.y],feet);
    assert.ok(s.roadrunner.visible&&s.roadrunner.birdRoom===to);
    await save(name,turn);await shot(name);
  }
  async function inspect(target,bare=false,retained=false){
    const before=await state(),room=before.room,ground=target==='ground',ending=before.turns===289;
    const turn=ending?289:before.turns+1;
    const name=(bare?'bare-':'')+room+'-'+target+'-'+turn+(ending?'-last':'');
    const hit=ground?[306,211]:target==='path'?[204,195]:hits[room][target];
    assert.ok(!before.objects.some(o=>o.id===room+':gravel'));
    if(!bare){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'望远镜',exact:true}));
    }
    const command=bare?'examine '+target:'look at '+target+' through binoculars';
    const objects=(await state()).objects;
    const obj=objects.find(o=>o.id===room+':'+(ground?'gravel':target));
    assert.equal(obj?.actions[0].command,command);
    assert.ok(!objects.some(o=>o.id===room+':road'||o.id===room+':lines'));
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        if((await state()).nearby!==obj.label){
          if(ground){
            await point(obj.x,obj.y-23);
            await until(v=>!v.navigation.path.length,'砂砾地北侧');
            await page.keyboard.down('ArrowDown');
            try{await until(v=>v.nearby===obj.label,'靠近砂砾地');}
            finally{await page.keyboard.up('ArrowDown');}
          }else await point(obj.x,target==='path'?214:obj.y);
        }
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'靠近 '+name);
        assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
      }
      await until(v=>v.lastCommand===command&&((bare||ground)?v.mode==='dialogue':
        v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05),name);
      await shot(name);
    },{to:room,delta:ending?0:1});
    assert.equal(s.score,30);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(lines.join('').includes('调好焦距'),!bare&&!ground&&!retained);
    const detail={ground:/这么近.*对焦/,tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/,path:/小径仿佛一下子近了许多/};
    assert.match(lines[0],bare?bareText[target]:detail[target]);
    if(ending){
      assert.match(lines.slice(1).join(''),/闪光/);
      assert.ok(s.flags.includes('desert_time_terminal_river'));
      await finishEnding(s,before,name);
      await save('restored-289',289,focus.path);
    }else if(!bare)await save(name,turn,ground?focus.path:focus[target]);
  }
  const subjects=['tower','mountains','path'];
  await arrive(entry,'sw',[127,241],highway,[348,153],263,'highway-arrival');
  for(const target of subjects)await inspect(target,true);
  for(const target of subjects)await inspect(target);
  await inspect('ground');await inspect('path',false,true);
  await watch(clock(271));

  await arrive(crossing,'s',[245,240],junction,[224,153],285,'junction-arrival');
  for(const target of subjects)await inspect(target,true);
  await load(arrival);
  for(const target of subjects)await inspect(target);
  await inspect('ground');await watch(clock(289));await inspect('path',false,true);
}
