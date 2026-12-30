import {woodShadeSpot} from './wood-shadow.js';
import {MESA_DOOR_FOOT,MESA_DOOR_SHAPE} from './chasm-mesa-layout.js';
import {chasmBridgeView,legacyChasmCrossing,mesaDoorView} from './chasm-bridge.js';
import {ITEMS} from './exploration-items.js';
import {garlicView} from './cottage-cauldron.js';
import {pileClove,refuseHotspot} from './cottage-cauldron-layout.js';
import {tundraDoorView} from './tundra-story.js';
import {cottageHotspots} from './cottage-door-layout.js';
import {ferryView} from './ferry-state.js';
import {COMPLETION_POINTS as P, COMPLETION_LOOSE_ANCHORS} from './wabe-completion-points.js';

export const COMPLETION_WABE_ROOMS = Object.freeze([
  'chasms_brink', 'wabe_mesa', 'promontory', 'herb_garden', 'the_river',
]);
const supported = new Set(COMPLETION_WABE_ROOMS);
const action = (label, command) => ({label, command});
const ellipse = (x, y, rx, ry, priority = 1) => ({kind: 'ellipse', x, y, rx, ry, priority});
const drawPoint = p => Array.isArray(p.drawAt) ? {x:p.drawAt[0],y:p.drawAt[1]} : p.drawAt || p;
const prop = (id, point, label, kind, actions, extra = {}) => ({
  id, ...point, label, kind, radius: 38, actions, ...extra,
});

// The visible dish and the boy have different foot-level interaction points.
export function getCompletionHotspots(state) {
  if (!supported.has(state.room)) return [];
  const objects = cottageHotspots(state);
  if (state.room === 'chasms_brink') {
    const shade=woodShadeSpot(state);
    if(shade)objects.push(shade);
    const {phase}=chasmBridgeView(state);
    const oldGate=legacyChasmCrossing(state) && state.sundialSymbol===4;
    // Once it spans the gap, the trunk is the walkway. Only the splintered
    // root at its side remains a pointer target for inspection.
    const rootShape={kind:'polygon',points:[[208,126],[209,122],[215,120],[214,127],[210,130]]};
    const oakShape=phase==='bridged' ? rootShape
      : phase==='fallen' ? ellipse(266,149,32,10) : ellipse(213,94,13,34);
    objects.push(
      prop('chasms_brink:oak', P.oak, '橡树', 'completion_oak',
        [action('观察橡树', 'examine oak'),...(phase==='standing'?[action('挥斧','cut oak with axe')]:[])],
        {baked:true,eventId:'examine_oak',radius:27,pointerShape:oakShape}),
      prop('chasms_brink:toadstool', P.chasmMushroom, '岩台上的毒菌', oldGate?'pacific_gate':'completion_toadstool',
        [action('观察毒菌', 'examine toadstool'),...(oldGate?[action('进入','in')]:[])],
        {baked:true,eventId:'examine_toadstool_cb',pointerOnly:!oldGate,
          pointerShape:ellipse(276,29,12,8,3)}),
      prop('chasms_brink:chasm', P.chasmMushroom, '深渊', 'completion_chasm',
        [action('观察深渊', 'examine chasm')],
        {baked:true,eventId:'examine_chasm',pointerOnly:oldGate,pointerShape:ellipse(283,102,22,17)}),
    );
  }
  if(state.room==='wabe_mesa'){
    const door=mesaDoorView(state);
    const [x,y]=MESA_DOOR_FOOT;
    const point={x,y};
    objects.push(prop('wabe_mesa:mushroom',point,'巨菌','completion_toadstool',
      [action('观察巨菌','examine toadstool')],{baked:true,pointerOnly:!door.gone,pointerShape:ellipse(214,58,39,17)}));
    if(!door.gone)objects.push(prop('wabe_mesa:door',point,'白门','mesa_door',
      [door.open?action('穿过白门','in'):action('观察白门','examine white door')],
      {baked:true,radius:24,pointerShape:{...MESA_DOOR_SHAPE,priority:3}}));
  }
  if (state.room === 'promontory') {
    const boyAt = drawPoint(P.boy), dishAt = drawPoint(P.dish), headphonesAt = drawPoint(P.headphones);
    objects.push(
      prop('promontory:boy', P.boy, '戴耳机的巨型男孩', 'completion_boy',
        [action('观察男孩', 'examine boy')],
        {baked:false,eventId:'examine_boy_prom',depthY:boyAt.y,radius:45,
          visualOptions:{drawAt:boyAt},
          pointerShape:{kind:'polygon',points:[
            [boyAt.x-31,boyAt.y-129],[boyAt.x+5,boyAt.y-129],
            [boyAt.x+11,boyAt.y-97],[boyAt.x+26,boyAt.y-76],
            [boyAt.x+50,boyAt.y-34],[boyAt.x+67,boyAt.y-11],
            [boyAt.x+53,boyAt.y],[boyAt.x-32,boyAt.y-3],
            [boyAt.x-68,boyAt.y-14],[boyAt.x-64,boyAt.y-56],
          ],priority:1}}),
      prop('promontory:dish', P.dish, '肥皂水碟', 'completion_dish',
        [action('观察碟子', 'examine dish'),action('翻过碟沿','enter dish')],
        {baked:false,eventId:'examine_dish_prom',depthY:dishAt.y,
          visualOptions:{drawAt:dishAt},pointerShape:ellipse(dishAt.x,dishAt.y-7,24,10,3)}),
      prop('promontory:headphones', P.headphones, '耳机', 'completion_headphones',
        [action('观察耳机', 'examine headphones')],
        {baked:true,eventId:'examine_headphones_prom',pointerOnly:true,
          pointerShape:ellipse(headphonesAt.x,headphonesAt.y,8,12,4)}),
    );
  }
  if (state.room === 'herb_garden') objects.push(
    refuseHotspot(garlicView(state).onPile),
    prop('herb_garden:herbs', P.herbs, '药草', 'completion_herbs',
      [action('观察药草', 'examine herbs'),action('采药草','take herbs')],
      {baked:true,eventId:'examine_herbs',pointerShape:{kind:'polygons',priority:1,polygons:[
        [[145,67],[171,64],[185,69],[195,63],[225,65],[231,78],[224,101],[140,100]],
        [[248,68],[275,68],[293,77],[318,75],[328,85],[323,110],[241,107]],
        [[137,112],[161,108],[180,116],[198,110],[216,119],[211,139],[128,137]],
        [[241,119],[276,120],[302,125],[319,129],[315,147],[232,142]],
        [[125,143],[149,140],[166,144],[178,137],[199,144],[209,153],[202,175],[114,171]],
        [[231,153],[249,151],[268,159],[263,178],[218,175]],
        [[289,156],[309,155],[336,162],[341,183],[279,182]],
      ]}}),
    prop('herb_garden:mushroom', P.mushroom, '毒菌', tundraDoorView(state).open?'tundra_gate':'completion_mushroom',
      [action('观察',tundraDoorView(state).gone?'look':'examine white door'),...(tundraDoorView(state).open?[action('进入','enter white door')]:[])],
      {depthY:drawPoint(P.mushroom).y,visualOptions:{drawAt:drawPoint(P.mushroom),...tundraDoorView(state)},pointerShape:ellipse(365,120,29,38)}),
  );
  if (state.room === 'the_river') objects.push(prop(
    'the_river:water', P.river, '河流', 'completion_river',
    [action('观察河流', 'examine river'), ...(!ferryView(state).visible ? [action('等候','wait')] : [])],
    {baked:true,eventId:'examine_river',radius:45,pointerOnly:ferryView(state).visible,pointerShape:ellipse(385,172,45,21)},
  ));

  const [baseX, baseY] = COMPLETION_LOOSE_ANCHORS[state.room];
  state.roomItems().filter(id => ITEMS[id]).forEach((id, index) => {
    const item = ITEMS[id], noun = item.aliases?.[0] || id;
    const thyme = state.room === 'herb_garden' && id === 'thyme';
    const point = thyme ? P.thyme : {
      x:baseX+(index%3-1)*11,y:baseY+Math.floor(index/3)*8,
    };
    const actions = [action('查看', `examine ${noun}`)];
    if (thyme || !item.fixed) actions.push(action('拿取', `take ${noun}`));
    objects.push(prop(`completion:item:${id}`,point,item.cn,
      thyme ? 'completion_thyme' : id,actions,{
        itemId:id,baked:thyme,
        ...(thyme ? {eventId:'examine_thyme'} : {}),
        pointerShape:thyme ? ellipse(300,166,26,12,2) : ellipse(point.x,point.y-5,7,7,2),
        ...(id==='garlic' && garlicView(state).onPile ? {...pileClove,visualOptions:{drawAt:pileClove.drawAt,onPile:true}} : {}),
      }));
  });
  return objects;
}

export function getCompletionInventoryActions(id, state) {
  if (!supported.has(state.room) || !state.has(id) || !ITEMS[id]) return [];
  const item = ITEMS[id], noun = item.aliases?.[0] || id;
  const actions = [action('查看', `examine ${noun}`)];
  if (!item.fixed) actions.push(action('放下', `drop ${noun}`));
  return actions;
}
