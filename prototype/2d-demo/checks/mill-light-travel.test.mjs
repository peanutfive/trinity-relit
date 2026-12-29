import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {ranchClue,reservoirPages} from '../ranch-exploration.js';
import {getHotspots} from '../interaction-catalog.js';
import {filterVisualPresence} from '../visual-text-policy.js';
import {lanternView} from '../lantern-story.js';
import {SKINK_CREVICE} from '../skink-capture.js';

// T581 reached the southern bank with six charges, the live cage and a
// pocketed skink. Its splinter was left in the underground crevice.
async function arrive(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'ranch',roomCandidates:['south_reservoir']});
  const s=game.state;
  s.take('lantern');s.setCnt('lantern_charge',6);
  s.take('cage');s.placeItem('lemming','cage');s.placeItem('skink','pocket');
  s.placeItem('splinter',SKINK_CREVICE);
  for(const flag of ['cage_has_lemming','underground_skink_flushed','underground_skink_taken'])s.setFlag(flag);
  await game.processInput('ne');
  assert.equal(s.room,'under_windmill');
  return game;
}

test('放下活笼后仍听得到抓挠，只在确有可用灯且水下缺光时提醒',async()=>{
  const game=await arrive(),s=game.state;
  assert.match(ranchClue(s),/干燥|怕水/);
  await game.processInput('drop cage');
  const bank=game.serialize(),turn=s.turns;
  assert.match(ranchClue(s),/抓挠.*水面下黑/);
  assert.equal(s.turns,turn);
  await game.processInput('turn on lantern');
  assert.match(ranchClue(s),/抓挠/);
  assert.doesNotMatch(ranchClue(s),/水面下黑/);
  for(const source of ['splinter','empty','remote']){
    await game.deserialize(bank);
    const state=game.state;
    if(source==='splinter')state.take('splinter');
    if(source==='empty')state.setCnt('lantern_charge',0);
    if(source==='remote')state.placeItem('lantern','cottage');
    assert.match(ranchClue(state),/抓挠/);
    assert.doesNotMatch(ranchClue(state),/水面下黑/);
  }
});

test('带活笼直接上梯会提醒岸边的干地，查看提示不改变笼或灯',async()=>{
  const game=await arrive(),s=game.state;
  await game.processInput('u');
  assert.equal(s.room,'windmill');
  const before=s.serialize();
  assert.match(ranchClue(s),/笼.*干燥/);
  assert.deepEqual(s.serialize(),before);
});

test('登梯遇到三种口袋响动和渐暗灯光时显示两页；天光单独显示',async()=>{
  const game=await arrive();
  await game.processInput('drop cage');await game.processInput('turn on lantern');
  const start=game.serialize(),skinkCues=new Set();
  for(const cue of [0,1,2]){
    await game.deserialize(start);
    const s=game.state,lines=[];
    s.setCnt('underground_skink_next_rustle',s.turns+1);
    s.setCnt('underground_skink_pocket_cue',cue);
    let roomDescription=false;
    game.ui.location=()=>{roomDescription=true;};
    game.ui.text=text=>{
      const source=roomDescription?'room':'event';
      roomDescription=false;
      const filtered=filterVisualPresence(text,{room:s.room,objects:getHotspots(s),source}).text;
      lines.push(...filtered.split(/\n+/).filter(line=>/^[\u3400-\u9fff]/.test(line)));
    };
    await game.processInput('u');
    assert.equal(s.room,'windmill');assert.equal(lanternView(s).remaining,4);
    const [climb,platform,rustle,dim,creak]=lines;
    assert.equal(lines.length,5);assert.match(rustle,/石龙子/);
    assert.match(dim,/灯笼/);assert.match(creak,/木台/);skinkCues.add(rustle);
    for(const effects of [false,true]){
      const pages=reservoirPages(lines,s.room,'u',effects);
      assert.deepEqual(pages,[(effects?'':climb)+platform+creak,rustle+dim]);
      const interrupted=[climb,platform,rustle,'天光渐亮。',dim,creak];
      assert.deepEqual(reservoirPages(interrupted,s.room,'u',effects),interrupted);
    }
  }
  assert.equal(skinkCues.size,3);
});
