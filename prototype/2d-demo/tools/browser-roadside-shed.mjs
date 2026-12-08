import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const fork='tower_far_south_highway',shed='tower_roadside_shed';

export async function playRoadsideShed({load,walk,saveReload,state,map,inspect,approaches,source,records,page,menu,click}){
  async function showMap(file,name,edges=[]){
    const {visited}=JSON.parse(await readFile(file)).engine.state;
    assert.ok(!visited.includes('behind_shed'),'本次实走起点没有探索旧版棚后方');
    await map(new Set(visited),name,null,edges);
  }
  async function setSound(enabled){
    await menu();await click('#tab-audio');
    if(await page.locator('#audio-enabled').isChecked()!==enabled)await click('#audio-enabled');
    await click('#resume');
    const sound=(await state()).settings.audio;
    assert.equal(sound.enabled,enabled);
    if(enabled)assert.ok(sound.unlocked&&sound.ambience>0&&sound.master>0);
  }

  approaches[fork]={s:[[236,215],[236,236],[236,258],[235,275]]};
  approaches[shed]={n:[[174,167],[178,137],[184,134],[193,129],[201,126],[213,120]]};
  await load(source);
  const initial=await state();
  await showMap(source,'map-before-roadside-shed');
  await walk('s',shed,'n',{arrivalText:/人声.*无线电|无线电.*人声/});
  const entered=await saveReload('roadside-shed-arrival');
  await showMap(entered,'map-roadside-shed',[[fork,shed]]);
  await inspect('shed',/金属|铁皮/,[92,133]);
  await inspect('road',/北.*塔.*南.*荒漠/,[183,131]);
  await inspect('mountains',/东方/,[440,99]);

  const audio=await page.context().newCDPSession(page);
  const nodes=[];
  audio.on('WebAudio.audioNodeCreated',({node})=>nodes.push(node.nodeType));
  await audio.send('WebAudio.enable');
  try{
    for(const enabled of [true,false]){
      await setSound(enabled);
      nodes.length=0;
      await inspect('ambient',/引擎.*空转/,[350,122],'listen');
      const sources=nodes.filter(type=>type==='AudioBufferSource');
      assert.equal(sources.length,enabled?1:0,'引擎空转声应遵循声音设置 '+JSON.stringify(nodes));
      records.push({listen:true,enabled,audioBufferSources:sources.length});
    }
  }finally{await audio.detach();}
  const listened=await saveReload('listened-at-roadside-shed');
  await showMap(listened,'shed-visited-after-reload',[[fork,shed]]);
  await walk('n',fork,'s');
  const final=await state();
  assert.equal(final.turns-initial.turns,45);
  assert.equal(final.score,initial.score);
  await saveReload('returned-from-roadside-shed');
}
