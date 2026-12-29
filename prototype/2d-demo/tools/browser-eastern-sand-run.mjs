import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const sand='tower_eastern_desert',north='north_of_tower',ne='ne_of_tower';
const nearRoad='tower_nw_road',farRoad='tower_outer_road';
const towerNorth=['n',[172,151],north,[261,150]];
const towerNE=['ne',[314,137],ne,[338,183]];
const towerNW=['nw',[46,143],'nw_of_tower',[407,212]];
const near=['nw',[72,104],nearRoad,[397,222]],far=['nw',[78,122],farRoad,[393,223]];
const fromNorth=['n',[236,234],sand,[237,234]];
const clock=t=>18045+(t-173)*15;
const feet=s=>[s.player.x,s.player.y];

export async function playEasternSandRun(context){
  const {page,entry,early,load,checkpoint,state,shot,records,perform,watch,road,finishEnding}=context;
  const {label}=journeyActions(context);
  async function run(dir,at,to,spot,delta=10){
    const before=await state();
    const {s,lines}=await perform('run '+dir,()=>label(dir,at),{to,delta});
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(s.turns));assert.deepEqual(feet(s),spot);
    const bird=s.objects.find(o=>o.kind==='companion_bird');
    assert.ok(s.roadrunner.visible&&s.roadrunner.birdRoom===to&&bird);
    assert.ok(Math.hypot(bird.x-s.player.x,bird.y-s.player.y)>12);
    const reversed=to===north||to===ne;
    assert.equal(await page.locator('.compass').getAttribute('aria-label'),reversed?'北在下方':'北在上方');
    records.push({from:before.room,dir,to,feet:feet(s),bird:[bird.x,bird.y],turn:s.turns});
    return lines.join('');
  }
  async function save(name,turn,origin){
    const before=await state(),saved=await checkpoint(name);
    assert.deepEqual(feet(await state()),feet(before));assert.equal(saved.turns,turn);
    if(origin)assert.equal(saved.counters.eastern_desert_origin,origin);
    await shot(name);return saved;
  }
  async function checkMarker(dir,target){
    const {routeMarker:m}=await state();
    assert.equal(m?.exit.dir,dir);assert.equal(m.exit.target,target);
    records.push({marker:m.text,dir,target});
  }

  const start=await load(entry);
  assert.equal(start.turns,266);assert.equal(start.itemLoc.binoculars,'inventory');
  assert.match(await run(...towerNorth),/远处的光照亮/);
  await save('north-before-sand',276);await watch(clock(276));
  assert.match(await run(...fromNorth),/提前熄灭.*第三道亮光/s);
  const late=await save('sand-with-glass',286,4);
  assert.equal(late.counters.desert_flare_count,3);assert.equal(late.itemLoc.binoculars,'inventory');
  const refusal=await road('n',sand,{to:sand,delta:0,screenshot:'north-refused'});
  assert.match(refusal.lines.join(''),/无路可循|没有路径|除了沙漠/);
  await watch(clock(286));

  // Each row restarts at the tower. Both roads share a title, but their saved origins differ.
  for(const [approach,entryStep,origin,back,at,spot] of [
    [[towerNorth],fromNorth,4,'s',[236,234],[236,233]],
    [[towerNE],['nw',[322,238],sand,[358,239]],5,'se',[358,239],[322,238]],
    [[towerNW],['ne',[266,135],sand,[167,238]],3,'sw',[167,238],[266,135]],
    [[towerNW,near],['e',[428,121],sand,[59,170]],2,'w',[59,170],[428,121]],
    [[towerNW,near,far],['ne',[422,138],sand,[167,238]],1,'sw',[167,238],[422,138]],
  ]){
    assert.equal((await load(early)).turns,173);
    for(const step of approach)await run(...step);
    const source=approach.at(-1)[2],arrival=183+10*approach.length;
    await shot('depart-'+source);
    await run(...entryStep);
    await save('sand-from-'+source,arrival,origin);
    await checkMarker(back,source);
    await run(back,at,source,spot,20);
    await save('return-'+source,arrival+20);
    await checkMarker(entryStep[0],sand);
  }

  await load(entry);await run(...towerNorth);
  await save('before-walk',276);
  const before=await state();
  // A distant tap now stops inside the room for a free watch preview.
  const {s}=await perform('n',()=>label('n',[236,274],false),{to:north,delta:13});
  assert.ok(s.flags.includes('desert_time_terminal_river'));
  await finishEnding(s,before,'walk');
}
