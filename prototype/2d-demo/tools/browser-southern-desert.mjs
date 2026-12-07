import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='base_of_tower',flank='sw_of_tower',sand='tower_southwest_desert';
const south='tower_southern_desert',crossing='tower_desert_crossroads';

// Start with the real tower-foot game. The earlier sand save leaves enough
// daylight to walk both ways between the two expanses of desert.
export async function playSouthernDesert({load,walk,saveReload,watch,shot,approaches,state,inspect,map,point,until,device,evidence}){
  approaches[base].sw=[[148,242],[139,253],[123,260],[101,275]];
  approaches[flank]={...approaches[flank],w:[[65,167],[43,168],[16,169]]};
  approaches[sand].s=[[273,231],[249,253],[238,274]];
  approaches[south]={
    se:[[399,236],[424,255],[444,268]],e:[[422,171],[458,173]],
    nw:[[86,130],[69,121],[44,108]],n:[[228,143],[229,105]],s:[[270,229],[261,250],[260,273]],
  };
  approaches[crossing]={nw:[[86,104],[73,106],[60,103]],w:[[62,155],[16,154]],n:[[240,135],[220,104]]};
  const innerSand=join(process.env.PLAYED_FLANK_DIR||join(evidence,'t127-final'),device+'-desert-from-tower-flank.json');
  const walkSouth=(dir,to,entrance,moves)=>walk(dir,to,entrance,{moves});
  async function walkGround(points){
    const before=await state();
    for(const [x,y] of points){
      await point(x,y);
      const next=await until(s=>!s.navigation.path.length,'走到画中的地面 '+[x,y]);
      assert.equal(next.room,before.room);assert.equal(next.turns,before.turns);
      assert.ok(Math.hypot(next.player.x-x,next.player.y-y)<7);
    }
  }
  const visited=async file=>new Set(JSON.parse(await readFile(file)).engine.state.visited);
  await load();await walkSouth('sw',flank,'ne',20);
  await walkSouth('w',south,'e',20);
  const firstSand=await saveReload('southern-desert-from-flank');
  await walkGround([[164,174],[271,183]]);
  await walkSouth('se',crossing,'nw',1);
  const firstCrossing=await saveReload('first-crossroads');
  await map(await visited(firstCrossing),'crossroads-discovered',null,[[south,crossing],[flank,south]]);
  await inspect('dirt-road',/土路通往西北/,[123,113],'examine dirt road',[143,133]);
  await inspect('southeast-road',/公路向东南弯去/,[325,172],'examine southeast road',[319,184]);
  await inspect('southwest-road',/东北通往高塔.*西南伸入沙漠/,[110,188],'examine southwest road',[130,193]);
  await walkSouth('nw',south,'se',20);
  const fromCrossing=await saveReload('southern-desert-from-crossroads');
  await walkSouth('e',crossing,'w',30);await saveReload('crossroads-via-east');
  await load(fromCrossing);await walkSouth('s',crossing,'n',30);
  await load(firstCrossing);await walkSouth('w',south,'e',20);
  await load(firstCrossing);await walkSouth('n',south,'s',20);
  await load(fromCrossing);await walkSouth('se',crossing,'nw',1);
  await watch();await shot('crossroads-returned-by-dirt-road');

  await load(innerSand);
  assert.equal((await state()).room,sand);
  await walk('w',sand,undefined,{refused:true});
  await walkSouth('s',south,'n',30);
  const borrowedOrigin=await saveReload('southern-desert-from-sand');
  assert.equal(JSON.parse(await readFile(borrowedOrigin)).engine.state.counters.southern_desert_origin,0);
  await walk('nw',south,undefined,{refused:true});
  await walkSouth('n',sand,'s',30);
  const cleared=await saveReload('arid-ground-return');
  assert.equal(JSON.parse(await readFile(cleared)).engine.state.counters.southwest_desert_origin,0);
  await walk('sw',sand,undefined,{refused:true});
  await map(await visited(cleared),'two-deserts',null,[[sand,south]]);
  await load(firstSand);
  await inspect('dirt-road',/土路通往东南/,[338,184],'examine dirt road',[337,201]);
  await saveReload('southern-road-examined');
}
