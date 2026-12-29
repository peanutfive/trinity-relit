import {boardPose} from './garden-cart.js';
import {lakeSequence,missileAt,drawLakePassage,drawThresholdBird} from './garden-lake.js';
import {gardenShot} from './garden-camera.js';
import {leavingAfterTheft,drawRunner,runnerPose} from './garden-trail.js';
import {sampleGardenActing,drawGardenActingProps} from './garden-acting.js';
import {rubyExchange,sampleExchange} from './roadrunner-exchange.js';
import {keyJourney,sampleKeyJourney} from './shed-key-motion.js';
import { ranchMotion, ranchMotionRoom, drawRanchMotion, closetSidestep } from './ranch-art.js';
import { towerClimb, towerClimbFrame } from './shack-ladder-motion.js';
import { sampleRoadrunnerBeat } from './roadrunner-art.js';
import { TOWER_BOX } from './roadrunner-layout.js';
import {createOrbitPassage,sampleOrbitPassage} from './orbit-motion.js';
import {PIGEON_FLOCK} from './pigeon-motion.js';
import {INVERNESS_ACTORS} from './inverness-layout.js';
import {createPramPushMotion,samplePramPushMotion} from './pram-motion.js';
import {idleUmbrellaVisual,umbrellaScene,UMBRELLA_DURATION} from './umbrella-motion.js';
import {drawGardenDoorWash,sampleCanopyImpact,sampleRunaway} from './garden-cinematic.js';
import { actorLayout } from './actor-layout.js';
import { drawStoryProp } from './prologue-art.js';
import {createJapanMotion,sampleJapanMotion} from './japan-motion.js';
import {JAPAN_POINTS} from './japan-route-layout.js';
import {createCliffPassage,sampleCliffPassage} from './cliff-motion.js';
export { drawStoryProp, drawPortrait, setStorySpriteRenderer } from './prologue-art.js';

// A read-only presentation director. The engine has already committed each event.
// Updating/skipping an animation never mutates game state or submits a command.
const clamp = value => Math.max(0,Math.min(1,value));
const smooth = value => { const t=clamp(value);return t*t*(3-2*t); };
const lerp = (a,b,t) => a+(b-a)*t;
const has = (state,flag) => state?.hasFlag?.(flag)
  ?? (state?.flags instanceof Set ? state.flags.has(flag) : (state?.flags || []).includes(flag));
const item = (state,id) => state?.itemAt?.(id) ?? state?.itemLoc?.[id];
const count = (state,id) => state?.cnt?.(id) ?? state?.counters?.[id] ?? 0;
const boyPhase = state => ((count(state,'boy_cycle')%3)+3)%3;
const boyPoses = ['dip','blow','admire'];
const boyCues=actorLayout({kind:'boy'}).cuePoints;
const umbrellaCue=actorLayout({kind:'umbrella_woman'}).cuePoints.umbrella;
import {paperAfloat} from './discovery.js';
const defaults = {
  broad_walk:{woman:{x:143,y:166},birds:{x:185,y:185},ruby:{x:211,y:185}},
  the_wabe:{sundial:{x:242,y:166},gnomon:{x:242,y:136}},
  round_pond:{paper_bird:{x:311,y:176},boats:{x:330,y:140}},
  black_lion_gate:{pram:{x:275,y:190}},
  inverness_terrace:{pram:INVERNESS_ACTORS.pram,boy:INVERNESS_ACTORS.boy},
  lancaster_gate:{pram:{x:263,y:197},tree:{x:326,y:138},umbrella:{x:325,y:120},umbrella_woman:{x:194,y:159},ball:{x:326,y:88}},
  lancaster_walk:{pram:{x:240,y:195},notice:{x:334,y:181}},
  flower_walk:{pram:{x:270,y:174}},
  long_water:{pram:{x:175,y:232},door:{x:345,y:169},white_door:{x:345,y:169},missile:{x:335,y:67}},
  wading:{door:{x:343,y:164},white_door:{x:343,y:164},missile:{x:335,y:67}},
};
function visualOf(state) { return state?.visual || state?._visual || {}; }
function point(state,room,kinds,fallback) {
  const visual=visualOf(state),list=visual.hotspots || visual.objects || [];
  const wanted=Array.isArray(kinds)?kinds:[kinds];
  if(!visual.room||visual.room===room){
    const match=list.find(o=>wanted.includes(o.kind)||wanted.includes(o.itemId));
    if(match?.id==='round_pond:paper-craft'&&match.drawAt)return {x:match.drawAt[0],y:match.drawAt[1]};
    if(match)return {x:match.x,y:match.y};
  }
  for(const kind of wanted)if(defaults[room]?.[kind])return {...defaults[room][kind]};
  return fallback || {x:240,y:180};
}
function playerOf(state) {
  const p=visualOf(state).player;return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:{x:240,y:190};
}
function eventAnchors(before,after,room) {
  const source=after.room===room?after:before;
  const previous=before.room===room?before:source;
  return {player:playerOf(source),woman:point(source,room,['woman','bird_woman']),birds:point(source,room,['birds','pigeons']),ruby:point(has(source,'ruby_snatched')?previous:source,room,['ruby','gem'],{x:playerOf(source).x+8,y:playerOf(source).y}),sundial:point(source,room,'sundial'),gnomon:point(source,room,'gnomon'),paper:point(source,room,'paper_bird'),pram:point(source,room,['pram','perambulator']),tree:point(source,room,'tree'),umbrella:point(source,room,['umbrella_tree','umbrella']),umbrellaWoman:point(previous,room,['umbrella_woman','woman','old_woman']),boy:point(previous,room,['boy','teenager']),door:point(source,room,['door','white_door']),missile:point(source,room,'missile')};
}
function pramRoom(state) {
  if(has(state,'pram_broken'))return 'long_water';
  for(const [flag,room] of [['pram_at_flower','flower_walk'],['pram_at_walk','lancaster_walk'],['pram_at_lancaster','lancaster_gate'],['pram_at_inverness','inverness_terrace']])if(has(state,flag))return room;
  return 'black_lion_gate';
}
const length = {birds_arrive:2.8,crumbs_purchase:1.65,feed_birds:2.5,ruby_reveal:1.1,ruby_snatch:3.25,pond_dash:2.75,wind_reversal:2.1,gnomon_unscrew:1.2,paper_approach:1,paper_unfold:1.1,umbrella_gust:UMBRELLA_DURATION,umbrella_dislodged:2.15,pram_open:.65,pram_board:1.66,pram_exit:1.24,pram_runaway:3.1,pram_tumble:1.3,umbrella_travel:1.3,boy_startled:1.4,bubble_cycle:1.2,missile_reveal:1.1,door_reveal:1.4,wade:.9,lake_ravens:2.35,lake_swans:2.7,lake_log:3.1,door_cross:3.35,doomsday:1,death:1.7};

// The chapter's cycle is 0=dip/swish, 1=raise/blow, 2=snap/pop.
// Pose names are visual cues only; no clock or renderer advances boy_cycle.
function boyVisual(state,event,playing=false) {
  const targetPhase=event?.targetPhase??boyPhase(state),fromPhase=event?.fromPhase??targetPhase;
  const progress=event?(playing?clamp(event.elapsed/event.duration):0):1;
  const fromPose=boyPoses[fromPhase],targetPose=boyPoses[targetPhase];
  return {pose:progress<.22?fromPose:targetPose,fromPose,targetPose,action:targetPose,
    gesture:targetPhase===0?'swish':targetPhase===1?'blow':'snap',boyPhase:targetPhase,
    fromPhase,targetPhase,progress,poseBlend:smooth(progress),active:Boolean(event),
    eventId:event?.id||null,boyCycle:count(state,'boy_cycle')};
}

function umbrellaGustActors(event) {
  const scene=umbrellaScene(event.elapsed,event.anchors),{body,umbrella:motion}=scene;
  // Her boots shift under the gust; hands and handle must travel together.
  const brace=scene.action==='brace'?Math.sin(scene.progress*Math.PI):0;
  const lean=brace*(2.3+.7*Math.sin(scene.progress*Math.PI*3));
  const woman={id:'lancaster_gate:woman',room:'lancaster_gate',kind:'umbrella_woman',actorId:'lancaster_umbrella_woman',x:body.x+lean,y:body.y+brace*.65,
    visualOptions:{...body,pose:scene.action==='hold'?'standing_umbrella':scene.action,
      umbrella:motion.attached,open:motion.openness>.72,separateUmbrella:true,
      active:true,eventId:event.id,eventProgress:event.elapsed/event.duration}};
  const umbrella={id:'lancaster_gate:umbrella-gust',room:'lancaster_gate',kind:'umbrella',x:motion.x+lean,y:motion.y+brace*.65,
    visualOptions:{...motion,rotation:motion.rotation+brace*.18,open:motion.openness>.72,gripAnchor:true,detached:!motion.attached}};
  return {woman,umbrella};
}

export function createNarrativeDirector(initialState={}) {
  let queue=[],active=null,lastRoom=null,latest=null,history=[],leafOffset=0,windChanged=has(initialState,'wind_changed'),idleSeconds=0,replaySerial=0;
  const triggered=new Set();
  function add(type,before,after,options={}) {
    const room=options.room||after.room||before.room;
    const id=options.id||type;
    if(triggered.has(id))return false;
    triggered.add(id);
    const event={id,type,room,fromRoom:before.room,toRoom:after.room,elapsed:0,duration:length[type]||1,busy:options.busy!==false,anchors:eventAnchors(before,after,room),...options};
    queue.push(event);if(!active)active=queue.shift();return true;
  }
  function onCommand(before={},after={},command='',companion=null) {
    if(!latest)windChanged=has(before,'wind_changed');
    latest=after;lastRoom=after.room;if(before.room!==after.room)idleSeconds=0;
    const cliffMotion=createCliffPassage(before,after);
    const orbitMotion=createOrbitPassage(before,after,command);
    const cycleChanged=count(after,'boy_cycle')!==count(before,'boy_cycle');
    const cycleId=`bubble_cycle:${count(after,'boy_cycle')}`;
    // A newer turn supersedes a short ambient gesture. It must not leave the
    // previous turn's pose playing behind the next turn's text or in a new room.
    if((cycleChanged&&!triggered.has(cycleId))||after.room!=='inverness_terrace'||has(after,'boy_scared')){
      queue=queue.filter(event=>{
        if(event.type!=='bubble_cycle')return true;
        history.push({id:event.id,type:event.type,skipped:true});return false;
      });
      if(active?.type==='bubble_cycle')finish(true);
      history=history.slice(-64);
    }
    const added=[];
    const push=(type,options={})=>{if(add(type,before,after,options))added.push(type);};
    const ranch=ranchMotion(before,after,command);
    // A choice inside the lens can start a second zoom before the first
    // has settled. The new page and its new subject must appear together.
    if(ranch?.kind==='focus')closeLens();
    const climb=towerClimb(before,after);
    if(climb)push('tower_climb',{id:`tower_climb:${after.turns}`,room:before.room,motion:climb,duration:climb.duration});
    // Keep the takeoff side visible until the traveller reaches the top.
    // The follower enters on the landing side only after the cut.
    const showRanch=()=>push('ranch_'+ranch.kind,{id:`ranch_${ranch.kind}:${after.turns}`,room:before.room,motion:ranch,duration:ranch.duration});
    const beforeBird=ranch && (['wall_vault','yard_ramp','cellar_stairs'].includes(ranch.kind)||
      ranch.kind==='stairs'&&companion?.afterLanding);
    if(beforeBird)showRanch();
    const exchange=rubyExchange(before,after,command);
    const steel=keyJourney(before,after);
    if(steel){
      push('companion_steel',{room:steel.room,motion:steel,duration:steel.duration});
    }else if(exchange){
      // A spoken request and the preceding handoff can share a turn.
      push('companion_exchange',{id:['companion',after.turns,exchange.mode,after.counters?.runner_fetch_count||0,after.counters?.runner_call_count||0].join(':'),room:after.room,
        motion:exchange,duration:exchange.duration});
    }else if(companion?.kind==='optics'){
      push('bird_optics',{id:'bird_optics:'+after.turns,duration:2.1});
    }else if(companion){
      const {duration}=sampleRoadrunnerBeat(companion.kind,0,companion);
      if(duration)push('companion_'+companion.kind,{id:`companion:${after.turns}:${companion.kind}`,
        room:companion.room,motion:companion,duration});
    }
    if(ranch && !beforeBird)showRanch();
    if(orbitMotion)push(orbitMotion.type,{id:`${orbitMotion.type}:${after.turns}`,room:before.room,motion:orbitMotion,duration:orbitMotion.duration});
    if(cliffMotion)push('cliff_passage',{id:`cliff_passage:${after.turns}`,room:before.room,motion:cliffMotion,duration:cliffMotion.duration});
    const gained=flag=>!has(before,flag)&&has(after,flag);
    if(before.room==='the_river' && after.room==='sand_bar' && gained('river_ferry_crossed')) {
      push('ferry_crossing',{room:before.room,duration:2.4});
    }
    const japan=(type,room=after.room)=>{
      const motion=createJapanMotion(type,before);
      push(type,{id:`${type}:${after.turns}`,room,motion,duration:motion.duration});
    };
    if(before.chapter!=='japan'&&after.room==='playground')japan('japan_entry');
    if(gained('girl_found_playground'))japan('japan_girl_approach','playground');
    if(gained('umbrella_given_to_girl')&&before.room==='playground')japan('japan_give_umbrella','playground');
    if(before.room==='shelter'&&has(before,'bird_unfolded')&&!has(after,'bird_unfolded'))japan('japan_refold','shelter');
    if(before.chapter==='japan'&&after.chapter==='wabe')japan(/^ride\s+bird$/i.test(command)?'japan_paper_flight':'japan_return',/^ride\s+bird$/i.test(command)?'playground':after.room);
    if(gained('seen_bird_woman'))push('birds_arrive');
    if(gained('bag_bought'))push('crumbs_purchase');
    if(gained('birds_fed'))push('feed_birds');
    else if(gained('ruby_visible'))push('ruby_reveal');
    if(gained('ruby_snatched'))push('ruby_snatch');
    if(after.room==='round_pond' && leavingAfterTheft(before,after) && after.visual?.effects!==false)
      push('pond_dash');
    if(gained('wind_changed'))push('wind_reversal');
    if(gained('gnomon_unscrewed'))push('gnomon_unscrew');
    if((gained('seen_paper_bird')&&after.visual?.paperIdentified!==false)
      || (before.visual?.paperIdentified===false&&after.visual?.paperIdentified===true))push('paper_approach',{busy:false,west:has(after,'wind_changed')});
    if(gained('bird_unfolded'))push('paper_unfold');
    if(gained('umbrella_woman_done'))push('umbrella_gust');
    // These are the actual source flags/locations, not invented convenience flags.
    if(gained('ball_in_tree')&&item(before,'umbrella')==='lancaster_gate_tree'&&item(after,'umbrella')==='lancaster_gate')push('umbrella_dislodged',{
      hook:point(before,'lancaster_gate','umbrella'),
      ground:visualOf(after).hotspots?.find(o=>o.id==='item:umbrella')||{x:264,y:210}});
    const beforePram=pramRoom(before),afterPram=pramRoom(after);
    if(gained('pram_broken'))push('pram_runaway',{
      start:point(before,'lancaster_walk','pram'),wreck:point(after,'long_water','pram')});
    else if(beforePram!==afterPram){
      const motion=createPramPushMotion({fromRoom:beforePram,room:afterPram,target:point(after,afterPram,['pram','perambulator'])});
      push('pram_push',{id:`pram_push:${afterPram}`,motion,duration:motion.duration});
    }
    if(gained('pram_open'))push('pram_open');
    if(gained('in_pram'))push('pram_board',{id:`pram_board:${after.turns}`});
    if(has(before,'in_pram') && !has(after,'in_pram') && command==='exit pram' && after.room==='lancaster_walk')
      push('pram_exit',{id:`pram_exit:${after.turns}`});
    if(gained('boy_scared'))push('boy_startled',{fromPhase:boyPhase(before),targetPhase:boyPhase(after)});
    else if(after.room==='inverness_terrace'&&!has(after,'boy_scared')&&cycleChanged)push('bubble_cycle',{
      id:cycleId,busy:false,phase:boyPhase(after),fromPhase:boyPhase(before),targetPhase:boyPhase(after)});
    const opensUmbrella=/(?:open\s+(?:the\s+)?umbrella|撑伞|打开雨伞)/i.test(String(command));
    if(command==='walk on the grass' && before.room==='lancaster_walk' && before.room===after.room && !has(before,'in_pram')){
      push('lawn_rebuff',{id:`lawn_rebuff:${after.turns}`,duration:2.25});
    }else if(opensUmbrella&&!gained('pram_broken')){
      if(before.room===after.room&&after.room==='lancaster_walk'&&!has(before,'in_pram')&&has(before,'wind_changed')){
        push('lawn_rebuff',{id:`lawn_rebuff:${after.turns}`,duration:2.25});
      }else if(has(before,'in_pram')&&!has(after,'in_pram'))push('pram_tumble',{id:`pram_tumble:${after.turns}`,room:after.room});
      else if(before.room!==after.room)push('umbrella_travel',{id:`umbrella_travel:${after.turns}`});
    }
    if(gained('missile_visible'))push('missile_reveal');
    if(gained('white_door_visible'))push('door_reveal');
    const passage=lakeSequence(before,after);
    if(passage)push(passage);
    if(after.room==='wading' && before.room!=='wading')push('wade',{id:`wade:${after.turns}`});
    if(gained('prologue_done')||(before.chapter==='prologue'&&after.chapter==='wabe'))push('door_cross',{room:before.room==='wading'?'wading':after.room,roadrunner:count(before,'long_water_phase')<6});
    if(count(after,'doom_phase')>count(before,'doom_phase'))push('doomsday',{id:`doomsday:${count(after,'doom_phase')}`,busy:false,phase:count(after,'doom_phase')});
    if(!before.dead&&after.dead)push('death');
    return added;
  }
  function finish(skipped=false) {
    if(!active)return;
    if(active.type==='wind_reversal')windChanged=true;
    history.push({id:active.id,type:active.type,skipped});history=history.slice(-64);
    active=queue.shift()||null;
  }
  function update(dt) {
    let remaining=Math.max(0,Number.isFinite(dt)?dt:0);idleSeconds+=remaining;
    const reversal=active?.type==='wind_reversal'?active.elapsed/active.duration:null;
    const gust=active?.type==='umbrella_gust'?smooth((active.elapsed-3.7)/1.1)*(1-smooth((active.elapsed-5.7)/1.8)):0;
    leafOffset+=windSpeed(windChanged,reversal)*(15+gust*79+(reversal===null?0:22))*remaining;
    while(active&&remaining>0){const step=Math.min(remaining,active.duration-active.elapsed);active.elapsed+=step;remaining-=step;if(active.elapsed>=active.duration-.00001)finish();else break;}
  }
  function skip() { while(active)finish(true); }
  // A new story page may need the full scene before the zoom has elapsed.
  // Advance only the lens, retaining any subsequent ending animation.
  function closeLens() {
    if(active?.type==='ranch_focus'||active?.type==='bird_optics')finish(true);
  }
  function getState(state=latest||{}) {
    const type=active?.type||null;
    const japanFrame=sampleJapanMotion(active);
    const hiddenKinds=[...japanFrame.hiddenKinds];
    if(['birds_arrive','feed_birds'].includes(type))hiddenKinds.push('birds','pigeons');
    if(type==='gnomon_unscrew')hiddenKinds.push('gnomon');
    const missilePending=type==='missile_reveal'||queue.some(event=>event.type==='missile_reveal');
    if(missilePending)hiddenKinds.push('missile');
    if(['feed_birds','ruby_reveal','ruby_snatch'].includes(type))hiddenKinds.push('ruby','gem');
    if(type==='umbrella_gust'||type==='umbrella_dislodged')hiddenKinds.push('umbrella','umbrella_tree');
    if(type==='umbrella_gust')hiddenKinds.push('woman','bird_woman','old_woman','umbrella_woman');
    if(type==='umbrella_dislodged')hiddenKinds.push('ball');
    if(['pram_push','pram_runaway','pram_open','pram_board','pram_exit','pram_tumble'].includes(type))hiddenKinds.push('pram','perambulator');
    if(type==='paper_approach')hiddenKinds.push('paper_bird');
    if(type==='door_reveal')hiddenKinds.push('door','white_door');
    if(type==='boy_startled')hiddenKinds.push('boy','teenager','dish');
    const ranch=type?.startsWith('ranch_');
    const ranchHidesPlayer=ranch && !['ranch_lemming_jump','ranch_closet_release','ranch_closet_escape','ranch_paper_roll'].includes(type);
    if(type==='ranch_paper_roll')hiddenKinds.push('screwdriver');
    if(type==='ranch_closet_release')hiddenKinds.push('lemming');
    if(type==='ranch_fall')hiddenKinds.push('binoculars');
    let sceneRoom=ranch?ranchMotionRoom(active.motion,active.elapsed/active.duration):active?.room||state.room||lastRoom;
    if(['ranch_wall_vault','ranch_yard_ramp','ranch_cellar_stairs'].includes(type) &&
       sceneRoom===active.motion.to && queue.some(event=>event.type==='companion_follow'))hiddenKinds.push('companion_bird');
    const runaway=type==='pram_runaway'?sampleRunaway(active.elapsed/active.duration,active.start,active.wreck):null;
    if(runaway)sceneRoom=runaway.room;
    if(type==='ferry_crossing' && active.elapsed >= active.duration/2) sceneRoom=active.toRoom;
    const climbFrame=type==='tower_climb'?towerClimbFrame(active.motion,active.elapsed):null;
    if(climbFrame)sceneRoom=climbFrame.room;
    // Available commands can disappear without the people leaving the scene.
    // Return these actors to the caller's shared depth/collision pass; draw()
    // must never paint them above foreground objects after that pass has ended.
    const persistentActors=[];
    if(sceneRoom==='lancaster_gate'&&has(state,'ball_in_tree')&&type!=='umbrella_dislodged'){
      const hook=defaults.lancaster_gate.umbrella;
      persistentActors.push({id:'lancaster_gate:lodged-ball',room:sceneRoom,kind:'ball',x:hook.x-3,y:hook.y-5,visual:true,visualOnly:true,radius:0,actions:[]});
    }
    if(sceneRoom==='wading'&&has(state,'missile_visible')&&!missilePending){
      persistentActors.push({id:'wading:distant-sky',room:sceneRoom,kind:'missile',...missileAt('wading',count(state,'long_water_phase')),visual:true,visualOnly:true,radius:0,actions:[]});
    }
    if(state.room==='playground')persistentActors.push({id:'playground:teachers',room:'playground',kind:'japan_teachers',...JAPAN_POINTS.teachers,label:'老师们',visual:true,visualOnly:true,radius:0,actions:[]});
    if(state.room==='broad_walk'&&has(state,'birds_fed')){
      persistentActors.push({id:'broad_walk:woman',room:'broad_walk',kind:'woman',actorId:'bird_food_seller',x:143,y:166,label:'卖鸟食的老妇人',visual:true,visualOnly:true,radius:0,actions:[],visualOptions:{pose:'seated'}});
      if(!['feed_birds','birds_arrive'].includes(type))persistentActors.push({id:'broad_walk:birds',room:'broad_walk',kind:'birds',x:185,y:185,label:'鸽子',visual:true,visualOnly:true,radius:0,actions:[]});
    }
    const actorVisuals={},visibleActorActions=[];
    const shot=gardenShot(active),gardenActing=sampleGardenActing(active);
    const threshold=type==='door_cross'?active.anchors:null;
    if(gardenActing?.seller)actorVisuals['broad_walk:woman']=gardenActing.seller;
    if(type==='ranch_closet_escape')actorVisuals.exchangeHero=closetSidestep(active.motion,active.elapsed);
    const actorState=visualOf(state).hotspots?state:latest?.room===state.room?latest:state;
    function actor(id,room,kind,actorId,position,options,source='world'){
      actorVisuals[id]={...options};
      visibleActorActions.push({id,room,kind,actorId,...position,...options,source,visible:true});
    }
    if(sceneRoom==='inverness_terrace'&&!has(state,'boy_scared')){
      const cycle=[active,...queue].find(event=>event?.type==='bubble_cycle'&&event.room===sceneRoom);
      actor('inverness_terrace:boy',sceneRoom,'boy','inverness_boy',point(actorState,sceneRoom,['boy','teenager']),boyVisual(state,cycle,cycle===active));
    }
    if(sceneRoom==='lancaster_gate'&&!has(state,'umbrella_woman_done')){
      actor('lancaster_gate:woman',sceneRoom,'umbrella_woman','lancaster_umbrella_woman',
        point(actorState,sceneRoom,['umbrella_woman','woman','old_woman']),
        {...idleUmbrellaVisual(idleSeconds),pose:'standing_umbrella',umbrella:true,standing:true,active:false});
    }
    if(type==='umbrella_gust'){
      const {woman,umbrella}=umbrellaGustActors(active);
      actor(woman.id,woman.room,woman.kind,woman.actorId,{x:woman.x,y:woman.y},woman.visualOptions,'director');
      visibleActorActions.push({...umbrella,...umbrella.visualOptions,source:'director',visible:true});
    }
    if(type==='boy_startled'){
      const progress=clamp(active.elapsed/active.duration),p=smooth(progress);
      actor('inverness_terrace:boy',active.room,'boy','inverness_boy',
        {x:active.anchors.boy.x-60*p,y:active.anchors.boy.y-15*p},
        {pose:'startled',action:'startled',startled:true,progress,active:true,eventId:active.id,
          fromPhase:active.fromPhase,targetPhase:active.targetPhase},'director');
    }
    const pushEvent=[active,...queue].find(event=>event?.type==='pram_push'&&event.room===state.room);
    const pair=type==='pram_push'?samplePramPushMotion(active.motion,active.elapsed):null;
    const cliffFrame=type==='cliff_passage'?sampleCliffPassage(active.motion,active.elapsed):null;
    const orbitFrame=['orbit_drift','orbit_return'].includes(type)?sampleOrbitPassage(active.motion,active.elapsed):null;
    const groundActors=[...(orbitFrame?[orbitFrame.actor]:[]),...(pair?[pair.pusher,pair.pram]:[]),...japanFrame.actors,...(cliffFrame?[cliffFrame.actor]:[])];
    if(climbFrame)groundActors.push(climbFrame.actor);
    // During the ladder's last frames the bird is still on the lid, holding
    // the only ruby. Start its separate beat when the player reaches the sand.
    const encounter=active?.type?.startsWith('companion_') ? active :
      climbFrame?.room==='base_of_tower' ? queue.find(event=>event.type==='companion_drop') :
      // Until the last step the waiting bird is at the mill bend, not
      // already at the end of its run next to the traveller.
      type==='ranch_stairs'&&sceneRoom==='south_reservoir'
        ?queue.find(event=>event.type==='companion_follow'&&event.motion.afterLanding):null;
    if(encounter){
      const m=encounter.motion,seconds=encounter===active?active.elapsed:0;
      const frame=m.kind==='steel'?sampleKeyJourney(m,seconds):
        m.kind==='exchange'?sampleExchange(m,seconds):sampleRoadrunnerBeat(m.kind,seconds,m);
      if(frame.hero)actorVisuals.exchangeHero=frame.hero;
      if(frame.snake)actorVisuals['assembly_room:rattlesnake']=frame.snake;
      hiddenKinds.push('companion_bird');
      if(frame.hiddenItems)hiddenKinds.push(...frame.hiddenItems);
      else if(frame.hideGroundRuby)hiddenKinds.push(m.kind==='exchange'?'ruby':'tower_ruby');
      if(frame.bird){
        const bird=frame.bird;
        const depthY=m.kind==='door'?152:m.kind==='drop'?Math.max(TOWER_BOX.y+.5,bird.y):bird.depthY??bird.y;
        groundActors.push({id:'companion:arrival',kind:'companion_bird',x:bird.x,y:bird.y,depthY,visualOptions:bird});
      }
      if(frame.props){
        for(const prop of frame.props)groundActors.push({id:'companion:exchange-'+prop.itemId,kind:'companion_item',...prop});
      }else if(frame.ruby)groundActors.push({id:'companion:falling-ruby',kind:'tower_ruby',
        ...frame.ruby,depthY:frame.ruby.depthY??TOWER_BOX.y+1});
    }
    return {currentEvent:type,threshold,shot,runner:shot?.runner,gardenActing,leafOffset,runaway,eventId:active?.id||null,elapsed:active?.elapsed||0,duration:active?.duration||0,busy:Boolean(active?.busy||queue.some(event=>event.busy)),sceneRoom,hidePlayer:ranchHidesPlayer||Boolean(climbFrame)||japanFrame.hidePlayer||['pram_push','pram_runaway','pram_board','pram_exit','pram_tumble','umbrella_travel','lawn_rebuff','door_cross','cliff_passage','orbit_drift','orbit_return'].includes(type),hiddenKinds,persistentActors,actorVisuals,visibleActorActions,groundActors,playerLanding:pushEvent?.motion.landing||null,queued:queue.map(event=>event.type),triggered:[...triggered],history:history.map(entry=>({...entry})),grading:null,sourceReview:{ravens:{status:'verified_once_at_phase_4',visualEnabled:true},door_cross:{status:'source_verified',visualSequence:'conditional_roadrunner_and_collapse',fullShellAnimationPending:false}}};
  }
  function draw(c,room,state=latest||{},clock=0) {
    if(active?.type==='tower_climb'){
      const {fade}=towerClimbFrame(active.motion,active.elapsed);
      c.save();c.fillStyle=`rgba(28,30,30,${fade})`;c.fillRect(0,0,480,288);c.restore();
      return;
    }
    if(active?.type==='ferry_crossing'){
      const t=active.elapsed/active.duration;
      // Change shore only while the fog completely covers the picture.
      const opacity=smooth(Math.min(t/.45,(1-t)/.45));
      c.save();
      c.fillStyle='#a6b4ae';
      c.globalAlpha=opacity;
      c.fillRect(0,0,480,288);
      c.restore();
      return;
    }
    const tundra=room.startsWith('tundra_')||['under_platform','platform','cliff_edge'].includes(room);
    if(!['long_water','wading','broad_walk','round_pond','lancaster_gate','lancaster_walk'].includes(room)&&!room.startsWith('orbit_')&&!tundra&&!['islet','desert','ranch'].includes(state.chapter))drawLeaves(c,clock,leafOffset,latest?windChanged:has(state,'wind_changed'),active?.type==='wind_reversal'?active.elapsed/active.duration:null);
    if(active?.type.startsWith('ranch_')){
      drawRanchMotion(c,active.motion,active.elapsed/active.duration,state,drawStoryProp);return;
    }
    if(!active)return;
    if(active.type==='pram_runaway'){
      if(sampleRunaway(active.elapsed/active.duration,active.start,active.wreck).room!==room)return;
    }else if(active.room!==room)return;
    c.save();renderEvent(c,active,state,clock);c.restore();
    const japanFrame=sampleJapanMotion(active);
    if(japanFrame.fade){c.save();c.fillStyle=`rgba(15,22,23,${japanFrame.fade})`;c.fillRect(0,0,480,288);c.restore();}
    if(['cliff_passage','orbit_drift','orbit_return'].includes(active.type)){
      const frame=active.type==='cliff_passage'?sampleCliffPassage(active.motion,active.elapsed):sampleOrbitPassage(active.motion,active.elapsed);
      c.save();c.fillStyle=`rgba(18,27,25,${frame.fade})`;c.fillRect(0,0,480,288);c.restore();
    }
  }
  function replayUmbrella(snapshot){
    if(snapshot?.room!=='lancaster_gate')return false;
    skip();const copy={...snapshot,flags:[...(snapshot.flags||[])].filter(flag=>flag!=='umbrella_woman_done')};
    latest=snapshot;lastRoom=snapshot.room;
    return add('umbrella_gust',copy,snapshot,{id:`umbrella_gust:replay:${++replaySerial}`});
  }
  return {onCommand,update,draw,skip,closeLens,getState,replayUmbrella};
}

function windSpeed(changed,reversal) {
  return reversal!==null&&reversal!==undefined
    ? (reversal<.48?-Math.pow(1-reversal/.48,2):smooth((reversal-.6)/.4))
    : (changed?1:-1);
}
function drawLeaves(c,time,offset,changed,reversal) {
  const speed=windSpeed(changed,reversal);
  c.save();c.globalAlpha=.45;
  for(let i=0;i<11;i++){
    const phase=i*1.79,x=((i*61+offset)%520+520)%520-20;
    const y=38+(i*29)%220+Math.sin(time*.8+phase)*3*Math.abs(speed);
    c.save();c.translate(x,y);c.rotate(Math.sin(time+phase)*.46*speed);
    c.fillStyle=i%3===0?'#a58f56':'#8a9a5d';c.beginPath();c.ellipse(0,0,2.3,.7,.2,0,Math.PI*2);c.fill();c.restore();
  }
  c.restore();
}
function arc(c,x,y,rx,ry,alpha=1) {
  c.save();c.globalAlpha*=alpha;c.strokeStyle='#dce4c5';c.lineWidth=.55;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.stroke();c.restore();
}
function particle(c,x,y,color,r=.7){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function renderEvent(c,event,state,time) {
  const t=event.elapsed/event.duration,a=event.anchors;
  const prop=(kind,x,y,options={})=>drawStoryProp(c,{kind,x,y,visualOptions:options},state,time);
  if(event.type!=='umbrella_dislodged')drawGardenActingProps(c,sampleGardenActing(event));
  switch(event.type){
    case 'birds_arrive': {
      for(let i=0;i<5;i++){
        const p=smooth(clamp((t-i*.045)/.82)),target={x:a.birds.x+PIGEON_FLOCK[i][0],y:a.birds.y+PIGEON_FLOCK[i][1]};
        const x=lerp(45+i*70,target.x,p)+Math.sin(p*Math.PI*2+i)*12*Math.sin(p*Math.PI);
        const y=lerp(22+(i*23)%45,target.y,p)-Math.sin(p*Math.PI)*24;
        prop('pigeon',x,y,{flying:p<.93,flap:Math.sin(time*14+i),phase:i,flip:i%2===0});
      }
      break;
    }
    case 'crumbs_purchase': break;
    case 'feed_birds': {
      for(let i=0;i<5;i++){const step=Math.sin(t*Math.PI)*2,x=a.birds.x+PIGEON_FLOCK[i][0]+Math.cos(i)*step,y=a.birds.y+PIGEON_FLOCK[i][1]+Math.sin(i)*step;prop('pigeon',x,y,{peck:Math.max(0,Math.sin(time*4+i)),phase:i,flip:i%2===0});}
      if(t>.56){c.save();c.globalAlpha=smooth((t-.56)/.25);prop('ruby',a.ruby.x,a.ruby.y);c.restore();}
      break;
    }
    case 'ruby_reveal': {c.save();c.globalAlpha=smooth(t);prop('ruby',a.ruby.x,a.ruby.y);c.restore();break;}
    case 'pond_dash':
    case 'ruby_snatch': {
      const bird=runnerPose(event.type,t,a.ruby);
      if(!bird.ruby)prop('ruby',a.ruby.x,a.ruby.y);
      drawRunner(c,bird,prop);
      break;
    }
    case 'wind_reversal': break; // Ambient leaves perform the stop and reversal.
    case 'gnomon_unscrew': {
      const origin={x:a.sundial.x,y:a.sundial.y-30};c.save();c.translate(origin.x,origin.y);c.rotate(Math.sin(t*24)*(1-t)*.24+t*.12);prop('gnomon',0,t>.65?Math.sin((t-.65)/.35*Math.PI)*-3:0);c.restore();break;
    }
    case 'paper_approach': {
      const x=lerp(paperAfloat[0],a.paper.x,smooth(t))+(event.west?1:-1)*4*Math.sin(Math.PI*t);
      const y=lerp(paperAfloat[1],a.paper.y,smooth(t));
      c.save();c.translate(x,y);c.scale(20/15,lerp(9,13,t)/11);
      prop('paper_bird',0,0);c.restore();
      arc(c,x,y+1,11,2,.6*(1-t));break;
    }
    case 'paper_unfold': {c.save();c.globalAlpha=Math.min(1,t*5,(1-t)*5);prop('paper_bird',a.player.x,a.player.y-35,{unfold:smooth(t)});c.restore();break;}
    case 'umbrella_gust': {
      const {woman,umbrella}=umbrellaGustActors(event);
      drawStoryProp(c,woman,state,time);
      if(umbrella)drawStoryProp(c,umbrella,state,time);
      break;
    }
    case 'umbrella_dislodged': {
      const shot=sampleCanopyImpact(t,a.player,event.hook,event.ground);
      prop('umbrella',shot.umbrella.x,shot.umbrella.y,{...shot.umbrella,gripAnchor:true,detached:true});
      drawGardenActingProps(c,sampleGardenActing(event));
      break;
    }
    // The pushing pair participates in the caller's common ground/depth pass.
    case 'pram_push': break;
    case 'pram_open': {prop('pram',a.pram.x,a.pram.y,{open:t>.45,broken:false});break;}
    case 'pram_exit':
    case 'pram_board': {
      const board=boardPose(a.player,a.pram,t,event.type==='pram_exit');
      prop('pram',a.pram.x,a.pram.y,{legacyPram:true,open:true,broken:false,board});
      break;
    }
    case 'pram_runaway': {
      const {x,y,rolling,crash:q}=sampleRunaway(t,event.start,event.wreck);
      c.save();c.translate(x,y);
      c.rotate(rolling?Math.sin(t*61)*.014:Math.sin(q*Math.PI*2)*(1-q)*.12);
      prop('pram',0,0,{legacyPram:true,rolling,open:true,rider:rolling,sail:rolling,broken:!rolling});
      c.restore();
      if(!rolling){for(let i=0;i<15;i++){const angle=Math.PI*(.08+i/15*.84);particle(c,x+Math.cos(angle)*q*28,y-Math.sin(angle)*Math.sin(q*Math.PI)*17+q*5,i%2?'#bbb598':'#cccaac',.6*(1-q));}}
      break;
    }
    case 'pram_tumble': {prop('pram',a.pram.x+Math.sin(t*Math.PI)*-17,a.pram.y,{legacyPram:true,open:true,rider:t<.3,broken:false,sail:t<.4});break;}
    case 'umbrella_travel': {prop('umbrella',lerp(-20,a.player.x,smooth(t)),a.player.y-15-Math.sin(t*Math.PI)*8,{open:t<.7,rotation:.25});break;}
    case 'boy_startled': {const p=smooth(t);c.save();c.globalAlpha=1-smooth((t-.75)/.25);prop('boy',a.boy.x-60*p,a.boy.y-15*p,{pose:'startled',action:'startled',startled:true,progress:t,active:true,eventId:event.id});c.restore();for(let i=0;i<9;i++){const q=clamp(t*2);particle(c,a.boy.x+15+Math.cos(i)*q*17,a.boy.y-Math.sin(q*Math.PI)*8+i%3,'#bdcdbb',.45);}arc(c,a.boy.x+5+t*21,a.boy.y-22-t*70,5+t*2,5+t*2,.35*(1-t));break;}
    case 'bubble_cycle': {if(event.phase===1)arc(c,a.boy.x+boyCues.wand[0]+t*6,a.boy.y+boyCues.wand[1]-t*8,3+t*3,3+t*3,.35);else if(event.phase===2)for(let i=0;i<7;i++){const angle=i*Math.PI*2/7;particle(c,a.boy.x+boyCues.snap[0]+Math.cos(angle)*t*5,a.boy.y+boyCues.snap[1]+Math.sin(angle)*t*5,'#d6dfc08c',.35);}break;}
    case 'missile_reveal': {c.save();c.globalAlpha=smooth(t);prop('missile',a.missile.x,a.missile.y+t*.7);c.restore();break;}
    case 'door_reveal': {c.save();c.globalAlpha*=smooth(t*1.6);prop('white_door',a.door.x,a.door.y);c.restore();for(let i=0;i<4;i++)arc(c,a.door.x,a.door.y+4,lerp(2,22+i*6,t),lerp(.5,3+i,t),.25*(1-t));break;}
    case 'wade': {for(let i=0;i<3;i++)arc(c,a.player.x,a.player.y+2,8+t*(17+i*5),1+t*(3+i),.3*(1-t));break;}
    case 'lake_ravens':
    case 'lake_swans':
    case 'lake_log':drawLakePassage(c,event,prop);break;
    case 'door_cross': {
      // HCNT > 1: the bird crosses here; otherwise it already left on the log.
      if(event.roadrunner)drawThresholdBird(c,a.door,t,prop);
      drawGardenDoorWash(c,(t-.73)/.27);break;
    }
    case 'doomsday': {const pulse=Math.sin(t*Math.PI)*Math.min(.12,event.phase*.015);c.fillStyle=`rgba(84,101,97,${pulse})`;c.fillRect(0,0,480,288);break;}
    case 'death': {const p=smooth(t);c.fillStyle=`rgba(230,229,207,${Math.sin(p*Math.PI)*.6})`;c.fillRect(0,0,480,288);c.fillStyle=`rgba(18,29,26,${p*.45})`;c.fillRect(0,0,480,288);break;}
  }
}
