import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {DESERT_ENDING,desertClockView,desertEndingIntro,desertFlareStage,desertFlarePageStage,finishDesertClock} from '../desert-clock.js';

async function enterFromIslet(initial=80,withCage=false){
  let saved;
  const engine=createPrologueSession({onAutosave:copy=>{saved=copy;}});
  const lines=[];engine.ui.text=line=>lines.push(line);
  await engine.transitionChapter({to:'islet',roomCandidates:['islet']});
  engine.state.turns=initial;engine.state.wear('watch');
  if(withCage){
    engine.state.take('splinter');engine.state.take('cage');engine.state.placeItem('lemming','cage');
    for(const flag of ['cottage_magpie_escaped','cage_has_lemming','cottage_cage_rules','tundra_lemming_rules'])
      engine.state.setFlag(flag);
  }
  engine.state.setFlag('river_ferry_crossed');setShadowSymbol(engine.state,7);
  const act=async command=>{lines.length=0;await engine.processInput(command);return lines.join('\n');};
  await act('enter door');
  assert.equal(engine.state.room,'shack');
  return {engine,act,save:()=>saved};
}

test('从小岛正常入棚屋重置表时，读表报动作前时间；口袋、地面、遗失与读档各按实际物位处理',async()=>{
  for(const initial of [80,340]){
    const {engine,act,save}=await enterFromIslet(initial),s=engine.state;
    const entry=s.turns;
    assert.match(await act('time'),/4:58:45 am/);
    assert.equal(s.turns,entry);
    assert.match(await act('read watch'),/4:58:45 am/);
    assert.match(await act('查看时间'),/4:59:00 am/);
    await act('put watch in pocket');
    const pocketed=s.turns;
    assert.match(await act('time'),/out of your pocket/);assert.equal(s.turns,pocketed);
    assert.match(await act('examine watch'),/out of your pocket/);assert.equal(s.turns,pocketed+1);
    await act('take watch');await act('drop watch');
    assert.equal(desertClockView(s).kind,'time');
    await act('w');
    const left=s.turns;
    assert.match(await act('time'),/clocks visible/);
    assert.match(await act('examine watch'),/see any watch here/);assert.equal(s.turns,left);
    const route=save();await engine.deserialize(route);
    assert.equal(desertClockView(engine.state).kind,'absent');
    await act('e');assert.match(await act('time'),/5:00:30 am/);
  }
});

test('带活旅鼠从小岛经浅坑走到壁橱，每段路和存读都沿用过门时钟，步行与赶路均能脱险',async()=>{
  for(const rush of [false,true]){
    const {engine,act,save}=await enterFromIslet(200,true);
    const first=engine.state.turns,start=desertClockView(engine.state).seconds;
    let moves=0;
    const travel=async(cmd,to,cost=1)=>{
      await act(cmd);
      moves+=cost;
      assert.equal(engine.state.room,to,cmd);
      assert.equal(engine.state.turns,first+moves,cmd);
      await engine.deserialize(structuredClone(save()));
      assert.equal(engine.state.counters.desert_clock_arrival_turn,first);
      assert.equal(desertClockView(engine.state).seconds,start+15*moves,cmd);
      assert.equal(engine.state.dead,false);
    };
    await travel('w','tower_platform');await travel('d','tower_landing');await travel('d','base_of_tower');
    await travel('se','shallow_crater',20);
    const prefix=rush?'run ':'';
    await travel(prefix+'se','nw_ranch',rush?10:20);
    await travel(prefix+'e','ne_ranch',rush?10:20);
    await travel('s','front_yard');await travel('w','front_deck');
    await travel('open right door','front_deck');await travel('nw','assembly_room');
    await travel('n','closet');await travel('close closet door','closet');
    assert.equal(engine.state.itemAt('lemming'),'cage');
    const score=engine.state.score;
    await travel('open cage','closet');await travel('open closet door','closet');
    for(const [cmd,to] of [['s','assembly_room'],['w','nw_room'],['e','assembly_room'],['n','closet'],['s','assembly_room']])
      await travel(cmd,to);
    assert.equal(engine.state.score,score+3);
    assert.equal(desertClockView(engine.state).display,rush?'5:12:45 am':'5:17:45 am');
  }
});

async function northwestAt(elapsed){
  const session=await enterFromIslet();
  const {engine,act}=session;
  const entry=engine.state.turns;
  for(const command of ['w','d','d','se','se'])await act(command);
  assert.equal(engine.state.room,'nw_ranch');
  while(engine.state.turns-entry<elapsed)await act('look');
  return {...session,entry};
}

test('抵达前一拍、恰在终局抵达、差一拍未抵达的三条长路，正文、地图和分数回合一致',async()=>{
  for(const [elapsed,reached,dead] of [[104,true,false],[105,true,true],[106,false,true]]){
    const {engine,act,entry,save}=await northwestAt(elapsed);
    const before=engine.state.turns;
    const lines=await act('e'),s=engine.state;
    assert.equal(s.dead,dead);
    assert.equal(s.hasFlag(DESERT_ENDING),dead);
    assert.equal(s.visited.has('ne_ranch'),reached);
    assert.equal(s.room,reached?'ne_ranch':'nw_ranch');
    assert.equal(s.turns,entry+124);
    assert.equal(desertFlareStage(s),3);
    const road=lines.indexOf('several minutes'),second=lines.indexOf('Another flare'),third=lines.indexOf('A third flare');
    assert.ok(road>=0&&road<second&&second<third);
    assert.equal(lines.split('A third flare').length,2);
    if(reached)assert.ok(third<lines.indexOf('A dilapidated ranch house'));
    if(dead){assert.match(lines,/All at once the desert/);assert.equal(save().state.turns,before);}
    else{assert.match(await act('time'),/5:29:45 am/);assert.equal(save().state.turns,s.turns);}
  }
});

test('在天空变亮之前按等待，走鹃在场的长等待会停在警光出现的那一拍',async()=>{
  const {engine,act,entry}=await northwestAt(104);
  for(const [elapsed,warning] of [[105,'A distant glare'],[117,'Another flare'],[121,'A third flare']]){
    while(engine.state.turns<entry+elapsed-1)await act('look');
    assert.ok((await act('wait')).includes(warning));
    assert.equal(engine.state.turns,entry+elapsed);
  }
});

test('最后一拍的普通观察先给文字，短路先抵达；免费操作可在最后一拍反复使用',async()=>{
  const {engine,act,entry}=await northwestAt(124);
  const before=engine.serialize();
  assert.match(await act('time'),/5:29:45 am/);
  assert.match(await act('se'),/iron gate is closed/);
  assert.equal(engine.state.dead,false);assert.equal(engine.state.turns,entry+124);
  const ending=await act('examine watch');assert.ok(ending.indexOf('5:29:45')<ending.indexOf('All at once'));
  assert.equal(engine.state.turns,entry+124);
  await engine.deserialize(before);engine.state.setFlag('back_yard_iron_gate_open');
  const finalWalk=await act('se');assert.equal(engine.state.room,'back_yard');assert.equal(engine.state.dead,true);
  assert.ok(finalWalk.indexOf('This patch of dust')<finalWalk.indexOf('All at once'));
});

test('屋内错过的第一道远光在回到户外时不补播，旧牧场档不会被推算期限',async()=>{
  const {engine,act}=await enterFromIslet();
  for(let i=0;i<105;i++)await act('look');
  assert.equal(desertFlareStage(engine.state),0);
  assert.doesNotMatch(await act('w'),/distant glare/);
  await act('d');await act('d');
  assert.equal(engine.state.room,'base_of_tower');
  for(let i=108;i<117;i++)await act('look');
  assert.equal(desertFlareStage(engine.state),2);
  const historical=createPrologueSession();
  await historical.transitionChapter({to:'ranch',roomCandidates:['nw_ranch']});
  historical.state.turns=950;historical.state.wear('watch');
  await historical.deserialize(historical.serialize());await historical.processInput('e');
  assert.equal(desertClockView(historical.state),null);assert.equal(historical.state.dead,false);
  const lines=[];historical.ui.text=t=>lines.push(t);
  const oldTurn=historical.state.turns;
  await historical.processInput('time');await historical.processInput('examine watch');
  assert.equal(historical.state.turns,oldTurn+1);
  assert.match(lines.join(' '),/旧存档/);assert.doesNotMatch(lines.join(' '),/\d:\d\d|am\.|pm\./);
  historical.state.dead=true;
  assert.equal(finishDesertClock(historical.state,historical,950),false);
  assert.match(desertEndingIntro({room:'underwater'}),/water around you/);
  assert.match(desertEndingIntro({room:'hallway'}),/hallway is filled/);
  assert.match(desertEndingIntro({room:'icehouse'}),/cracks in the north wall/);
  assert.match(desertEndingIntro({room:'tower_landing'}),/the tower disappears/);
});

test('警光动画能认出中英文分页中的独立句子，普通地名与结局不触发',()=>{
  assert.equal(desertFlarePageStage('A distant glare lights the desert!'),1);
  assert.equal(desertFlarePageStage('远处的光照亮了沙漠！'),1);
  assert.equal(desertFlarePageStage('Another flare arcs across the sky, sputters prematurely and blinks out.'),2);
  assert.equal(desertFlarePageStage('第三道亮光在空中划过一道弧线，消失了。'),3);
  assert.equal(desertFlarePageStage('Northwest of Ranch'),0);
  assert.equal(desertFlarePageStage(desertEndingIntro({room:'nw_ranch'})),0);
});

test('室内错过第一道亮光，出门后按实际目击次数叙述，时刻和动画仍对应后两道',async()=>{
  const {engine,act}=await enterFromIslet();
  for(let i=0;i<105;i++)await act('look');
  await act('w');
  await act('d');await act('d');
  assert.equal(engine.state.room,'base_of_tower');
  for(let i=108;i<116;i++)await act('look');
  const second=await act('look');
  assert.match(second,/A distant glare.*sputters prematurely/);
  for(const line of second.split('\n').filter(l=>/flare|照明弹/.test(l)))assert.equal(desertFlarePageStage(line),2);
  await engine.deserialize(structuredClone(engine.serialize()));
  for(let i=117;i<120;i++)await act('look');
  const last=await act('look');
  assert.match(last,/A second flare/);assert.doesNotMatch(last,/A third flare/);
  assert.equal(desertFlarePageStage(last),3);
  assert.equal(desertClockView(engine.state).display,'5:29:00 am');
});

test('只看到最后一道亮光和一次赶路看到两道亮光分别计数，读档不重播',async()=>{
  for(const skipped of [1,2]){
    const {engine,act}=await enterFromIslet();
    for(let i=0;i<(skipped===1?105:117);i++)await act('look');
    await act('w');
    const seen=[],e={print:t=>seen.push(t)},s=engine.state,start=s.turns;
    s.turns=s.cnt('desert_clock_arrival_turn')+121;
    finishDesertClock(s,e,start);
    assert.equal(seen.length,3-skipped);
    assert.match(seen[0],/A distant glare/);
    assert.equal(desertFlarePageStage(seen.at(-1)),3);
    if(skipped===2)assert.match(seen[0],/streaks upward, arcs/);
    else assert.match(seen[1],/A second flare/);
    await engine.deserialize(structuredClone(engine.serialize()));
    finishDesertClock(engine.state,e,start);
    assert.equal(seen.length,3-skipped);
  }
});
