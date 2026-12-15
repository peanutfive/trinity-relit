import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const tower='base_of_tower',flank='sw_of_tower',road='tower_southwest_road',junction='tower_desert_crossroads';
const bend='tower_crossroads_highway',fork='tower_far_south_highway',straight='tower_south_highway',south='south_of_tower',flat='tower_southern_desert';
const start=['sw',flank,'ne',[403,117],[136,252],[[123,260],[101,275]]];
const toRoad=['sw',road,'ne',[399,104],[52,236],[[37,244],[24,250]]];
const toJunction=['sw',junction,'ne',[382,111],[53,241],[[37,246],[22,252]]];
const full=[start,toRoad,toJunction,['se',bend,'nw',[148,142],[422,239],[[429,252],[439,268]]],
  ['se',fork,'nw',[95,126],[399,252],[[414,262],[426,271]]],['n',straight,'s',[99,238],[239,143],[[240,128],[240,111]]],
  ['n',south,'s',[240,238],[144,147],[[150,131],[154,117]]],['n',tower,'s',[218,238],[240,148],[[240,131],[240,115]]]];
const shortcut=[start,['w',flat,'e',[416,173],[49,168],[[34,168],[16,169]]],
  ['se',junction,'nw',[105,117],[419,251],[[431,260],[444,268]],1],
  ['ne',road,'sw',[70,238],[397,106],[[413,100],[427,95]]],
  ['ne',flank,'sw',[70,233],[410,102],[[427,93],[442,87]]],['ne',tower,'sw',[146,243],[408,110],[[422,103],[440,96]]]];
export async function playSouthwestLoop({cross,load,saveReload,state,source,map,tick,records}){
  const known=async f=>new Set(JSON.parse(await readFile(f,'utf8')).engine.state.visited);
  for(const [name,legs,cost] of [['road-loop',full,80],['dirt-shortcut',shortcut,51]]){
    await load(source);const before=await state();
    for(const [dir,to,side,foot,at,steps,delta=10] of legs){
      const lines=await cross(dir,to,side,foot,delta,true,at,steps);
      if(delta===1){assert.doesNotMatch(lines.join(' '),/跑了几分钟|run for a few minutes/i);records.push({shortcut:lines});}
      await tick(800);const here=await state();assert.equal(here.room,to);assert.deepEqual([here.player.x,here.player.y],foot);
      if(to===road||to===tower){
        const saved=await saveReload(name+'-'+to);
        await map(await known(saved),name+'-'+to+'-map',null);
      }
    }
    const end=await state();assert.equal(end.turns-before.turns,cost);assert.equal(end.desertClock.seconds-before.desertClock.seconds,cost*15);
    records.push({loop:name,turns:[before.turns,end.turns],time:[before.desertClock.display,end.desertClock.display]});
  }
  await load(source);
  for(const [dir,to,side,foot,at,steps] of [start,toRoad])await cross(dir,to,side,foot,10,true,at,steps);
  await cross('n',flat,'s',[261,235],10,true,[229,131],[[226,116],[225,100]]);
  await saveReload('southern-desert-from-southwest-road');
  const lines=await cross('se',road,'nw',[90,127],20,true,[419,251],[[431,260],[444,268]]);
  assert.match(lines.join(' '),/跑了几分钟|run for a few minutes/i);
}
