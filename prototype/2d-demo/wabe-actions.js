import {moorShadowSpot} from './sandbar-shadow.js';
import {woodShadeSpot} from './wood-shadow.js';
import {summitContacts} from './summit-view.js';
import {bogLogView} from './bog-log-story.js';
import { vertexShadowView, vertexGnomonView, moorDoorHidden, moorDoorOpen } from './islet-shadow.js';
import {ARBOR_WABE_ROOMS,getArborHotspots,getArborInventoryActions} from './arbor-actions.js';
import {COMPLETION_WABE_ROOMS,getCompletionHotspots,getCompletionInventoryActions} from './wabe-completion-actions.js';
import {UG_WABE_ROOMS,getUndergroundHotspots,getUndergroundInventoryActions} from './underground-actions.js';
import { ITEMS } from '../js/data/items.js';
import {JAPAN_POINTS as P} from './japan-route-layout.js';
import {CLIFF_ROOMS,getCliffHotspots} from './cliff-actions.js';

// Wabe slices: these are affordances for the current runtime, not new rules
// or a claim that the existing chapter's topology/text has been independently verified.
export const WABE_SLICE_ROOMS = Object.freeze([
  'meadow', 'summit', 'south_bog', 'north_bog',
  'bottom_of_stairs', 'vertex', 'forest_clearing', 'trellises',
  'the_bend', 'moor',
  ...CLIFF_ROOMS,...UG_WABE_ROOMS,...ARBOR_WABE_ROOMS.filter(id=>id!=='trellises'),...COMPLETION_WABE_ROOMS,
]);
const supported = new Set(WABE_SLICE_ROOMS);
const action = (label, command) => ({ label, command });
function object(id, x, y, label, kind, eventId, actions, itemId) {
  return { id, x, y, label, kind, eventId, itemId, radius: 37, actions };
}

function looseItemPosition(id, room, index) {
  if (id === 'splinter' && room === 'south_bog') return [294, 165];
  const cliffAnchors={under_cliff:[241,192],ice_cavern:[235,205],craters_edge:[225,223],crater:[220,220]};
  if(cliffAnchors[room]){const [x,y]=cliffAnchors[room];return [x+(index%3-1)*11,y+Math.floor(index/3)*8];}
  return [165 + (index % 5) * 37, 216 + Math.floor(index / 5) * 14];
}

export function getWabeHotspots(state) {
  const room = state.room;
  if(COMPLETION_WABE_ROOMS.includes(room))return getCompletionHotspots(state);
  if(ARBOR_WABE_ROOMS.includes(room))return getArborHotspots(state);
  if(UG_WABE_ROOMS.includes(room))return getUndergroundHotspots(state);
  if (!supported.has(room)) return [];
  const objects = [];
  objects.push(...getCliffHotspots(state));
  const shade=moorShadowSpot(state)??woodShadeSpot(state);
  if(shade)objects.push(shade);
  if (room === 'meadow') objects.push(object(
    'meadow:sundial', 245, 148, '日晷', 'sundial', 'examine_sundial_meadow',
    [action('查看日晷', 'examine sundial')],
  ));
  if (room === 'summit') objects.push(...summitContacts(state));
  if (room === 'south_bog') {
    const intact=bogLogView(state).intact;
    const prop=intact
      ? object('south_bog:log',315,151,'朽木','log','examine_log',
        [action('观察朽木','examine log'),action('试着搬动','move log')])
      : object('south_bog:heap',322,151,'腐木堆','bog_heap','examine_bog_heap',
        [action('观察腐木堆','examine heap')]);
    objects.push({...prop,focusPoint:[316,intact?115:118],radius:intact?37:15,baked:true,pointerShape:{kind:'ellipse',x:313,y:134,rx:29,ry:11,priority:1}});
  }
  if (room === 'bottom_of_stairs') objects.push(object(
    'bottom_of_stairs:stairs', 245, 112, '崖壁石阶', 'stairs', undefined,
    [action('查看此处', 'look'), action('登上石阶', 'u')],
  ));
  if(room==='moor' && state.hasFlag('moor_door_spent')){
    objects.push({...object('moor:toadstools',P.gate.x,P.gate.y,'毒菌','mushroom_gate',undefined,
      [action('观察毒菌','examine toadstool')]),visualOptions:{gone:true}});
  }else if (room === 'moor' && !moorDoorHidden(state)) {
    objects.push(object('moor:mushroom-gate', P.gate.x, P.gate.y, '蘑菇门', 'mushroom_gate', undefined,
      [action('观察此处', 'look'), action('穿过蘑菇门', 'in')]));
    Object.assign(objects.at(-1), {visualOptions: {open: moorDoorOpen(state)}, pointerShape: {
      kind: 'ellipse', x: P.gate.x, y: P.gate.y-29, rx: 28, ry: 32, priority: 1,
    }});
  }
  if (room === 'vertex') {
    const {leverUp}=vertexShadowView(state);
    const mount=vertexGnomonView(state);
    if(mount.controls) objects.push(
      {...object('vertex:lever',162,166,'拉杆','sundial_lever','vertex_examine_lever',
        [leverUp?action('压下拉杆','push lever'):action('抬起拉杆','pull lever'),action('查看拉杆','examine lever')]),
        faceAt:[180,135],physicalHint:leverUp?'压下拉杆':'抬起拉杆',pointerShape:{kind:'ellipse',x:180,y:135,rx:12,ry:18,priority:3},visualOptions:{leverUp}}
    );
    objects.push(

      object('vertex:sundial', 245, 140, '日晷', 'sundial', 'examine_sundial_vertex',
        [action('查看日晷', 'examine sundial')], 'sundial'),
      object('vertex:ring', 285, 175, '符号环', 'ring', 'examine_ring',
        [action('查看符号环', 'examine ring'), action('转动符号环', 'turn ring')], 'ring'),
      object('vertex:stairs', 200, 232, '下行石阶', 'stairs', undefined,
        [action('走下石阶', 'd')]),
    );
    if (mount.installed || mount.legacy) {
      const actions=[action('查看影尖','examine shadow')];
      if(mount.installed) actions.push(action('拧下指针','unscrew gnomon'));
      objects.push(object('vertex:fixed-gnomon',218,173,'日晷指针','gnomon','vertex_read_shadow',actions,mount.installed?'gnomon':undefined));
    }
    if (!mount.installed) {
      const actions=[action('查看螺纹孔','examine hole')];
      if(state.carrying('gnomon')) actions.push(action('装入指针','put gnomon in hole'));
      objects.push({...object('vertex:hole',218,173,'螺纹孔','vertex_hole','vertex_examine_hole',actions),
        pointerShape:{kind:'ellipse',x:245,y:132,rx:7,ry:5,priority:5}});
    }
    if(mount.onDial) {
      objects.push({...object('vertex:dial-gnomon',265,176,'日晷指针','gnomon','vertex_read_gnomon',
        [action('查看指针','examine gnomon'),action('拿起指针','take gnomon')],'gnomon'),
        pointerShape:{kind:'ellipse',x:260,y:140,rx:8,ry:5,priority:4}});
    }
  }

  // Include dropped items in any room of the slice. Fixed sundial/ring props are
  // already represented above and must not appear twice as generic loose objects.
  const represented = new Set(objects.map(object => object.itemId).filter(Boolean));
  const looseItems = state.roomItems().filter(id => ITEMS[id] && !represented.has(id));
  looseItems.forEach((id, index) => {
    const item = ITEMS[id];
    const noun = item.aliases?.[0] || id;
    const actions = [action('查看', `examine ${noun}`)];
    if (!item.fixed) actions.push(action(id === 'splinter' ? '拾起木片' : '拿取', `take ${noun}`));
    const [x, y] = looseItemPosition(id, room, index);
    const loose=object(`wabe:item:${id}`, x, y, item.cn, id,
      id === 'splinter' && room === 'south_bog' ? 'examine_splinter' : undefined, actions, id);
    if (room==='south_bog' && id==='splinter') loose.radius=17;
    objects.push(loose);
  });
  return objects;
}

export function getWabeInventoryActions(id, state) {
  if(COMPLETION_WABE_ROOMS.includes(state.room))return getCompletionInventoryActions(id,state);
  if(ARBOR_WABE_ROOMS.includes(state.room))return getArborInventoryActions(id,state);
  if(UG_WABE_ROOMS.includes(state.room))return getUndergroundInventoryActions(id,state);
  if (!supported.has(state.room) || !ITEMS[id] || !state.has(id)) return [];
  const item = ITEMS[id];
  const noun = item.aliases?.[0] || id;
  const actions = [action('查看', `examine ${noun}`)];
  if (id==='gnomon' && state.room==='vertex') actions.push(action('查看螺栓','examine bolt'));
  if (!item.fixed) actions.push(action('放下', `drop ${noun}`));
  // No chapter portals, symbol shortcuts, or future puzzle uses are invented here.
  return actions;
}
