import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base='base_of_tower',north='north_of_tower',hills='tower_eastern_foothills';
const desert='tower_eastern_desert',west='west_of_tower',northwest='nw_of_tower';

export async function playTowerNorth({load,walk,saveReload,state,map,inspect,approaches,page,source,records}){
  const saved=async file=>JSON.parse(await readFile(file)).engine.state;
  async function checkpoint(name,pairs){
    const file=await saveReload(name);
    await map(new Set((await saved(file)).visited),name+'-map',null,pairs);
    return file;
  }
  async function compass(southView){
    assert.equal(await page.locator('.compass').evaluate(el=>el.classList.contains('south-view')),southView);
    if(southView)assert.equal(await page.locator('.compass').getAttribute('aria-label'),'北在下方');
    records.push({compass:southView?'north-at-bottom':'north-at-top',room:(await state()).room});
  }
  approaches[base].n=[[157,173],[172,151],[184,126]];
  approaches[northwest].e=[[406,147],[436,142],[463,141]];
  approaches[west].ne=[[359,137],[379,120],[395,106]];
  approaches[north]={
    s:[[256,152],[260,133],[265,118]],
    n:[[238,227],[236,251],[236,274]],
    nw:[[319,227],[330,247],[340,270]],
    ne:[[145,225],[133,245],[118,268]],
    w:[[412,176],[438,176],[460,176]],
    sw:[[355,147],[373,133],[389,120]],
  };
  approaches[desert]={s:[[249,234],[238,253],[236,274]],se:[[361,229],[377,251],[389,269]]};
  approaches[hills]={sw:[[152,227],[141,247],[129,268]]};

  await load();
  const start=await state();
  await map(new Set((await saved(source)).visited),'before-tower-north');
  await walk('n',north,'s');
  await compass(true);
  const arrival=await checkpoint('tower-north-from-base',[[base,north]]);
  await walk('ne',hills,'sw');
  await compass(false);
  await checkpoint('foothills-from-tower-north',[[north,hills]]);
  await walk('sw',north,'ne',{moves:30});
  await walk('s',base,'n');
  assert.equal((await state()).turns,start.turns+90);
  await checkpoint('tower-foot-via-north',[[base,north],[north,hills]]);

  await load(arrival);
  await inspect('tower',/高塔|塔身/,[265,84]);
  await inspect('mountains',/东方|东边/,[51,94]);
  await walk('n',desert,'s');
  await checkpoint('east-desert-from-tower-north',[[north,desert]]);
  await walk('s',north,'n',{moves:30});
  await load(arrival);
  await walk('nw',desert,'se');
  await walk('se',north,'nw',{moves:30});
  await load(arrival);
  await walk('w',northwest,'e');
  await walk('e',north,'w');
  await load(arrival);
  await walk('sw',west,'ne');
  await walk('ne',north,'sw');
  await checkpoint('tower-north-from-west',[[west,north]]);
}
