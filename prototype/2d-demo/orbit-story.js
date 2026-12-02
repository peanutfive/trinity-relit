// Current play enters open space. Saves already following the older satellite
// route retain its own travel rules, inventory and return door.
import {ROOMS as legacy} from '../js/data/orbit.js';

const rules = 'orbit_arrival_rules';
const modern = 'orbit_free_arrival';
const frozen = 'orbit_film_frozen';
const elapsed = 'orbit_drift_age';
const legacyPath = 'orbit_legacy_route';
export const ORBIT_ENDING = 'orbit_terminal_river';
const flag = (s,key) => s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;
const bil = (en,cn) => en+'\n\n'+cn;
const doorNames = ['white door','door','白门','门'];
const filmNames = ['soap bubble','bubble','film','soapy film','泡膜','肥皂泡'];
const scenery = bil("You're five hundred miles above a sea of ice, hurtling in profound silence over the Arctic atmosphere. Layers of crimson and violet describe the curve of the horizon, blending imperceptibly into a black sky crowded with stars.",
  '你在冰海上方五百英里处飞驰，脚下是寂静的北极大气层。绯红与紫罗兰色层层勾出地平线的弧度，渐渐融入缀满繁星的黑色天幕。');
const earth = bil('The ground below is dark with shadow.','下方的大地笼罩在暗影中。');
const stars = bil('The stars are remarkably bright and numerous.','群星异常明亮，密密麻麻。');
const moon = bil('The moon is a delicate crescent, hovering just above the horizon.','一弯纤细的新月悬在地平线上方。');
const tooFar = bil("You can't see the door anymore. It's too far away.",'那扇门已经太远了，你再也看不见它了。');
export const orbitEndingIntro = bil('You lose consciousness just as your internal organs begin to rupture.','就在内脏开始破裂时，你失去了意识。');

export function orbitView(s) {
  const active = s.room === 'orbit_space' && flag(s,modern);
  const age = s.counters?.[elapsed] || 0;
  const hasFilm = active && flag(s,frozen);
  return {modern:active, protected:hasFilm, frozen:hasFilm, age,
    doorVisible:active && age===0, satelliteVisible:active && age>=2};
}

export function restoreOrbit(s, saved, observed=[], recentInputs=[]) {
  if (s.hasFlag(rules)) return;
  if (saved) {
    const location=s.itemAt('soap_bubble');
    const knownCottageBubble=observed.includes('ug:item:soap_bubble') || recentInputs.some(input=>/^(drop (?:the )?(?:soap )?bubble|放下肥皂泡)$/i.test(input));
    const moved=location && location!=='destroyed' && (location!=='cottage' || knownCottageBubble);
    if (s.chapter==='orbit' || moved) s.setFlag(legacyPath);
    // The old item registry placed a bubble in every new save. An untouched
    // default cannot establish that anyone saw or handled a portable bubble.
    if (location==='cottage' && !knownCottageBubble) delete s.itemLoc.soap_bubble;
  }
  s.setFlag(rules);
}

export function waterfallOrbitExit(s) {
  const held = ['inventory','pocket','worn'].includes(s.itemLoc?.soap_bubble);
  const historical = flag(s,legacyPath) && held && !flag(s,'giant_bubble_wrapped');
  const wrapped = flag(s,'giant_bubble_wrapped');
  return {to:historical?'orbit_satellite':'orbit_space',
    text:historical || wrapped ? bil('You squeeze the soapy film through the white door.','你裹着皂膜挤过白门。')
      : bil('You slowly edge yourself through the white door.','你慢慢侧身挪过白门。'),
    act(state){
      state.chapter='orbit';
      state.setFlag('chapter_orbit_entered');
      state.setFlag('wabe_to_orbit_used');
      if(historical)return;
      state.setFlag(modern);
      if(wrapped)state.setFlag(frozen);
      state.setCnt(elapsed,0);
    }};
}

function arrival(s,eng) {
  if (!orbitView(s).modern) return;
  if (s.hasFlag(frozen))eng.print(bil('The soapy film around you freezes instantly, but remains intact.','包着你的皂膜瞬间冻住，却仍然完好。'));
  eng.print(bil('The white door drops away behind you.','白门在你身后远去了。'));
  if (!s.hasFlag(frozen))eng.print(bil('The total lack of air pressure is making you uncomfortable.','周围毫无气压，你感到很不舒服。'));
}

export function advanceOrbit(s,eng) {
  const view=orbitView(s);
  if (!view.modern || s.dead) return;
  const age=view.age+1;
  s.setCnt(elapsed,age);
  if(age===1){
    eng.print(bil('You watch helplessly as the white door dwindles to a distant speck, vanishing at last between the horns of the rising moon.','你只能看着白门缩成一个远去的小点，最后消失在初升的新月两角之间。'));
    if(!view.frozen)eng.print(bil('Hmm. It seems that your blood is beginning to boil.','嗯。你的血液似乎开始沸腾了。'));
  } else if(age===2){
    eng.print(bil('Far ahead, a satellite drifts into view.','在很远的前方，一颗卫星缓缓进入你的视野。'));
    if(!view.frozen){
      s.dead=true;
      s.setFlag(ORBIT_ENDING);
      eng.print(orbitEndingIntro);
    }
  } else if(age===3)eng.print(bil('The satellite drifts closer.','卫星渐渐飘近了。'));
  else if(age===4)eng.print(bil('The satellite begins to drift away.','卫星开始飘远。'));
  else if(age===5)eng.print(bil('The satellite drifts farther back in the direction you just came from.','卫星越飘越远，退向你来时的方向。'));
}

export function freeOrbitAction(s,cmd) {
  const v=orbitView(s);
  if (s.room==='cottage' && filmNames.includes(cmd.noun) && cmd.verb==='examine'
    && !s.has('soap_bubble') && !s.inRoom('soap_bubble') && !flag(s,'giant_bubble_wrapped'))
    return bil("You can't see any at the moment.",'此刻你看不到泡膜。');
  if(!v.modern)return null;
  if(cmd.type==='direction'){
    if(cmd.dir==='in')return bil('[Which way do you want to go in?]','[你想往哪个方向进去？]');
    if(cmd.dir==='out')return bil('[Which way do you want to go out?]','[你想往哪个方向出去？]');
    return bil('You have no means of propulsion.','你没有能推动自己前进的手段。');
  }
  if(doorNames.includes(cmd.noun) && !v.doorVisible)return tooFar;
  if(filmNames.includes(cmd.noun) && !v.frozen)return bil("You can't see any at the moment.",'此刻你看不到泡膜。');
  if(['satellite','卫星'].includes(cmd.noun) && !v.satelliteVisible)return bil("You can't see any satellite here.",'这里看不到卫星。');
  return null;
}

const observe=(id,noun,text)=>({id,when:s=>orbitView(s).modern,match:{verb:['examine'],noun},text});
export const ROOMS = {...legacy, orbit_space:{...legacy.orbit_space,
  desc:s=>orbitView(s).modern?scenery:legacy.orbit_space.desc(s),
  exits:s=>orbitView(s).modern?{}:legacy.orbit_space.exits(s),
  onEnter:arrival,
  events:[
    observe('orbit_examine_earth',['earth','ground','ground below','地球','大地'],earth),
    observe('orbit_examine_stars',['stars','星星','星空'],stars),
    observe('orbit_examine_moon',['moon','crescent','月亮','新月'],moon),
    observe('orbit_examine_drifting_satellite',['satellite','卫星'],s=>{
      const {age}=orbitView(s);
      const motion=age===2?'closer to you':age<5?'past you':'away from you';
      const cn=age===2?'向你飘近':age<5?'从你身旁飘过':'从你身边飘远';
      return bil('The satellite drifting '+motion+' is about twenty feet long, and shaped like a beer can.',
        '那颗'+cn+'的卫星大约有二十英尺长，形状像啤酒罐。');
    }),
    observe('orbit_examine_film',filmNames,bil('The soapy film strains against the surrounding vacuum.','皂膜被周围的真空绷得紧紧的。')),
    observe('orbit_examine_retreating_door',doorNames,bil("Little can be seen from where you're floating.",'从你漂浮的位置看不清什么。')),
    {id:'orbit_try_retreating_door',when:s=>orbitView(s).modern,match:{verb:['enter'],noun:doorNames},
      text:bil("You couldn't do that from where you're standing.",'从你所在的位置够不到它。')},
  ],
}};
