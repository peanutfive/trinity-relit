import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';

export async function playRanchFoothills({checkMap,load,walk,saveReload,state,inspect,approaches,records,evidence,device,page,click,point,until,drain,shot}){
  const ranch='nw_ranch',hill='ranch_foothills';
  approaches[ranch]={n:[[112,66],[113,49],[117,32],[120,16]]};
  approaches[hill]={
    s:[[223,231],[227,250],[228,274]],sw:[[108,229],[94,247],[78,267]],
    ne:[[175,186],[187,169],[194,156]],e:[[300,201],[315,187],[328,177]],
    se:[[415,201],[434,200],[453,196]],
  };
  await load(join(evidence,'t146-ranch-flats-accepted',device+'-northwest-corner-from-tower.json'));
  await walk('n',hill,'s');
  assert.deepEqual(records.at(-2).feet,[228,236]);
  const checkpoint=await saveReload('ranch-foothills-arrival',undefined,{binoculars:'windmill'});
  const saved=JSON.parse(await readFile(checkpoint,'utf8')).engine.state;
  assert.equal(saved.counters.ranch_foothills_origin,1);assert.equal(saved.chapter,'desert');
  await checkMap(hill,'desert',ranch,'ranch','ranch-foothills',{directions:['南','西南'],destination:'牧场西北（牧场）'});
  for(const dir of ['ne','e','se'])await walk(dir,hill,null,{refused:true,refusalText:/陡|崎岖/});
  await inspect('tower',/灰色/,[29,108]);
  await inspect('mountains',/东/,[350,64]);
  const before=await state();
  if(device==='touch')await point(260,107);
  else{
    await point(267,180);await until(s=>!s.navigation.path.length&&s.nearby==='山麓','接近岩坡');await page.keyboard.press('f');
  }
  const seen=await until(s=>s.lastCommand==='examine foothills'&&s.mode==='dialogue','看山麓');
  assert.equal(seen.turns,before.turns+1);await shot('inspect-foothills');
  if(device==='touch')await click('#foothills-climb');
  else{
    const focused=()=>page.locator('#foothills-climb').evaluate(b=>b===document.activeElement);
    for(let i=0;i<5&&!await focused();i++)await page.keyboard.press('Tab');
    assert.ok(await focused());await page.keyboard.press('f');
  }
  const climb=await until(s=>s.lastCommand==='climb foothills'&&s.mode==='dialogue','从实物试爬');
  assert.equal(climb.turns,seen.turns+1);assert.equal(climb.room,hill);
  assert.match((await drain()).join(' '),/陡|崎岖/);
  records.push({observation:seen.lastCommand,climb:climb.lastCommand,turns:[before.turns,seen.turns,climb.turns]});
  for(const dir of ['s','sw']){
    await load(checkpoint);await walk(dir,ranch,dir==='s'?'n':'ne',{moves:30});
    assert.deepEqual(records.at(-2).feet,dir==='s'?[113,54]:[239,39]);
    await saveReload('northwest-return-'+dir,undefined,{binoculars:'windmill'});
    await checkMap(ranch,'ranch',hill,'desert','return-'+dir,{directions:['北','东北'],destination:'牧场北麓（新墨西哥沙漠）'});
  }
}
