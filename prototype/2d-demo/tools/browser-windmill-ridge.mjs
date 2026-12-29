import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const base='base_of_tower',crater='shallow_crater',nw='nw_ranch',ne='ne_ranch',yard='front_yard';
const bank='south_reservoir',mill='under_windmill',north='ranch_foothills',south='southern_foothills';
const reverse={n:'s',ne:'sw',e:'w',se:'nw',s:'n',sw:'ne',w:'e',nw:'se'};

export async function playWindmillRidge({load,walk,saveReload,state,approaches,source,records,device,page,click,menu,until,shot,point,tick,touchSession,walkWithKeys,drain}){
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  async function checkMap(name,target,chapter,dirs){
    const before=await state();
    if(device==='touch'){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    const open=await until(v=>v.mode==='map','显示当前山路');assert.equal(open.map.selected,before.room);
    const rows=(await page.locator('.map-route-summary').innerText()).split('\n');
    const actual=rows.filter(r=>r.endsWith(' · '+target+'（'+chapter+'）')).flatMap(r=>r.split(' · ')[0].split(' / '));
    const names={n:'北',ne:'东北',nw:'西北',e:'东',se:'东南',s:'南',sw:'西南',w:'西'};
    assert.deepEqual(actual.sort(),dirs.map(d=>names[d]).sort(),rows.join(' '));
    await shot(name);await click('.chapter-map-close');assert.equal((await state()).turns,before.turns);
    records.push({map:name,from:before.room,to:target,dirs});
  }
  async function hurry(direction,destination,steps){
    const start=await state();
    await tick(550);await point(...steps[0]);await until(v=>!v.navigation.path.length,'靠近实景岔口');
    if(device==='touch'){
      const marker=(await state()).routeMarker;assert.match(marker.text,start.room===crater?/长按跑 2分30秒/:/长按赶路/);assert.equal(marker.exit.dir,direction);
      const b=await page.locator('canvas').boundingBox();
      const x=b.x+(marker.left+marker.width/2)*b.width/480,y=b.y+(marker.top+marker.height/2)*b.height/288;
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x,y}]});
      await page.waitForTimeout(620);await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await page.keyboard.down('Shift');
      try{await walkWithKeys(start.room,steps.slice(1));}finally{await page.keyboard.up('Shift');}
    }
    const finish=await until(v=>v.room!==start.room,'从路面跑步抵达');
    assert.equal(finish.room,destination);assert.equal(finish.lastCommand,'run '+direction);
    assert.equal(finish.turns,start.turns+10);assert.deepEqual(finish.inventory,start.inventory);
    await drain();records.push({run:direction,from:start.room,to:destination,turns:finish.turns});
  }
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[crater]={se:[[381,251],[398,261],[411,267],[422,275]]};
  approaches[nw]={e:[[350,89],[390,89],[424,88],[444,88],[464,88]]};
  approaches[ne]={s:[[254,201],[249,228],[249,248],[249,275]]};
  approaches[yard]={se:[[309,194],[352,213],[389,230],[424,246],[446,255],[462,267]]};
  approaches[bank]={ne:[[375,117],[399,98],[414,80],[427,60],[443,38],[455,18]]};
  approaches[mill]={};
  approaches[north]={s:[[223,231],[227,250],[228,274]],sw:[[108,229],[94,247],[78,267]],w:[[57,184],[39,184],[18,184]],se:[[415,201],[434,200],[453,196]]};
  approaches[south]={n:[[180,195],[181,181],[181,170],[181,159]],nw:[[103,184],[94,176],[85,169],[74,161]],ne:device==='touch'?[[226,209],[245,215],[210,228],[224,184],[225,168]]:[[191,194],[207,185],[219,176],[225,168]]};
  assignTrails(approaches);
  let normalBank;
  for(const fast of [false,true]){
    await load(source);
    if(fast){
      await hurry('se',crater,[[411,258],[423,266],[438,275]]);
      await hurry('se',nw,[[389,256],[406,267],[422,275]]);
    }else{await walk('se',crater,'nw');await walk('se',nw,'nw');}
    await saveReload('ranch-entry-'+fast);
    if(fast)await hurry('e',ne,[[426,88],[446,88],[464,88]]);
    else await walk('e',ne,'w');
    await walk('s',yard,'n',{moves:1});await walk('se',bank,'nw',{moves:1});
    if(fast)await walk('ne',mill,'sw');
    const room=fast?mill:bank;
    const origin=await save('before-'+room);
    if(!fast)normalBank=origin;
    for(const [out,{target,entry,returns,landing}] of Object.entries(paths[room])){
      await load(origin);await walk(out,target,entry);assert.deepEqual(records.at(-2).feet,landing);
      const stored=await save('ridge-from-'+room+'-'+out);
      const saved=JSON.parse(await readFile(stored)).engine.state;
      const cnt=target===north?'ranch_foothills_origin':'southern_foothills_origin';
      assert.equal(saved.counters[cnt],target===north?8:room===bank?6:5);
      await checkMap('ridge-map-'+room+'-'+out,room===bank?'水库南':'风车下','牧场',returns);
      if(room===mill&&out==='n')await walk('se',north,null,{refused:true,refusalText:/陡|崎岖/});
      if(room===mill&&out==='s')await walk('ne',south,null,{refused:true,refusalText:/陡|崎岖/});
      for(const back of returns){
        await load(stored);
        const {entrance,feet}=returnAt(room,back);
        await walk(back,room,entrance,{moves:30});assert.deepEqual(records.at(-2).feet,feet);
        if(back===returns[0]){
          await save('returned-'+room+'-'+out);
          const confirmed=Object.entries(paths[room]).filter(([,p])=>p.target===target).map(([dir])=>dir);
          await checkMap('returned-map-'+room+'-'+out,target===north?'牧场北麓':'南部山麓','新墨西哥沙漠',confirmed);
        }
      }
    }
  }
  await load(normalBank);await walk('ne',mill,'sw');await walk('n',north,'s');
  await save('before-deadline');await walk('s',mill,'n',{moves:30,interrupted:true});
}

const fromMillNorth=['s','sw','w'],fromMillSouth=['n','nw'],fromBank=['n','ne','nw'];
const path=(target,entry,returns,landing)=>({target,entry,returns,landing});
const paths={
  [mill]:{
    n:path(north,'s',fromMillNorth,[228,236]),ne:path(north,'sw',fromMillNorth,[111,238]),e:path(north,'w',fromMillNorth,[61,185]),
    s:path(south,'n',fromMillSouth,[180,195]),se:path(south,'nw',fromMillSouth,[103,184]),
  },
  [bank]:{
    e:path(south,'nw',fromBank,[73,195]),se:path(south,'nw',fromBank,[103,184]),
    s:path(south,'n',fromBank,[180,195]),sw:path(south,'ne',fromBank,[242,197]),
  },
};
const returnFeet={
  [mill]:{n:[219,77],ne:[385,85],e:[420,171],s:[248,237],se:[372,221]},
  [bank]:{s:[248,226],se:[343,215],sw:[126,218]},
};
function returnAt(room,back){
  const entrance=reverse[back];
  return {entrance,feet:returnFeet[room][entrance]};
}
function assignTrails(approaches){
  Object.assign(approaches[mill],{
    n:[[218,88],[225,62],[232,34]],ne:[[352,125],[374,98],[396,72],[415,41]],e:[[372,169],[413,171],[462,173]],
    s:[[231,221],[252,243],[267,274]],se:[[343,213],[380,227],[399,241],[415,253]],
  });
  Object.assign(approaches[bank],{
    e:[[374,147],[408,149],[436,151],[462,152]],se:[[311,180],[333,204],[354,227],[372,254]],
    s:[[241,216],[256,245],[267,273]],sw:[[146,193],[130,216],[110,238],[96,257]],
  });
}
