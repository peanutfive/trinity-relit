import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {cageView} from '../cottage-cage.js';

function session() {
  const output = [];
  const ui = Object.fromEntries(['text','system','inventory','location','userInput'].map(key => [key,(...parts)=>output.push(parts.join(' '))]));
  const game = createPrologueSession({ui});
  return {game, async step(input,pattern,cost=1,points=0){
    const {turns,score} = game.state;
    output.length = 0;
    await game.processInput(input);
    assert.match(output.join('\n'),pattern,input);
    assert.equal(game.state.turns,turns+cost,input);
    assert.equal(game.state.score,score+points,input);
    return output.join('\n');
  }};
}

async function cottage() {
  const run = session();
  await run.game.transitionChapter({to:'wabe',roomCandidates:['south_bog']});
  for(const c of ['ne','ne','open front door','enter front door']) await run.game.processInput(c);
  assert.equal(run.game.state.room,'cottage');
  return run;
}

test('原处的鸟笼可隔栅看、整体拿起；屋门全闭时鸟在同一回合飞回笼内',async()=>{
  const {game,step}=await cottage();
  const view=()=>cageView(game.state);
  assert.deepEqual(view(),{location:'cottage',here:true,held:false,open:false,magpie:true,lemming:false,deadLemming:false,originalSpot:true});
  await step('examine birdcage',/closed birdcage.*brown and yellow wicker.*see a magpie/);
  await step('看鸟笼里',/You see a magpie in the birdcage/);
  await step('观察喜鹊',/eyes stare back/);
  await step('take magpie',/can.t reach into the birdcage/);
  await step('close cage',/already closed/);
  await step('close front door',/close the front door/);
  await step('open cage',/circles around the inside.*back in the cage/);
  assert.equal(view().magpie,true);
  assert.equal(view().open,false);
  await step('take cage',/score just went up by 1 point/,1,1);
  await step('inventory',/Inside the birdcage you see a magpie/,0);
  await step('take cage',/already holding/);
  await step('put birdcage in pocket',/too big to fit/);
  await step('open cage',/circles around the inside/);
  await step('drop cage',/drop the birdcage/);
  assert.equal(view().originalSpot,false);
  await step('drop cage',/not holding a birdcage/,0);
  await step('take cage',/pick up/);
  const loaded=session();await loaded.game.deserialize(game.serialize());
  assert.deepEqual(cageView(loaded.game.state),view());
  await loaded.step('打开鸟笼',/back in the cage/);
});

test('前后门各自敞开或同时打开均可放走喜鹊，地上的空笼仍只有一次拾取得分',async()=>{
  for(const doors of [[],['close front door','open back door'],['open back door']]){
    const {game,step}=await cottage();
    for(const cmd of doors)await game.processInput(cmd);
    await step('open cage',/soars through the open door/);
    const view=cageView(game.state.serialize());
    assert.equal(view.magpie,false);
    assert.equal(view.open,true);
    assert.equal(view.location,'cottage');
    await step('examine magpie',/can.t see any magpie/,0);
    await step('look in cage',/nothing unusual/);
    await step('open cage',/already open/);
    await step('take cage',/1 point/,1,1);
    await step('close cage',/close the birdcage/);
    await step('close cage',/already closed/);
    const again=await step('open cage',/open the birdcage/);
    assert.doesNotMatch(again,/flutters out/);
    await step('drop cage',/drop the birdcage/);
    await step('take cage',/pick up/);
  }
});

test('带满笼到断崖，以及在药草园留下满笼再回访，位置和笼内状态均保存在原档里',async()=>{
  for(const [side,room] of [['front','bluff'],['back','herb_garden']]){
    const {game,step}=await cottage();
    await step('take cage',/1 point/,1,1);
    if(side==='back')await step('open back door',/open the back/);
    await game.processInput('enter '+side+' door');
    assert.equal(game.state.room,room);
    if(side==='back'){
      await step('drop cage',/drop/);
      await game.processInput('enter back door');
      await step('examine cage',/can.t see any cage/,0);
      await game.processInput('enter back door');
    }
    const loaded=session();await loaded.game.deserialize(game.serialize());
    await loaded.step('look in cage',/see a magpie/);
    await loaded.step('open cage',/soars out of sight/);
    const view=cageView(loaded.game.state);
    assert.equal(view.magpie,false);
    assert.equal(view.held,side==='front');
    assert.equal(view.here,side==='back');
    await loaded.step('examine magpie',/can.t see any magpie/,0);
    const after=session();await after.game.deserialize(loaded.game.serialize());
    assert.deepEqual(cageView(after.game.state),view);
  }
});

test('旧存档缺笼补回小屋，显式持笼、笼中已有旅鼠和毁坏物位都原样保留',async()=>{
  const {game}=await cottage();
  const save=game.serialize();
  save.state.flags=save.state.flags.filter(f=>f!=='cottage_cage_rules');
  delete save.state.itemLoc.cage;
  for(const location of [undefined,'inventory','destroyed','cottage','herb_garden']){
    const older=structuredClone(save);
    if(location)older.state.itemLoc.cage=location;
    if(location==='inventory'){older.state.flags.push('cage_has_lemming');older.state.itemLoc.lemming='cage';}
    const {game:loaded,step}=session();await loaded.deserialize(older);
    const view=cageView(loaded.state);
    assert.equal(view.location,location??'cottage');
    assert.equal(view.magpie,location===undefined);
    assert.equal(view.lemming,location==='inventory');
    assert.equal(loaded.state.score,older.state.score);
    if(location==='inventory'){
      await step('look in cage',/a lemming in the birdcage/);
      await step('examine magpie',/can.t see any magpie/,0);
      assert.equal(loaded.state.itemAt('lemming'),'cage');
    }
  }
});

test('原版笼程序的封闭空间例外：黑暗中只开笼，照亮的闭壁橱内则留住鸟',async()=>{
  const {game}=await cottage();
  await game.processInput('take cage');
  await game.transitionChapter({to:'ranch',roomCandidates:['closet']});
  const base=game.serialize();
  base.state.flags.push('closet_door_closed');
  for (const light of [false,true]) {
    const setup=structuredClone(base);
    if(light)setup.state.itemLoc.splinter='inventory';
    const loaded=session();await loaded.game.deserialize(setup);
    const opened=await loaded.step('open cage',light?/circles around the inside of the closet/:/open the birdcage/);
    assert.equal(cageView(loaded.game.state).magpie,true);
    assert.equal(cageView(loaded.game.state).open,!light);
    if(!light)assert.doesNotMatch(opened,/flutters/);
  }
});

test('小屋柳条鸟笼留不住石龙子；从口袋取出的时机影响逃走方式',async()=>{
  for(const openFirst of [false,true]){
    const {game,step}=await cottage();
    const state=game.state;
    state.setFlag('underground_skink_flushed');
    state.setFlag('underground_skink_taken');
    state.toPocket('skink');
    if(openFirst)await step('open cage',/soars through the open door/);
    await step('把石龙子放进鸟笼',/out of your pocket first/);
    assert.ok(state.inPocket('skink'));
    await step('take skink',/squirms violently/);
    const loaded=session();await loaded.game.deserialize(game.serialize());
    const response=await loaded.step('put skink into the birdcage',
      openFirst?/squeezes out of the cage/:/open the birdcage.*[\s\S]*wiggles out of your grasp/);
    if(openFirst)assert.doesNotMatch(response,/wiggles out of your grasp/);
    assert.equal(loaded.game.state.itemAt('skink'),'destroyed');
    assert.equal(cageView(loaded.game.state).magpie,!openFirst);
    await loaded.step('put skink in cage',/not holding that/,0);
    await loaded.step('look in cage',openFirst?/nothing unusual/:/a magpie/);
  }
});

test('石龙子从可见笼条钻出，落到笼下地面；其他房间、动画结束及读档均不显示残影',async()=>{
  const {beginCageSkinkExit,cageSkinkPose,resetCageFlight}=await import('../cottage-cage-layout.js');
  for(const location of ['cottage','inventory']){
    const held=location==='inventory';
    beginCageSkinkExit({room:'cottage',itemLoc:{cage:location},
      visual:{player:{x:251,y:132,face:'left'},hotspots:[{id:'cottage:cage',y:119,visualOptions:{art:{x:321,y:40}}}]}},5);
    const start=cageSkinkPose('cottage',5),ground=cageSkinkPose('cottage',5.9);
    assert.equal(start.x,held?239:321);assert.equal(start.y,held?115:40);
    assert.equal(ground.y,held?132:119);
    assert.equal(cageSkinkPose('bluff',5.2),null);
    assert.equal(cageSkinkPose('cottage',7),null);
    resetCageFlight();assert.equal(cageSkinkPose('cottage',5.2),null);
  }
});

test('小屋交互只在玩家选中石龙子后对笼身或锅沿使用它，笼闩仍可单独操作',async()=>{
  const {resolveInteraction}=await import('../interaction-intent.js');
  const {game}=await cottage();game.state.toPocket('skink');
  const cage={id:'cottage:cage',kind:'cottage_cage',actions:[{command:'examine cage'}]};
  const latch={id:'cottage:cage-door',kind:'cottage_cage_door',actions:[{command:'open cage'}]};
  const rim={id:'cottage:cauldron-rim',kind:'cauldron_rim'};
  const use=(target,heldItem)=>resolveInteraction(game.state,target,{heldItem});
  assert.equal(use(cage,null),'examine cage');assert.equal(use(cage,'skink'),'put skink in cage');
  assert.equal(use(latch,'skink'),'open cage');assert.equal(use(rim,null),'look in cauldron');
  assert.equal(use(rim,'skink'),'put skink in cauldron');
  game.state.destroy('skink');assert.equal(use(cage,'skink'),'examine cage');
});
