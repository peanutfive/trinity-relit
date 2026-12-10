import assert from 'node:assert/strict';
import {join} from 'node:path';

const corner='se_ranch',yard='front_yard',bank='south_reservoir',mill='under_windmill';

export async function playReservoirTime({load,walk,saveReload,state,approaches,evidence,device}){
  const cornerFile=join(evidence,'t148-southeast-first',device+'-southeast-before-trails.json');
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  approaches[corner]={
    e:[[415,136],[428,136],[441,136],[451,136],[460,136]],
    n:[[274,73],[275,56],[275,42],[275,16]],
  };
  approaches[yard]={se:[[309,194],[352,213],[389,230],[424,246],[446,255],[462,267]]};
  approaches[bank]={
    w:[[125,166],[83,165],[57,166],[39,166],[16,167]],
    nw:[[100,143],[80,118],[62,92],[49,69],[40,48],[29,20]],
    ne:[[375,117],[399,98],[414,80],[427,60],[443,38],[455,18]],
  };
  approaches[mill]={sw:[[185,204],[165,220],[141,234],[110,247],[87,261],[69,275]]};
  await load(cornerFile);
  const start=await state();
  await walk('e',bank,'w');
  const fromCorner=await save('south-bank-from-corner');
  await walk('w',corner,'e');
  assert.equal((await state()).turns,start.turns+40);
  await load(cornerFile);
  await walk('n',yard,'s',{moves:1});
  await walk('se',bank,'nw',{moves:1});
  await walk('ne',mill,'sw');
  await save('windmill-before-ladder');
  await walk('sw',bank,'ne');
  await walk('nw',yard,'se',{moves:1});
  const returned=await state();
  assert.equal(returned.turns,start.turns+43);
  assert.equal(returned.desertClock.seconds,start.desertClock.seconds+43*15);
  await save('front-yard-returned-from-windmill');
  await load(fromCorner);await walk('ne',mill,'sw');
  await save('windmill-before-late-return');
  await walk('sw',bank,'ne',{moves:20,interrupted:true});
}

export async function playNorthernReservoirTime({load,walk,saveReload,state,approaches,evidence,device,point,until,page,tick,records}){
  const northeast='ne_ranch',north='north_reservoir',northwest='nw_ranch';
  const startFile=join(evidence,'t148-southeast-first',device+'-northwest-on-way.json');
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  approaches[northwest]={e:[[350,89],[390,89],[424,88],[444,88],[464,88]]};
  approaches[northeast]={
    e:[[389,97],[410,97],[433,96],[447,96],[461,96]],s:[[254,201],[249,228],[249,248],[249,275]],
  };
  approaches[north]={
    w:[[80,92],[61,92],[44,89],[16,89]],
    se:[[410,170],[425,201],[440,228],[454,253],[464,275]],
    sw:[[68,182],[57,206],[43,227],[36,249],[23,275]],
  };
  approaches[yard]={
    ne:[[377,29],[390,26],[403,22],[417,18],[431,14]],
    n:[[201,70],[202,59],[209,44],[209,30],[209,16]],
  };
  approaches[mill]={nw:[[84,37],[73,32],[62,28],[49,24],[36,18]]};

  async function meetWall(dir,landing,beyond,keys){
    await point(...landing);await until(s=>!s.navigation.path.length,'沿路走到水库墙边');
    const before=await state();
    assert.ok(Math.hypot(before.player.x-landing[0],before.player.y-landing[1])<7);
    assert.ok(!before.exits.some(e=>e.dir===dir&&!e.locked));
    if(device==='touch'){
      await point(...beyond);await until(s=>!s.navigation.path.length,'点墙后仍在可走地面');
    }else{
      for(const k of keys)await page.keyboard.down(k);
      try{await tick(800);}finally{for(const k of keys)await page.keyboard.up(k);}
    }
    const after=await state();
    assert.equal(after.room,before.room);assert.equal(after.turns,before.turns);
    assert.equal(after.mode,'exploring');assert.deepEqual(after.inventory,before.inventory);
    assert.ok(Math.hypot(after.player.x-beyond[0],after.player.y-beyond[1])>15);
    records.push({blockedWall:dir,room:after.room,from:[before.player.x,before.player.y],feet:[after.player.x,after.player.y],target:beyond,turns:after.turns});
  }
  await load(startFile);await walk('e',northeast,'w');
  await meetWall('se',[254,191],[330,222],['s','d']);
  const approach=await save('northeast-before-north-bank');
  await walk('e',north,'w');
  await meetWall('s',[227,105],[227,191],['s']);
  await save('north-bank-from-northeast');
  await walk('w',northeast,'e');
  await load(approach);
  await walk('s',yard,'n',{moves:1});
  await meetWall('e',[222,146],[313,143],['d']);
  await walk('ne',north,'sw',{moves:1});
  await walk('se',mill,'nw');
  await meetWall('w',[219,158],[126,158],['a']);
  await save('windmill-from-north');
  await walk('nw',north,'se');
  await walk('sw',yard,'ne',{moves:1});
  await walk('n',northeast,'s',{moves:1});
  await save('northeast-returned-via-north-bank');
  await load(join(evidence,'t148-southeast-first',device+'-southeast-before-trails.json'));
  await meetWall('ne',[313,134],[346,91],['w','d']);
}
