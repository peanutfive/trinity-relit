import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {advanceSkinkCapture,freeSkinkCapture,handleSkinkCapture,parseSkinkCapture,skinkCaptureView,SKINK_CREVICE} from '../skink-capture.js';

const wood='put splinter in crevice',west='underground_1',middle='underground_2',east='underground_3';
function session(state){
  const s=state,log=[],e={print:t=>log.push(t)};
  const tick=()=>{advanceSkinkCapture(s,e);return log.join('\n');};
  function act(text){
    log.length=0;
    const cmd=parseSkinkCapture(s,text);assert.ok(cmd,text);
    const refused=freeSkinkCapture(s,cmd);if(refused)return refused;
    s.turns++;assert.ok(handleSkinkCapture(s,e,cmd),text);return tick();
  }
  function move(room){log.length=0;s.turns++;s.room=room;return tick();}
  return {s,act,move,view:()=>skinkCaptureView(s),restore:()=>session(GameState.deserialize(s.serialize()))};
}
function atCrevice(lamp){
  const s=new GameState();
  s.room=west;s.chapter='underground';s.setFlag('underground_skink_seen');s.setFlag('underground_skink_in_crevice');
  s.take('splinter');s.take('coconut');s.take('bandage');s.wear('shroud');s.wear('watch');s.toPocket('silver_coin');s.toPocket('credit_card');
  if(lamp){s.placeItem('lantern',middle);s.setFlag('lantern_on');s.turns=236;s.score=49;}
  else{s.placeItem('lantern',east);s.take('axe');s.take('spade');s.turns=231;s.score=48;}
  return session(s);
}
test('只有木片时，它照亮裂缝并留在缝底，石龙子逃至中室；可随后点灯补救',()=>{
  let f=atCrevice(false);
  assert.match(f.act(wood),/soft wood falls/);assert.equal(f.s.itemAt('splinter'),SKINK_CREVICE);
  assert.equal(f.view().stage,'middle');assert.equal(f.s.itemAt('skink'),middle);
  const initial=f.s.turns;
  assert.match(f.act(wood),/not holding a splinter/);assert.match(f.act('examine skink'),/see any skink/);
  assert.equal(f.s.turns,initial);
  assert.match(f.act('look in crevice'),/splinter \(providing light\)/);
  assert.match(f.act('take splinter'),/too deep/);assert.equal(f.s.itemAt('splinter'),SKINK_CREVICE);
  assert.match(f.move(middle),/darkness/);f.move(west);assert.ok(!f.view().canTake);
  f= f.restore();f.move(middle);f.move(east);
  f.s.take('lantern');f.s.setFlag('lantern_on');assert.match(f.move(middle),/west tunnel/);
  f.s.placeItem('lantern',middle);assert.match(f.move(west),/runs in circles/);
  assert.equal(f.view().canTake,true);assert.equal(f.s.score,48);
});
test('提前放好亮灯时木片直接逼回石龙子，离场不复演；关掉灯会让它再次逃往中室',()=>{
  const f=atCrevice(true);assert.match(f.act('把木片塞进裂缝'),/runs in circles/);
  assert.equal(f.s.turns,237);assert.equal(f.s.score,49);
  const copy=f.restore();assert.equal(copy.view().stage,'circling');copy.move(middle);
  assert.doesNotMatch(copy.move(west),/moment later it reappears/);assert.equal(copy.view().canTake,true);
  copy.move(middle);copy.s.clearFlag('lantern_on');assert.match(copy.move(west),/east tunnel/);
  assert.equal(copy.view().stage,'middle');assert.equal(copy.view().canTake,false);
});
test('首取只得三分，松手钻回亮缝、重现和重抓保留实物与分数',()=>{
  let f=atCrevice(true);f.act(wood);assert.match(f.act('take skink'),/squirms violently/);
  assert.equal(f.s.turns,238);assert.equal(f.s.score,52);assert.equal(f.s.itemAt('skink'),'inventory');
  f=f.restore();
  const examine=f.act('examine skink');assert.match(examine,/four inches long/);assert.match(examine,/lighted crevice/);
  assert.equal(f.view().stage,'crevice');
  const attempt=f.act('take skink');assert.match(attempt,/too deep/);assert.match(attempt,/runs in circles/);
  assert.doesNotMatch(f.act('catch skink'),/score/);assert.equal(f.s.score,52);
  assert.match(f.move(middle),/away to the west/);assert.equal(f.view().stage,'west');
});
test('主动放下在西室直接绕脚，屋内放手则离开；下次读档的口袋动静与原来一致',()=>{
  const f=atCrevice(true);f.act(wood);f.act('take skink');
  const dropped=f.act('drop skink');assert.match(dropped,/drop the skink/);assert.match(dropped,/around your feet/);
  assert.doesNotMatch(dropped,/reappears/);assert.equal(f.view().canTake,true);
  assert.match(f.act('take skink'),/You take the skink\./);assert.equal(f.s.score,52);
  f.act('put skink in pocket');const copy=f.restore(),cues=[];
  for(let i=0;i<18;i++){
    const line=f.move(middle);assert.equal(line,copy.move(middle));if(line)cues.push(i);
  }
  assert.equal(cues[0],0);assert.ok(cues.length>=2);assert.ok(cues.slice(1).every((v,i)=>v-cues[i]>=2));
  f.s.chapter='wabe';f.move('cottage');f.act('take skink');
  assert.match(f.act('drop skink'),/You drop the skink.*out of sight/s);
  assert.equal(f.s.itemAt('skink'),'destroyed');assert.equal(f.view().stage,'lost');
});
test('重载按负重拒绝；放下铲可取，空手也能取；及时放入口袋后可带回纳骨堂',()=>{
  const empty=atCrevice(true);empty.act(wood);empty.s.drop('coconut');empty.s.drop('bandage');
  assert.match(empty.act('take skink'),/3 points/);
  let f=atCrevice(true);f.act(wood);
  for(const id of ['axe','spade','credit_card','silver_coin','shroud','watch'])f.s.take(id);
  assert.match(f.act('take skink'),/load is too heavy/);assert.equal(f.s.itemAt('skink'),west);assert.equal(f.s.score,49);
  f.s.drop('spade');assert.match(f.act('take skink'),/3 points/);
  assert.match(f.act('put skink in pocket'),/lies still/);
  assert.equal(f.s.itemAt('skink'),'pocket');f=f.restore();f.move(middle);f.s.take('lantern');f.move(east);
  f.s.chapter='wabe';f.move('ossuary');
  assert.equal(f.view().stage,'pocket');assert.match(f.act('examine skink'),/out of your pocket first/);
  f.s.drop('axe');assert.match(f.act('take skink'),/out of your pocket/);assert.equal(f.s.itemAt('skink'),'inventory');
  assert.match(f.act('examine skink'),/out of sight/);assert.equal(f.view().stage,'lost');assert.equal(f.s.score,52);
});

test('游戏入口：两种照明次序都可取物，免费查看背包，保存后从西室带着口袋中的石龙子返回纳骨堂',async()=>{
  const {createPrologueSession}=await import('../engine-adapter.js');
  for(const prelit of [true,false]){
    const e=createPrologueSession(),lines=[];
    e.ui.text=t=>lines.push(t);
    const command=async text=>{lines.length=0;await e.processInput(text);return lines.join('\n');};
    await e.transitionChapter({to:'underground',roomCandidates:[east]});
    e.state.take('splinter');
    const lamp=['take lantern','turn on lantern','w','drop lantern','w'];
    if(prelit)for(const cmd of lamp)await command(cmd);
    else {await command('w');await command('w');}
    const start=e.state.turns,points=e.state.score;
    const first=await command(wood);
    assert.equal(e.state.turns,start+1);assert.equal(e.state.itemAt('splinter'),SKINK_CREVICE);
    assert.match(first,prelit?/runs in circles/:/east tunnel/);
    await e.deserialize(e.serialize());
    assert.match(await command('look in crevice'),/splinter \(providing light\)/);
    assert.match(await command('take splinter'),/too deep/);
    if(!prelit){
      await command('e');const dark=e.state.turns;
      assert.match(await command('examine skink'),/too dark to see/);assert.equal(e.state.turns,dark);
      await command('e');
      for(const cmd of lamp)await command(cmd);
    }
    const before=e.serialize();
    assert.match(await command('take skink'),/squirms violently/);
    assert.equal(e.state.score,points+(prelit?3:4));
    const holding=e.state.turns;
    await command('inventory');await command('score');assert.equal(e.state.turns,holding);
    const inHand=e.serialize();
    assert.match(await command('wait'),/lighted crevice/);assert.equal(e.state.turns,holding+1);
    assert.match(await command('look in crevice'),/a skink and a splinter/);
    assert.doesNotMatch(await command('take skink'),/score just went up/);
    assert.equal(e.state.score,inHand.state.score);
    await e.deserialize(before);assert.match(await command('take skink'),/3 points/);
    await e.deserialize(inHand);assert.match(await command('put skink in pocket'),/lies still/);
    await e.deserialize(e.serialize());assert.ok(e.state.inPocket('skink'));
    for(const cmd of ['e','take lantern','e','out'])await command(cmd);
    assert.equal(e.state.chapter,'wabe');assert.equal(e.state.room,'ossuary');assert.ok(e.state.inPocket('skink'));
    assert.equal(e.state.score,inHand.state.score);assert.match(await command('examine skink'),/out of your pocket first/);
  }
});
