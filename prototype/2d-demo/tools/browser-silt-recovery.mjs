import assert from 'node:assert/strict';

const pool='reservoir',bottom='underwater',rim='edge_reservoir',bank='south_reservoir';
const cargo=['bandage','binoculars','paper_bird','ruby','spade','splinter'];
const floor=s=>s.objects.filter(o=>o.itemId).map(o=>o.itemId).sort();
const floorView='examine bottom',batch='take all',optics='take binoculars';

export async function playSiltRecovery({page,touch,entry,direct,load,checkpoint,perform,point,
  until,click,menu,state,tick,shot,records}){
  function locations(saved,under){
    assert.equal(saved.itemLoc.watch,'worn');assert.equal(saved.itemLoc.shroud,'worn');
    assert.equal(saved.itemLoc.credit_card,'long_water');
    for(const id of cargo)assert.equal(saved.itemLoc[id],under.includes(id)?bottom:'inventory',id);
    assert.deepEqual(Object.keys(saved.itemLoc).filter(id=>saved.itemLoc[id]===bottom).sort(),under);
  }
  async function start(file){
    const saved=await load(file);
    assert.equal(saved.room,pool);assert.equal(saved.turns,file===entry?238:236);
    locations(saved,cargo);assert.equal(saved.score,30);
    records.push({entry:saved.room,turn:saved.turns,underwater:cargo});
  }
  async function save(name,breath=0){
    const saved=await checkpoint(name);locations(saved,[]);
    assert.equal(saved.score,31);assert.equal(saved.counters.reservoir_breath,breath);
    assert.ok(saved.flags.includes('scored_binoculars'));
    await shot(name);
  }
  async function move(x,y){
    const before=await state();await point(x,y);
    const after=await until(s=>!s.navigation.path.length&&Math.hypot(s.player.x-x,s.player.y-y)<6,'游向 '+[x,y]);
    assert.equal(after.turns,before.turns);
    return after;
  }
  async function trigger(command,obj){
    if(touch||obj.itemId==='paper_bird')return point(obj.pointerShape.x,obj.pointerShape.y);
    if((await state()).nearby!==obj.label){
      assert.ok([optics,floorView,batch].includes(command),'意外的近处目标，不能执行 '+command);
      const key=command===optics?'a':'d';
      if(command===optics)await move(350,165);else await move(239,222);
      await page.keyboard.down(key);
      try{await until(s=>s.nearby===obj.label,'游近'+obj.label);}
      finally{await page.keyboard.up(key);}
    }
    assert.equal((await state()).nearby,obj.label);
    await page.keyboard.press('f');
  }
  async function act(command,to,name){
    await tick(560);
    const before=await state(),obj=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(obj,command);
    if(command==='s'||(command==='d'&&to===bank)){
      const result=await perform(command,()=>point(to===bank?234:236,222),{to,delta:1});
      assert.equal(result.s.score,31);
      return;
    }
    await trigger(command,obj);
    const after=await until(s=>s.turns!==before.turns,command);
    assert.equal(after.lastCommand,command);assert.equal(after.room,to);
    assert.equal(after.turns,before.turns+1);assert.equal(after.desertClock.seconds,before.desertClock.seconds+15);
    const lines=[];
    for(let i=0;i<100;i++){
      const s=await state();
      if(s.narrative.busy){await tick(170);continue;}
      if(s.mode!=='dialogue')break;
      const text=s.dialogue.text;lines.push(text);
      if(touch){
        const [scene,panel]=await Promise.all(['canvas','#dialogue'].map(id=>page.locator(id).boundingBox()));
        assert.ok(panel.y>=scene.y+scene.height-1);
      }
      if(name)await shot(name+'-'+lines.length);
      if(touch)await click('#next');else await page.keyboard.press('f');
    }
    const actual=await state();assert.equal(actual.mode,'exploring');
    records.push({command,from:before.room,to,turn:actual.turns,score:actual.score,lines});
    return lines.join(' ');
  }
  async function clearSwimmer(){
    const s=await move(372,164);
    assert.equal(s.nearby,'浮上水面');
  }
  async function shore(name,turn){
    await act('s',rim);await act('d',bank);await save(name);
    const s=await state();assert.equal(s.turns,turn);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-165)*15);
    assert.equal(s.roadrunner.visible,true);
  }

  await start(entry);
  await act('d',bottom);assert.deepEqual(floor(await state()),cargo);
  await shot('six-on-bottom');
  assert.match(await act(floorView,bottom,'inspect-silt'),/几英尺/);
  const all=await act(batch,bottom,'salvage-all');
  assert.equal(all.match(/已拿起/g)?.length,6);
  assert.match(all,/纸鸟/);assert.match(all,/快憋不住气了/);
  assert.deepEqual(floor(await state()),[]);
  await save('six-at-last-breath',1);
  await clearSwimmer();assert.match(await act('u',pool,'rise-by-choice'),/浮上水面/);
  await shore('six-on-shore',244);

  await start(direct);await act('d',bottom);
  await act('examine paper bird',bottom,'paper-in-silt');
  const bird=await act('take paper bird',bottom,'paper-retrieved');
  assert.match(bird,/纸鸟/);assert.match(bird,/快憋不住气了/);
  const paperOnly=await checkpoint('paper-only');
  locations(paperOnly,cargo.filter(id=>id!=='paper_bird'));
  assert.equal(paperOnly.score,30);assert.equal(paperOnly.counters.reservoir_breath,1);

  await start(direct);
  await menu();await click('#tab-controls');await click('#language');await click('#resume');
  await act('d',bottom);assert.deepEqual(floor(await state()),cargo);
  assert.match(await act(optics,bottom,'first-pickup'),/pick up the pair of binoculars/);
  assert.equal((await state()).score,31);
  assert.deepEqual(floor(await state()),cargo.filter(id=>id!=='binoculars'));
  assert.match(await act(floorView,bottom,'short-of-breath'),/hold your breath much longer/);
  const rest=await act(batch,pool,'rise-with-rest');
  assert.equal(rest.match(/Taken\./g)?.length,5);
  assert.match(rest,/paper bird/);assert.doesNotMatch(rest,/binoculars/);
  assert.match(rest,/claw your way to the surface/);
  await save('surfaced-with-six');
  await move(333,141);
  await act('d',bottom);
  const empty=await state();assert.equal(empty.score,31);assert.deepEqual(floor(empty),[]);
  assert.ok(!empty.objects.some(o=>o.actions.some(a=>a.command===batch)));
  await shot('cleared-bottom');
  await clearSwimmer();await act('u',pool);
  await shore('two-dives-on-shore',244);
}
