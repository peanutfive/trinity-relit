import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='highway_western_desert',south='south_of_tower',highway='tower_south_highway';
const bend='tower_crossroads_highway',flank='sw_of_tower',road='tower_southwest_road',junction='tower_desert_crossroads';
const opposite={n:'s',ne:'sw',e:'w',se:'nw',s:'n',sw:'ne',w:'e',nw:'se'};
const flatFeet={n:[239,154],ne:[348,153],e:[424,176],se:[346,235],s:[240,239],sw:[139,236],w:[57,176],nw:[114,152]};
const arrived={
  n:{[flank]:[174,236],[road]:[237,236]},nw:{[flank]:[312,212],[road]:[434,234]},ne:{[south]:[134,238],[highway]:[56,232]},
  w:{[bend]:[424,171],[road]:[422,180],[junction]:[422,159]},s:{[bend]:[230,158]},sw:{[bend]:[348,151]},
  e:{[highway]:[56,176]},se:{[highway]:[94,148]},
};
// Road shoulders and exit mouths in the artwork. The first point is outside the exit trigger.
const incoming={
  [south]:{sw:[[127,241],[[115,252],[103,264]]]},
  [highway]:{sw:[[53,240],[[41,248],[29,258]]],w:[[47,175],[[30,175],[16,176]]],nw:[[92,142],[[80,137],[65,122]]]},
  [bend]:{n:[[230,152],[[230,138],[229,121]]],ne:[[350,147],[[362,137],[378,123]]],e:[[428,171],[[445,171],[463,171]]]},
  [flank]:{s:[[175,242],[[168,255],[168,274]]],se:[[319,214],[[331,220],[350,226]]]},
  [road]:{e:[[428,173],[[444,173],[461,173]]],se:[[434,234],[[440,246],[446,258],[447,267]]],s:[[237,241],[[237,256],[237,275]]]},
  [junction]:{e:[[425,159],[[443,159],[461,159]]]},
};
const outgoing={n:[[239,149],[[239,134],[239,119]]],ne:[[352,145],[[365,133],[379,123]]],
  e:[[430,173],[[446,175],[463,176]]],se:[[352,240],[[365,248],[378,261]]],
  s:[[240,243],[[240,259],[240,274]]],sw:[[134,241],[[120,252],[108,263]]],
  w:[[49,177],[[33,176],[17,176]]],nw:[[110,143],[[96,131],[83,122]]]};
const choices=(origin,options)=>options.includes(origin)?[origin]:options;
function exitsFrom(origin){
  const northern=choices(origin,[road,flank]);
  return {n:northern,nw:northern,ne:choices(origin,[highway,south]),e:[highway],se:[highway],
    s:[bend],sw:[bend],w:origin===bend?[bend]:choices(origin,[road,junction])};
}

export async function playWesternFlatRunning({cross,load,walk,saveReload,approaches,source,state,evidence,device,map}){
  const file=(folder,name)=>join(evidence,folder,device+'-'+name+'.json');
  const read=async path=>JSON.parse(await readFile(path,'utf8')).engine.state;
  const sources={
    [highway]:file('t169-eastern-flat-west-ui','baseline-tower_south_highway'),
    [bend]:file('t139-highway-accepted','highway-from-tower_desert_crossroads'),
    [flank]:file('t127-final','tower-flank-junction'),[road]:file('t129-highway-final','highway-from-flank'),
    [junction]:file('t128-southern-final','first-crossroads'),
  };
  const ids={[south]:1,[highway]:2,[bend]:3,[flank]:4,[road]:5,[junction]:6};
  approaches.base_of_tower.s=[[219,231],[218,255],[218,275]];
  await load(source);await walk('s',south,'n');sources[south]=await saveReload('south-via-tower');
  for(const [origin,entries] of Object.entries(incoming)){
    const baseline=await read(sources[origin]), expected=exitsFrom(origin);
    const save=name=>saveReload(name,undefined,{},baseline);
    let firstEntrance=true;
    for(const [inDir,trail] of Object.entries(entries)){
      const from=opposite[inDir];
      for(const run of [false,true]){
        await load(sources[origin]);
        await cross(inDir,flat,from,flatFeet[from],run?10:20,run,...trail);
        const prefix=origin+'-'+inDir+(run?'-running':'-walking');
        const receipt=await save('flat-from-'+prefix),snapshot=await read(receipt);
        assert.equal(snapshot.counters.western_highway_desert_origin,ids[origin]);
        await map(new Set(snapshot.visited),'map-'+prefix,null,[[origin,flat]]);
        const dirs=firstEntrance?Object.keys(expected):[from];
        for(const outDir of dirs){
          const targets=expected[outDir],seen=new Set();
          for(let i=0;i<24&&seen.size<targets.length;i++){
            await load(receipt);
            const route=(await state()).exits.find(e=>e.dir===outDir);
            assert.deepEqual(new Set(route.possibleTargets||[route.target]),new Set(targets));
            await cross(outDir,targets,opposite[outDir],arrived[outDir],run?20:30,run,...outgoing[outDir]);
            const actual=(await state()).room;
            if(outDir===from&&run&&!seen.has(actual))await save('returned-'+prefix+'-to-'+actual);
            if(origin===road&&firstEntrance&&run&&outDir==='nw'&&!seen.has(actual)){
              // Test the immediate turn back at the recipient's feet, before independently approaching another exit.
              assert.equal((await state()).routeMarker.exit.dir,'se');
              await cross('se',flat,'nw',flatFeet.nw,10,true,[434,234],[[440,246],[446,258],[447,267]]);
              await save('direct-return-from-southwest-road');
            }
            seen.add(actual);
          }
          assert.deepEqual(seen,new Set(targets));
        }
      }
      firstEntrance=false;
    }
  }
}
