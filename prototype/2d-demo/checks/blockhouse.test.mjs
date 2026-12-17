import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {resolveInteraction} from '../interaction-intent.js';
import {roomArrival} from '../arrivals.js';
import {exitDistance,isBlocked,findPath} from '../world.js';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {riverEndingResult,riverEndingLead} from '../river-ending-story.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {recordCompanionArrival} from '../roadrunner-layout.js';
import {sampleRoadrunnerBeat} from '../roadrunner-art.js';
import {BLOCKHOUSE as house,DOG_ENDING} from '../blockhouse-story.js';
import {perchedPose,crossingBeam,drawBlockhouseInspection} from '../blockhouse-art.js';
import {buildChapterMap} from '../chapter-map.js';

const flat='junction_western_desert',sand='crossroads_southern_desert';
async function atFlat(){
  const g=await atTower();
  for(const to of ['south_of_tower','tower_south_highway','tower_far_south_highway','tower_roadside_shed'])
    await go(g,'run s',to,10);
  await go(g,'run w',flat,10);
  return g;
}
async function act(g,input){
  const lines=[];g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(input);
  return lines.join(' ');
}
test('从棚后经岩簇北缘到碉堡外，走与跑、地图、足点和临时鸟位',async t=>{
  const g=await atFlat();
  const start=g.serialize(),draw=t.mock.method(Math,'random',()=>0);
  for(const run of [false,true])for(const dir of ['nw','w']){
    const r=await restore(start),moves=run?20:30;
    const before=draw.mock.callCount();
    const map=()=>buildChapterMap({state:r.state,rooms:r.rooms,scenes:SCENES});
    assert.ok(!map().nodes.some(o=>o.id===house));
    assert.equal(draw.mock.callCount(),before);
    const text=await act(r,(run?'run ':'')+dir);
    assert.match(text,/windowless.*northeast horizon.*German shepherd.*sand fleas/s);
    assert.equal(r.state.room,house);assert.equal(r.state.turns,start.state.turns+moves);
    assert.equal(draw.mock.callCount(),before+(dir==='w'?1:0));
    const exits=sceneExits(house,r.state);
    const landing=roomArrival(SCENES[house],{fromRoom:flat,direction:dir,exits});
    assert.equal(landing.entrance,dir==='nw'?'se':'e');
    assert.ok(exits.every(e=>exitDistance(e,landing)>e.radius+7));
    assert.deepEqual(map().edges.filter(e=>e.from===house).map(e=>e.direction).sort(),['e','se']);
    const objects=getHotspots(r.state);
    assert.equal(pointerTarget(objects,{x:137,y:160})?.actions[0].command,'examine dog');
    assert.equal(nearbyTarget(objects,{x:177,y:201,face:'up'})?.label,'牧羊犬');
    assert.equal(pointerTarget(objects,{x:153,y:147})?.label,'走鹃');
    assert.ok(isBlocked(SCENES[house],135,157));
    for(const o of objects)assert.ok(findPath(SCENES[house],landing,o).length,o.id);
    assert.equal(perchedPose(.3,-1).pose,'flutter');
    assert.equal(perchedPose(2,2).y,145);
  }
  draw.mock.mockImplementation(()=>.99);
  const other=await restore(start);
  await go(other,'run w',sand,20);
  assert.ok(!other.state.visited.has(house));
});

test('西南止步与看表不推进，停留一拍则惊动牧羊犬，存档保留上一步',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  const start=g.serialize();
  for(const cmd of ['time','sw','run sw']){
    const line=await act(g,cmd);assert.match(line,cmd==='time'?/wristwatch/:/Another look/);
    assert.deepEqual(g.serialize().state,start.state);
  }
  for(const cmd of ['look','wait','examine dog','examine blockhouse','examine searchlight','examine road','examine roadrunner','listen']){
    const r=await restore(start),text=await act(r,cmd);
    assert.equal(r.state.turns,start.state.turns,cmd);
    assert.ok(r.state.dead&&r.state.hasFlag(DOG_ENDING),cmd);
    assert.match(text,/lifts an eyelid.*sweeps across the road.*Lieutenant/s);
    assert.deepEqual(r.state.itemLoc,start.state.itemLoc);assert.equal(r.state.score,start.state.score);
    const result=riverEndingResult(start.state,r.state.serialize());
    assert.equal(result.cause,'shepherd');
    assert.equal(riverEndingLead([text],result).join().match(/lifts an eyelid/g).length,1);
  }
  assert.equal((await restore(start)).state.dead,false);
});
test('碉堡的无效目标不消耗唯一的行动机会，观察先反馈再惊醒',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  const start=g.serialize();
  for(const cmd of ['examine collar','examine window','open door','examine chain','examine wall','examine leash',
    '开门','查看链子','查看项圈','touch chain','examine fleas']){
    assert.match(await act(g,cmd),/can't see|isn't in the vocabulary/,cmd);
    assert.deepEqual(g.serialize().state,start.state,cmd);
  }
  for(const [pattern,commands] of [
    [/hundred and ten pounds/,['examine dog']],
    [/under the German shepherd/,['look under dog']],
    [/nothing behind/,['look behind dog','look behind searchlight','look behind blockhouse']],
    [/right here/,['go to dog']],
    [/windows or entrances/,['examine blockhouse','examine roof','enter blockhouse','look inside blockhouse','往碉堡里看']],
    [/powerful beam/,['examine searchlight','查看光束']],
    [/rumbles at your touch/,['pet dog','touch dog','摸牧羊犬']],
    [/roadrunner/i,['examine roadrunner']],
    [/口水/,['listen','listen to dog','听牧羊犬']],
    [/silent/,['listen to bird','listen to blockhouse','listen to searchlight']],
    [/anything unusual/,['look up']],
    [/roadrunner on the ground/,['look down','examine ground','低头看']],
    [/southwest road/,['look northeast','向东北看']],
    [/desert that way/,['southwest','south','west','east','north','southeast','northwest'].map(d=>'look '+d)],
    [/road leads northeast/,['examine road']],
  ])for(const cmd of commands){
    const r=await restore(start),lines=(await act(r,cmd)).split('lifts an eyelid');
    assert.equal(lines.length,2,cmd);assert.match(lines[0],pattern,cmd);
    assert.ok(r.state.dead&&r.state.hasFlag(DOG_ENDING),cmd);
    assert.equal(r.state.turns,start.state.turns);assert.equal(r.state.score,start.state.score);
    assert.deepEqual(r.state.itemLoc,start.state.itemLoc);
  }
});
test('碉堡七个近景的触点和脚下 F 对应一致，近景中只有一只走鹃',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  const objects=getHotspots(g.state),bird=objects.find(o=>o.kind==='companion_bird');
  const plate={naturalWidth:1280},resolve=src=>({src,naturalWidth:384});
  const noOp=()=>{},gradient={addColorStop:noOp};
  for(const [x,y,command] of [[137,160,'examine dog'],[158,161,'touch dog'],[127,157,'listen to dog'],
    [153,146,'examine roadrunner'],[104,119,'examine blockhouse'],[161,75,'examine searchlight'],[251,178,'examine road']]){
    const hit=pointerTarget(objects,{x,y});
    assert.equal(hit.actions[0].command,command);
    assert.ok(!isBlocked(SCENES[house],hit.x,hit.y));
    assert.ok(findPath(SCENES[house],{x:363,y:235},hit).length);
    assert.equal(nearbyTarget(objects,{x:hit.x,y:hit.y,face:'up'})?.id,hit.id,command);
    for(const elapsed of [null,.46,1]){
      const images=[],poses=[];
      const c=new Proxy({drawImage:image=>images.push(image.src),createLinearGradient:()=>gradient,
        createRadialGradient:()=>gradient},{get:(o,k)=>o[k]??noOp});
      assert.ok(drawBlockhouseInspection(c,resolve,plate,command,bird,(_,pose)=>poses.push(pose),elapsed,false));
      assert.deepEqual(poses.map(p=>[p.x,p.y]),[[153,154]]);
      assert.equal(images.filter(src=>src?.includes('lying')).length,1);
      assert.equal(images.some(src=>src?.includes('hand')),command==='touch dog');
    }
  }
  assert.equal(drawBlockhouseInspection(null,resolve,plate,'look'),false);
});
test('轻唤、听声与触碰互不抢占，第一次轻唤后可原地存读并绕行',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  const before=g.serialize(),objects=getHotspots(g.state);
  const spot=pointerTarget(objects,{x:163,y:155},{padding:6});
  assert.equal(spot.actions[0].command,'talk to dog');
  assert.equal(nearbyTarget(objects,{x:191,y:184,face:'left'}),spot);
  assert.ok(findPath(SCENES[house],{x:363,y:235},spot).length);
  for(const call of ['talk to dog','轻唤牧羊犬','hello dog','speak to the German shepherd']){
    const r=await restore(before);
    assert.match(await act(r,call),/rumbles at the sound of your voice/);
    const saved=r.serialize();
    assert.deepEqual(saved.state,{...before.state,flags:[...before.state.flags,'shepherd_heard_voice']});
    const next=await restore(saved);
    await act(next,'time');await act(next,'sw');
    assert.deepEqual(next.serialize().state,saved.state);
    await act(next,'nw');
    assert.equal(next.state.room,'tower_southern_desert');
    assert.equal(next.state.turns,before.state.turns+1);assert.ok(!next.state.dead);
  }
});
test('再次打扰先打哈欠再惊醒，观察仍由鸟惊醒，结局只输出一次',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  const quiet=g.serialize();await act(g,'talk to dog');
  const heard=g.serialize();
  for(const [save,cmd,trigger] of [[quiet,'wake dog','voice'],[quiet,'大喊','voice'],
    [heard,'talk to dog','voice'],[heard,'摸牧羊犬','touch'],[heard,'pet dog','touch'],
    [heard,'look','bird'],[heard,'examine dog','bird'],[heard,'listen to dog','bird']]){
    const r=await restore(save),line=await act(r,cmd),s=r.state;
    assert.equal(s.turns,save.state.turns);assert.equal(s.score,save.state.score);
    assert.deepEqual(s.itemLoc,save.state.itemLoc);
    assert.ok(s.hasFlag(DOG_ENDING)&&s.dead,cmd);
    const result=riverEndingResult(save.state,s.serialize()),pages=riverEndingLead([line],result).join(' ');
    assert.equal(result.cause,'shepherd');assert.equal(pages.match(/Nice puppy/g).length,1);
    if(trigger==='bird'){
      assert.match(pages,/peeks up at the bird/);assert.doesNotMatch(pages,/CLICK/);
    }else{
      assert.match(pages,trigger==='touch'?/heavy eyelid at your touch/:/heavy eyelid at the sound of your voice/);
      assert.match(pages,/yawns.*CLICK.*Lieutenant/s);
      assert.doesNotMatch(pages,/peeks up at the bird/);
    }
  }
});
test('打哈欠时走鹃随头部抬起，触碰时先收手，弱动效保持静帧',()=>{
  const resolve=src=>({src,naturalWidth:384}),gradient={addColorStop(){}};
  for(const [command,t,raised] of [['talk to dog',.1,false],['talk to dog',.45,true],['talk to dog',2,false],
    ['touch dog',.5,false],['touch dog',1.2,true],['touch dog',2.5,false],['touch dog',null,true]]){
    const images=[],feet=[];
    const c=new Proxy({drawImage:image=>images.push(image.src),createLinearGradient:()=>gradient,
      createRadialGradient:()=>gradient},{get:(o,k)=>o[k]??(()=>{})});
    assert.ok(drawBlockhouseInspection(c,resolve,resolve('plate'),command,{},(_,p)=>feet.push(p.y),t,false,true));
    assert.deepEqual(feet,[raised?152.1:154]);
    assert.equal(images.some(src=>src.includes('yawn')),raised);
    if(t===null)assert.ok(!images.some(src=>src.includes('hand')));
  }
});
test('同一件手中物递给牧羊犬或走鹃，地上和鸟喙之间只有一份',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  // The browser cases bring these from the park and tower. Exercise the
  // alternate pocket and worn locations separately in this small fixture.
  const bare=g.serialize();
  assert.match(await act(g,'give ruby to dog'),/not holding/);
  assert.deepEqual(g.serialize().state,bare.state);
  for(const id of ['ruby','bandage'])for(const indirect of [false,true]){
    const start=await restore(bare);
    if(!indirect)start.state.take(id);
    else if(id==='ruby')start.state.toPocket(id);
    else start.state.wear(id);
    const saved=start.serialize();
    for(const [receiver,x,y] of [['dog',158,161],['roadrunner',153,146]]){
      const r=await restore(saved),s=r.state,options={heldItem:id};
      const target=pointerTarget(getHotspots(s,options),{x,y},{padding:5});
      const cmd='give '+id+' to '+receiver;
      assert.equal(resolveInteraction(s,target,options),cmd);
      assert.equal(keyboardInteraction(s,target,options).command,cmd);
      assert.equal(keyboardInteraction(s,target,options).hint,'递出手中物');
      const line=await act(r,cmd);
      assert.equal(line.includes('first]'),indirect);
      assert.match(line,receiver==='dog'?/deposit.*nose.*peeks up/s:/snatches.*beak.*peeks up/s);
      assert.equal(s.score,saved.state.score);assert.equal(s.turns,saved.state.turns);
      assert.ok(s.dead&&s.hasFlag(DOG_ENDING));assert.ok(!s.has(id));
      const objects=getHotspots(s),bird=objects.find(o=>o.kind==='companion_bird');
      assert.equal(bird.visualOptions.beakItem===id,receiver==='roadrunner');
      assert.deepEqual(objects.filter(o=>o.itemId===id).map(o=>o.drawAt),receiver==='dog'?[[162,166]]:[]);
      assert.equal((await restore(saved)).state.itemAt(id),saved.state.itemLoc[id]);
    }
  }
});
test('向走鹃递物时，接触前持物与喙不重复，静帧只显示最终归属',()=>{
  for(const t of [.25,.56,1.3,null]){
    const stamps=[],beaks=[],gradient={addColorStop(){}};
    const c=new Proxy({drawImage:image=>stamps.push(image.src),createLinearGradient:()=>gradient,
      createRadialGradient:()=>gradient},{get:(o,k)=>o[k]??(()=>{})});
    const resolve=src=>({src,naturalWidth:1280,naturalHeight:768});
    const bird={visualOptions:{carrying:true,beakItem:'ruby'}};
    assert.ok(drawBlockhouseInspection(c,resolve,resolve('plate'),'give ruby to roadrunner',bird,
      (_,pose)=>beaks.push(pose.beakItem),t,false));
    const early=t!==null&&t<.56;
    assert.deepEqual(beaks,[early?null:'ruby']);
    assert.equal(stamps.filter(src=>src.endsWith('story-sprites-cutout.png')).length,Number(early));
    assert.equal(stamps.some(src=>src.includes('hand')),t!==null&&t<1.1);
  }
});
test('东、东南直接离开时鸟留下，跨档等三拍重聚，第二次抵达提早结算',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  for(const cmd of ['e','se','run e','run se']){
    const r=await restore(g.serialize()),before=desertClockView(r.state).seconds;
    assert.match(await act(r,cmd),/twitches.*turns over/s);
    assert.equal(r.state.room,flat);assert.ok(!r.state.dead);
    assert.equal(desertClockView(r.state).seconds-before,cmd.startsWith('run')?150:300);
    assert.equal(r.state.counters.junction_western_desert_origin,6);
    assert.equal(roadrunnerView(r.state).birdRoom,house);
    assert.equal(r.currentRoom().exits(r.state).w.to,house);
    const away=await restore(r.serialize());
    for(let n=1;n<=3;n++){
      const line=await act(away,'look');
      assert.equal(line.includes('roadrunner reappears'),n===3);
      assert.equal(roadrunnerView(away.state).visible,n===3);
    }
    const turn=away.state.turns;
    const ending=await act(away,'run nw');
    assert.match(ending,/remembers an especially tasty sand flea.*eyelid/s);
    assert.ok(away.state.hasFlag(DOG_ENDING));assert.equal(away.state.turns,turn+19);
  }
});

test('条件预置无同行走鹃时不虚构事件，正常随行的截止当拍优先结算当地时限',async()=>{
  const g=await atFlat(),legacy=g.serialize();
  legacy.state.flags=legacy.state.flags.filter(key=>key!=='roadrunner_at_your_side');
  const alone=await restore(legacy);
  assert.doesNotMatch(await act(alone,'run nw'),/sand fleas/);
  await act(alone,'look');assert.ok(!alone.state.dead);
  while(desertClockView(g.state).seconds<5*3600+20*60)await g.processInput('look');
  await go(g,'run nw',house,20);
  await act(g,'se');assert.ok(g.state.dead);assert.ok(g.state.hasFlag(DESERT_ENDING));
  assert.equal(g.state.room,flat);assert.ok(!g.state.hasFlag(DOG_ENDING));
});

test('离开碉堡后两拍存读不改变走鹃来路，绕墙从东南沿土路跳回来',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  const room='tower_southern_desert',scene=SCENES[room];
  for(const dir of ['nw','n','run n']){
    const r=await restore(g.serialize());await act(r,dir);
    const approach=nearbyTarget(getHotspots(r.state),{x:337,y:201,face:'left'});
    assert.equal(approach?.actions[0].command,'examine dirt road');
    for(const cmd of ['examine dirt road','examine tower']){
      await act(r,cmd);assert.ok(!roadrunnerView(r.state).visible);
    }
    const reload=await restore(r.serialize()),before=reload.state.serialize();
    const line=await act(reload,'examine mountains');
    assert.match(line,dir==='nw'?/hops to your side/:/reappears/);
    const s=reload.state,player={x:299,y:137};
    assert.equal(s.cnt('runner_leaves_dog'),0);
    const motion=recordCompanionArrival(before,s,scene,player,null,getHotspots(s));
    assert.deepEqual(motion.path[0],scene.exitAnchors[dir==='nw'?'se':'s']);
    if(dir==='nw')assert.deepEqual(motion.path.slice(1,-1),scene.companionTrail.se);
    const sample=t=>sampleRoadrunnerBeat(motion.kind,t,motion);
    const {duration}=sample(0);
    let rising=false,hops=0;
    for(let t=0;t<duration;t+=1/120){
      const {bird}=sample(t);assert.ok(!isBlocked(scene,bird.x,bird.y));
      if(!rising&&bird.lift>0)hops++;
      rising=bird.lift>0;
    }
    assert.equal(hops,dir==='nw'?2:0);
    const next=await restore(reload.serialize()),last=motion.path.at(-1);
    const landing=getHotspots(next.state).filter(o=>o.kind==='companion_bird');
    assert.deepEqual(landing.map(o=>o.drawAt),[last]);
    assert.equal(recordCompanionArrival(s.serialize(),next.state,scene,player,null,landing),null);
    assert.doesNotMatch(await act(next,'look'),/hops to your side/);
  }
});
test('离开碉堡立即赶路时走鹃在塔西赶到，再向东随行至塔脚',async()=>{
  const g=await atFlat();await go(g,'run nw',house,20);
  await act(g,'talk to dog');await act(g,'nw');
  const before=g.state.serialize();
  assert.match(await act(g,'run ne'),/hops to your side/);
  assert.equal(g.state.room,'west_of_tower');assert.equal(g.state.turns,before.turns+20);
  assert.ok(roadrunnerView(g.state).visible);
  const r=await restore(g.serialize());await go(r,'run e','base_of_tower',10);
  assert.deepEqual(r.state.itemLoc,before.itemLoc);assert.equal(r.state.score,before.score);
});

test('十字路口西南连接碉堡，东北回到原路后两拍光束转向，走鹃追上',async()=>{
  const crossing='tower_desert_crossroads',g=await atTower();
  for(const dir of ['run s','run s','run s','run nw','run nw'])await g.processInput(dir);
  assert.equal(g.state.room,crossing);
  const source=g.serialize();
  for(const prefix of ['','run ']){
    const r=await restore(source);
    const cost=prefix?10:20;
    await go(r,prefix+'sw',house,cost);
    const passage=await act(r,prefix+'ne');
    assert.equal(crossingBeam(passage),-1);
    assert.equal(r.state.room,crossing);
    assert.equal(r.state.turns,source.state.turns+2*cost);
    assert.equal(roadrunnerView(r.state).visible,false);
    const save=await restore(r.serialize());
    const t=save.state.turns;
    assert.equal(crossingBeam(await act(save,'time')),0);
    assert.equal(save.state.turns,t);
    assert.equal(crossingBeam(await act(save,'look')),0);
    assert.equal(roadrunnerView(save.state).visible,false);
    const reply=await act(save,'look');
    assert.match(reply,/reappears/);assert.equal(crossingBeam(reply),1);
    assert.equal(roadrunnerView(save.state).visible,true);
    assert.equal(crossingBeam(await act(save,'look')),0);
    assert.deepEqual(save.state.itemLoc,source.state.itemLoc);
  }
});

test('北行二十拍或西北贴墙一拍到同一条土路，东南不再误入十字路口',async()=>{
  const path='tower_southern_desert',g=await atFlat();
  await go(g,'run nw',house,20);
  for(const [cmd,cost,edge] of [['n',20,'s'],['run n',10,'s'],['nw',1,'se'],['run nw',1,'se']]){
    const r=await restore(g.serialize()),line=await act(r,cmd);
    assert.equal(r.state.room,path);
    assert.equal(r.state.turns,g.state.turns+cost);
    assert.equal(r.state.counters.southern_desert_origin,5);
    if(cost===1){assert.match(line,/skirt around/);assert.doesNotMatch(line,/twitches/);}
    const exits=sceneExits(path,r.state);
    const entry=roomArrival(SCENES[path],{fromRoom:house,direction:cmd.split(' ').at(-1),exits});
    assert.equal(entry.entrance,edge);
    assert.ok(exits.every(e=>exitDistance(e,entry)>e.radius+7));
    for(const back of ['s','se']){
      const next=await restore(r.serialize());
      assert.equal(next.currentRoom().exits(next.state)[back].to,house);
      await act(next,'run '+back);
      assert.equal(next.state.room,house);
      assert.ok(next.state.hasFlag(DOG_ENDING));
      assert.equal(next.state.turns,r.state.turns+19);
    }
  }
});

test('从碉堡南下或西行才会记住碉堡，南部荒地三个返程方向跨存档一致',async()=>{
  const g=await atFlat();
  await go(g,'run nw',house,20);
  for(const cmd of ['s','w','run s','run w']){
    const r=await restore(g.serialize());
    const turn=r.state.turns;
    await act(r,cmd);
    assert.equal(r.state.room,sand);
    assert.equal(r.state.turns-turn,cmd.includes('run')?10:20);
    const saved=r.serialize();
    assert.equal(saved.state.counters.southern_flat_from_blockhouse,1);
    const chart=buildChapterMap({state:r.state,rooms:r.rooms,scenes:SCENES});
    assert.deepEqual(chart.edges.filter(e=>e.from===sand).map(e=>e.direction).sort(),['e','n','ne']);
    for(const back of ['n','ne','e']){
      const a=await restore(saved);
      assert.equal(a.currentRoom().exits(a.state)[back].to,house);
      await act(a,'run '+back);
      assert.ok(a.state.hasFlag(DOG_ENDING));
      assert.equal(a.state.room,house);
      assert.equal(a.state.turns,saved.state.turns+19);
    }
    delete saved.state.counters.southern_flat_from_blockhouse;
    const legacy=await restore(saved);
    const routes=legacy.currentRoom().exits(legacy.state);
    assert.equal(routes.n.to,'tower_southern_desert');
    assert.equal(routes.ne.to,flat);assert.equal(routes.e.to,flat);
  }
});
