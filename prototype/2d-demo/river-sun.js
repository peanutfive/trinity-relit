import {inWood} from './wood-shadow.js';
import {vertexShadowView,projectedDoorSector} from './islet-shadow.js';

const banks=['sand_bar','islet'];
const reaches=['vertex','bottom_of_stairs','the_river',...banks];
const sky=[
  ['eastern','东'],['southeastern','东南'],['southern','南'],['southwestern','西南'],['western','西'],
];
export const shoreLight='./assets/river-ending-shore-v1.webp';
// The hillside has a clear view of the sky even while the dial is empty.
const daylight=s=>inWood(s) || s?.room==='the_river' || s?.room==='summit' || (reaches.includes(s?.room)&&projectedDoorSector('islet',s)!==undefined);
export function solarPosition(s){
  if(!daylight(s))return;
  const {sector}=vertexShadowView(s);
  const side=sector<3?0:sector<5?1:sector<8?2:sector<10?3:4;
  return s.flipped?4-side:side;
}
export function solarView(s,text){
  if(!/^(?:examine (?:the )?sun|look at (?:the )?sun|x sun|(?:看|查看|观察)太阳)$/.test(text))return;
  const cardinal=sky[solarPosition(s)];
  if(!cardinal)return;
  return {type:'simple',verb:'river_sun',reply:'The sun broods silently in the '+cardinal[0]+' sky.\n\n太阳静静地悬在'+cardinal[1]+'边的天空。'};
}

// Read the plate at the beginning of an observation. A WAIT aboard or at
// the landing may be shortened by a disturbance before the light changes.
export function untilDusk(s){
  if(!daylight(s))return Infinity;
  const {sector,phase,leverUp}=vertexShadowView(s);
  return leverUp?169-sector*13-phase:Infinity;
}
const first='twin_suns_seen';
const dusk=[
  ['Shadows lengthen in the gathering dusk. You pause to watch as the sun touches the western horizon, painting the clouds with a fiery glow that spreads across the sky.',
    '暮色渐浓，影子越拉越长。你停下脚步，看太阳触到西边的地平线。火红的霞光染透云层，向整片天空铺开。'],
  ['Wait a minute.','等等。'],
  ['The sky is getting BRIGHTER. You rub your eyes and blink as the mountains and treetops magically emerge from darkness, suffused in a golden light swelling somewhere behind you...',
    '天却越来越亮了。你揉揉眼睛，眨了眨眼。山峦和树梢像变戏法似的从黑暗里浮现，沐浴在身后某处涌来的金光中……'],
  ['Another sun is rising! You turn east and west, gaping with astonishment as the twin orbs rise and set in perfect synchronization.',
    '又一轮太阳升起来了！你一会儿转向东，一会儿又望向西，惊得张口结舌。两轮太阳一升一落，分毫不差。'],
  ['For a moment, both are bisected by the horizon, casting double shadows that cross the ground in fantastic patterns. Then the western sun sinks from view, and the eastern sun rises to command the morning.',
    '有那么一瞬，地平线恰好把两个日轮都切成两半。成双的影子交错，在地上织出奇异的图案。接着西边的太阳沉了下去，东边的太阳升起，迎来清晨。'],
  ['You pause to watch as the sun touches the western horizon and sinks from view, while its mirror image rises in the east.',
    '你停下脚步，看太阳触到西边的地平线，渐渐沉下去。它的镜像正在东方升起。'],
];
// The arbor exchanges east and west, including sunrise, but the shadow
// continues to leave the island towards the south in both orientations.
const reversed=dusk.map(([en,cn])=>[
  en.replace('western horizon','eastern horizon').replace('in the east.','in the west.')
    .replace('western sun sinks','eastern sun sinks').replace('eastern sun rises','western sun rises'),
  cn.replace('西边的地平线','东边的地平线').replace('在东方升起','在西方升起')
    .replace('西边的太阳沉','东边的太阳沉').replace('东边的太阳升','西边的太阳升'),
]);
export function reportTwinSuns(s,e,before,moves){
  if(!daylight(s)||!before.leverUp||before.sector*13+before.phase+moves<169)return;
  const repeat=s.hasFlag(first);
  s.setFlag(first);
  const cycle=s.flipped?reversed:dusk;
  for(const pair of repeat?cycle.slice(-1):cycle.slice(0,-1))e.print(pair.join('\n\n'));
}
export function sunPage(s,page){
  if(!daylight(s)||!page)return -1;
  return (s.flipped?reversed:dusk).findIndex(pair=>pair.includes(page.trim()));
}

// The left and right banks are drawn at different depths. Keep the path
// of reflected light in the water and the interaction on the near sand.
const viewpoints={
  islet:[[441,181,376,167],[373,242,311,190],[240,254,236,201],[113,238,169,190],[53,151,140,157]],
  sand_bar:[[419,105,250,182],[389,219,266,201],[318,261,238,216],[97,245,197,209],[75,83,176,133]],
};
export function reflectedSun(s){
  if(!banks.includes(s?.room))return;
  const side=solarPosition(s);
  if(side===undefined)return;
  const [sx,sy,x,y]=viewpoints[s.room][side];
  return {id:s.room+':sun',kind:'river_sun',label:'水上日光',baked:true,
    radius:16,x,y,faceAt:[sx,sy],focusPoint:[sx,sy],side,
    pointerShape:{kind:'ellipse',priority:1,x:sx,y:sy,rx:18,ry:22,touchPadding:2},
    physicalHint:'循光望去',actions:[{label:'循光望去',command:'examine sun'}]};
}
