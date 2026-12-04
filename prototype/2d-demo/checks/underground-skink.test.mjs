import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {darkTunnel,skinkView} from '../underground-skink.js';

async function eastRoom(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=t=>lines.push(t);
  await e.transitionChapter({to:'underground',roomCandidates:['underground_3']});
  // Both native runs arrived with the shining wooden splinter carried through the barrow.
  e.state.take('splinter');
  async function input(cmd){lines.length=0;await e.processInput(cmd);return lines.join('\n');}
  return {e,input};
}

test('正常首见发生在有光的中室，石龙子当拍奔向西室；往返、查询位置和读档不重演',async()=>{
  const {e,input}=await eastRoom();
  const first=await input('w');assert.match(first,/A skink\./);assert.match(first,/glow of the splinter/);
  assert.equal(skinkView(e.state).stage,'west');
  const score=e.state.score;
  const before=e.state.turns;
  assert.match(await input('examine the skink'),/can't see any skink/);
  assert.equal(e.state.turns,before);
  await e.deserialize(e.serialize());
  await input('e');assert.doesNotMatch(await input('w'),/A skink\.|west tunnel/);
  assert.match(await input('w'),/scrambles into the dark crevice/);
  assert.equal(skinkView(e.state.serialize()).stage,'crevice');
  await e.deserialize(e.serialize());
  assert.match(await input('examine crevice'),/too dark to see anything in the crevice/);
  assert.match(await input('take skink'),/too deep/);assert.match(await input('look in crevice'),/too dark to see/);
  assert.match(await input('listen to skink'),/silent/);
  await input('e');assert.doesNotMatch(await input('w'),/nimble leap/);
  assert.equal(e.state.score,score);assert.ok(!e.state.has('skink'));
});

test('无光中室、西室仍能折返；返回东室取回木片后重进才触发辨认',async()=>{
  const {e,input}=await eastRoom();
  await input('drop splinter');await input('w');
  assert.equal(darkTunnel(e.state),true);assert.equal(e.state.dead,false);
  const inDark=e.state.turns;assert.match(await input('look'),/too dark to see/);assert.equal(e.state.turns,inDark);
  assert.match(await input('take walkie-talkie'),/too dark to see/);
  assert.equal(e.state.itemAt('walkie_talkie'),'underground_2');assert.equal(e.state.turns,inDark);
  await input('wait');assert.equal(e.state.turns,inDark+4);
  await input('w');assert.equal(e.state.room,'underground_1');assert.equal(darkTunnel(e.state),true);
  await e.deserialize(e.serialize());
  assert.equal(skinkView(e.state).stage,'unseen');
  for(const dir of ['e','e'])await input(dir);
  assert.equal(e.state.room,'underground_3');assert.equal(e.state.itemAt('splinter'),'underground_3');
  await input('take splinter');assert.match(await input('w'),/A skink\./);
  await input('drop splinter');assert.equal(darkTunnel(e.state),false);
  await input('w');assert.equal(darkTunnel(e.state),true);assert.equal(skinkView(e.state).stage,'west');
  await input('e');await input('take splinter');assert.match(await input('w'),/nimble leap/);
});

test('中室才打开手提灯不会触发初见，若石龙子已逃向西室，西室打开手提灯即可看见它钻入缝',async()=>{
  const {e,input}=await eastRoom();
  await input('take lantern');await input('drop splinter');await input('w');
  assert.equal(darkTunnel(e.state),true);
  await input('turn on lantern');assert.ok(!darkTunnel(e.state));assert.equal(skinkView(e.state).stage,'unseen');
  await input('e');assert.match(await input('w'),/beam of the lantern/);
  assert.equal(skinkView(e.state).stage,'west');
  await input('turn off lantern');await input('w');assert.equal(darkTunnel(e.state),true);
  const relit=await input('turn on lantern');
  assert.match(relit,/scrambles into the dark crevice/);
  assert.equal(skinkView(e.state).stage,'crevice');
  await input('drop lantern');assert.equal(darkTunnel(e.state),false);
  await input('e');assert.equal(darkTunnel(e.state),true);
});
