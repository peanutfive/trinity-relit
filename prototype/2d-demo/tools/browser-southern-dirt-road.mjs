import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const dirt='southern_dirt_road',fork='tower_far_south_highway',shed='tower_roadside_shed',flat='highway_eastern_desert';
const base='base_of_tower',south='south_of_tower',middle='tower_south_highway';

export async function playSouthernDirt({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device}){
  const real=(directory,name)=>join(evidence,directory,device+'-'+name+'.json');
  const saved=async file=>JSON.parse(await readFile(file)).engine.state;
  async function checkpoint(name,origin,from){
    const file=await saveReload(name),data=await saved(file);
    assert.equal(data.counters.southern_dirt_road_origin,origin);
    await map(new Set(data.visited),name+'-map',null,[[from,dirt]]);
    return file;
  }
  approaches[fork]={
    e:[[421,168],[442,166],[463,166]],se:[[411,188],[431,194],[459,203]],
    s:[[236,215],[236,238],[235,258],[235,275]],
  };
  approaches[shed]={se:[[323,222],[340,239],[354,252],[367,264]]};
  approaches[flat]={s:[[253,230],[247,245],[240,259],[239,274]]};
  approaches[dirt]={
    n:[[246,152],[239,144],[235,132],[234,119]],w:[[59,171],[45,168],[38,166],[19,166]],
    nw:[[86,150],[74,136],[62,127],[48,121]],
    sw:[[138,229],[124,243],[112,255],[100,263]],s:[[255,232],[249,249],[243,259],[240,274]],
    se:[[351,231],[364,245],[372,254],[381,262]],
  };
  await load(source);
  await walk('e',dirt,'w');
  const fromFork=await checkpoint('dirt-from-junction-east',1,fork);
  await inspect('road',/土路.*西北/,[106,156],'examine road',[143,178]);
  await inspect('tower',/灰色的手指/,[24,99]);
  await inspect('mountains',/东方/,[433,98]);
  const free=[];
  for(const dir of ['sw','s','se']){
    await walk(dir,dirt,null,{moves:0,refused:true});
    free.push(records.at(-1).lines.join(' '));
  }
  assert.equal(new Set(free).size,3,'三个连续的拒绝应轮换三句原版反馈');
  await walk('w',fork,'e',{moves:1});
  await load(fromFork);
  await walk('n',flat,'s',{moves:30});
  await load(source);
  await walk('se',dirt,'nw');
  await checkpoint('dirt-from-junction-southeast',1,fork);
  await walk('nw',fork,'se',{moves:1});
  await load(real('t142-highway-east-label-final','east-flat-from-south_of_tower-se'));
  await walk('s',dirt,'n',{moves:30});
  const fromFlat=await checkpoint('dirt-from-eastern-flat',3,flat);
  await walk('n',flat,'s',{moves:30});
  await load(fromFlat);
  await walk('nw',fork,'se',{moves:1});
  await load(real('t140-roadside-final','roadside-shed-arrival'));
  await walk('se',dirt,'nw');
  await checkpoint('dirt-from-shed-before-deadline',2,shed);
  await walk('nw',shed,'se',{moves:30,interrupted:true});
  // The pre-clock save was exported while actually collecting the ruby at the tower.
  // Rewalk from that save to verify the complete thirty-turn return independently of the modern deadline.
  const historic=join(evidence,'t104-optics-bird','tower-box-ruby-collected.json');
  await load(historic);assert.equal((await state()).desertClock,null);
  approaches[base].s=[[216,207],[218,232],[218,254],[218,275]];
  approaches[south]={s:[[240,220],[240,238],[240,255],[240,275]]};
  approaches[middle]={s:[[117,202],[104,226],[99,238],[93,254],[89,273]]};
  for(const room of [south,middle,fork,shed])await walk('s',room,'n');
  await walk('se',dirt,'nw');
  const legacyOrigin=await checkpoint('old-clockless-dirt-from-shed',2,shed);
  for(const dir of ['w','nw']){
    await load(legacyOrigin);
    await walk(dir,shed,'se',{moves:30});
    assert.equal((await state()).desertClock,null);
  }
  records.push({legacySource:historic,legacyReturnTurns:30,timedShedBranch:'deadline-in-transit'});
}
