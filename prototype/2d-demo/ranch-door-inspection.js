import {roomWindows} from './ranch-windows.js';
import {RANCH_KITCHEN_LAYOUT} from './ranch-kitchen-layout.js';
import {RANCH_HOUSE_ACCESS_LAYOUT} from './ranch-house-access-layout.js';
import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {RANCH_DECK_LAYOUT} from './ranch-deck-layout.js';

// Inspection feet stand beside the handle's approach and clear of the sill.
// The close-ups use the same painted room and moving panel as the main view.
const views = {
  'front_deck:left-door': {feet:[106,192], crop:[49,153,57,84]},
  'front_deck:right-door': {crop:[82,34,43,75]},
  'se_room:front-door': {feet:[404,158], crop:[410,111,56,89]},
  'hallway:outer-door': {feet:[275,137], crop:[292,99,60,108]},
  'kitchen:outer-door': {feet:[90,155], crop:[16,119,57,99]},
  'spare_room:screen-door': {feet: [78, 139], crop: [31, 104, 52, 82]},
  'back_yard:screen-door': {feet: [368, 133], crop: [378, 100, 58, 87]},
  'back_yard:iron-gate': {feet: [142, 73], crop: [58, 9, 82, 79]},
  'nw_ranch:iron-gate': {feet: [205, 112], crop: [204, 102, 66, 62]},
};

function roomLayout(room){
  return RANCH_HOUSE_ACCESS_LAYOUT[room] || RANCH_PERIMETER_LAYOUT[room] || RANCH_KITCHEN_LAYOUT[room] || RANCH_DECK_LAYOUT[room];
}
function inspectionDoor(room, noun) {
  const layout = roomLayout(room);
  return (layout?.doorPlacements || [layout?.doorPlacement]).find(door => door?.noun === noun && views[door.id]);
}

export function ranchDoorInspectionSpot(door, open) {
  const view = views[door.id];
  // On the right door, the writing itself is the inspection target.
  if (!view?.feet) return null;
  const [a,b,c,d] = (open ? door.openLeafShape : door.pointerShape).points;
  const upperThird = (p, q) => p.map((value, i) => value + (q[i] - value) * .30);
  return {
    id: door.id + ':inspection', kind: 'ranch_yard_view',
    label:door.noun==='screen door'?'纱门上沿':door.label,baked:true,
    x: view.feet[0], y: view.feet[1], radius: 14,
    pointerShape: {kind: 'polygon', points: [a,b,upperThird(b,c),upperThird(a,d)], priority: 6},
    physicalHint: '细看', actions: [{label: '细看', command: 'examine ' + door.noun}],
  };
}

function doorForInput(state, input) {
  const match = /^(examine|open|close|look through|listen to) (screen door|iron gate|outer door|front door|left door)$/.exec(input);
  return match && inspectionDoor(state.room, match[2]) ? {verb: match[1], noun: match[2]} : null;
}

export function ranchDoorDetailNoun(state, input) {
  if(state.room==='front_deck'){
    const side=/^look (?:through|under|behind) (left|right) door$/.exec(input)?.[1];
    if(side)return side+' door';
  }
  if(state.room==='se_room'&&['look under front door','look behind front door'].includes(input))return 'front door';
  if(input==='look under outer door'&&['kitchen','hallway'].includes(state.room))return 'outer door';
  if(input==='look under screen door'&&state.room==='back_yard')return 'screen door';
  if(input==='look under gate'&&['back_yard','nw_ranch'].includes(state.room))return 'iron gate';
  const door = doorForInput(state, input);
  return door && ['examine','look through'].includes(door.verb) ? door.noun : null;
}

export function ranchDoorObservationChoices(state, input) {
  if(state.room==='back_yard'&&input==='examine hallway')return [
    {id:'yard-listen-hallway',label:'侧耳听',command:'listen to hallway'},
  ];
  if(state.room==='back_yard'&&input==='examine path')return [
    {id:'yard-search-ground',label:'俯身细看',command:'search ground'},
    {id:'yard-smell',label:'闻一闻',command:'smell'},
  ];
  if(state.room==='back_yard'&&input==='search ground')return [
    {id:'yard-touch-ground',label:'摸摸地面',command:'touch ground'},
  ];
  if (state.room === 'back_yard' && input === 'examine stone wall') return [
    {id:'yard-wall-over', label:'朝墙外看', command:'look over stone wall'},
    {id:'yard-wall-climb', label:'试着爬上墙头', command:'climb stone wall'},
  ];
  if(roomWindows[state.room]&&input==='examine window')return [
    {id:'room-window-through',label:'透过玻璃看',command:'look through window'},
    {id:'room-window-push',label:'推一推',command:'push window'},
    {id:'room-window-listen',label:'贴近听听',command:'listen to window'},
    ...(state.room==='bathroom'?[{id:'room-window-knock',label:'敲敲玻璃',command:'knock on glass'}]:[]),
  ];
  const door = doorForInput(state,input);
  if (!door) return [];
  if(state.room==='front_deck'&&door.verb==='look through')return [];
  const prefix = door.noun==='iron gate'?'gate':door.noun.split(' ')[0];
  const actions = [
    {id:prefix + '-peek', label:'透过门看', command:'look through ' + door.noun},
    {id:prefix + '-listen', label:'贴近听听', command:'listen to ' + door.noun},
  ];
  if(door.noun==='iron gate'){
    actions.push({id:'yard-gate-knock',label:'敲门',command:'knock on iron gate'});
    if(['back_yard','nw_ranch'].includes(state.room)&&door.verb==='look through')
      actions.push({id:'yard-gate-under',label:'俯看门底',command:'look under gate'});
  }
  if(door.noun==='screen door'){
    actions.push({id:'room-screen-knock',label:'敲门',command:'knock on screen door'});
    if(state.room==='back_yard'&&door.verb==='look through')
      actions.push({id:'yard-screen-under',label:'俯看门底',command:'look under screen door'});
    if(door.verb==='look through')actions.push({id:'screen-mesh',label:'摸摸纱网',command:'touch screen'});
  }
  if(state.room==='se_room'&&door.noun==='front door'){
    if(door.verb==='look through')return [
      {id:'front-behind',label:'往门后看',command:'look behind front door'},
      {id:'front-under',label:'俯看门底',command:'look under front door'},
    ];
    actions.push({id:'room-front-knock',label:'敲门',command:'knock on front door'});
  }
  if(['kitchen','hallway'].includes(state.room)&&door.noun==='outer door'){
    actions.push({id:'room-outer-knock',label:'敲门',command:'knock on outer door'});
    if(door.verb==='look through')actions.push({id:'outer-under',label:'俯看门底',command:'look under outer door'});
  }
  if(door.verb==='examine' && ['front_deck','se_room','kitchen','hallway','spare_room','back_yard','nw_ranch'].includes(state.room) &&
     !state.hasFlag(inspectionDoor(state.room,door.noun).flag))
    actions.unshift({id:'room-push-door',label:'推开门',command:'open '+door.noun});
  return actions.filter(action => action.command !== input);
}

export function doorDetailPosition(room,playerX,width,portrait){
  // These two viewpoints face the same gate. Keep the inspection and
  // the player's head on opposite sides, clear of the corner title.
  if(room==='nw_ranch'||room==='back_yard'){
    const right=playerX<240;
    // From the screen door the companion may still be standing to
    // the left by the gate. The open patch of yard is clear of both.
    if(room==='back_yard'&&playerX-width>=158)
      return {x:Math.min(160,playerX-width-22),y:portrait?17:9};
    return {x:right?462-width:18,y:portrait?17:right===(room==='nw_ranch')?43:9};
  }
  return {x:room==='hallway'?462-width:(480-width)/2,y:portrait?17:9};
}

export function drawRanchDoorDetail(ctx, loadImage, state, noun, portrait = false,under=false,playerX=0,behind=false) {
  const door = inspectionDoor(state.room, noun);
  if (!door) return false;
  const flags = state.flags;
  const open = state.hasFlag?.(door.flag) ?? (flags instanceof Set ? flags.has(door.flag) : flags?.includes(door.flag));
  const layout = roomLayout(state.room);
  const plate = loadImage(layout.image);
  const leaf = open ? loadImage('./assets/' + door.openOverlay + '-v1.png') : null;
  if (!plate?.naturalWidth || (open && !leaf?.naturalWidth)) return false;
  let crop=views[door.id].crop;
  if(behind&&door.id==='front_deck:left-door')crop=open?[57,155,37,57]:[57,153,38,62];
  if(behind&&door.id==='front_deck:right-door')crop=open?[86,37,32,48]:[87,39,32,53];
  if(behind&&door.id==='se_room:front-door')crop=open?[419,116,39,53]:[423,116,35,62];
  if(under){
    if(door.id==='front_deck:left-door')crop=[51,187,48,48];
    if(door.id==='front_deck:right-door')crop=[82,65,41,44];
    if(door.id==='se_room:front-door')crop=open?[411,158,47,39]:[419,149,42,48];
    if(door.id==='hallway:outer-door')crop=open?[294,145,45,52]:[300,147,40,52];
    if(door.id==='kitchen:outer-door')crop=open?[24,161,39,49]:[21,163,42,50];
    if(door.id==='nw_ranch:iron-gate')crop=open?[230,127,40,31]:[209,119,44,36];
    if(door.id==='back_yard:screen-door')crop=open?[380,136,41,38]:[390,143,37,42];
    if(door.id==='back_yard:iron-gate')crop=open?[102,48,42,41]:[63,38,54,41];
  }
  const [sx,sy,sw,sh] = crop;
  const h = portrait ? 157 : 123, w = h * sw / sh;
  const {x,y}=doorDetailPosition(state.room,playerX,w,portrait);
  ctx.save();
  ctx.fillStyle = '#25251c'; ctx.fillRect(x-2,y-2,w+4,h+4);
  ctx.strokeStyle = '#b79b71'; ctx.lineWidth = .7; ctx.strokeRect(x-1,y-1,w+2,h+2);
  for (const image of leaf ? [plate,leaf] : [plate]) {
    const scaleX=image.naturalWidth/480, scaleY=image.naturalHeight/288;
    ctx.drawImage(image,sx*scaleX,sy*scaleY,sw*scaleX,sh*scaleY,x,y,w,h);
  }
  ctx.restore();
  return true;
}
