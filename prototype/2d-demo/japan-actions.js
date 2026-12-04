import { ITEMS } from '../js/data/items.js';
import { JAPAN_POINTS as P, JAPAN_BIRD_AIR_DOOR } from './japan-route-layout.js';
import {JAPAN_AIR,sandpileItems} from './japan-air-story.js';
import {JAPAN_BIRD_AIR} from './japan-bird-return.js';

export const JAPAN_SLICE_ROOMS = Object.freeze(['playground','shelter',JAPAN_AIR,JAPAN_BIRD_AIR]);
const supported = new Set(JAPAN_SLICE_ROOMS);
const action = (label, command) => ({ label, command });
function object(id, x, y, label, kind, actions, extra = {}) {
  return { id, x, y, label, kind, radius: 37, actions, ...extra };
}

// Only query existing state. Commands, including wait and chapter transitions,
// are still committed by the original chapter through GameEngine.
export function getJapanHotspots(state) {
  if (!supported.has(state.room)) return [];
  const objects = [];
  if(state.room===JAPAN_AIR)return objects;
  if(state.room===JAPAN_BIRD_AIR)return [object('japan_bird_air:door',231,150,'白门','japan_air_threshold',
    [action('穿过白门','enter white door')],{baked:true,pointerShape:JAPAN_BIRD_AIR_DOOR.pointerShape})];
  if (state.room === 'playground') {
    if(state.itemAt('paper_bird')==='japan_giant_bird'){
      const x=state.cnt('japan_giant_x')||394,y=state.cnt('japan_giant_y')||157;
      objects.push(object('playground:giant-bird',x,y,'巨大的纸鸟','giant_paper_bird',[action('爬上鸟背','ride bird')],
        {radius:36,pointerShape:{kind:'ellipse',x,y:y-15,rx:25,ry:14,priority:3}}));
    }
    objects.push(object('playground:children', P.children.x, P.children.y, '孩子们', 'japan_children',
      [action('等候片刻', 'wait')], {radius: 43,
        pointerShape: {kind: 'ellipse', x: P.children.x, y: P.children.y-9, rx: 13, ry: 13, priority: 1}}));
    if(!state.hasFlag('japan_air_landed'))objects.push(object('playground:white-door', P.door.x, P.door.y, '白门', 'japan_door',
      [action('观察此处', 'look'), action('穿过白门', 'enter door')], {
        pointerShape: {kind: 'ellipse', x: P.door.x, y: P.door.y-21, rx: 11, ry: 23, priority: 1},
      }));
    objects.push(object('playground:shelter-entry', P.entrance.x, P.entrance.y, '避难所', 'passage',
      [action('进入避难所', 'e')], {baked: true, visualOptions: {prop: 'shelter_entry'},
        pointerShape: {kind: 'polygon', points: [[430,125],[459,125],[459,166],[430,166]], priority: 1},
      }));
  }
  const modern=state.hasFlag('japan_air_landed'), gifted=state.hasFlag('umbrella_given_to_girl');
  const inShelter=state.room==='shelter';
  const girlPresent=inShelter ? (gifted || modern && state.hasFlag('girl_found_playground'))
    : state.hasFlag('girl_found_playground') && !gifted;
  if (girlPresent) {
    const place=inShelter?P.shelterGirl:P.girl;
    const actions=[modern?action('观察女孩','examine girl'):action('观察此处','look')];
    if (!gifted && state.has('umbrella')) actions.push(action('递出雨伞','give umbrella to girl'));
    if ((modern || inShelter) && state.has('paper_bird') && state.hasFlag('bird_unfolded'))
      actions.push(action('递出纸','give paper to girl'));
    objects.push(object(state.room+':girl',place.x,place.y,'女孩','japan_girl',actions,{
      visualOptions:{umbrella:gifted},pointerShape:{kind:'ellipse',x:place.x,y:place.y-11,rx:5,ry:12,priority:1}
    }));
  }

  const sand=state.room==='playground'?sandpileItems(state):[];
  [...state.roomItems(),...sand].filter(id => ITEMS[id]).forEach((id, index) => {
    const item = ITEMS[id], noun = item.aliases?.[0] || id;
    const slot=state.cnt('japan_sand_slot_'+id);
    const [x, y] = sand.includes(id) ? (id==='umbrella'?[213,157]:[178+(slot%5)*24,175+Math.floor(slot/5)*13])
      : id === 'spade' && state.room === 'shelter'
      ? [305, 203] : [170 + (index % 5) * 31, 218 + Math.floor(index / 5) * 14];
    const actions = [action('查看', `examine ${noun}`)];
    if (!item.fixed) actions.push(action('拿取', `take ${noun}`));
    objects.push(object(`japan:item:${id}`, x, y, item.cn, id, actions, {itemId: id,
      ...(sand.includes(id)&&id==='umbrella'?{visualOptions:{open:true},pointerShape:{kind:'ellipse',x,y:y-10,rx:15,ry:11,priority:3}}:{}),
      ...(id==='spade'?{pointerShape:{kind:'ellipse',x:x+4,y:y-12,rx:10,ry:13,priority:2}}:{}),
      eventId: id === 'spade' && state.room === 'shelter' ? 'take_spade_shelter' : undefined}));
  });
  return objects;
}

export function getJapanInventoryActions(id, state) {
  if (!supported.has(state.room) || !ITEMS[id] || !state.has(id)) return [];
  const item = ITEMS[id], noun = item.aliases?.[0] || id;
  const actions = [action('查看', `examine ${noun}`)];
  if (id === 'paper_bird' && state.room === 'playground' && !state.hasFlag('japan_air_landed')) actions.push(action('使用纸鸟', 'ride bird'));
  if (!item.fixed) actions.push(action('放下', `drop ${noun}`));
  return actions;
}
