import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const tower='base_of_tower',west='west_of_tower',flank='sw_of_tower',south='tower_southern_desert',sand='tower_southwest_desert';
const start=['w',west,'e',[418,157],10,[46,179],[[32,183],[16,187]]];
const end=['e',tower,'w',[54,176],10,[432,155],[[449,154],[466,153]]];
export async function playWesternTrails({cross,load,saveReload,state,source,map,tick,records}){
  const circuits=[
    ['western-trail',40,[start,['s',flank,'n',[217,135],10,[177,247],[[170,260],[164,276]]],
      ['n',west,'s',[191,231],10,[216,130],[[214,116],[221,99]]],end]],
    ['two-flats',90,[start,['sw',south,'ne',[352,133],10,[47,185],[[31,194],[16,200]]],
      ['n',sand,'s',[236,235],20,[230,138],[[230,122],[229,105]]],
      ['s',south,'n',[231,143],20,[245,244],[[241,257],[238,274]]],
      ['ne',west,'sw',[52,183],20,[362,130],[[375,120],[386,110]]],end]],
  ];
  for(const [name,delta,legs] of circuits){
    await load(source);const before=await state();
    for(const [dir,to,entrance,foot,cost,approach,steps] of legs){
      await cross(dir,to,entrance,foot,cost,true,approach,steps);
      await tick(800);assert.equal((await state()).room,to);
      if(to===sand||to===flank||to===tower){
        const save=await saveReload(name+'-'+to), packet=JSON.parse(await readFile(save));
        await map(new Set(packet.engine.state.visited),name+'-'+to+'-map',null);
      }
    }
    const after=await state();assert.equal(after.turns-before.turns,delta);assert.equal(after.desertClock.seconds-before.desertClock.seconds,delta*15);
    records.push({loop:name,turns:[before.turns,after.turns],time:[before.desertClock.display,after.desertClock.display]});
  }
}
