import {SKINK_CREVICE} from './skink-capture.js';
import {litFissure} from './skink-capture-art.js';
import {undergroundDoorView} from './underground-story.js';
import {darkTunnel,skinkView} from './underground-skink.js';
import {lanternSwitchCommand} from './lantern-story.js';
import {ITEMS} from './exploration-items.js';
import {cemeteryView} from './cemetery-state.js';
import {UG_POINTS as P} from './underground-points.js';
import {CEMETERY_STEPS} from './waterfall-stair-points.js';
import {cauldronHotspots} from './cottage-cauldron-layout.js';
import {cottageTomeHotspots} from './cottage-tome-layout.js';
import {cottageHotspots} from './cottage-door-layout.js';
import {barrowView} from './barrow-story.js';
import {ossuaryKeyView} from './ossuary-key.js';
export const UG_WABE_ROOMS=Object.freeze(['bluff','cottage','cemetery','barrow','ossuary']);
export const UG_ROOMS=Object.freeze(['underground_1','underground_2','underground_3']);
const supported=new Set([...UG_WABE_ROOMS,...UG_ROOMS]);
const a=(label,command)=>({label,command});
const prop=(id,p,label,kind,actions,extra={})=>({id,...p,label,kind,radius:38,actions,...extra});
const ellipse=(x,y,rx,ry)=>({kind:'ellipse',x,y,rx,ry,priority:1});
export function getUndergroundHotspots(s){
  if(!supported.has(s.room)||darkTunnel(s))return [];
  const objects=cottageHotspots(s);
  if(s.room==='cottage')objects.push(
    ...cottageTomeHotspots(),
    prop('cottage:map',P.map,'墙上地图','ug_map',[a('观察地图','examine map')],{baked:true,eventId:'examine_map',radius:48,pointerShape:ellipse(242,49,30,28)}),
    ...cauldronHotspots(),
    prop('cottage:cage',P.cage,'鸟笼','ug_cage',[a('观察鸟笼','examine birdcage')],{baked:true,eventId:'examine_birdcage',radius:48,pointerShape:ellipse(321,43,13,20)})
  );
  if(s.room==='cemetery'){
    const view=cemeteryView(s);
    objects.push(prop('cemetery:steps',CEMETERY_STEPS,'石阶','cliff_stone_steps',[a('观察石阶','examine steps'),a('下石阶','s')],
      {baked:true,eventId:'cemetery_examine_steps',radius:23,pointerShape:{kind:'polygon',priority:2,
        points:[[168,215],[316,213],[322,227],[331,246],[341,287],[147,287],[155,259],[160,232]]}}));
    objects.push(prop('cemetery:crypt',{x:240,y:95},'古墓入口','passage',[a('进入古墓','n')],{baked:true,pointerShape:ellipse(240,62,22,29)}));
    const actions=view.open ? [a('近看','look in crypt')] : [a('观察','examine crypt'),a('推开','open crypt')];
    if(!view.open && s.has('spade'))actions.push(a('用铲子','open crypt with spade'));
    objects.push(prop('cemetery:stone-crypt',{x:197,y:151},'石棺','cemetery_tomb',actions,{
      depthY:140,radius:24,pointerShape:{kind:'polygon',priority:3,points:[[149,120],[175,110],[205,114],[211,130],[192,140],[155,138]]},
    }));
  }
  if(s.room==='barrow'){
    const view=barrowView(s);
    if(view.dark && !view.legacyEscape)return objects;
    objects.push(prop('barrow:north',{x:240,y:108},'北侧隧道','passage',[a('穿过隧道','n')],{baked:true,radius:17,pointerShape:ellipse(239,68,17,30)}));
    if(view.gateClosed)objects.push(prop('barrow:door',{x:240,y:247},'带刺铁门','ug_barrow_door',[
      a('观察铁门','examine door'),a('推门','open door'),
      ...(s.carrying('key_barrow')?[a('试试钥匙','put key in door')]:[])
    ],{depthY:284,radius:25,eventId:'examine_door_barrow',pointerShape:ellipse(240,266,48,19)}));
    // One physical control. The painted socket used to steal both F and
    // taps from its own key, silently pulling it out again.
    const wall={x:275,y:119,radius:24,faceAt:[277,71]};
    if(view.keyFitted){
      objects.push(prop('barrow:fitted-key',wall,'骸骨钥匙','barrow_fitted_key',
        [a('端详钥匙','examine key'),a('转动钥匙','turn key')],{
          depthY:104,pointerShape:{...ellipse(282,69,18,15),priority:4}}));
    }else{
      const socket=[a('观察小孔','examine hole')];
      if(s.has('key_barrow'))socket.push(a('插入钥匙','put key in hole'));
      objects.push(prop('barrow:keyhole',wall,'墙孔','ug_hole',socket,
        {baked:true,eventId:'examine_hole_barrow',pointerShape:{...ellipse(277,71,14,14),priority:3}}));
    }
    if(view.slopeOpen)objects.push(prop('barrow:slope',{x:250,y:214},'滑坡','barrow_slope',
      [a('观察滑坡','examine slope'),a('滑下','d')],{radius:22,baked:true,pointerShape:ellipse(241,169,55,32)}));
    if(view.wightVisible)objects.push(prop('barrow:wight',{x:172,y:149},'墓灵','barrow_wight',[a('观察墓灵','examine wight')],{
      radius:17,depthY:143,visualOptions:{drawAt:{x:158,y:143}},pointerShape:ellipse(158,130,10,15)}));
  }
  if(s.room==='ossuary'){
    const opening=[a('观察洞口','examine opening'),a('进入洞口','s')];
    for(const id of ['lantern','splinter'])if(s.carrying(id))opening.push(a('放进洞口',`put ${id} in opening`));
    objects.push(prop('ossuary:opening',{x:240,y:267},'南侧洞口','ossuary_opening',opening,{baked:true,radius:19,pointerShape:ellipse(240,277,32,19)}));
    const {gone,open}=undergroundDoorView(s);
    const key=ossuaryKeyView(s);
    const actions=gone?[a('观察巨菌','examine toadstool')]:[a('观察此处','look'),a('穿过蘑菇门','in')];
    objects.push(
      prop('ossuary:bones',P.bones,'骸骨','ug_bones',[a('观察骸骨','examine bones'),a('翻找骸骨','search bones')],
        {baked:true,eventId:'examine_bones',radius:48,visualOptions:{handExposed:key.handExposed},pointerShape:ellipse(133,73,52,22)}),
      prop('ossuary:mushroom',P.mushroom,gone?'巨菌':'蘑菇门','mushroom_gate',actions,
        {visualOptions:{open,gone},pointerShape:ellipse(350,101,28,32)}),
    );
    if(key.inFingers)objects.push(prop('ossuary:skeleton-key',{x:169,y:157},'骸骨钥匙','ossuary_key',
      [a('观察钥匙','examine key'),a('取出钥匙','take key')],{radius:24,itemId:'key_barrow',depthY:P.skeletonKey.y,
        visualOptions:{drawAt:P.skeletonKey,inFingers:true},pointerShape:{...ellipse(P.skeletonKey.x,P.skeletonKey.y-2,9,7),priority:3}}));
  }
  if(s.room==='underground_3'){
    const {insideOpen,insideClosed}=undergroundDoorView(s);
    const doorShape={baked:true,radius:20,pointerShape:ellipse(407,98,12,23)};
    if(insideOpen)objects.push(prop('underground_3:white-door',P.whiteDoor,'白门','passage',[a('返回纳骨堂','e')],doorShape));
    if(insideClosed)objects.push(prop('underground_3:closed-white-door',P.whiteDoor,'白门','door',[a('观察白门','look')],doorShape));
  }
  if(s.room==='underground_1')objects.push(
    prop('underground_1:crevice',P.crevice,'裂缝','ug_crevice',[a('观察裂缝','examine crevice'),
      ...(s.itemLoc?.splinter===SKINK_CREVICE?[a('试着够木片','take splinter')]:[]),
      ...(skinkView(s).inCrevice?[a('听听缝里的动静','listen to skink'),a('试着够它','take skink')]:[])],
      {baked:true,eventId:'examine_crevice',pointerShape:ellipse(litFissure.x,litFissure.y,19,12)}),
    prop('underground_1:landslide',P.landslide,'塌方','ug_landslide',[a('观察塌方','examine landslide')],{baked:true,eventId:'examine_landslide',radius:33,pointerShape:ellipse(31,110,29,25)})
  );
  if(s.room==='underground_3')objects.push(prop('underground_3:cylinder',P.cylinder,'金属圆筒','ug_cylinder',[a('观察圆筒','examine cylinder')],{baked:true,eventId:'examine_cylinder',pointerShape:ellipse(350,145,22,22)}));
  const dropped={bluff:[240,185],cottage:[170,210],cemetery:[260,218],barrow:[240,220],ossuary:[242,200],underground_1:[180,165],underground_2:[180,189],underground_3:[190,205]}[s.room];
  s.roomItems().filter(id=>ITEMS[id] && id!=='skink').forEach((id,i)=>{
    const item=ITEMS[id],noun=item.aliases?.[0]||id;
    const p=s.room==='underground_2'&&id==='lantern'?{x:180,y:189}:s.room==='underground_2'&&id==='splinter'?{x:235,y:189}:id==='soap_bubble'&&s.room==='cottage'?P.bubble:id==='walkie_talkie'&&s.room==='underground_2'?P.walkie:id==='lantern'&&s.room==='underground_3'?P.lantern:{x:dropped[0]+(i%3)*9,y:dropped[1]+Math.floor(i/3)*6};
    const actions=[a('查看',`examine ${noun}`)];if(!item.fixed)actions.push(a('拿取',`take ${noun}`));
    const lamp=id==='lantern';
    const shape=lamp?ellipse(p.x-1,p.y-9,8,11):ellipse(p.x,p.y-6,id==='soap_bubble'?9:7,7);
    objects.push(prop(`ug:item:${id}`,p,item.cn,id,actions,{
      itemId:id, pointerShape:shape, ...(lamp?{radius:27}:{}),
    }));
  });
  return objects;
}
export function getUndergroundInventoryActions(id,s){
  if(!supported.has(s.room)||!s.has(id)||!ITEMS[id])return [];
  const actions=[a('查看',`examine ${ITEMS[id].aliases?.[0]||id}`)];
  if(id==='lantern'){
    const cmd=lanternSwitchCommand(s);
    actions.push(a(cmd==='turn off lantern'?'关灯':'开灯',cmd));
  }
  if(!ITEMS[id].fixed)actions.push(a('放下',`drop ${ITEMS[id].aliases?.[0]||id}`));
  return actions;
}
