import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {landingChoices} from '../tower-landing.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isSegmentWalkable} from '../world.js';
import {towerFootSlope} from '../shack-route-layout.js';
import {towerRoadChoices} from '../tower-roads.js';
import {towerGroundView} from '../tower-frame-art.js';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {birdWaitPose} from '../tower-bird-wait.js';
import {birdChoices,gestureChoices} from '../ranch-bird-offer.js';
import {rememberCompanionDrops,settleAfterExchange} from '../roadrunner-layout.js';
import {rubyExchange,sampleExchange} from '../roadrunner-exchange.js';
import {resolveHeldSelf} from '../interaction-intent.js';
import {caseChoices,lockDetail,parseTowerCase} from '../tower-case.js';
import {caseInset,lockTrialPose} from '../roadrunner-art.js';

test('西北和西侧回程沿路按 D 均可走回塔下，岔口中央不自动选路',()=>{
  const scene=SCENES.base_of_tower;
  for(const from of ['nw_of_tower','west_of_tower']){
    let {x,y}=scene.sourceArrivals[from];
    while(x<97){
      const next=[x+1,y+towerFootSlope(x,y,1)];
      assert.ok(isSegmentWalkable(scene,[x,y],next),from+' '+next);
      [x,y]=next;
    }
    assert.ok(y>=155&&y<=167);
  }
  assert.equal(towerFootSlope(81,162,-1),0);
});

async function arrive(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.turns=211;e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  for(const cmd of ['enter door','wait','wait','wait','wait','wait','w','d','examine ropes','d'])await act(cmd);
  assert.equal(e.state.room,'base_of_tower');assert.equal(e.state.turns,221);
  return {e,act};
}

test('塔架侧面和悬绳可单独接近，梯级和箱子的点击范围仍独立',async()=>{
  const {e}=await arrive(),s=e.state,objects=getHotspots(s),scene=SCENES.base_of_tower;
  for(const [x,y,face,cmd] of [[88,78,'up','examine tower'],[55,92,'up','examine ropes'],
    [119,100,'up','u'],[175,168,'up','examine box'],[109,201,'down','examine lines'],
    [198,181,'up','look down']]){
    const target=pointerTarget(objects,{x,y});
    assert.equal(pointerTarget(objects,{x,y},{padding:10}),target);
    const near=nearbyTarget(objects,{x:target.x,y:target.y,face});
    assert.equal(keyboardInteraction(s,near).command,cmd);
    for(const from of Object.values(scene.sourceArrivals)){
      const path=findPath(scene,from,target);
      assert.deepEqual(path.at(-1),[target.x,target.y]);
      for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
    }
  }
  assert.equal(landingChoices(s,'examine tower').length,3);
});

test('低头看按落地顺序列出物品，箱盖上的宝石不计入地面',async()=>{
  const {e,act}=await arrive();
  assert.match(await act('低头看'),/a roadrunner and a box on the ground/);
  await act('take ruby');
  e.state.take('spade');
  const held=e.serialize();
  for(const first of ['spade','ruby']){
    const second=first==='spade'?'ruby':'spade';
    await e.deserialize(held);
    await act('drop '+first);await act('drop '+second);
    await e.deserialize(e.serialize());
    const text=await act('examine ground');
    assert.ok(text.includes('a '+second+', a '+first+', a roadrunner and a box on the ground.'),text);
  }
  await e.deserialize(held);await act('put ruby on box');
  assert.doesNotMatch(await act('look at ground'),/ruby|红宝石/);
  e.state.drop('splinter');
  assert.match(await act('查看地面'),/a splinter \(providing light\), a roadrunner and a box/);
});

test('俯视取景覆盖箱体、鸟与散物，避开对话框，不改变它们的位置',async()=>{
  const {e}=await arrive();
  const marks=getHotspots(e.state);
  const original=JSON.stringify(marks);
  const {x,y,zoom,props}=towerGroundView(marks);
  assert.equal(JSON.stringify(marks),original);
  assert.equal(props.filter(o=>o.kind==='companion_bird').length,1);
  for(const [px,py] of [[168,157],[202,171],...props.map(o=>o.drawAt||[o.x,o.y])]){
    assert.ok(x+zoom*px>=0&&x+zoom*px<=480);
    assert.ok(y+zoom*py>=0&&y+zoom*py<200);
  }
});

test('最后一分钟仰望、低头、倾听各一拍，读表免费，下一拍到期并可读回',async()=>{
  const {e,act}=await arrive();
  e.state.turns=e.state.cnt('desert_clock_arrival_turn')+121;
  const before=e.state.turns;
  await act('examine tower');await act('look down');
  const [listen]=landingChoices(e.state,'look down');
  assert.equal(listen.command,'listen');await act(listen.command);
  assert.match(await act('time'),/5:29:45 am/);
  assert.equal(e.state.turns,before+3);
  const last=e.serialize();
  await act('look down');
  assert.ok(e.state.dead&&e.state.hasFlag(DESERT_ENDING));
  await e.deserialize(last);
  assert.ok(!e.state.dead);assert.equal(desertClockView(e.state).seconds,19785);
  assert.equal(e.state.turns,before+3);
});

test('塔脚走鹃打断等候，已过一拍时读档只再等一拍，保留最后的观察机会',async()=>{
  const {e,act}=await arrive();
  const entry=e.serialize();
  // Older saves have no record of a partial wait.
  delete entry.state.counters.tower_bird_steps;
  entry.state.turns=entry.state.counters.desert_clock_arrival_turn+121;
  for(const prior of [null,'look down','examine roadrunner','listen']){
    await e.deserialize(entry);
    if(prior)await act(prior);
    const start=e.state.turns;
    await act('time');await e.deserialize(e.serialize());
    assert.match(await act('wait'),/emits a brief squawk/);
    assert.equal(e.state.turns-start,prior?1:2);
    assert.equal(desertClockView(e.state).display,'5:29:30 am');
    const checkpoint=e.serialize();
    assert.match(await act('wait'),/watches every move.*tower disappears/s);
    assert.ok(e.state.hasFlag(DESERT_ENDING));
    await e.deserialize(checkpoint);
    await act('look down');
    assert.ok(!e.state.dead);
    assert.equal(desertClockView(e.state).display,'5:29:45 am');
  }
});

test('在手里查看后才可向走鹃展示，不转移物品，也不替代递出',async()=>{
  const {e,act}=await arrive();
  await act('take ruby');e.state.take('bandage');
  const start=e.serialize();
  for(const id of ['ruby','bandage']){
    await e.deserialize(start);
    const s=e.state,turn=s.turns,look=resolveHeldSelf(id,s);
    assert.ok(!gestureChoices(s,'examine box').length);
    assert.match(await act(look),id==='ruby'?/crimson fire/:/strip of gray cloth/);
    const [show]=gestureChoices(s,look);
    assert.equal(show.id,'bird-show-'+id);
    assert.match(await act(show.command),id==='ruby'?/nods slyly/:/bandage/);
    assert.ok(s.carrying(id));assert.equal(s.turns,turn+2);
    await act('give '+id+' to roadrunner');
    assert.equal(s.itemAt(id),'roadrunner_beak');
    assert.deepEqual(gestureChoices(s,look),[]);
    assert.match(await act(show.command),/not holding/);
    assert.equal(s.turns,turn+3);
  }
});

test('看鸟、免费连唤、抚摸和倾听共三拍，读档续接与最后一次呼唤不触发终局',async()=>{
  const {e,act}=await arrive();
  e.state.turns=e.state.cnt('desert_clock_arrival_turn')+121;
  const look='examine roadrunner';
  await act(look);
  const [pet,call,listen]=gestureChoices(e.state,look);
  assert.match(await act(call.command),/chatters/);
  await e.deserialize(e.serialize());
  assert.match(await act('呼唤走鹃'),/clucks/);
  assert.equal(desertClockView(e.state).seconds,19755);
  assert.match(await act(pet.command),/rubs its head.*brief squawk/);
  assert.match(await act(listen.command),/is silent/);
  assert.match(await act('talk to roadrunner'),/precise Roadrunner/);
  assert.equal(desertClockView(e.state).seconds,19785);
  assert.ok(!e.state.dead);
  await act(pet.command);
  assert.ok(e.state.dead);assert.deepEqual(gestureChoices(e.state,pet.command),[]);
});

test('手持、喙中与地面物品可指示或索取，口头动作免费，不影响箱盖',async()=>{
  const {e,act}=await arrive();
  assert.deepEqual(birdChoices(e.state,'examine ruby'),[]);
  await act('take ruby');e.state.take('bandage');
  const start=e.serialize();
  for(const id of ['ruby','bandage']){
    await e.deserialize(start);
    const s=e.state,t=s.turns,offer='give '+id+' to roadrunner';
    assert.match(await act('roadrunner, take '+id),/couldn't reach/);
    assert.match(await act('ask roadrunner for '+id),/glances/);
    assert.equal(s.turns,t);
    assert.match(await act('point at '+id),/glances/);assert.ok(s.carrying(id));
    await act(offer);
    const [request,point]=birdChoices(s,offer);
    assert.match(await act('roadrunner, take '+id),/already has/);
    assert.equal(s.turns,t+2);
    assert.match(await act(point.command),/at your feet/);
    assert.ok(s.inRoom(id));assert.equal(s.turns,t+3);
    assert.match(await act(request.command),/picks up/);
    assert.equal(s.turns,t+3);assert.ok(s.inRoom(id));
  }
});

test('两种顺序均先松下原物再叼取，投放时走鹃避开披肩，指向比命令多一拍',async()=>{
  const {e,act}=await arrive();
  await act('take ruby');e.state.take('bandage');
  const start=e.serialize(),scene=SCENES.base_of_tower;
  const player={x:80,y:163,face:'left'};
  for(const [loose,held] of [['ruby','bandage'],['bandage','ruby']]){
    for(const mode of ['point','fetch','ask']){
      await e.deserialize(start);
      const s=e.state;
      await act('give '+loose+' to roadrunner');await act('ask roadrunner for '+loose);
      const offer='give '+held+' to roadrunner';await act(offer);
      s.setCnt(loose+'_floor_x_'+s.room,81);s.setCnt(loose+'_floor_y_'+s.room,173);
      s.setCnt('runner_foot_x_'+s.room,49);s.setCnt('runner_foot_y_'+s.room,178);
      const snapshot=()=>({...s.serialize(),visual:{player,hotspots:getHotspots(s)}});
      const before=snapshot(),options=birdChoices(s,offer);
      const cmd=mode==='ask'?'ask roadrunner for '+loose:options.find(o=>o.id==='bird-'+mode+'-'+loose).command;
      const line=await act(cmd);
      assert.ok(line.includes('drops the '+held+', picks up the '+loose));
      assert.equal(s.turns,before.turns+Number(mode==='point'));
      rememberCompanionDrops(before,s,scene);settleAfterExchange(before,s,scene,player,getHotspots(s));
      const after=snapshot(),motion=rubyExchange(before,after,cmd);
      assert.deepEqual(motion.prefix.map(v=>v.id),[held,loose]);
      const [release,pick]=motion.prefix;
      assert.ok(Math.hypot(release.at.x-pick.at.x,release.at.y-pick.at.y)>=17);
      for(const {stand} of [release,pick,motion])
        assert.ok(Math.abs(stand.x-player.x)>=14||stand.y>=player.y+12);
      for(const [at,cargo] of [[release.contact-.1,held],[release.contact+.1,null],
        [pick.contact+.1,loose],[motion.contact+.1,null]])
        assert.equal(sampleExchange(motion,at).bird.beakItem,cargo);
      await e.deserialize(e.serialize());
      assert.ok(e.state.inRoom(held)&&e.state.inRoom(loose));
      assert.deepEqual(getHotspots(e.state).filter(o=>o.itemId).map(o=>o.drawAt),
        after.visual.hotspots.filter(o=>o.itemId).map(o=>o.drawAt));
    }
  }
});

test('箱体到挂锁的三拍，锁前只会尝试当前手里的物品，失败也不挪动它',async()=>{
  const {e,act}=await arrive();
  const lock='examine padlock';
  assert.ok(!caseChoices(e.state,lock,'ruby').some(o=>o.id==='case-try-item'));
  assert.equal(parseTowerCase(e.state,'put ruby in padlock'),null);
  await act('take ruby');e.state.take('bandage');
  e.state.setCnt('tower_bird_steps',0);
  e.state.turns=e.state.cnt('desert_clock_arrival_turn')+121;
  const start=e.serialize();
  for(const [held,expected] of [[null,/padlock is silent/],['ruby',/ruby doesn't fit/],['bandage',/never fit the bandage/]]){
    await e.deserialize(start);
    const s=e.state;
    assert.equal(parseTowerCase(s,'put ruby on box'),null);
    assert.match(await act('examine box'),/steel padlock/);
    const [view]=caseChoices(s,'examine box',held);
    assert.equal(view.command,lock);
    assert.match(await act(view.command),/hardened steel.*brief squawk/);
    const options=caseChoices(s,lock,held);
    assert.equal(options.some(o=>o.id==='case-try-item'),!!held);
    const next=options.find(o=>o.id===(held?'case-try-item':'case-listen'));
    assert.equal(lockDetail(next.command),held||'lock');
    assert.match(await act(next.command),expected);
    assert.equal(desertClockView(s).seconds,19785);
    assert.equal(s.score,start.state.score);
    const last=e.serialize();
    await act('examine box');assert.ok(s.dead);
    assert.deepEqual(caseChoices(s,lock,held),[]);
    await e.deserialize(last);assert.ok(!e.state.dead);
    assert.ok(e.state.carrying('ruby')&&e.state.carrying('bandage'));
    assert.equal(desertClockView(e.state).seconds,19785);
  }
});

test('挂锁试物只靠近一次，退出后让出锁孔，关闭动效直接展示静态结果',()=>{
  for(const x of [151,173,183,214,226]){
    const {left,top,scale}=caseInset(x);
    assert.ok(left>=x+24&&left+262*scale<=465);
    assert.ok(top>=40&&top+132*scale<176);
  }
  for(const id of ['ruby','bandage']){
    const contact=lockTrialPose(id,.5),rest=lockTrialPose(id,1.1);
    assert.ok(Math.abs(contact.x-contact.width*.43-182.7)<.01);
    assert.ok(rest.x-rest.width/2>185);
    assert.ok(rest.x+rest.width/2<182.7+130/14.8);
    assert.deepEqual(rest,lockTrialPose(id,Infinity));
  }
  assert.equal(lockTrialPose('lock',.5),null);
  assert.equal(lockDetail('put ruby on box'),null);
});

test('走鹃等候从回到塔脚开始算，奇数和偶数时刻抵达结果相同',async()=>{
  const {e,act}=await arrive(),entry=e.serialize();
  for(const delay of [0,1,2]){
    await e.deserialize(entry);
    await act('run w');
    for(let i=0;i<delay;i++)await act('listen');
    await act('run e');
    const t=e.state.turns;
    assert.equal(e.state.room,'base_of_tower');
    await act('wait');assert.equal(e.state.turns,t+2);
    await act('look down');await act('wait');assert.equal(e.state.turns,t+4);
  }
});

test('短鸣只在对应的中英文页张喙，其他页面和结束后不保留姿势',()=>{
  for(const text of ['走鹃短促地叫了一声。','The roadrunner emits a brief squawk.']){
    const pose=birdWaitPose(text,.45);
    assert.equal(pose.pose,'gesture');assert.ok(pose.gape>.95);
    assert.ok(birdWaitPose(text,.75).gape<.01);assert.equal(birdWaitPose(text,2),null);
  }
  assert.equal(birdWaitPose('时间流逝。',.45),null);
});

test('矮杆线缆与悬绳分开，含糊的询问不计时，明确观察后过一拍',async()=>{
  const {e,act}=await arrive(),s=e.state;
  for(const noun of ['cables','wire','wires','cable']){
    assert.match(await act('examine '+noun),/ropes and cables or the instrument lines/);
    assert.equal(s.turns,221);
  }
  const options=towerRoadChoices(s,'examine cables');
  assert.match(await act(options[0].command),/sway/);
  assert.match(await act(options[1].command),/unusual about the instrument lines/);
  const [under,listen]=towerRoadChoices(s,options[1].command);
  assert.match(await act(under.command),/under the instrument lines/);
  assert.match(await act(listen.command),/instrument lines are silent/);
  assert.match(await act('查看线缆'),/这些线缆/);
  assert.match(await act('查看缆绳'),/摇晃/);
  assert.match(await act('touch lines'),/Fiddling/);
  assert.match(await act('take lines'),/impossible/);
  assert.equal(s.turns,229);assert.equal(s.cnt('tower_exposure'),3);
});

test('塔底环顾可辨认四条公路，八个方向依然可走，辨认道路不会出发',async()=>{
  const {e,act}=await arrive(),s=e.state;
  const before=Object.keys(e.currentRoom().exits(s));
  assert.match(await act('look'),/Paved roads and instrument lines/);
  const [question]=towerRoadChoices(s,'look');
  assert.match(await act(question.command),/Which road/);
  for(const direction of ['north','west','east','northeast'])
    assert.match(await act('examine '+direction+' road'),/can't see/);
  assert.equal(s.turns,222);
  const roads=towerRoadChoices(s,question.command);
  assert.deepEqual(roads.map(r=>r.id),['road-nw','road-sw','road-s','road-se']);
  for(const {command} of roads){
    const dir=command.split(' ')[1];
    assert.match(await act(command),new RegExp('road (leads|bends) '+dir+',? into the desert'));
    assert.equal(s.room,'base_of_tower');
  }
  assert.deepEqual(Object.keys(e.currentRoom().exits(s)),before);
  assert.equal(s.turns,226);
  await act('se');
  assert.equal(s.room,'shallow_crater');
  assert.deepEqual(towerRoadChoices(s,'look'),[]);
  await act('nw');
  assert.equal(s.room,'base_of_tower');assert.equal(s.turns,266);
});

test('塔下仰望和伸手会过一拍，找不到平台和钢梁不耗时，也不增加塔上暴露',async()=>{
  const {e,act}=await arrive(),s=e.state;
  const inventory=s.inventoryList().map(i=>i.id);
  assert.equal(s.cnt('tower_exposure'),3);
  for(const [cmd,pattern] of [['look up',/steel tower/],['examine tower',/tapered frame/],
    ['look around',/cloudy sky/],['examine rope',/sway/],['listen to rope',/silent/],
    ['pull rope',/out of your reach/],['look under ladder',/bottom of the ladder/],
    ['look east',/desert that way/],['look southwest',/desert that way/]]){
    const before=s.turns;assert.match(await act(cmd),pattern);
    assert.equal(s.turns,before+1);assert.equal(s.cnt('tower_exposure'),3);
    assert.deepEqual(s.inventoryList().map(i=>i.id),inventory);
  }
  const turn=s.turns;
  for(const cmd of ['examine platform','examine girders','examine sky','examine steel']){
    assert.match(await act(cmd),/can't see/);assert.equal(s.turns,turn);
  }
  await e.deserialize(e.serialize());assert.equal(e.state.turns,turn);
  assert.equal(e.state.room,'base_of_tower');assert.equal(e.state.cnt('tower_exposure'),3);
});
