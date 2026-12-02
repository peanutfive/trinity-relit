// The modern scene stays in Earth Orbit. An item attached outside the bubble
// has its own saved location, distinct from a loose item floating beside you.
import {metalDescription} from './crater-metal.js';

export const HULL = 'orbit_hull';
export const ORBIT_GLARE = 'orbit_terminal_glare';
const attachedFlag = 'orbit_film_attached';
const puncturedFlag = 'orbit_film_punctured';
const firstAirlessBeat = 'orbit_rupture_beat';
const pressure = 'The total lack of air pressure is making you uncomfortable.\n\n周围毫无气压，你感到很不舒服。';
const warning = 'Hmm. It seems that your blood is beginning to boil.\n\n嗯。你的血液似乎开始沸腾了。';
export const orbitPressureEnding = 'You lose consciousness just as your internal organs begin to rupture.\n\n就在内脏开始破裂时，你失去了意识。';
export const orbitGlareEnding = 'The satellite erupts in a savage glare that lights up the ground below.\n\n卫星迸出一道刺眼的强光，照亮了下方的大地。';
const doors = ['door','white door','门','白门'];
const film = ['bubble','soap bubble','soapy film','film','泡膜','肥皂泡'];
const metal = ['lump','metal','lump of metal','金属块','金属','磁铁'];
const has = (s,key) => s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;

export function orbitReturnView(s) {
  const active = s.room==='orbit_space' && has(s,'orbit_free_arrival');
  const age = s.counters?.orbit_drift_age || 0;
  const attached = active && has(s,attachedFlag);
  return {attached,doorAhead:attached && age>=5 && age<=7,canReturn:attached && (age===6 || age===7),
    spentFilm:active && has(s,puncturedFlag)};
}

export function parseOrbitReturn(s,text) {
  if(s.room!=='orbit_space' || !has(s,'orbit_free_arrival'))return null;
  if(/^(?:pop|break) (?:the )?(?:soap |soapy )?(?:bubble|film)(?: with (?:the )?spade)?$/.test(text) ||
    /^(?:用铲子)?(?:戳破|刺破)(?:泡膜|肥皂泡)$/.test(text))
    return {type:'simple',verb:'orbit_pop_film',noun:'bubble',tool:/with (?:the )?spade$|^用铲子/.test(text)?'spade':null};
  return null;
}

export function freeOrbitReturn(s,cmd) {
  if(s.room!=='orbit_space' || !has(s,'orbit_free_arrival') || cmd.verb!=='orbit_pop_film')return null;
  if(!s.hasFlag('orbit_film_frozen'))return "You can't see any at the moment.\n\n此刻你看不到泡膜。";
  if(cmd.tool && !s.carrying(cmd.tool))return "You're not holding that.\n\n你手里没有那样东西。";
  return null;
}

export async function handleOrbitReturn(s,engine,cmd) {
  if(s.room!=='orbit_space' || !s.hasFlag('orbit_free_arrival'))return false;
  const view=orbitReturnView(s);
  if(cmd.verb==='orbit_pop_film'){
    if(!cmd.tool){engine.print('The soapy film remains intact.\n\n皂膜仍然完好。');return true;}
    // Make the destination available before spending the one return opportunity.
    if(view.canReturn && !(await engine.activateChapter('wabe')))return false;
    engine.print('The sharp point of the spade strains against the shimmering wall of soap...\n\n铲尖抵住泛着虹彩的皂膜，绷得它越来越紧……');
    engine.print('BANG! The film disappears in an explosion of colorful ice crystals.\n\n砰！泡膜迸裂，化成纷飞的彩色冰晶。');
    s.clearFlag('orbit_film_frozen');
    s.clearFlag('giant_bubble_wrapped');
    s.clearFlag(attachedFlag);
    s.setFlag(puncturedFlag);
    s.setCnt(firstAirlessBeat,s.cnt('orbit_drift_age')+1);
    if(view.canReturn){
      engine.print("You're blown violently away from the satellite, straight towards the white door.\n\n一股猛力把你从卫星旁推开，径直送向白门。");
      // The adapter completes the projected-door return when entering Waterfall.
      s.chapter='wabe';
      engine.moveTo('waterfall');
    }else if(view.attached)engine.print("You're blown violently away from the satellite.\n\n你被猛地从卫星旁推开。");
    return true;
  }
  if(cmd.verb==='drop' && s.hasFlag('orbit_film_frozen')){
    if(metal.includes(cmd.noun) && s.carrying('lump')){
      engine.print('The lump of metal bounces around inside the soapy film until you catch it.\n\n金属块在泡膜里来回弹跳，直到你把它接住。');
      return true;
    }
    if(['spade','shovel','铲子','铲'].includes(cmd.noun) && s.carrying('spade')){
      engine.print('The spade bounces around inside the soapy film until you catch it.\n\n铲子在泡膜里来回弹跳，直到你把它接住。');
      return true;
    }
  }
  if(!view.attached)return false;
  if(cmd.verb==='enter' && doors.includes(cmd.noun) && view.doorAhead)
    engine.print('You struggle to push yourself away from the satellite, but the soapy film holds you fast.\n\n你试着把自己从卫星上推开，皂膜却把你牢牢黏住。');
  else if(cmd.verb==='examine' && film.includes(cmd.noun))
    engine.print('The soapy film is anchored to the satellite with the lump of metal.\n\n金属块把皂膜牢牢固定在卫星上。');
  else if(cmd.verb==='examine' && ['satellite','卫星'].includes(cmd.noun))
    engine.print("The satellite you're riding is about twenty feet long, and shaped like a beer can. The soapy film around you is anchored to the satellite's hull by the lump of metal.\n\n你贴着的卫星大约有二十英尺长，形状像个啤酒罐。金属块把包着你的皂膜牢牢吸在外壳上。");
  else if(cmd.verb==='examine' && metal.includes(cmd.noun))
    engine.print(metalDescription(s));
  else if(cmd.verb==='take' && metal.includes(cmd.noun))
    engine.print('You strain against the lump of metal, but to no avail.\n\n你使劲掰那块金属，却怎么也掰不动。');
  else return false;
  return true;
}

// The caller prints the ordinary approach at beat 3 before the magnet tugs.
// At the contact beat and afterwards an attached traveller sees a different path.
export function advanceOrbitReturn(s,engine,age) {
  const view=orbitReturnView(s);
  if(age===4 && s.hasFlag('orbit_film_frozen') && s.carrying('lump')){
    s.moveItem('lump',HULL);
    s.setFlag(attachedFlag);
    engine.print('The lump of metal twists in your arms as the satellite glides past. You find yourself being yanked out of your old trajectory, into what is obviously a collision course.\n\n卫星从旁边滑过时，金属块在你怀中扭动起来。你被猛地拉离原来的轨迹，眼看就要撞上去。');
    engine.print('PLOOP! The soapy film bounces against the satellite. The lump of metal leaps from your grasp and fastens itself to the metal hull, anchoring the film securely.\n\n噗！皂膜碰到卫星，弹了一下。金属块脱手吸住外壳，把皂膜牢牢固定在上面。');
  }else if(view.attached && age===5)engine.print('The satellite drifts back in the direction you just came from. The white door reappears far ahead of you.\n\n卫星向你来时的方向漂去。前方远处重新出现了白门。');
  else if(view.attached && age===6)engine.print('The satellite is heading straight for the white door.\n\n卫星正朝白门直直漂去。');
  else if(view.attached && age===7)engine.print('The white door is very close now.\n\n现在白门已经近在眼前了。');
  else return false;
  return true;
}

export function approachingMagnet(s,engine) {
  if(s.hasFlag('orbit_film_frozen') && s.carrying('lump'))
    engine.print("You feel the lump of metal tug in your arms. It's pulling you towards the satellite!\n\n你觉得怀里的金属块一拽。它正把你拉向卫星！");
}

export function advanceOrbitHazards(s,engine,age) {
  // An older free-orbit save may already be past the encounter. Its next
  // costly action still reaches the conclusion; merely loading it costs none.
  if(age>=8){
    s.dead=true;
    s.setFlag('orbit_terminal_river');
    s.setFlag(ORBIT_GLARE);
    engine.print(orbitGlareEnding);
    return;
  }
  if(s.hasFlag('orbit_film_frozen'))return;
  const exposure=age-(s.hasFlag(puncturedFlag)?s.cnt(firstAirlessBeat):0);
  if(exposure===0)engine.print(pressure);
  else if(exposure===1)engine.print(warning);
  else if(exposure>=2){
    s.dead=true;
    s.setFlag('orbit_terminal_river');
    engine.print(orbitPressureEnding);
  }
}
