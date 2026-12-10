import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='base_of_tower',crater='shallow_crater',flat='highway_eastern_desert',ranch='nw_ranch';

export async function playCraterWashes({load,walk,saveReload,state,map,approaches,source,records,evidence,device,point,until}){
  const saved=async file=>JSON.parse(await readFile(file)).engine.state;
  const south=[[227,212],[237,230],[237,248],[239,263],[239,274]];
  const southwest=[[108,190],[89,201],[72,210],[65,218],[73,228],[88,238],[98,247],[87,261],[68,275]];
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[crater]={
    s:south,sw:southwest,w:[[62,153],[43,150],[30,147],[16,144]],nw:[[38,141],[38,128],[48,119],[55,110]],
    se:[[381,251],[398,261],[411,267],[422,275]],
  };
  approaches[flat]={n:[[249,154],[243,140],[238,129],[237,118]],ne:[[350,162],[368,145],[382,133],[392,120]]};
  approaches[ranch]={nw:[[80,70],[62,59],[46,48],[30,38],[18,29]]};
  await load(source);
  await walk('se',crater,'nw');
  const start=await saveReload('crater-arrival-before-washes');
  const returned=[];
  for(const [leave,entry,points,x,y] of [['s','n',south,237,154],['sw','ne',southwest,364,148]]){
    await load(start);
    if(device==='touch'){
      // Walk the inside of the bend before touching the mouth of the wash.
      const before=await state();
      for(const [px,py] of points.slice(0,-3)){
        await point(px,py);
        const reached=await until(s=>!s.navigation.path.length,'触屏沿浅坑冲沟行走');
        assert.equal(reached.mode,'exploring');assert.equal(reached.room,crater);assert.equal(reached.turns,before.turns);
        assert.ok(Math.hypot(reached.player.x-px,reached.player.y-py)<7,'沟内走不到 '+[px,py]);
      }
      approaches[crater][leave]=points.slice(-4);
    }
    await walk(leave,flat,entry);
    assert.deepEqual([(await state()).player.x,(await state()).player.y],[x,y]);
    const file=await saveReload('flat-via-crater-'+leave),data=await saved(file);
    assert.equal(data.counters.eastern_highway_desert_origin,6);
    const exits=(await state()).exits;
    for(const dir of ['n','ne'])assert.ok(exits.some(e=>e.dir===dir&&e.target===crater&&!e.locked));
    await map(new Set(data.visited),'map-after-wash-'+leave,null,[[flat,crater]]);
    for(const [back,entrance,feet] of [['n','s',[237,241]],['ne','sw',[98,246]]]){
      await load(file);
      await walk(back,crater,entrance,{moves:30});
      assert.deepEqual(records.at(-2).feet,feet);
      const stop=await saveReload('crater-after-'+leave+'-'+back);
      assert.equal((await saved(stop)).counters.crater_west_route,1);
      returned.push(stop);
    }
  }
  await load(returned[0]);await walk('nw',base,'se');await walk('se',crater,'nw');
  await load(returned.at(-1));await walk('se',ranch,'nw');await walk('nw',crater,'se');
  await saveReload('crater-returned-from-ranch');
  const beforeCrater=join(evidence,'t142-highway-east-label-final',device+'-east-flat-from-south_of_tower-se.json');
  await load(beforeCrater);
  const exits=(await state()).exits;
  for(const dir of ['n','ne'])assert.ok(!exits.some(e=>e.dir===dir&&e.target===crater&&!e.possibleTargets?.length&&!e.locked),'公路来向不得泄露浅坑专属返程');
  records.push({sourceWithoutCraterAccess:beforeCrater,checked:['n','ne']});
  const historical=join(evidence,'t135-east-tower-accepted',device+'-from-east-tower-on-s.json');
  assert.equal((await saved(historical)).counters.crater_west_route,undefined);
  await load(historical);
  assert.equal((await state()).exits.find(e=>e.dir==='w')?.target,'desert_5');
  await walk('w','desert_5','e',{moves:1,birdFollows:false});
  approaches.desert_5={e:[[424,137],[449,136],[464,136]]};
  await walk('e',crater,'w',{moves:1});
  assert.equal((await state()).exits.find(e=>e.dir==='w')?.target,'desert_5');
  await walk('s',flat,'n');
  await walk('ne',crater,'sw',{moves:30});
  assert.equal((await state()).exits.find(e=>e.dir==='w')?.target,'south_of_tower');
  await walk('w','south_of_tower','e');
  await saveReload('tower-south-after-historic-crater');
  records.push({historical,oldWesternPath:'desert_5',afterWash:'south_of_tower'});
}
