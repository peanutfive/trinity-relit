import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const east='tower_eastern_desert',north='tower_northern_desert',west='tower_southwest_desert';
const hills='tower_eastern_foothills',road='tower_outer_road';
const feet=s=>[s.player.x,s.player.y];
const clock=t=>18045+(t-173)*15;
const companion=s=>s.objects.find(o=>o.kind==='companion_bird');

export async function playSandCrossing(context){
  const {page,entry,outer,late,load,checkpoint,state,shot,records,perform,point,until,tick,watch}=context;
  const {label}=journeyActions(context);
  async function run(dir,at,turn,destinations,name){
    const before=await state();
    const {s}=await perform('run '+dir,()=>label(dir,at),{delta:turn-before.turns});
    const spot=destinations[s.room];
    assert.ok(spot,'意外目的地 '+s.room);
    assert.deepEqual(feet(s),spot);assert.equal(s.desertClock.seconds,clock(turn));
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    const bird=companion(s);
    assert.ok(bird&&s.roadrunner.visible&&s.roadrunner.birdRoom===s.room);
    assert.ok(Math.hypot(bird.x-s.player.x,bird.y-s.player.y)>12);
    const saved=await checkpoint(name);
    const restored=await state();
    assert.deepEqual(feet(restored),spot);
    if(context.touch){
      const expected=turn===273?/赶路也来不及/:turn===233?/长按赶路.*往返至少跑一程/:
        s.room===road?(turn===253?/来回都要长按跑/:/长按跑.*来不及折返/):/长按跑 5分/;
      assert.match(restored.routeMarker.text,expected,name);
    }
    records.push({turn,dir,room:s.room,feet:spot,bird:[bird.x,bird.y],marker:restored.routeMarker?.text});
    await shot(name);return saved;
  }

  const start=await load(entry);
  assert.equal(start.turns,193);assert.equal(start.counters.eastern_desert_origin,4);
  const hill=await run('e',[419,171],213,{[hills]:[46,189]},'hills-from-sand');
  assert.equal(hill.counters.eastern_foothills_origin,0);
  assert.equal((await state()).routeMarker.exit.dir,'w');
  const returned=await run('w',[46,189],233,{[east]:[419,171]},'sand-from-hills');
  assert.equal(returned.counters.eastern_desert_origin,0);
  assert.equal((await state()).routeMarker.exit.dir,'e');
  // Keep the first randomly selected branch, including its actual post-save exits.
  const fork=await run('w',[59,170],253,{[north]:[415,174],[road]:[414,158]},'west-from-sand');
  if(fork.room===north){
    assert.equal(fork.counters.northern_desert_from_road,0);
    const next=await run('e',[415,174],273,{[east]:[59,170]},'sand-from-north');
    assert.equal(next.counters.eastern_desert_origin,0);
  }

  for(const [dir,at] of [['e',[415,174]],['s',[236,233]],['se',[352,241]]]){
    assert.equal((await load(outer)).turns,233);
    const flat=await run('n',[237,142],243,{[north]:[236,233]},'north-before-'+dir);
    assert.equal(flat.counters.northern_desert_from_road,1);
    assert.equal((await state()).routeMarker.exit.target,road);
    if(dir==='e')await blocked(north,[234,116],243,'northern-flat-refused');
    const target=dir==='se'?{[west]:[230,149]}:{[road]:[238,141]};
    const next=await run(dir,at,263,target,'north-after-'+dir);
    if(dir==='se')assert.equal(next.counters.southwest_desert_origin,0);
  }

  assert.equal((await load(late)).turns,286);
  await blocked(east,[230,114],286,'north-refused');

  async function blocked(room,at,turn,name){
    const {lines}=await perform('n',async()=>{
      await tick(550);await point(...at);
      const s=await until(s=>s.mode==='dialogue'&&s.lastCommand==='n','向北受阻');
      const [canvas,panel]=await Promise.all(['canvas','#dialogue'].map(id=>page.locator(id).boundingBox()));
      const bird=companion(s);
      assert.ok(bird);
      records.push({canvas,panel,bird:[bird.x,bird.y],feet:feet(s)});
      await shot(name);
      for(const [bottom,height] of [[bird.y,18],[s.player.y,35]]){
        const y=canvas.y+bottom*canvas.height/288;
        assert.ok(y<=panel.y||y-height*canvas.height/288>=panel.y+panel.height,'受阻对白遮住角色');
      }
    },{to:room,delta:0});
    assert.match(lines.join(''),/无路可循|没有路径|除了沙漠/);
    await watch(clock(turn));
  }
}
