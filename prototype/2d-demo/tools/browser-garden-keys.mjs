// Normal fresh game. Keyboard only, including title, inventory and all dialogue.
// Freeze browser RAF for reproducible walking distances. Only the game's public
// frame clock advances movement. Do not load a fixture or dispatch game commands.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = process.env.QA_OUTPUT || '/tmp/trinity-garden-keys';
const demoUrl = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1280,height:800}});
const errors = [], steps = [], hostWarnings = [];
page.on('pageerror', error => errors.push(error.stack||error.message));
page.on('console', msg => {
  if(msg.type()!=='error')return;
  const url=msg.location().url;
  // Bare static hosts may lack Chromium's implicit site icon outside /2d-demo/.
  // Actual page requests, including explicit icons, are checked below.
  if(url===new URL('/favicon.ico',demoUrl).href && msg.text().includes('404')){
    hostWarnings.push(url+' '+msg.text());
    return;
  }
  errors.push(url+' '+msg.text());
});
page.on('response', r => { if(r.status()>=400) errors.push(r.status()+' '+r.url()); });
const key = k => page.keyboard.press(k);
const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
const tick = ms => page.evaluate(ms => window.advanceTime(ms), ms);
const shot = async id => {
  await tick(1);
  await page.screenshot({path:out+'/'+id+'.png'});
};
// --trail takes the optional detour, reloads the save and waits for the log.
// The default checks an earlier white-door crossing, with the ruby still in flight.
const clues=process.argv.includes('--clues');
const follow=clues||process.argv.includes('--trail');
async function hint(pattern,name){
  const before=await state();
  await key('h');
  const open=await state();
  assert.equal(open.mode,'hint');
  assert.match(open.hint,pattern);
  if(name)await shot(name);
  await key('Escape');
  const after=await state();
  assert.equal(after.mode,'exploring');
  for(const field of ['turns','inventory','flags','storyClock','heldItem','nearby'])
    assert.deepEqual(after[field],before[field]);
  record('H '+open.hint,after);
}
const beats=new Set();
const count=(s,type)=>s.narrative.history.filter(e=>e.type===type&&!e.skipped).length;
async function checkWind(direction){
  const before=await state();
  await tick(350);
  const after=await state();
  assert.ok((after.narrative.leafOffset-before.narrative.leafOffset)*direction>0);
  assert.equal(after.turns,before.turns);
}
const expectedBeats=[...(follow?['pond_dash','lake_swans','lake_log']:[]),
  'crumbs_purchase','feed_birds','pram_board','lake_ravens','ruby_snatch','umbrella_gust','umbrella_dislodged','lawn_rebuff','pram_runaway','door_cross'];
const spot = s => [s.room,s.player.x,s.player.y,s.player.facing,s.nearby].join(' ');
function record(input,s) {
  const {room,turns,heldItem,lastCommand,nearby,storyClock,inventory,flags} = s;
  steps.push({input,room,x:s.player.x,y:s.player.y,facing:s.player.facing,nearby,
    heldItem,lastCommand,turns,storyClock,inventory,flags});
  console.log(input,spot(s),s.lastCommand,s.heldItem);
}
async function settle() {
  for(let i=0; i<70; i++) {
    const s = await state();
    assert.ok(!s.dead,spot(s));
    if(s.processing) await page.waitForTimeout(30);
    else if(s.narrative.busy) {
      const beat=s.narrative.currentEvent;
      const t=s.narrative.elapsed/s.narrative.duration;
      if(beat==='pond_dash'){
        assert.ok(s.narrative.runner.ruby);
        assert.equal(s.narrative.sceneRoom,'round_pond');
      }
      if(beat==='door_cross' && t>=.28 && !beats.has('threshold')){
        assert.equal(count(s,'lake_log'),follow?1:0);
        beats.add('threshold');
        await shot('threshold');
      }
      if(beat==='door_cross' && t>=.77 && !beats.has('collapse')){
        beats.add('collapse');
        await shot('collapse');
      }
      if(beat==='pram_runaway'){
        const room=s.narrative.sceneRoom;
        if(room==='long_water' && !beats.has('pram_arriving') && s.narrative.elapsed>=s.narrative.duration*.65){
          assert.ok(beats.has('pram_runaway'),'Missing departure on Lancaster Walk');
          beats.add('pram_arriving');
          await shot('pram_arriving');
        }
      }
      if(expectedBeats.includes(beat)
          && !beats.has(beat) && s.narrative.elapsed>=s.narrative.duration*(beat==='pram_runaway'?.31:beat==='lawn_rebuff'?.5:.4)) {
        assert.equal(s.mode,'exploring','Dialogue revealed the result during '+beat);
        if(['pond_dash','ruby_snatch','lake_log','door_cross'].includes(beat))assert.ok(s.narrative.shot.scale>1.2);
        if(beat==='pram_runaway') assert.equal(s.narrative.sceneRoom,'lancaster_walk');
        beats.add(beat);
        await shot(beat);
      }
      await tick(beat==='door_cross'?100:300);
    } else if(s.mode==='dialogue') {
      if(s.dialogue.text.includes('序章完')){
        beats.add('end');
        await shot('end');
        assert.doesNotMatch(await page.locator('#speaker').innerText(),/草地|Meadow/);
      }
      await key('f');
    }
    else { assert.equal(s.mode,'exploring'); return s; }
  }
  throw new Error('Game did not return to exploration');
}
async function focus(selector) {
  for(let i=0; i<28; i++){
    if(await page.evaluate(sel=>document.activeElement.matches(sel),selector)) return;
    await key('Tab');
  }
  throw new Error('Unreachable via Tab: '+selector);
}
async function equip(id){
  const before = await state();
  const index = before.inventory.indexOf(id);
  assert.ok(index>=0,'Missing '+id);
  await key('i');
  for(let n=0;n<index;n++) await key('ArrowRight');
  await key('f');
  const s=await state();
  record('i Arrows F '+id,s);
  assert.equal(s.heldItem,id);
  assert.equal(s.turns,before.turns);
}
async function stow(){
  const before=await state();
  if(!before.heldItem) return;
  await key('x');
  const after=await state();
  assert.equal(after.heldItem,null);
  assert.deepEqual(after.inventory,before.inventory);
  assert.equal(after.turns,before.turns);
  record('x',after);
}
async function move(k,ms){
  await page.keyboard.down(k);
  try { await tick(ms); } finally { await page.keyboard.up(k); }
  const s=await settle();
  record(k+' '+Math.round(ms)+'ms',s);
  return s;
}
// Waypoints are on painted paths in the 480x288 garden, never teleport points.
async function approach(axis,value){
  const s=await state(), delta=value-s.player[axis];
  if(Math.abs(delta)<2)return;
  const next=await move(axis==='x'?(delta>0?'d':'a'):(delta>0?'s':'w'),Math.abs(delta)*1000/92);
  assert.equal(next.room,s.room);
  assert.ok(Math.abs(next.player[axis]-value)<4,'Blocked before '+axis+'='+value+' at '+spot(next));
}
const x=value=>approach('x',value), y=value=>approach('y',value);
async function road(k,room){
  await tick(550);
  const s=await move(k,5300);
  assert.equal(s.room,room,spot(s));
}
async function target(id){
  let s=await state();
  const object=s.objects.find(o=>o.id===id);
  assert.ok(object,'Missing '+id+' at '+spot(s));
  for(let n=0;n<6 && s.nearby!==object.label;n++){
    await key('Tab');
    s=await state();
    record('Tab',s);
  }
  assert.equal(s.nearby,object.label,spot(s)+' wanted '+id);
}
async function tryWrong(id,expected,shotName){
  await target(id);
  const before=await state();
  await key('f');
  const after=await settle();
  assert.equal(after.turns,before.turns);
  assert.equal(after.heldItem,before.heldItem);
  assert.deepEqual(after.inventory,before.inventory);
  assert.deepEqual(after.flags,before.flags);
  const status=page.locator('#hand-status');
  assert.ok(await status.isVisible());
  assert.match(await status.innerText(),expected);
  record('F '+id+' declined',after);
  await shot(shotName);
}
async function act(id,command,allowedFirst=[]){
  for(let i=0;i<=allowedFirst.length;i++){
    if(id) await target(id);
    const before=await state();
    await key('f');
    const after=await settle();
    record('F '+(id||before.heldItem),after);
    if(after.lastCommand===command) {
      assert.ok(after.turns>before.turns,'Stale interaction result '+command);
      return after;
    }
    assert.ok(allowedFirst.includes(after.lastCommand) && after.turns>before.turns,
      spot(before)+' expected '+command+' got '+after.lastCommand);
  }
  throw new Error('Could not perform '+command);
}

let pass=false;
try {
  const time=Date.now();
  await page.clock.install({time:new Date(time)});
  await page.goto(demoUrl);
  await page.waitForFunction(()=>{
    const s=window.render_game_to_text && JSON.parse(window.render_game_to_text());
    return s?.art==='loaded' && s.sprites==='loaded' && s.heroArt==='loaded';
  });
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+1500));
  await focus('#start');
  await key('Enter');
  const start=await settle();
  assert.equal(start.room,'palace_gate');
  record('Start',start);
  await y(158);
  if(clues){
    await hint(/路口/,'gate-help');
    await x(425);
    assert.match((await state()).routeMarker.text,/F.*花径/);
    await shot('follow-sign');
    await key('f');await tick(1200);
    const flower=await settle();
    assert.equal(flower.room,'flower_walk');
    await tick(650);await key('f');
    assert.equal((await settle()).room,'flower_walk');
    record('F at east road',flower);
  }else await road('d','flower_walk');
  await x(288);
  assert.ok((await act('item:ball','take ball')).inventory.includes('ball'));
  await road('a','palace_gate'); await x(248);
  await road('w','broad_walk'); await y(184); await x(169);
  await checkWind(-1);
  await equip('coin');
  await tryWrong('broad_walk:birds',/鸽子/,'wrong-coin');
  await target('broad_walk:woman');
  await shot('coin');
  assert.ok((await act('broad_walk:woman','buy crumbs')).inventory.includes('bag'));
  await equip('bag');
  await tryWrong('broad_walk:woman',/面包屑/,'wrong-bag');
  await target('broad_walk:birds');
  await shot('bag');
  assert.ok((await act('broad_walk:birds','feed birds')).flags.includes('ruby_visible'));
  await stow(); await x(189);
  assert.ok((await act('broad_walk:ruby','take ruby')).flags.includes('wind_changed'));
  await checkWind(1);
  if(clues)await shot('footprints');
  if(follow){
    await shot('avenue-trail');
    const start=(await state()).turns;
    await x(234);
    for(let i=0;i<3;i++){
      await y(194);await road('d','round_pond');
      const arrival=await state();
      assert.equal(arrival.turns,start+1+i*2);
      assert.equal(count(arrival,'pond_dash'),i===2?0:1);
      if(i===1){
        await page.clock.resume();
        await page.reload();
        await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
        await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+1500));
        await focus('#continue-save');await key('Enter');
        const loaded=await settle();
        assert.equal(loaded.room,'round_pond');
        assert.equal(loaded.turns,arrival.turns);
        assert.equal(count(loaded,'pond_dash'),0);
        record('reload',loaded);
        await checkWind(1);await shot('pond-resume');
      }
      if(clues && i===2){
        await hint(/白帆/);
        const shore=[[76,158],[132,158],[132,171],[164,171],[164,183],[202,183],
          [202,193],[252,193],[252,203],[283,203]];
        for(const [a,b] of shore){await x(a);await y(b);}
        await act('round_pond:paper-craft','examine boats');
        await act('round_pond:paper-craft','take paper bird');
        await equip('paper_bird');await hint(/折痕/);
        await act(null,'open paper bird');
        await hint(/有字/);
        await act(null,'read paper bird');
        await hint(/手表/,'pond-help');await stow();
        for(const [a,b] of shore.reverse()){await x(a);await y(b);}
        await y(168);
      }
      await road('a','broad_walk');await x(238);
    }
  }
  await x(240); await road('w','black_lion_gate');
  await y(186); await x(211);
  await act('pram:black_lion_gate','open pram',['examine pram']);
  for(const room of ['black_lion_gate','inverness_terrace']){
    await act('pram:'+room,'push pram');
  }
  assert.equal((await state()).room,'lancaster_gate');
  await key('r'); record('r',await settle());
  await equip('small_coin');
  await key('i'); await focus('#inventory-drop'); await key('f');
  const dropped=await settle();
  assert.ok(!dropped.inventory.includes('small_coin'));
  assert.equal(dropped.heldItem,null);
  record('i Tab F drop',dropped);
  await target('item:small_coin');
  await shot('small-coin');
  // A target and a working F prompt alone don't mean the dropped item is drawn.
  const coin=dropped.objects.find(o=>o.id==='item:small_coin');
  const coinPixels=()=>page.evaluate(({x,y})=>{
    const canvas=document.querySelector('canvas');
    const sx=canvas.width/480, sy=canvas.height/288;
    return Array.from(canvas.getContext('2d').getImageData((x-4)*sx,(y-6)*sy,8*sx,6*sy).data);
  },coin);
  const onGround=await coinPixels();
  assert.ok((await act('item:small_coin','take small coin')).inventory.includes('small_coin'));
  await tick(1);
  const pickedUp=await coinPixels();
  assert.ok(onGround.some((channel,i)=>Math.abs(channel-pickedUp[i])>35),'No visible coin on the ground');
  await y(157); await x(255);
  await equip('small_coin');
  if(clues)await hint(/树枝/,'tree-help');
  await tryWrong('lancaster_gate:tree',/硬币/,'wrong-tree');
  await stow();
  await equip('ball');
  await act('lancaster_gate:tree','throw ball at tree');
  await stow();
  await y(179);
  assert.ok((await act('item:umbrella','take umbrella')).inventory.includes('umbrella'));
  assert.equal((await act('pram:lancaster_gate','push pram')).room,'lancaster_walk');
  if(clues){
    await hint(/小牌子/);await x(299);await act('lancaster_walk:notice','read notice');
    await hint(/用脚/,'notice-help');
    const before=await state(),refused=await move('d',1200);
    assert.equal(refused.room,'lancaster_walk');
    assert.equal(refused.lastCommand,'walk on the grass');
    assert.equal(refused.turns,before.turns+1);
    await x(240);
  }
  await equip('umbrella');
  await tryWrong('pram:lancaster_walk',/车外/,'wrong-umbrella');
  await tick(550);await shot('try-handle');
  await key('i');await focus('#inventory-use');await key('f');
  const returned=await settle();
  record('i Tab F open on foot',returned);
  assert.equal(returned.room,'lancaster_walk');
  assert.equal(returned.lastCommand,'open umbrella');
  assert.ok(returned.inventory.includes('umbrella')&&!returned.flags.includes('in_pram'));
  assert.ok(!returned.flags.includes('pram_broken'));
  await stow();
  assert.ok((await act('pram:lancaster_walk','enter pram')).flags.includes('in_pram'));
  if(follow){
    const left=await act('pram:lancaster_walk','exit pram');
    assert.ok(!left.flags.includes('in_pram'));
    assert.equal(count(left,'pram_exit'),1);
    assert.equal(count(await act('pram:lancaster_walk','enter pram'),'pram_board'),2);
  }
  await equip('umbrella');
  await shot('seated');
  const shore=await act(null,'open umbrella');
  assert.equal(shore.room,'long_water');
  assert.equal(shore.storyClock.elapsed,1785);
  assert.equal(shore.storyClock.phase,0);
  assert.equal(shore.heldItem,null);
  if(clues){
    await hint(/散落/);
    assert.notEqual(shore.nearby,'损坏的婴儿车');
  }
  await stow();
  assert.equal((await act('long_water:water','enter water')).room,'wading');
  await key('r');record('r',await settle());
  await key('r');const lake=await settle(); record('r',lake);
  assert.equal(lake.storyClock.phase,3);
  assert.ok(lake.flags.includes('missile_visible'));
  assert.ok(lake.flags.includes('white_door_visible'));
  await shot('wading');
  if(follow){
    for(const [index,beat] of ['lake_ravens','lake_swans','lake_log'].entries()){
      await key('r');const waiting=await settle();
      record('r',waiting);
      assert.equal(waiting.storyClock.phase,index+4);
      assert.equal(waiting.storyClock.elapsed,1785);
      assert.equal(count(waiting,beat),1);
    }
  }
  await x(250);
  const finish=await act('wading:door','enter door',follow?[]:['examine door']);
  assert.equal(finish.room,'meadow');
  assert.equal(finish.chapter,'wabe');
  await shot('meadow');
  if(clues){
    await hint(/草地中央/,'meadow-help');
    await y(198);
    assert.match(await page.locator('#hint').innerText(),/查看日晷/);
    await act('meadow:sundial','examine sundial');
    await hint(/石阶/);
  }
  for(const beat of [...expectedBeats,'pram_arriving','threshold','collapse','end'])
    assert.ok(beats.has(beat),'Missing story beat '+beat);
  assert.deepEqual(errors,[]);
  pass=true;
} finally {
  if(!pass) await shot('failure').catch(()=>{});
  await writeFile(out+'/result.json',JSON.stringify({pass,browser:browser.version(),steps,errors,hostWarnings,beats:[...beats]},null,2));
  await browser.close();
}
