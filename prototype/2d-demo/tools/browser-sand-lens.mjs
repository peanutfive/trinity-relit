import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const south='tower_southern_desert',sand='tower_southwest_desert',west='west_of_tower',sw='sw_of_tower';
const focus={'dirt road':61,trail:74,tower:18,mountains:10};
const hits={
  [south]:{'dirt road':[332,181],tower:[424,66],mountains:[335,69]},
  [sand]:{tower:[326,79],mountains:[415,84]},
  [west]:{trail:[176,232]},
};
const clock=t=>19740+(t-286)*15;

export async function playSandLens(context){
  const {entry,page,touch,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press}=context;
  const {label}=journeyActions(context);
  async function run(dir,at,to,feet){
    const before=await state();
    const {s,lines}=await perform('run '+dir,()=>label(dir,at),{to,delta:10});
    assert.deepEqual([s.player.x,s.player.y],feet);
    assert.equal(s.desertClock.seconds,clock(s.turns));
    assert.match(lines.join(''),s.turns===276?/远处的光照亮/:/提前熄灭.*第三道亮光/s);
    await shot('arrival-'+to+'-'+before.room);
  }
  async function start(dir){
    assert.equal((await load(entry)).turns,266);
    if(dir==='sw')await run('sw',[136,252],sw,[403,117]);
    else await run('w',[45,179],west,[418,157]);
  }
  async function inspect(target,adjust=true,bare=false){
    const before=await state(),room=before.room,turn=before.turns+1;
    const id=target.replace(' ','-'),name=(bare?'bare-':'')+room+'-'+id+'-'+turn;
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
        if((await state()).nearby!==obj.label)await point(obj.x,target==='dirt road'?201:obj.y);
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'走近 '+name);
        assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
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
    const plain={'dirt road':/土路通往东南/,tower:/灰色的手指/,mountains:/群山/};
    assert.match(text,bare?plain[target]:({tower:/探照灯仍照在塔身上/,mountains:/远山一片荒芜/}[target]??/近了许多/));
    if(bare)return;
    const saved=await checkpoint(name);
    assert.equal(saved.counters.binoculars_shore_target,focus[target]);
    assert.equal(saved.itemLoc.binoculars,'inventory');
    records.push({turn,room,target,adjust,focus:focus[target]});
  }

  for(const bare of [true,false]){
    await start('sw');await run('w',[57,167],south,[416,173]);
    for(const target of ['dirt road','mountains','tower'])await inspect(target,true,bare);
    await watch(clock(289));
  }
  await start('sw');await run('nw',[81,125],sand,[343,239]);
  await inspect('tower');await inspect('tower',false);await inspect('mountains');
  await start('w');await run('w',[58,156],sand,[418,171]);
  await inspect('tower',false,true);await inspect('mountains',false,true);await inspect('tower');
  await start('w');await inspect('trail');await run('sw',[47,185],south,[352,133]);
  const saved=await checkpoint('south-with-trail-focus');
  assert.equal(saved.turns,287);assert.equal(saved.counters.binoculars_shore_target,74);
  await inspect('dirt road');await inspect('dirt road',false);await watch(clock(289));
}
