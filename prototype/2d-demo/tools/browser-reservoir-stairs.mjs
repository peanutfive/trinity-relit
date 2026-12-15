import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir';
const spots={
  bankWall:[[291,151],[307,145],[309,98]],rimWall:[[317,155],[335,140],[369,127]],
  up:[[233,151],[235,139],[235,128]],down:[[239,185],[234,197],[234,222]],
  enter:[[236,165],[236,140],[236,129]],shore:[[236,185],[236,202],[236,222]],
};
const arrivals={[bank]:[236,166],[rim]:[252,182],[pool]:[235,176]};

export async function playReservoirStairs({device,evidence,load,saveReload,state,page,point,until,shot,click,drain,records,walkWithKeys}){
  const touch=device==='touch';let original;
  async function start(dir,name){
    const file=join(evidence,dir,device+'-'+name+'.json');original=JSON.parse(await readFile(file)).engine.state;
    await load(file,{birdVisible:original.room===bank});if((await state()).heldItem)await click('#clear-hand');
  }
  async function save(name,breath){
    const file=await saveReload(name,undefined,{},original);
    if(breath!==undefined)assert.equal(JSON.parse(await readFile(file)).engine.state.counters.reservoir_breath??0,breath);
  }
  async function frame(event,room,elapsed,name){
    const s=await until(x=>x.narrative.currentEvent===event&&x.narrative.sceneRoom===room&&x.narrative.elapsed>=elapsed,name);
    assert.equal(s.dialogue,null);assert.equal(await page.locator('#dialogue').isVisible(),false);
    await shot(name);return s.narrative;
  }
  async function action(command,send,{to,next,name,pattern}={}){
    const before=await state();await send();
    const after=await until(s=>s.lastCommand===command&&s.room===(to||before.room)&&s.turns===before.turns+1,command);
    assert.equal(after.score,before.score);assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.roadrunner.birdRoom,bank);
    assert.equal(after.roadrunner.visible,after.room===bank);
    if(to){
      const expected=before.room===pool&&to===rim?[237,158]:arrivals[to];
      assert.deepEqual([after.player.x,after.player.y],expected);
      const event=before.room===pool?'ranch_swim':'ranch_stairs';
      const motion=await until(s=>s.narrative.currentEvent===event,'开始 '+event);
      assert.equal(motion.narrative.sceneRoom,before.room);assert.equal(motion.dialogue,null);
      if(name){
        const elapsed=motion.narrative.duration;
        // Take the photograph on the stair treads or wet lip, before the view changes.
        const cut=elapsed-({[rim]:.28028,[bank]:.30226,[pool]:.44444}[to]);
        await frame(event,before.room,cut-({[rim]:.29,[bank]:.37,[pool]:.45}[to]),name+'-departure');
        await frame(event,to,cut+(to===pool ? .20 : .10),name+'-arrival');
      }
    }
    const lines=[];
    if(next){
      for(let i=0;i<9&&!await page.locator(next).isVisible();i++){
        const text=(await state()).dialogue?.text;if(text)lines.push(text);await click('#next');
      }
      assert.ok(await page.locator(next).isVisible(),next);
      const current=(await state()).dialogue?.text;if(current)lines.push(current);
    }else lines.push(...await drain());
    if(pattern)assert.match(lines.join(' '),pattern);
    records.push({command,from:before.room,to:after.room,turn:after.turns,time:after.desertClock.display,lines});
    return lines;
  }
  async function use(command,spot,options){
    const before=await state(),obj=before.objects.find(o=>o.actions?.[0]?.command===command);
    assert.ok(obj,before.room+' '+command);
    return action(command,async()=>{
      if(touch)await point(...spot[2]);
      else{await point(...spot[0]);await until(s=>!s.navigation.path.length,'走近台阶');await walkWithKeys(before.room,[spot[1]]);
        assert.equal((await state()).nearby,obj.label);await page.keyboard.press('f');}
    },options);
  }
  async function detail(id){
    const before=await state();
    const wall=before.objects.find(o=>['examine reservoir','look in reservoir'].includes(o.actions?.[0]?.command));
    assert.ok(wall);
    await use(wall.actions[0].command,before.room===bank?spots.bankWall:spots.rimWall,{next:'#bank-observe-stairs'});
    await action('examine stairs',()=>click('#bank-observe-stairs'),{next:id,pattern:/台阶|楼梯/});
  }
  await start('t214-verified','glasses-back-on-south-bank');
  await detail('#stairs-listen');
  await action('listen to stairs',()=>click('#stairs-listen'),{pattern:/无声|静|声音/});
  await detail('#stairs-travel');
  await action('go up stairs',()=>click('#stairs-travel'),{to:rim,name:'deliberate-ascent',pattern:/台阶/});
  await save('rim-after-ascending',0);
  await detail('#stairs-travel');
  await action('go down stairs',()=>click('#stairs-travel'),{to:bank,name:'deliberate-descent',pattern:/台阶/});

  await start('t214-verified','afloat-with-glasses');
  await use('s',spots.shore,{to:rim});
  await use('d',spots.down,{to:bank});
  await use('u',spots.up,{to:rim});
  const calm=await use('n',spots.enter,{to:pool,name:'ordinary-water-entry'});
  assert.doesNotMatch(calm.join(' '),/憋不住/);
  await save('ordinary-entry-afloat',0);
  await use('s',spots.shore,{to:rim});await use('d',spots.down,{to:bank});
  await save('ordinary-return-to-bank',0);

  await start('t216-verified','holding-breath-on-rim');assert.equal(original.counters.reservoir_breath,2);
  await use('n',spots.enter,{to:pool,name:'held-breath-entry',pattern:/快憋不住/});
  await save('afloat-remaining-breath',1);
}
