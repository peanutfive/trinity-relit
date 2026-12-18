import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const bunker='desert_blockhouse',crossing='tower_desert_crossroads';
const clock=t=>19740+15*(t-286);
const focus={blockhouse:79,searchlight:69,road:75,'southwest road':75,lines:64,tower:18,mountains:10};
const hits={
  [crossing]:{'southwest road':[110,188],lines:[302,101],tower:[426,62],mountains:[331,70]},
  [bunker]:{blockhouse:[104,119],searchlight:[161,75],ground:[304,216],road:[253,173],lines:[338,139],
    tower:[405,109],mountains:[284,106]},
};
const captions={tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/,searchlight:/探照灯.*刺眼/,ground:/这么近.*对焦/};
const bareText={road:/东北通往高塔.*西南伸入荒漠/,lines:/线缆/,tower:/灰色的手指/,mountains:/东方|群山/};

export async function playBlockhouseLens(context){
  const {page,touch,entry,late,load,checkpoint,point,until,state,shot,records,perform,watch,menu,click,press,finishEnding}=context;
  const {label}=journeyActions(context);
  function clearLines(s){
    const bird=s.objects.find(o=>o.kind==='companion_bird');
    assert.deepEqual(bird?.drawAt,[338,179]);
    records.push({turn:s.turns,bird:bird.drawAt});
  }
  async function save(name,turn,code){
    const data=await checkpoint(name);
    assert.equal(data.turns,turn);assert.equal(data.score,30);
    assert.equal(data.itemLoc.binoculars,'inventory');
    assert.equal(data.counters.binoculars_shore_target,code);
    if(turn>=286)assert.equal(data.counters.desert_flare_count,3);
    const s=await state();
    assert.ok(s.roadrunner.visible&&s.roadrunner.birdRoom===s.room);
    assert.equal(s.desertClock.seconds,clock(turn));
    records.push({name,turn,focus:code,feet:[s.player.x,s.player.y]});
  }
  async function inspect(target,{bare=false,retained=false,code=focus[target]}={}){
    const before=await state(),room=before.room,ending=before.turns===289,ground=target==='ground';
    const turn=ending?289:before.turns+1;
    const id=ground?'gravel':target.replace(' ','-');
    const name=(bare?'bare-':'')+room+'-'+id+'-'+turn+(ending?'-last':'');
    assert.ok(!before.objects.some(o=>o.id===room+':gravel'));
    if(!bare){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'望远镜',exact:true}));
    }
    const command=bare?'examine '+target:'look at '+target+' through binoculars';
    const obj=(await state()).objects.find(o=>o.id===room+':'+id);
    assert.equal(obj?.actions[0].command,command);
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hits[room][target]);
      else{
        if((await state()).nearby!==obj.label){
          if(ground){
            await point(obj.x,obj.y-24);
            await until(v=>!v.navigation.path.length,'接近砂砾地');
            await page.keyboard.down('ArrowDown');
            try{await until(v=>v.nearby===obj.label,'走到砂砾地');}
            finally{await page.keyboard.up('ArrowDown');}
          }else if(room===bunker&&target==='road')await point(268,184);
          else if(target==='southwest road')await point(130,189);
          else await point(obj.x,obj.y);
        }
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'走近 '+name);
        assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
      }
      await until(v=>v.lastCommand===command&&((bare||ground)?v.mode==='dialogue':
        v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05),name);
      await shot(name);
    },{to:room,delta:ending?0:1});
    assert.equal(s.score,30);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(lines.join('').includes('调好焦距'),!bare&&!ground&&!retained);
    assert.match(lines[0],bare?bareText[target]:captions[target]??/近了许多/);
    if(ending){
      assert.ok(s.flags.includes('desert_time_terminal_river'));
      assert.match(lines.slice(1).join(''),/闪光/);
      await finishEnding(s,before,name);
      await save('restored-289',turn,code);
    }else await save(name,turn,code);
  }

  assert.equal((await load(late)).turns,285);
  clearLines(await state());await shot('legacy-clear-lines');
  await inspect('blockhouse');await inspect('blockhouse',{retained:true});
  await inspect('searchlight');await inspect('ground',{code:69});
  await watch(clock(289));await inspect('searchlight',{retained:true});

  for(const target of ['road','lines','tower','mountains']){
    assert.equal((await load(entry)).turns,275);
    await inspect(target==='road'?'southwest road':target);
    const {s,lines}=await perform('run sw',()=>label('sw',[52,217]),{to:bunker,delta:10});
    assert.deepEqual([s.player.x,s.player.y],[364,137]);
    clearLines(s);
    assert.match(lines.join(''),/提前熄灭.*第三道亮光/s);
    assert.doesNotMatch(lines.join(''),/牧羊犬|站住/);
    await save('arrived-with-'+target,286,focus[target]);
    clearLines(await state());
    if(target==='lines')await shot('arrival-clear-lines');
    await inspect(target,{retained:true});
    await inspect(target,{retained:true});
    await inspect(target,{bare:true});
  }
}
