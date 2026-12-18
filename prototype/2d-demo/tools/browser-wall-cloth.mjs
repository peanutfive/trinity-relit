import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const wall='desert_blockhouse',sand='tower_southern_desert',beak='roadrunner_beak';
const clock=t=>19740+15*(t-286);
const feet=o=>o.drawAt??[o.x,o.y];
const runner=s=>s.objects.find(o=>o.kind==='companion_bird');
const cloth=s=>s.objects.find(o=>o.itemId==='bandage');

export async function playWallCloth(context){
  const {page,touch,entry,given,late,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press}=context;
  const {label}=journeyActions(context);
  async function save(name,room,turn,where){
    const before=await state(),saved=await checkpoint(name),s=await state();
    assert.equal(saved.turns,turn);assert.equal(saved.score,30);assert.equal(saved.room,room);
    assert.equal(saved.itemLoc.bandage,where);assert.equal(saved.itemLoc.ruby,'inventory');
    assert.equal(s.desertClock.seconds,clock(turn));assert.ok(s.roadrunner.visible);
    const player=feet(s.player),bird=feet(runner(s)),drop=cloth(s)?feet(cloth(s)):null;
    assert.deepEqual(feet(runner(before)),bird);
    if(room===wall)assert.ok(bird[0]>=19&&bird[0]<=461,'走鹃尾羽越界');
    assert.equal(runner(s).visualOptions.beakItem==='bandage',where===beak);
    assert.equal(s.inventory.includes('bandage'),where==='inventory');
    assert.equal(s.objects.filter(o=>o.itemId==='bandage').length,Number(room===where));
    if(drop){
      assert.deepEqual(feet(cloth(before)),drop);
      if(room===wall)assert.ok(drop[0]<39||drop[0]>212||drop[1]>=171,'绷带藏在墙根');
      assert.ok(Math.abs(drop[0]-player[0])>=12||drop[1]>player[1]+8,'绷带被主角遮挡');
      assert.ok(Math.hypot(drop[0]-bird[0],drop[1]-bird[1])>8,'走鹃挡住绷带');
    }
    records.push({name,turn,where,player,bird,drop});await shot(name);
  }
  async function hold(id,name){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name,exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  async function interact(select=runner){
    const initial=await state(),obj=select(initial);
    if(touch)return point(obj.pointerShape.x,obj.pointerShape.y);
    for(let i=0;i<48;i++){
      const s=await state(),o=select(s);
      assert.equal(s.turns,initial.turns);
      if(s.nearby===o.label)return page.keyboard.press('f');
      const x=o.x-s.player.x,y=o.y-s.player.y;
      const key=Math.abs(x)>Math.abs(y)?(x<0?'a':'d'):(y<0?'w':'s');
      await page.keyboard.down(key);
      try{await tick(24);}finally{await page.keyboard.up(key);}
    }
    assert.fail('无法靠近'+obj.label);
  }
  async function exchange(name){
    const s=await until(v=>v.narrative.currentEvent==='companion_exchange'&&
      v.narrative.groundActors.some(o=>o.id==='companion:exchange-bandage'),name);
    const bird=s.narrative.groundActors.find(o=>o.id==='companion:arrival');
    const item=s.narrative.groundActors.find(o=>o.itemId==='bandage');
    assert.equal(s.dialogue,null);assert.notEqual(bird.visualOptions.beakItem,'bandage');
    records.push({name,t:s.narrative.elapsed,player:feet(s.player),bird:feet(bird),item:feet(item)});
    await shot(name);
  }
  async function request(room,turn,direct=false){
    const name=direct?'direct':room===wall?'wall':'sand';
    const from=await state();await interact();
    const lines=[];let flarePages=0;
    for(let i=0;i<8;i++){
      const s=await until(v=>v.mode==='dialogue'&&!v.narrative.busy,'查看走鹃');
      assert.equal(s.lastCommand,'examine roadrunner');assert.equal(s.turns,turn);
      lines.push(s.dialogue.text);
      records.push({name,page:s.dialogue.page,text:s.dialogue.text,flare:s.desertFlare});
      if(s.desertFlare){
        assert.equal(s.desertFlare,3);flarePages++;
        assert.equal(await page.locator('#bird-request-bandage').isVisible(),false);
        await tick(700);
      }
      if(await page.locator('#bird-request-bandage').isVisible())break;
      await shot(name+'-before-'+i);
      await click('#next');
    }
    assert.equal(flarePages,room===wall?1:0);
    assert.equal(lines.filter(line=>/衔着.*绷带/.test(line)).length,1);
    assert.equal(turn,from.turns+1);
    for(const id of ['inspect','take','request'])assert.ok(await page.locator('#bird-'+id+'-bandage').isVisible(),id);
    records.push({command:'examine roadrunner',lines,turn});await shot(name+'-choices');
    const action=direct?'take':'request',command=direct?'take bandage from roadrunner':'ask roadrunner for bandage';
    const reply=await perform(command,async()=>{
      await click('#bird-'+action+'-bandage');await exchange(name+'-return');
    },{to:room,delta:direct?1:0});
    assert.match(reply.lines.join(''),direct?/取回.*绷带/:/绷带.*脚边/);
    if(!direct){
      await save(name+'-at-feet',room,turn,room);
      await perform('take bandage',()=>interact(cloth),{to:room,delta:1});
    }
    await save(name+'-recovered',room,turn+1,'inventory');await watch(clock(turn+1));
  }
  const original=await load(entry);
  assert.equal(original.turns,254);assert.equal(original.itemLoc.bandage,'inventory');
  const arrival=await perform('se',()=>label('se',[415,243],false),{to:wall,delta:30});
  assert.doesNotMatch(arrival.lines.join(''),/牧羊犬|站住/);
  await save('wall-with-cloth',wall,284,'inventory');
  await hold('bandage','绷带');
  const offer=await perform('give bandage to roadrunner',async()=>{
    await interact();await exchange('give-cloth');
  },{to:wall,delta:1});
  assert.match(offer.lines.join(''),/走鹃.*绷带/);
  await save('cloth-in-beak',wall,285,beak);
  const corner=await perform('nw',()=>label('nw',[28,153],false),{to:sand,delta:1});
  assert.match(corner.lines.join(''),/绕过碉堡.*第三道亮光/s);
  await save('around-wall-with-cloth',sand,286,beak);
  await request(sand,287);
  await load(given);await request(wall,286);
  await load(given);await request(wall,286,true);

  assert.equal((await load(late)).turns,285);
  for(const turn of [286,287]){
    await hold('binoculars','望远镜');
    const {lines}=await perform('look at roadrunner through binoculars',async()=>{
      await interact();
      await until(s=>s.narrative.currentEvent==='bird_optics'&&s.narrative.elapsed>1,'举镜看走鹃');
      await shot('bird-focus-'+turn);
    },{to:wall,delta:1});
    assert.equal(lines.join('').includes('调好焦距'),turn===286);assert.match(lines.join(''),/近了许多/);
    assert.equal((await checkpoint('bird-seen-'+turn)).turns,turn);
  }
}
