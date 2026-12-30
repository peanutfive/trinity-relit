import {isletDoorView,projectedDoorSector,vertexShadowView} from './islet-shadow.js';
import {reflectedSun} from './river-sun.js';
import {perchAlternate} from './islet-perch.js';
import {sandbarSpot} from './sandbar-shadow.js';
import {shadowSpot} from './islet-gate.js';
import {mountainOpticsCommand,usesTrailGround,roadside} from './mountain-optics.js';
import {shelterLensCommand} from './shed-optics.js';
import { groundItems, carriedItemActions } from './loose-items.js';
import { ferryView } from './ferry-state.js';
import {woodShadeSpot} from './wood-shadow.js';
import { ferryShoreGeometry, FERRY_ABOARD_POINTS } from './ferry-visual-layout.js';
import { ISLET_LAYOUT, ISLET_POINTS } from './islet-layout.js';
import { DESERT_ARRIVAL_LAYOUT } from './desert-arrival-layout.js';
import {blockhouseLayout} from './blockhouse-layout.js';
import { companionHotspots } from './roadrunner-layout.js';
import { outerJeepDoorOpen } from './parked-jeep-story.js';
import {cabinHotspots} from './jeep-interior-view.js';
import {lookoutSeat} from './shed-sentries.js';
import {shedView} from './shed-clock.js';

const action = (label, command) => ({ label, command });
const examineBoat = action('观察渡船', 'examine dory');
const examineOarsman = action('观察船夫', 'examine oarsman');
const offerCoin = {itemId:'silver_coin', ...action('递交银币', 'give silver coin to oarsman')};

function ferryObjects(state, mooring) {
  const view = ferryView(state);
  const river = state.room === 'the_river';
  const hull = {id:state.room+':ferry', kind:'islet_ferry', label:'渡船', ...mooring, radius:35};
  const rower = {id:state.room+':oarsman', kind:'islet_oarsman', label:'船夫', ...mooring, radius:24, baked:true};
  const coin = state.has('silver_coin') ? [offerCoin] : [];

  if (view.onboard) {
    const possessions = [
      ['credit_card','递出信用卡','give credit card to oarsman'],
      ['spade','递出铲子','give spade to oarsman'],
    ];
    const offers = possessions.filter(([id]) => state.has(id))
      .map(([itemId,label,command]) => ({itemId,label,command}));
    return [
      {...hull, pointerShape:FERRY_ABOARD_POINTS.hull, navigationHint:'离艇', actions:[action('离艇','exit dory')]},
      {...rower, pointerShape:FERRY_ABOARD_POINTS.oarsman, inspectionHint:'观察船夫', actions:[examineOarsman,...coin,...offers]},
    ];
  }
  const picture = ferryShoreGeometry(state.room,view);
  if (!picture) return [];
  if(river && view.docked && !view.fixedBerth){
    // Examining the boat on its last turn would make it impossible to board.
    // Keep observation available independently via Tab or a sustained touch.
    hull.alternate={...hull,id:'shore:inspect',label:examineBoat.label,
      inspectionHint:examineBoat.label,baked:true,actions:[examineBoat]};
  }
  const oldFare = !river && view.legacyUnpaid;
  let travel = view.docked ? action('登艇','enter dory') : action('候船','wait');
  if (view.fixedBerth) {
    travel = view.legacyPaid && state.room !== 'islet' ? action('登艇',river ? 'in' : 'out') : null;
  }
  return [
    {...hull, depthY:picture.y, visualOptions:{ferryVisual:picture}, navigationHint:'登艇',
      pointerShape:picture.hull, actions:[examineBoat,...(travel ? [travel] : []),...(oldFare ? coin : [])]},
    {...rower, y:river ? mooring.y-12 : mooring.y+12,
      pointerShape:picture.oarsman, actions:[examineOarsman,...(river || oldFare ? coin : [])]},
  ];
}

export function getRiverFerryHotspots(state) {
  if(state.room!=='the_river')return [];
  const targets=ferryObjects(state,ISLET_POINTS.river),band=woodShadeSpot(state);
  if(band)targets.push(band);
  return targets;
}

export function getIsletHotspots(state,options={}) {
  const { room, chapter } = state;
  const layout = ISLET_LAYOUT[room] || blockhouseLayout(DESERT_ARRIVAL_LAYOUT[room],state);
  if (!layout) return [];
  if(layout.cabin)return [...cabinHotspots(state,layout),...groundItems(state,layout.looseAnchor,['wallet'])];
  const objects = [];
  const lensGround=layout.gravel&&mountainOpticsCommand(state,'ground',options.heldItem);
  if(usesTrailGround(room)||lensGround){
    const id=room+':gravel';
    const gather=options.observed?.has(id)&&state.roomItems().length>0;
    const close=lensGround||(roadside(room)&&options.heldItem==='binoculars'&&state.has('binoculars'));
    const label=close?'举镜看地面':gather?'拾起散物':'低头看';
    const [x,y]=layout.gravel??[153,223];
    objects.push({id,kind:'ridge_ground',x,y,radius:16,label:'砂砾地',
      pointerShape:{kind:'ellipse',x,y,rx:15,ry:9,priority:-1},
      physicalHint:label,actions:[action(label,close?'look at ground through binoculars':gather?'take all':'look down')]});
  }
  if (chapter === 'desert' && layout.lookouts) {
    // When the jeep drivers leave their seats, the trench below the bunker
    // becomes the place to look. Its edge overlaps the shelter, not the door.
    if(room==='tower_roadside_shed'&&shedView(state).drivers){
      const {x,y}=lookoutSeat;
      objects.push({id:room+':lookout',kind:'desert_landmark',label:'车上的士兵',baked:true,
        x:307,y:147,radius:13,faceAt:[x,y],physicalHint:'观察',
        pointerShape:{kind:'ellipse',x,y,rx:6,ry:4,priority:3,touchPadding:4},
        actions:[action('观察','examine soldiers')]});
    }else if(room==='tower_roadside_shed'){
      objects.push({id:room+':trench',kind:'desert_landmark',label:'壕沟里的士兵',baked:true,
        x:416,y:176,radius:14,faceAt:[435,131],physicalHint:'观察',
        pointerShape:{kind:'ellipse',x:435,y:132,rx:15,ry:5,priority:3,touchPadding:3},
        actions:[action('观察','examine soldiers')]});
    }
    if(room==='tower_roadside_shed'&&shedView(state).man){
      objects.push({id:room+':thin-man',kind:'desert_landmark',label:'入口人影',baked:true,
        x:395,y:154,radius:13,faceAt:[405,122],physicalHint:'观察',
        pointerShape:{kind:'ellipse',x:405,y:123,rx:6,ry:7,priority:3,touchPadding:4},
        actions:[action('观察','examine thin man')]});
    }
    const labels = {tower:'远塔', mountains:'山脊', foothills:'山麓', trail:'土路', road:'铺面公路', framework:'钢架',
      'dirt road':'土路','south road':'南北公路','southeast road':'东南公路','southwest road':'西南公路',
      barrel:'悬筒', lines:'线缆', shelters:'远处的房舍', jeep:'吉普车'};
    for (const [noun, spot] of Object.entries(layout.lookouts)) {
      const [x,y] = spot.approach;
      // With the glass raised, both uprights belong to the same frame.
      // Bare hands still climb, listen and inspect the underside separately.
      const subject=room==='west_of_tower'?({upright:'framework',girder:'framework',underside:'barrel'})[noun]:null;
      const optics=mountainOpticsCommand(state,subject??noun,options.heldItem)||shelterLensCommand(state,noun,options.heldItem);
      const lensPoints=optics && spot.lensPoints;
      const follow=room==='southern_dirt_road'&&noun==='road'&&!options.heldItem&&state.hasFlag('southern_track_seen');
      const digging=room==='shallow_crater'&&noun==='crater'&&options.heldItem==='spade'&&state.has('spade');
      const verb=follow?'沿土路走':digging?'试着挖掘':optics?'举镜观察':spot.verb||(spot.command==='listen'?'倾听':'观察');
      const actions=[action(verb,follow?'nw':digging?'dig in crater with spade':optics||spot.command||'examine '+noun)];
      if(!optics&&noun==='foothills')actions.push({id:'foothills-climb',label:'试着攀爬',command:'climb foothills'});
      objects.push({
        id:room+':'+noun.replaceAll(' ','-'), kind:noun==='jeep'?'parked_jeep':'desert_landmark', label:spot.label||labels[noun], baked:true,
        ...(spot.approachSpan?{approachSpan:spot.approachSpan}:{}),
        x,y,radius:spot.radius??16,...(spot.faceAt?{faceAt:spot.faceAt}:{}), pointerShape:{
          ...(spot.window?{kind:'polygons',polygons:[spot.points,spot.window]}:{kind:'polygon',points:lensPoints||spot.points}),priority:1,
          touchPadding:lensPoints||['tower','lines','framework','barrel','shelters'].includes(noun)?4:0},
        ...(spot.closeReach?{closeReach:spot.closeReach}:{}),physicalHint:verb, actions,
      });
    }
  }
  if(layout.jeepDoor){
    const door=layout.jeepDoor,open=outerJeepDoorOpen(state);
    const [x,y]=door.approach;
    objects.push({
      id:room+':jeep-door',kind:'jeep_door',label:'车门',baked:true,x,y,radius:16,
      pointerShape:{kind:'polygon',points:open?door.open:door.closed,priority:3,touchPadding:3},
      actions:[action('观察','examine door'),open?action('关门','close door'):action('开门','open door')],
    });
  }
  if(layout.jeepSeat){
    const {approach:[x,y],points}=layout.jeepSeat;
    objects.push({id:room+':jeep-seat',kind:'jeep_boarding',label:'车座',x,y,radius:13,baked:true,
      pointerShape:{kind:'polygon',points,priority:3,touchPadding:2},
      physicalHint:'上车',actions:[action('上车','enter jeep')]});
  }
  if (chapter === 'islet') {
    const points = ISLET_POINTS[room];
    const onIslet = room === 'islet';
    const sun=reflectedSun(state);
    if(sun)objects.push(sun);
    if (onIslet) objects.push({
      id:'islet:crown',kind:'islet_crown',label:'菌盖',...points.crown,radius:35,
      ...(state.hasFlag('river_ferry_crossed')&&!isletDoorView(state).legacy?
        {alternate:perchAlternate({...points.crown,radius:35},'survey')}:{}),
      pointerOnly:true,baked:true,actions:[action('观察毒菌','examine toadstool')],
    });
    const door = onIslet && isletDoorView(state);
    const moving=onIslet&&projectedDoorSector('islet',state)!==undefined&&vertexShadowView(state).leverUp;
    const tip=onIslet?shadowSpot(state):sandbarSpot(state);
    if(tip){
      if(moving&&!door.open)tip.alternate={...tip,id:'islet:watch',kind:'tower_view',
        label:'守候',physicalHint:'守候',actions:[action('守候','wait')]};
      objects.push(tip);
    }
    if (onIslet || ferryView(state).fixedBerth) objects.push({
      id: `${room}:gate`, kind: 'islet_gate', label: '毒菌白门', ...points.gate, radius: 35,
      baked: true, navigationHint: door && !door.open ? '试着推门' : '穿过白门',
      ...(moving&&door.open?{revealed:true,alternate:{...points.gate,id:'islet:inspect',kind:'tower_view',
        label:'看白门',physicalHint:'看白门',radius:35,baked:true,actions:[action('看白门','examine door')]}}:{}),
      eventId: onIslet ? 'enter_door_to_desert' : 'enter_door_to_desert_sb',
      ...(onIslet ? { itemId: 'toadstool_islet' } : {}),
      actions: [action('观察', onIslet ? (door.legacy?'examine toadstool':'examine door') : 'look'), action('进入', 'enter door')],
    });
    objects.push(...ferryObjects(state,points.ferry));
    if (!onIslet) {
      objects.push({
        id:'sand_bar:water',kind:'sandbar_water',label:'河水',x:242,y:214,radius:21,baked:true,
        pointerShape:{kind:'ellipse',x:294,y:239,rx:17,ry:8,priority:1},
        eventId:'sandbar_examine_ground',actions:[action('观察河水','examine river'),action('等候','wait')],
      },{
        id:'sand_bar:sand',kind:'sandbar_sand',label:'沙纹',x:225,y:233,radius:15,baked:true,
        pointerShape:{kind:'ellipse',x:225,y:239,rx:10,ry:4,priority:1},
        eventId:'sandbar_examine_ground',actions:[action('察看沙地','examine sand')],
      });
    }
  }

  return [...objects,...companionHotspots(state,layout,options),...groundItems(state, layout.looseAnchor, ['toadstool_islet'])];
}

export function getIsletInventoryActions(id, state) {
  return ISLET_LAYOUT[state.room] || DESERT_ARRIVAL_LAYOUT[state.room] ? carriedItemActions(id, state) : [];
}
