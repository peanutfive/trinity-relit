import assert from 'node:assert/strict';

const base='base_of_tower',lid='tower_ruby_box';
const targets={box:['tower:case',174,165],ruby:[base+':box-ruby',190,159],replace:[base+':box-lid',185,161]};

export async function playCaseView({page,touch,entry,load,checkpoint,point,until,state,shot,records,
  perform,tick,watch,menu,click,press,drain}){
  const origin=await load(entry);
  assert.equal(origin.room,base);assert.equal(origin.turns,266);assert.equal(origin.itemLoc.ruby,lid);
  async function equip(item){
    if((await state()).heldItem===item)return;
    if((await state()).heldItem)await click('#clear-hand');
    if(!item)return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:item==='ruby'?'红宝石':'望远镜',exact:true}));
    assert.equal((await state()).heldItem,item);
  }
  async function act(target){
    const [id,x,y]=targets[target];
    if(touch)return point(x,y);
    const before=await state(),o=before.objects.find(obj=>obj.id===id);
    assert.ok(o,id);
    if(before.nearby!==o.label)await point(o.x,o.y);
    const near=await until(s=>!s.navigation.path.length,'靠近 '+o.label);
    assert.equal(near.nearby,o.label);assert.equal(near.turns,before.turns);
    await page.keyboard.press('f');
  }
  async function redPixels(world){
    return page.locator('canvas').evaluate((canvas,world)=>{
      const k=canvas.width/480,[x,y,w,h]=world?[187,156,6,6]:[112,75,256,132];
      const p=canvas.getContext('2d').getImageData(x*k,y*k,w*k,h*k).data;
      let red=0;
      for(let i=0;i<p.length;i+=4)if(p[i]>100&&p[i]>3*p[i+1]&&p[i]>1.5*p[i+2])red++;
      return red;
    },world);
  }
  async function save(name,turn,focus,onBox=true){
    const before=await state(),data=await checkpoint(name);
    const s=await state();
    assert.equal(data.itemLoc.ruby,onBox?lid:'inventory');
    assert.equal(data.itemLoc.binoculars,'inventory');assert.equal(data.counters.binoculars_shore_target,focus);
    assert.equal(data.turns,turn);assert.equal(s.desertClock.seconds,19440+(turn-266)*15);
    assert.equal(s.score,turn<271?30:31);assert.equal(s.roadrunner.rubyOnBox,onBox);
    assert.equal(s.inventory.includes('ruby'),!onBox);assert.deepEqual(s.observed,before.observed);
    const gems=s.objects.filter(o=>o.itemId==='ruby');
    assert.equal(gems.length,Number(onBox));
    if(onBox)assert.deepEqual(gems[0].drawAt,[190,161]);
    const feet=[s.player.x,s.player.y];
    assert.deepEqual(feet,[before.player.x,before.player.y]);
    await tick(100);await shot(name+'-field');
    const red=await redPixels(true);
    records.push({name,turn,focus,feet,red,location:data.itemLoc.ruby});
    if(onBox)assert.ok(Math.abs(s.player.x-190)>=10,'人物与宝石太近');
    assert.equal(red>0,onBox,'箱盖实际物位');
  }
  async function lens(noun,name,refocus,onBox){
    const previous=(await state()).narrative.eventId;
    if(noun==='padlock')await click('#case-lens-lock');
    else{await equip('binoculars');await act(noun);}
    const command='look at '+noun+' through binoculars';
    const s=await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1,name);
    assert.equal(s.room,base);assert.equal(s.mode,'dialogue');
    assert.notEqual(s.narrative.eventId,previous,'画面未切到新目标');
    assert.ok(!s.narrative.queued.includes('ranch_focus'));
    assert.equal(s.dialogue.text.includes('调好焦距'),refocus);
    assert.match(s.dialogue.text,{box:/木箱/,padlock:/挂锁/,ruby:/红宝石/}[noun]);
    assert.match(s.dialogue.text,/近/);
    await shot(name);
    const red=await redPixels(false);
    records.push({command,name,turn:s.turns,score:s.score,red,event:s.narrative.eventId,description:s.dialogue.text});
    assert.equal(red>0,noun!=='padlock'&&onBox,'镜中宝石 '+name);
  }
  await lens('box','box-with-ruby',true,true);
  assert.equal((await state()).turns,267);
  await lens('padlock','padlock',true,true);
  await drain();await save('lock-268',268,71);
  await lens('box','back-to-lid',true,true);
  await drain();await save('box-269',269,70);
  await lens('ruby','ruby',true,true);
  await click('#next');
  const flare=await until(v=>v.desertFlare===1&&v.desertFlareDrawn,'第一道亮光');
  assert.notEqual(flare.narrative.currentEvent,'ranch_focus');
  assert.deepEqual(flare.dialogue.actions,[]);
  await tick(680);await shot('first-flare');await drain();
  await equip(null);
  await perform('take ruby',()=>act('ruby'),{to:base,delta:1});
  await save('ruby-in-hand',271,40,false);
  await lens('box','empty-box',true,false);
  await drain();await save('empty-lid',272,70,false);
  await equip('ruby');
  await perform('put ruby on box',()=>act('replace'),{to:base,delta:1});
  await save('replaced',273,70);
  await lens('box','occupied-again',false,true);
  await drain();await save('rechecked',274,70);
  await watch(19560);
  if(!touch){
    await load(entry);await point(173,183);
    const near=await until(v=>!v.navigation.path.length,'原来的键盘站位');
    assert.equal(near.nearby,'木箱');
    const bare=await perform('examine box',()=>page.keyboard.press('f'),{to:base,delta:1});
    assert.match(bare.lines.join(''),/挂锁.*红宝石/);
  }
}
