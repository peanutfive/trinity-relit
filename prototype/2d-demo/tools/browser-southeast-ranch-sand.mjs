import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const tower='base_of_tower',crater='shallow_crater',northwest='nw_ranch',northeast='ne_ranch';
const yard='front_yard',corner='se_ranch',southwest='sw_ranch',flat='highway_eastern_desert',hills='southern_foothills';
const opposite={s:'n',sw:'ne',se:'nw',n:'s',ne:'sw',nw:'se'};
const inboundFeet={s:[180,195],se:[103,184],sw:[364,148]};
const returnFeet={n:[242,237],nw:[411,245],ne:[58,246]};
const desertDestination={
  [flat]:{directions:['西南'],destination:'公路东侧荒地（新墨西哥沙漠）'},
  [hills]:{directions:['南','东南'],destination:'南部山麓（新墨西哥沙漠）'}
};
const ranchDestination={
  [flat]:{directions:['东北'],destination:'牧场东南（牧场）'},
  [hills]:{directions:['北','西北'],destination:'牧场东南（牧场）'}
};

export async function playSoutheastBorder({checkMap,load,walk,saveReload,state,approaches,records,source}){
  const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  Object.assign(approaches[tower],{se:[[408,256],[423,266],[438,275]]});
  approaches[crater]={se:[[381,251],[398,261],[411,267],[422,275]]};
  approaches[northwest]={
    e:[[350,89],[390,89],[424,88],[444,88],[464,88]],s:[[151,221],[150,245],[150,264],[150,275]],
  };
  approaches[northeast]={s:[[254,201],[249,228],[249,248],[249,275]]};
  approaches[yard]={s:[[216,213],[208,231],[199,248],[199,275]]};
  approaches[southwest]={e:[[342,188],[385,188],[421,188],[446,188],[464,188]]};
  approaches[corner]={
    n:[[274,73],[275,56],[275,42],[275,16]],
    sw:[[137,201],[102,216],[67,242],[40,257],[16,273]],
    s:[[242,198],[244,223],[242,247],[240,260],[238,274]],
    se:[[317,190],[358,214],[395,236],[421,251],[449,269]],
  };
  approaches[flat]={ne:[[350,162],[368,145],[382,133],[392,120]]};
  approaches[hills]={n:[[180,195],[181,181],[181,170],[181,159]],nw:[[103,184],[94,176],[85,169],[74,161]]};
  await load(source);
  const start=await state();
  await walk('se',crater,'nw');await walk('se',northwest,'nw');
  const northwestEntry=await saveReload('northwest-on-way');
  await walk('e',northeast,'w');await walk('s',yard,'n',{moves:1});
  await walk('s',corner,'n',{moves:1});
  const cornerEntry=await save('southeast-before-trails');
  assert.equal((await state()).turns,start.turns+62);
  for(const [out,room,returns] of [['sw',flat,['ne']],['s',hills,['n','nw']],['se',hills,['n','nw']]]){
    await load(cornerEntry);await walk(out,room,opposite[out]);
    assert.deepEqual(records.at(-2).feet,inboundFeet[out]);
    const checkpoint=await save('desert-via-southeast-'+out);
    const saved=await read(checkpoint);
    assert.equal(saved.chapter,'desert');
    if(room===flat)assert.equal(saved.counters.eastern_highway_desert_origin,9);
    else assert.equal(saved.counters.southern_foothills_origin,3);
    await checkMap(room,'desert',corner,'ranch','outside-southeast-'+out,ranchDestination[room]);
    for(const back of returns){
      await load(checkpoint);
      await walk(back,corner,opposite[back],{moves:30});
      assert.deepEqual(records.at(-2).feet,returnFeet[back]);
      const after=await state();
      assert.equal(after.turns,start.turns+112);
      assert.equal(after.desertClock.seconds,start.desertClock.seconds+112*15);
      assert.equal(after.chapter,'ranch');
      const final=await read(await save('returned-to-southeast-'+out+'-'+back));
      assert.deepEqual(final.itemLoc,saved.itemLoc);
      await checkMap(corner,'ranch',room,'desert','southeast-return-'+out+'-'+back,desertDestination[room]);
      await walk('n',yard,'s',{moves:1});
    }
  }
  await load(northwestEntry);await walk('s',southwest,'n');
  await walk('e',corner,'w');await walk('sw',flat,'ne');
  await save('long-way-before-cutoff');
  assert.equal((await state()).turns,start.turns+100);
  await walk('ne',corner,'sw',{moves:30,interrupted:true});
}
