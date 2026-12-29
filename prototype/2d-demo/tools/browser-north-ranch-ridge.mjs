import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='base_of_tower',crater='shallow_crater',west='nw_ranch',corner='ne_ranch';
const bank='north_reservoir',yard='front_yard',hill='ranch_foothills';
const opposite={nw:'se',n:'s',ne:'sw',e:'w',se:'nw',s:'n',sw:'ne',w:'e'};
const chinese={n:'北',ne:'东北',e:'东',nw:'西北',se:'东南',s:'南',sw:'西南',w:'西'};

export async function playNorthRanchRidge({load,walk,saveReload,state,approaches,source,records,device,evidence,page,click,menu,until,shot}){
  async function checkSign(){
    if(device!=='touch')return;
    const {room,routeMarker:m}=await state();
    const scale=(await page.locator('canvas').boundingBox()).width/480;
    assert.equal(m?.exit?.dir,'nw',room);
    assert.equal(m.exit.target,hill);
    assert.ok(m.fontSize*scale>=12 && m.height*scale>=24,room+' 山口路牌需清晰可按');
    for(const [x,y] of [[61,48],[87,68],[234,41],[373,56]]){
      assert.ok(x<m.left||x>m.left+m.width||y<m.top||y>m.top+m.height,room+' 路牌挡住 '+[x,y]);
    }
    await shot('northwest-sign-'+room);
  }
  async function checkMap(name,target,dirs){
    const before=await state();
    if(device==='touch'){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    const opened=await until(s=>s.mode==='map','核对跨章道路');
    assert.equal(opened.map.chapter,before.chapter);assert.equal(opened.map.selected,before.room);
    const lines=(await page.locator('.chapter-map-detail .map-route-summary').innerText()).split('\n');
    const shown=lines.filter(line=>line.endsWith(' · '+target)).flatMap(line=>line.split(' · ')[0].split(' / '));
    assert.deepEqual(shown.sort(),dirs.map(dir=>chinese[dir]).sort());
    await shot(name);await click('.chapter-map-close');
    assert.equal((await state()).turns,before.turns);
    records.push({map:name,room:before.room,target,dirs});
  }
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[crater]={se:[[381,251],[398,261],[411,267],[422,275]]};
  approaches[west]={e:[[350,89],[390,89],[424,88],[444,88],[464,88]]};
  approaches[corner]={s:[[254,201],[249,228],[249,248],[249,275]]};
  approaches[yard]={ne:[[377,29],[390,26],[403,22],[417,18],[431,14]]};
  approaches[bank]={};
  approaches[hill]={s:[[223,231],[227,250],[228,274]],sw:[[108,229],[94,247],[78,267]],w:[[57,184],[39,184],[18,184]],se:[[415,201],[434,200],[453,196]]};
  // The north-facing trails branch from the existing ridge above both scenes.
  configureRoads(approaches);
  await load(source);
  await walk('se',crater,'nw');await walk('se',west,'nw');
  await saveReload('northwest-on-approach');await walk('e',corner,'w');
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  const cornerStart=await save('northeast-before-northern-trails');
  await checkSign();
  await walk('s',yard,'n',{moves:1});await walk('ne',bank,'sw',{moves:1});
  const bankStart=await save('bank-before-northern-trails');
  for(const [room,file,origin,label,dirs] of [
    [corner,cornerStart,6,'牧场东北',['n','ne','nw']],
    [bank,bankStart,7,'水库北',['n','ne','e','nw']],
  ]){
    const returns=dirs.map(dir=>opposite[dir]);
    for(const dir of dirs){
      await load(file);await walk(dir,hill,opposite[dir]);
      assert.deepEqual(records.at(-2).feet,hillFeet[opposite[dir]]);
      const stored=await save('north-ridge-from-'+room+'-'+dir);
      assert.equal(JSON.parse(await readFile(stored)).engine.state.counters.ranch_foothills_origin,origin);
      const s=await state(),southeast=s.exits.find(e=>e.dir==='se');
      assert.equal(southeast.target,room);assert.ok(!southeast.locked);assert.doesNotMatch(southeast.label,/陡坡/);
      await checkMap('ridge-'+room+'-'+dir,label+'（牧场）',returns);
      for(const back of returns){
        await load(stored);await walk(back,room,opposite[back],{moves:30});
        assert.deepEqual(records.at(-2).feet,returnFeet[room][opposite[back]]);
        if(back==='se'){
          await save('returned-'+room+'-'+dir);
          await checkSign();
          await checkMap('ranch-map-'+room+'-'+dir,'牧场北麓（新墨西哥沙漠）',dirs);
        }
      }
    }
  }
  await load(join(evidence,'t154-ranch-foothills-ui',device+'-ranch-foothills-arrival.json'));
  assert.match((await state()).exits.find(e=>e.dir==='se').label,/陡坡/);
  await walk('se',hill,null,{refused:true,refusalText:/陡|崎岖/});
}

const hillFeet={se:[415,202],s:[228,236],sw:[111,238],w:[61,185]};
const returnFeet={
  [corner]:{nw:[93,71],n:[242,100],ne:[333,99]},
  [bank]:{nw:[93,71],n:[242,100],ne:[345,108],e:[422,84]},
};
function configureRoads(approaches){
  const shoulders={
    nw:[[110,78],[87,68],[72,59],[61,48]],
    n:[[246,91],[239,73],[237,56],[234,41]],
    ne:[[335,99],[342,78],[356,69],[373,56]],
  };
  Object.assign(approaches[corner],shoulders);
  Object.assign(approaches[bank],shoulders,{e:[[389,99],[421,88],[446,81],[465,80]]});
}
