import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {SCENES} from '../scene-manifest.js';
import {pointInPolygon} from '../world.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {pointerTarget} from '../interaction-targets.js';
import {createNarrativeDirector} from '../narrative.js';
import {openedPassage,houseMarkerObstacles,housePages} from '../ranch-house-exploration.js';
import {canRewindEncounter,encounterClue,encounterPages,snakeFeedback} from '../ranch-encounter.js';

async function arrive(room='front_deck'){
  const e=createPrologueSession();
  await e.transitionChapter({to:'ranch',roomCandidates:[room]});
  const s=e.state;
  s.setFlag('cottage_magpie_escaped');
  s.setFlag('cage_has_lemming');
  for(const [id,loc] of Object.entries({cage:'inventory',lemming:'cage',watch:'worn',skink:'pocket'}))s.placeItem(id,loc);
  return e;
}
function snap(e){
  const room=e.state.room,[x,y]=SCENES[room].spawn;
  return makeVisualSave(e,{room,x,y,face:'up'});
}
async function encounter(){
  const e=await arrive();
  await e.processInput('open right door');
  const origin=snap(e);
  await e.processInput('nw');
  assert.equal(e.state.room,'assembly_room');
  return {e,s:e.state,origin};
}

test('北墙、门洞和组装室西南两处门的画面通道不会被物品截走',async()=>{
  for(const [room,dir,x,y] of [['se_room','n',223,35],['kitchen','n',222,33],
      ['assembly_room','w',32,140],['assembly_room','s',233,270]]){
    const e=await arrive(room);
    assert.ok(pointInPolygon(x,y,SCENES[room].exitPointerPolygons[dir]));
    const hit=pointerTarget(getHotspots(e.state),{x,y},{padding:8});
    if(hit)assert.equal(hit.actions[0].command,dir);
  }
});

test('开门后面对门洞可接着走，转身、走开或对着门扇不会误入另一扇门',async()=>{
  const e=await arrive();
  await e.processInput('open right door');
  const {room}=e.state,objects=getHotspots(e.state);
  const p=(x,y,face='left')=>openedPassage(room,objects,{x,y,face},'open right door');
  assert.equal(keyboardInteraction(e.state,p(118,92)).command,'nw');
  assert.equal(p(118,92,'right'),undefined);
  assert.equal(p(117,78),undefined);
  assert.equal(p(96,211),undefined);
  const lines=['你走上斜坡。','你站在牧场屋东侧的一处高起的平台上。'];
  assert.match(housePages(lines,e.state,true)[0],/左门关着.*右门开着/);
  assert.match(housePages(lines,e.state,false)[0],/^你走上斜坡/);
});

test('跟随走鹃的出场排在楼梯转场之后',()=>{
  const view=(room,x,y,turns)=>({chapter:'ranch',room,turns,visual:{player:{x,y,face:'left'},hotspots:[]}});
  const director=createNarrativeDirector();
  director.onCommand(view('hallway',142,176,8),view('icehouse',300,154,9),'w',
    {kind:'follow',room:'icehouse',path:[[330,151],[276,165]]});
  const {currentEvent,queued}=director.getState();
  assert.deepEqual([currentEvent,...queued],['ranch_cellar_stairs','companion_follow']);
});

test('遭遇重试仅保留本轮已打开的正确入口，退出、跨时钟、伪造回合或并存水岸备份均拒绝',async()=>{
  const {e,s,origin}=await encounter();
  const packet={...snap(e),encounterDeparture:origin};
  const read=p=>parseVisualSave(JSON.stringify(p));
  assert.deepEqual(read(packet).encounterDeparture,origin);
  for(const change of [
    p=>p.encounterDeparture.engine.state.flags.splice(p.encounterDeparture.engine.state.flags.indexOf('front_deck_right_door_open'),1),
    p=>p.encounterDeparture.engine.state.counters.desert_clock_arrival_turn=5,
    p=>p.encounterDeparture.engine.state.turns=s.turns,
    p=>p.engine.state.flags.push('ranch_snake_gone'),
    p=>p.bankDeparture=origin,
  ]){
    const p=structuredClone(packet);change(p);
    assert.throws(()=>read(p));
  }
  await e.processInput('e');
  assert.equal(s.room,'front_deck');
  assert.equal(canRewindEncounter(origin.engine.state,s),false);
});

test('持笼试探不伪造放生，遭咬的下一拍死亡可以退回门外',async()=>{
  const {e,s,origin}=await encounter();
  const target=getHotspots(s).find(o=>o.kind==='ranch_snake');
  assert.ok(target);
  assert.equal(keyboardInteraction(s,target,{heldItem:'cage'}).command,null);
  assert.match(snakeFeedback(s,'cage',target),/笼闩/);
  assert.match(encounterClue(s),/北墙/);
  await e.processInput('examine rattlesnake');
  assert.match(encounterClue(s),/脚踝/);
  assert.equal(s.dead,false);
  await e.processInput('wait');
  assert.ok(s.dead);
  assert.ok(canRewindEncounter(origin.engine.state,s));
  assert.equal(origin.engine.state.itemLoc.lemming,'cage');
});

test('壁橱门未关就放生仍然中咬，不会因蛇离开而丢失重试',async()=>{
  const {e,s,origin}=await encounter();
  await e.processInput('n');
  await e.processInput('open cage');
  assert.ok(s.hasFlag('ranch_snake_bitten')&&s.hasFlag('ranch_snake_gone'));
  assert.ok(canRewindEncounter(origin.engine.state,s));
  const lines=encounterPages(['响尾蛇闪电般咬了你。','旅鼠冲出敞开的门。'],s,true);
  assert.match(lines[0],/脚踝/);
  await e.processInput('wait');
  assert.ok(s.dead&&canRewindEncounter(origin.engine.state,s));
});

test('壁橱关门、开闩、重开各一拍，得分后路标避开桌面，重复翻纸不能复制工具',async()=>{
  const {e,s,origin}=await encounter();
  const base=s.score;
  async function move(command,points=0){
    const {turns,score}=s;
    await e.processInput(command);
    assert.equal(s.turns,turns+1,command);
    assert.equal(s.score,score+points,command);
  }
  await move('n');
  assert.equal(keyboardInteraction(s,null).command,'close closet door');
  await move('close closet door');
  assert.match(encounterClue(s),/笼/);
  assert.ok(canRewindEncounter(origin.engine.state,s));
  await move(keyboardInteraction(s,null,{heldItem:'cage'}).command);
  assert.equal(s.itemLoc.lemming,'closet');
  assert.match(encounterClue(s),/地板/);
  await move('open closet door',3);
  assert.ok(!canRewindEncounter(origin.engine.state,s));
  await move('s');
  const boxes=houseMarkerObstacles(s.room,getHotspots(s));
  assert.ok(boxes.some(b=>b.left<310&&b.right>310&&b.top<71&&b.bottom>71));
  assert.match(encounterClue(s),/纸/);
  await move('examine paper');
  await move('look under paper');
  assert.match(encounterClue(s),/轻响/);
  await move('take screwdriver',1);
  await move('look under paper');
  assert.equal(s.itemLoc.screwdriver,'inventory');
  assert.equal(s.itemLoc.lemming,'destroyed');
  assert.equal(s.itemLoc.skink,'pocket');
  assert.equal(s.score,base+4);
  assert.ok(!s.dead);
});

test('西北角至浴室的门洞从上下画边均能点到，靠近门框仍能停步观察',async()=>{
  for(const [room,dir,x,y] of [
    ['nw_room','n',223,23],['nw_room','s',215,281],['nw_room','e',432,101],
    ['spare_room','n',223,15],['spare_room','s',239,278],['spare_room','e',428,113],
    ['bathroom','s',221,275],['bedroom','w',35,130],
  ]){
    const openings=SCENES[room].exitPointerPolygons;
    assert.deepEqual(Object.keys(openings).filter(k=>pointInPolygon(x,y,openings[k])),[dir]);
    const e=await arrive(room);
    const target=pointerTarget(getHotspots(e.state),{x,y},{padding:8});
    if(target)assert.equal(target.actions[0].command,dir);
  }
  const e=await arrive('spare_room');
  for(const [x,y,id] of [[253,22,'bathroom-frame'],[414,115,'bedroom-frame'],[321,30,'wall-map']]){
    assert.equal(pointerTarget(getHotspots(e.state),{x,y}).id,'spare_room:'+id);
    assert.ok(!Object.values(SCENES.spare_room.exitPointerPolygons).some(p=>pointInPolygon(x,y,p)));
  }
});

test('备用房间保留纱门状态、南边来路和口袋动静，挂图选项对应挂图本身',async()=>{
  const e=await arrive('spare_room'),s=e.state;
  for(const leaf of ['关闭','敞开']){
    const line='除了西面一扇'+leaf+'的纱门，这间方形房间没有任何设施。其他出口通往北面和东面。';
    const [description]=housePages([line],s,true);
    assert.ok(description.includes(leaf)&&description.includes('北、东、南'));
  }
  const subject='[这就是《Trinity》原版盒装附带的地图。]',aside='口袋里的石龙子不安地抓挠着。';
  assert.deepEqual(housePages([subject,aside],s,true),[aside+'　'+subject]);
  assert.deepEqual(housePages([subject,'时间不多了。'],s,true),[subject,'时间不多了。']);
});
