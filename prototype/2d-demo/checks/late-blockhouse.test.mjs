import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {desertClockView,DESERT_ENDING,shepherdPresent} from '../desert-clock.js';
import {BLOCKHOUSE,DOG_ENDING} from '../blockhouse-story.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {birdChoices} from '../ranch-bird-offer.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {recordCompanionArrival} from '../roadrunner-layout.js';
import {lampAim} from '../blockhouse-art.js';
import {riverEndingResult,riverEndingLead} from '../river-ending-story.js';

async function act(game,text){
  const lines=[];game.ui.system=game.ui.text=line=>lines.push(line);
  await game.processInput(text);return lines.join('\n');
}
async function approach(elapsed,revisit=false){
  const game=await atTower();
  for(const text of ['run w','run sw','se'])await act(game,text);
  if(revisit)for(const text of ['run sw','nw'])await act(game,text);
  const road=revisit?30:10;
  const seconds=4*3600+58*60+45+(elapsed-road)*15;
  while(desertClockView(game.state).seconds<seconds)await act(game,'look');
  assert.equal(desertClockView(game.state).seconds,seconds);
  const before=game.state.serialize(),lines=await act(game,revisit?'se':'run sw');
  assert.equal(game.state.room,BLOCKHOUSE);
  return {game,before,lines};
}
test('贴墙抵达时先结算走鹃。五分钟提示后可行动，两分钟整点首次和重访的结局不同',async()=>{
  const five=await approach(105);
  assert.match(five.lines,/sand fleas.*Minus five minutes.*rocket flare/s);
  assert.ok(!five.game.state.dead);
  for(const revisit of [false,true]){
    const {game,before,lines}=await approach(117,revisit);
    const after=game.state.serialize(),result=riverEndingResult(before,after);
    assert.equal(result.cause,'shepherd');assert.ok(game.state.hasFlag(DOG_ENDING));
    assert.equal(desertClockView(game.state).display,'5:27:45 am');
    assert.doesNotMatch(lines,/Another flare/);
    if(revisit){
      assert.match(lines,/remembers.*peeks up/s);
      assert.doesNotMatch(lines,/Wolf!|Minus two/);
    }else{
      assert.match(lines,/perches.*Minus two.*Wolf!.*Hold it!/s);
      assert.doesNotMatch(lines,/peeks up/);
      assert.equal(riverEndingLead([lines],result).join(' ').match(/Wolf!/g).length,1);
    }
  }
});
test('整点前一拍仍有牧羊犬，留在原地会惊醒它，绕墙则能离开',async()=>{
  const {game}=await approach(116);
  const copy=await restore(game.serialize());
  assert.ok(shepherdPresent(copy.state));
  assert.ok(isBlocked(activeSceneLayout(BLOCKHOUSE,copy.state),135,157));
  assert.match(await act(copy,'run sw'),/Another look/);
  assert.match(await act(copy,'look'),/peeks up/);
  assert.ok(copy.state.hasFlag(DOG_ENDING));
  assert.match(await act(game,'nw'),/Another flare/);
  assert.ok(!game.state.dead&&!roadrunnerView(game.state).visible);
});
test('晚到和晚归均移除狗、栖点与脚下碰撞，指定不存在的狗不收费，绕墙时鸟直接跟上',async()=>{
  for(const revisit of [false,true]){
    const {game,lines}=await approach(118,revisit);
    assert.doesNotMatch(lines,/shepherd|牧羊犬/);assert.match(lines,/reappears at your side/);
    const copy=await restore(game.serialize()),s=copy.state;
    assert.equal(desertClockView(s).display,'5:28:15 am');
    assert.ok(!isBlocked(activeSceneLayout(BLOCKHOUSE,s),135,157));
    assert.equal(sceneExits(BLOCKHOUSE,s).find(e=>e.dir==='sw').locked,false);
    const objects=getHotspots(s);
    assert.ok(!objects.some(o=>o.actions.some(a=>a.command.includes('dog'))));
    assert.notDeepEqual(objects.find(o=>o.kind==='companion_bird').drawAt,[153,154]);
    const before=copy.state.serialize();
    for(const command of ['examine dog','talk to dog','听牧羊犬','摸狗','wake dog','look under dog'])
      assert.match(await act(copy,command),/can't (see|hear) any dog/);
    assert.deepEqual(s.serialize(),before);
    assert.match(await act(copy,'listen'),/hear anything unusual/);
    assert.match(await act(copy,'nw'),/struts to your side/);
    assert.ok(roadrunnerView(s).visible&&!s.dead);
    for(const cmd of ['sw','run sw']){
      const end=await restore(game.serialize());
      assert.match(await act(end,cmd),/third flare.*flash/s);
      assert.ok(end.state.hasFlag(DESERT_ENDING)&&!end.state.hasFlag(DOG_ENDING));
      assert.equal(desertClockView(end.state).display,'5:29:45 am');
    }
  }
});

test('晚归后绷带与红宝石可由走鹃衔过墙角，口头索回和取回分开计时',async()=>{
  for(const id of ['bandage','ruby']){
    const {game}=await approach(118,true),s=game.state,score=s.score;
    s.take(id);
    const interact=(state,gift)=>resolveInteraction(state,getHotspots(state).find(o=>o.kind==='companion_bird'),{heldItem:gift});
    const give=interact(s,id);
    assert.equal(give,'give '+id+' to roadrunner');
    assert.match(await act(game,give),/snatches/);
    const snapshot=game.serialize();
    for(const turnCorner of [false,true]){
      const copy=await restore(snapshot),state=copy.state;
      if(turnCorner)await act(copy,'nw');
      assert.equal(state.itemAt(id),'roadrunner_beak');
      assert.equal(interact(state),'examine roadrunner');
      assert.match(await act(copy,interact(state)),/holding .* in its beak/);
      const commands=birdChoices(state,'examine roadrunner').map(o=>o.command);
      const take='take '+id+' from roadrunner',ask='ask roadrunner for '+id;
      assert.ok(commands.includes(ask)&&commands.includes(take));
      const direct=await restore(copy.serialize()),now=state.turns;
      assert.match(await act(direct,take),/from the roadrunner/);
      assert.equal(direct.state.turns,now+1);
      assert.ok(direct.state.carrying(id));
      assert.match(await act(copy,ask),/at your feet/);
      assert.equal(state.turns,now);assert.ok(state.inRoom(id));
      const loose=getHotspots(state).filter(o=>o.itemId===id);
      assert.equal(loose.length,1);
      assert.equal(resolveInteraction(state,loose[0]),'take '+id);
      assert.match(await act(copy,'take '+id),/You pick up/);
      assert.equal(state.turns,now+1);
      assert.ok(state.carrying(id));assert.equal(state.score,score);
      assert.equal(getHotspots(state).filter(o=>o.itemId===id).length,0);
    }
  }
});

test('初遇广播的光束停在来路上的人身上，惊醒犬时则扫过公路',()=>{
  const aim=elapsed=>lampAim(-1,{x:363,y:235,elapsed});
  assert.deepEqual(aim(0),lampAim(-1));
  assert.ok(aim(.7).angle>aim(0).angle&&aim(.7).angle<aim(2).angle);
  const {angle,length}=aim(2);
  assert.ok(Math.abs(162+(length-15)*Math.cos(angle)-363)<.001);
  assert.ok(Math.abs(75+(length-15)*Math.sin(angle)-218)<.001);
  assert.equal(lampAim(2).angle,.502);
});

test('走鹃尚未追上就返回原处，同一鸟位从不可见变为可见，须按墙角入口重新落脚',async()=>{
  const game=(await approach(85)).game;
  for(const command of ['nw','examine dirt road','examine dirt road'])await act(game,command);
  const before=game.state.serialize();
  assert.ok(!roadrunnerView(before).visible&&before.counters.runner_leaves_dog>before.turns);
  await act(game,'se');
  const state=game.state,scene=activeSceneLayout(BLOCKHOUSE,state),player={x:19,y:158};
  assert.equal(roadrunnerView(before).birdRoom,roadrunnerView(state).birdRoom);
  assert.ok(roadrunnerView(state).visible);
  assert.equal(state.cnt('runner_leaves_dog'),0);
  const arrival=recordCompanionArrival(before,state,scene,player,'nw',getHotspots(state));
  assert.equal(arrival.kind,'follow');
  const [x,y]=arrival.path.at(-1);
  assert.ok(Math.hypot(x-player.x,y-player.y)<50&&x>=19&&!isBlocked(scene,x,y));
  const save=game.serialize();
  save.state.counters.runner_leaves_dog=before.counters.runner_leaves_dog;
  const restored=await restore(save);
  assert.equal(restored.state.cnt('runner_leaves_dog'),0);
  assert.deepEqual(getHotspots(restored.state).find(o=>o.kind==='companion_bird').drawAt,[x,y]);
  await act(restored,'nw');
  assert.ok(roadrunnerView(restored.state).visible);
});
