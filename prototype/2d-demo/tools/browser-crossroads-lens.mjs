import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const crossing='tower_desert_crossroads',south='tower_southern_desert',paved='tower_southwest_road';
const focus={'dirt road':61,'southeast road':76,'southwest road':75,road:75,tower:18,mountains:10,lines:64};
const targets={
  'dirt road':[[123,113],[144,132],/土路通往西北/],
  'southeast road':[[325,172],[319,179],/公路向东南弯去/],
  'southwest road':[[110,188],[130,189],/东北通往高塔.*西南伸入沙漠/],
  lines:[[302,101],null,/线缆看上去没什么特别/],
  tower:[[426,62],[371,129],/灰色的手指/],
  mountains:[[331,70],[276,129],/群山/],
};
const highway={
  road:[[186,188],[197,176]],lines:[[278,129],[260,162]],
  tower:[[430,68],[391,113]],mountains:[[376,70],[303,139]],
};
const clock=t=>19740+(t-286)*15;

export async function playCrossroadsLens(context){
  const {entry,pavedSave,page,touch,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,road}=context;
  const {label}=journeyActions(context);
  async function run(dir,at,to){
    const {s}=await perform('run '+dir,()=>label(dir,at),{to,delta:10});
    assert.equal(s.desertClock.seconds,clock(s.turns));
  }
  async function save(name,expected){
    const saved=await checkpoint(name);
    assert.equal(saved.counters.binoculars_shore_target,expected);
    assert.equal(saved.itemLoc.binoculars,'inventory');
    assert.equal(saved.score,30);
    records.push({room:saved.room,turn:saved.turns,focus:expected});
  }
  async function inspect(target,adjust=true,bare=false){
    const before=await state(),room=before.room,turn=before.turns+1;
    const id=target.replace(' ','-'),name=(bare?'bare-':'')+room+'-'+id+'-'+turn;
    const [hit,stand,caption]=room===crossing?targets[target]:room===paved?highway[target]:[[332,181],[337,201]];
    if(!bare){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'望远镜',exact:true}));
    }
    const command=bare?'examine '+target:'look at '+target+' through binoculars';
    const obj=(await state()).objects.find(o=>o.id===room+':'+id);
    assert.equal(obj?.actions[0].command,command);
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        if((await state()).nearby!==obj.label){
          await point(...(stand??[obj.x,obj.y]));
          const stopped=await until(v=>!v.navigation.path.length,'走到 '+name);
          assert.equal(stopped.nearby,obj.label,name);
          records.push({name,stand:[stopped.player.x,stopped.player.y],facing:stopped.player.facing});
        }
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'靠近 '+name);
        assert.equal(near.turns,before.turns);await page.keyboard.press('f');
      }
      await until(v=>v.lastCommand===command&&(bare?v.mode==='dialogue':
        v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05),name);
      if(bare)await tick(250);
      await shot(name);
    },{to:room,delta:1});
    assert.equal(s.score,30);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(turn));
    const text=lines.join('');
    assert.equal(text.includes('调好焦距'),!bare&&adjust);
    if(bare){assert.match(text,caption);return;}
    assert.match(text,({tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/}[target]??/近了许多/));
    await save(name,focus[target]);
  }

  async function start(){
    assert.equal((await load(entry)).turns,253);
    await run('w',[64,171],'sw_of_tower');
  }
  await start();await run('w',[57,167],south);
  await inspect('dirt road');
  const {s}=await road('se',crossing,{to:crossing,delta:1});
  assert.equal(s.turns,275);assert.deepEqual([s.player.x,s.player.y],[105,117]);
  await save('crossing-from-dirt',61);
  for(const target of Object.keys(targets))await inspect(target,target!=='dirt road');
  for(const target of Object.keys(targets))await inspect(target,false,true);
  await watch(clock(287));

  await start();await run('sw',[60,233],paved);
  assert.equal((await checkpoint('paved-at-273')).turns,273);
  for(const target of Object.keys(highway)){
    if(target!=='road')await load(pavedSave);
    await inspect(target);
    await run('sw',[53,241],crossing);
    await save('crossing-with-'+target,focus[target]);
    await inspect(target==='road'?'southwest road':target,false);
  }
}
