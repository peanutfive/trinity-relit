import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {createDiscovery,PAPER_CRAFT_ID} from '../discovery.js';
import {gardenClue} from '../garden-clues.js';
import {gardenFeedback} from '../garden-interaction.js';
import {lakeBank,lakePages} from '../garden-lake.js';
import {isBlocked} from '../world.js';
import {SCENES} from '../scene-manifest.js';
import {keyboardInteraction} from '../interaction-context.js';
import {makeVisualSave,parseVisualSave,restoreVisualSave,canRevisitGarden} from '../save.js';
import {wabeClue} from '../wabe-exploration.js';
import {resolveInteraction} from '../interaction-intent.js';

async function session(...steps){
  const e=createPrologueSession();
  e.moveTo(e.state.room);
  const walk=async(...steps)=>{for(const step of steps)await e.processInput(step);};
  await walk(...steps);
  return {e,s:e.state,walk};
}

test('先看船队，纸船才漂到岸边。玩具船不代替手边的折纸，也不引起二次发现',async()=>{
  const {s,walk}=await session('ne','n');
  const d=createDiscovery();
  const objects=()=>d.mapHotspots(s,getHotspots(s));
  const tap=(x,y)=>pointerTarget(objects(),{x,y});
  const view=objects().find(o=>o.id===PAPER_CRAFT_ID);
  assert.equal(view.kind,'paper_boat');
  assert.ok(view.drawAt[1]<view.y);
  for(const [x,y] of [[238,104],[259,89],[304,68],[329,55],[336,107],[413,65],[439,92],view.drawAt]){
    assert.equal(tap(x,y).id,PAPER_CRAFT_ID);
    assert.equal(resolveInteraction(s,tap(x,y)),'examine boats');
  }
  assert.ok(!tap(300,92));
  await walk('examine boats');
  d.inspect(s,{command:'examine boats',success:true});
  const bird=objects().find(o=>o.id===PAPER_CRAFT_ID);
  assert.equal(bird.kind,'paper_bird');
  assert.ok(bird.drawAt[1]>view.drawAt[1]);
  assert.ok(!tap(238,104));
  assert.equal(tap(...bird.drawAt).id,PAPER_CRAFT_ID);
  await walk('take paper bird');
  assert.ok(!tap(...bird.drawAt)&&!tap(238,104));
});

test('首次遇见撑伞人时不提示落点，风吹过后才提树枝，读牌后可循路找车',async()=>{
  const {s,walk}=await session('n','buy crumbs','feed birds','take ruby','e','e','n');
  assert.equal(s.room,'lancaster_gate');
  assert.equal(s.itemAt('umbrella'),'lancaster_gate_tree');
  assert.match(gardenClue(s),/妇人/);
  assert.doesNotMatch(gardenClue(s),/树枝|花径|足球/);
  await walk('wait');
  assert.match(gardenClue(s),/树枝/);
  await walk('s','s','take ball','n','n','throw ball at tree','take umbrella','s','read notice','w');
  assert.equal(s.room,'round_pond');
  const observed=new Set(['lancaster_walk:notice']);
  assert.match(gardenClue(s,{observed}),/西北/);
  assert.doesNotMatch(gardenClue(s),/西北/);
});
test('七边硬币并非日晷零件，黑狮门的地名与车篷状态不误导',async()=>{
  const {s,e,walk}=await session('ne');
  assert.match(gardenFeedback('coin',getHotspots(s).find(o=>o.kind==='sundial')),/七条边/);
  await walk('n','nw');
  assert.equal(s.room,'black_lion_gate');
  const room=e.rooms[s.room],desc=room.desc(s);
  assert.match(desc,/从兰开斯特门匆匆赶来/);
  assert.match(desc,/through the Lancaster Gate/);
  const pram=room.events.find(o=>o.id==='examine_pram_blg');
  assert.match(pram.text(s),/关着/);
  await walk('open pram');
  assert.match(pram.text(s),/打开/);
});

const toLawn=['e','take ball','w','n','buy crumbs','feed birds','take ruby','n','push pram',
  'push pram','wait','throw ball at tree','take umbrella','push pram','open pram'];
const snapshot=e=>makeVisualSave(e,{room:e.state.room,x:SCENES[e.state.room].spawn[0],y:SCENES[e.state.room].spawn[1]});

test('湖面各段均可从岸边接近，观察导弹时不重复旁白，岸上和水里各有明确的动作',async()=>{
  const {e,s,walk}=await session(...toLawn,'enter pram','open umbrella');
  assert.equal(s.room,'long_water');
  const tap=(x,y)=>pointerTarget(getHotspots(s),{x,y});
  for(const [x,y] of [[273,172],[375,207],[219,247]])assert.equal(tap(x,y)?.id,'long_water:water');
  for(let y=100;y<285;y++){
    const bank=lakeBank(tap(273,172),{y});
    assert.equal(isBlocked(SCENES.long_water,bank.x,bank.y),false);
  }
  await walk('wait','wait');
  const lines=[];
  e.ui.text=text=>lines.push(text);
  await walk('examine missile');
  assert.equal(s.cnt('long_water_phase'),3);
  const pages=lakePages(lines.join('\n\n'));
  for(const re of [/导弹并非完全静止/g,/The missile isn't completely motionless/g,/白色的门/g,/white door/g])
    assert.equal(pages.match(re)?.length,1,pages);
  const door=tap(320,120);
  assert.equal(door.id,'long_water:door');
  assert.equal(tap(337,122).id,'long_water:water');
  assert.equal(pointerTarget(getHotspots(s),{x:337,y:122},{padding:6}).id,door.id);
  assert.equal(resolveInteraction(s,door),'examine door');
  await walk('examine door');
  const choice=keyboardInteraction(s,door,{observed:new Set([door.id])});
  assert.equal(choice.hint,'向白门涉水');
  assert.equal(choice.command,'enter water');
  await walk('wait');
  assert.equal(resolveInteraction(s,door),'enter water');
  await walk(choice.command);
  const last=keyboardInteraction(s,getHotspots(s).find(o=>o.id==='wading:door'),{observed:new Set()});
  assert.equal(last.hint,'穿过白门');
  await walk(last.command);
  assert.equal(s.room,'meadow');
  assert.equal(s.dead,false);
});

test('未带指针过门仍可找回这趟旅程的上车前进度，旧档不凭空出现回退入口',async()=>{
  const {e,s,walk}=await session(...toLawn);
  const gardenDeparture=snapshot(e);
  assert.match(gardenClue(s,{observed:new Set(['lancaster_walk:notice'])}),/日晷/);
  await walk('enter pram','open umbrella');
  const save=()=>({...snapshot(e),gardenDeparture});
  const packet=JSON.stringify(save());
  assert.equal(parseVisualSave(packet).gardenDeparture.engine.state.room,'lancaster_walk');
  assert.throws(()=>parseVisualSave({...save(),gardenDeparture:snapshot(e)}),{code:'GARDEN_DEPARTURE'});
  await walk('wait','wait','wait','enter water','enter door','e','u');
  assert.equal(s.room,'vertex');
  assert.equal(s.itemAt('gnomon'),'the_wabe');
  assert.equal(canRevisitGarden(s),true);
  assert.equal(parseVisualSave(save()).gardenDeparture.engine.state.turns,gardenDeparture.engine.state.turns);
  assert.equal(parseVisualSave(snapshot(e)).gardenDeparture,undefined);
  const observed=new Set(['vertex:hole']);
  assert.match(wabeClue(s,observed,true),/回到上车前/);
  assert.doesNotMatch(wabeClue(s,observed),/回到上车前/);
  await restoreVisualSave(e,parseVisualSave(save()).gardenDeparture);
  assert.equal(e.state.room,'lancaster_walk');
  assert.equal(e.state.turns,gardenDeparture.engine.state.turns);
  assert.equal(e.state.hasFlag('in_pram'),false);
  await walk('sw','examine gnomon','unscrew gnomon','take gnomon','ne','enter pram','open umbrella');
  assert.equal(e.state.itemAt('gnomon'),'long_water');
  assert.match(gardenClue(e.state),/金属/);
  await walk('take gnomon','enter water','wait','enter door');
  assert.equal(e.state.room,'meadow');
  assert.ok(e.state.has('gnomon'));
  assert.equal(canRevisitGarden(e.state),false);
});
