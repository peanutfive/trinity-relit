import assert from 'node:assert/strict';
import {join} from 'node:path';

const northBank='north_reservoir', southBank='south_reservoir', mill='under_windmill';
const northHill='ranch_foothills', southHill='southern_foothills';

export async function playRidgeRunning({load,cross,markerAt,walk,approaches,device,saveReload,evidence,shot,records}){
  const progress=(folder,name)=>join(evidence,folder,device+'-'+name+'.json');
  const bankRoute=progress('t160-north-label-final','bank-before-northern-trails');
  const southRoute=progress('t161-windmill-ridge-release','before-'+southBank);
  const millRoute=progress('t161-windmill-ridge-release','before-'+mill);
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});

  await load(bankRoute);
  await cross('n',northHill,'s',[228,236],10,true,[238,68],[[237,56],[234,41]]);
  await save('north-bank-run-into-ridge');
  await cross('s',northBank,'n',[242,100],20,true,[227,241],[[228,257],[228,274]]);

  await load(southRoute);
  await cross('sw',southHill,'ne',[242,197],10,true,[115,232],[[105,245],[96,257]]);
  await save('south-bank-run-into-ridge');
  await cross('ne',southBank,'sw',[126,218],20,true,[207,185],[[207,185],[219,176],[225,168]]);

  await load(millRoute);
  await cross('s',southHill,'n',[180,195],10,true,[251,245],[[260,261],[267,274]]);
  const atHill=await save('windmill-run-to-southern-ridge');
  await cross('n',mill,'s',[248,237],20,true,[181,189],[[181,175],[181,159]]);
  await load(atHill);
  const notice=await markerAt('ne',[238,188],false);
  assert.match(notice.text,/陡坡/);
  await shot('windmill-free-steep-slope');
  records.push({slope:notice.text});
  approaches[southHill]={ne:device==='touch'?[[245,215],[213,221],[225,168]]:[[191,194],[207,185],[219,176],[225,168]]};
  await walk('ne',southHill,null,{refused:true,refusalText:/陡|崎岖/});

  await load(millRoute);
  await cross('e',northHill,'w',[61,185],10,true,[428,172],[[445,172],[462,173]]);
  await save('windmill-run-to-northern-ridge');
  await cross('w',mill,'e',[420,171],20,true,[52,184],[[39,184],[18,184]]);
}
