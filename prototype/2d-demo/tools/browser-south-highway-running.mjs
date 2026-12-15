import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const tower='base_of_tower',south='south_of_tower',road='tower_south_highway',fork='tower_far_south_highway';
const bend='tower_crossroads_highway',crossroads='tower_desert_crossroads';
const legs=[
  ['s',south,'n',[241,151],[218,241],[[218,255],[218,275]]],
  ['s',road,'n',[143,150],[240,240],[[240,256],[240,275]]],
  ['s',fork,'n',[239,147],[99,241],[[93,256],[89,273]]],
  ['nw',bend,'se',[382,247],[88,124],[[69,120],[54,116]]],
  ['nw',crossroads,'se',[418,229],[136,137],[[121,129],[108,123]]],
  ['se',bend,'nw',[148,142],[422,239],[[429,252],[439,268]]],
  ['se',fork,'nw',[95,126],[399,252],[[414,262],[426,271]]],
  ['n',road,'s',[99,238],[239,143],[[240,128],[240,111]]],
  ['n',south,'s',[240,238],[144,147],[[150,131],[154,117]]],
  ['n',tower,'s',[218,238],[240,148],[[240,131],[240,115]]],
];

export async function playSouthHighwayRunning({cross,load,saveReload,source,state,map,tick,records}){
  const known=async file=>new Set(JSON.parse(await readFile(file,'utf8')).engine.state.visited);
  await load(source);const start=await state();
  for(const [index,[direction,to,side,feet,approach,keys]] of legs.entries()){
    const before=await state();
    await cross(direction,to,side,feet,10,true,approach,keys);
    await tick(1000);
    const after=await state();
    assert.equal(after.mode,'exploring');assert.equal(after.room,to);assert.equal(after.turns,before.turns+10);
    assert.deepEqual([after.player.x,after.player.y],feet);
    assert.equal(after.navigation.path.length,0);
    if(index===4||index===9){
      const name=to===tower?'tower-returned-on-main-road':'crossroads-via-main-road';
      const file=await saveReload(name);
      await map(await known(file),name+'-map',null,[[tower,south],[south,road],[road,fork],[fork,bend],[bend,crossroads]]);
    }
  }
  const end=await state();
  assert.equal(end.room,start.room);assert.equal(end.turns-start.turns,100);
  assert.equal(end.desertClock.seconds-start.desertClock.seconds,1500);
  assert.equal(end.score,start.score);assert.deepEqual(end.inventory,start.inventory);
  records.push({roundTrip:true,turns:[start.turns,end.turns],time:[start.desertClock.display,end.desertClock.display]});
}
