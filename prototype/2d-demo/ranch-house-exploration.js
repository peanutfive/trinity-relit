import {facesRoad} from './garden-clues.js';

// A tap on the leaf still closes it. The keyboard can follow through the
// opening from the same spot that was close enough to work the handle.
const rooms=new Set(['front_deck','se_room','kitchen','hallway','icehouse','nw_room','assembly_room','spare_room','bathroom','bedroom','back_yard']);
export const houseExit=(room,exit)=>exit && (rooms.has(room) || (room==='nw_ranch' && exit.dir==='se')) && !exit.locked && !exit.interactionOnly;

export function openedPassage(room,objects,player,command,openedAt){
  if((!rooms.has(room) && room!=='nw_ranch') || !command?.startsWith('open '))return;
  const noun=command.slice(5);
  if(!['left door','right door','front door','outer door','screen door','iron gate'].includes(noun))return;
  const handle=objects.find(o=>o.kind==='ranch_outside_door'&&o.actions[0]?.command==='close '+noun);
  const opening=handle && objects.find(o=>o.id===handle.id+':opening');
  if(!opening)return;
  const [x,y]=handle.closedApproach;
  // The screen swings into arm's reach. While still at the spot of the
  // push, prefer its passage. Tapping the swung leaf always closes it.
  const justPushed=openedAt && openedAt.x===player.x && openedAt.y===player.y && openedAt.face===player.face;
  if(!justPushed && (Math.hypot(x-player.x,y-player.y)>handle.radius || !facesRoad(player,opening) || Math.hypot(handle.x-player.x,handle.y-player.y)<9))return;
  return {...opening,followThrough:true};
}

export function houseClue(s,observed,touch=false){
  switch(s.room){
    case 'front_deck':return '面对屋子，左手那扇门在画面下方。上方那扇门的木板上有一行浅色的字。';
    case 'se_room':return '西边的门洞里透出一片暖光。北边也是一间屋子。回平台要走东边的前门。';
    case 'kitchen':return '橱柜下层有些暗。顺着炉管往左看，那扇低门通往走廊。';
    case 'back_yard':return '沿着影子往西北看，石墙在铁门处断开。东边的纱门通屋里，往南可穿过走廊。';
    case 'hallway':return '南北两端都透着天光。西墙脚下，台阶一直伸进阴影里。';
    case 'icehouse':return '墙面湿冷。灰光从右边楼梯照进来，沿光亮能回到楼上。';
    case 'nw_room':return '南边通厨房。东边通组装室。北墙上，窗子左边还有个门洞。';
    case 'spare_room':
      if(observed?.has('spare_room:wall-map'))return '挂图钉在墙上。要对照自己走过的路，'+
        (touch?'可从菜单打开探索地图。':'可按 M 打开探索地图。')+'南边能回西北房间。';
      return '北墙的门洞两边，一边是窗，另一边的旧纸上还能看到折痕。南边通西北房间。';
    case 'bedroom':return '西边的门洞通回备用房间。窗下有块地板的颜色比周围浅些，东墙上还有一扇外门。';
    case 'bathroom':return '瓷盆上没有水龙头。不妨俯下身看看池底，听听动静。南边的门洞通往备用房间。';
  }
}

export function housePages(lines,s,effects,command){
  const room=s.room;
  if(room==='back_yard' && command==='look over stone wall' && lines[0]?.startsWith('石墙高三四英尺'))
    return ['越过三四英尺高的墙头望去，铺面公路沿着牧场北墙向东拐去。',...lines.slice(1)];
  if(room==='back_yard' && lines[0]?.startsWith('这片尘土位于牧场屋') && lines[1]?.startsWith('敞开的走廊'))
    return [lines[0]+lines[1],...lines.slice(2)];
  if(room==='hallway' && lines[0]==='你走进了走廊。' && lines[1]?.startsWith('这条短走廊'))
    return [lines[1],...lines.slice(2)];
  if(room==='spare_room'){
    // Keep the way back visible even when neither northern destination is known.
    // Leave the incidental pocket movement on the same page as the map controls.
    const result=lines.map(line=>line.startsWith('除了西面一扇') && line.endsWith('其他出口通往北面和东面。')?
      line.replace('其他出口通往北面和东面。','北、东、南三面各有一个门洞。'):line);
    if(result.length===2 && result[0].startsWith('[这就是《Trinity》') && /石龙子.*口袋|口袋.*石龙子/.test(result[1]))
      return [result[1]+'　'+result[0]];
    return result;
  }
  if(room==='assembly_room' && lines[0]==='你捡起了螺丝刀。' && lines[1]?.startsWith('[你得了1分'))
    return [lines[0]+'　'+lines[1],...lines.slice(2)];
  if(room==='front_deck'){
    const index=lines.findIndex(line=>line.startsWith('你站在牧场屋东侧的一处高起的平台上。'));
    if(index<0)return lines;
    const left=s.hasFlag('front_deck_left_door_open'),right=s.hasFlag('front_deck_right_door_open');
    const doors=left===right?(left?'两扇门都开着。':'两扇门都关着。'):(left?'下方的左门开着，上方的右门关着。':'下方的左门关着，上方的右门开着。');
    const writing=left===right?'面对屋子，左门在下，右门在上。右门上有一行浅色的字。':'右门上有一行浅色的字。';
    const ramp=index===1 && lines[0]==='你走上斜坡。';
    return [...lines.slice(0,ramp?0:index),(ramp&&!effects?lines[0]:'')+doors+
      writing+'东边的斜坡通回前院。',...lines.slice(index+1)];
  }
  if(room==='icehouse' && lines[0]==='你沿楼梯走了下去。' && lines[1]?.startsWith('这间地下室') &&
      lines[2]?.startsWith('灰色的光'))return [lines.slice(effects?1:0,3).join(''),...lines.slice(3)];
  if(room==='hallway' && lines[0]==='你一步步爬上楼梯。' && lines[1]?.startsWith('这条短走廊'))
    return [lines.slice(effects?1:0,2).join(''),...lines.slice(2)];
  return lines;
}

// A route caption commits a move. Protect the actual silhouettes as well
// as doorways, e.g. the paper next to the closet and the kitchen shelf.
export function houseMarkerObstacles(room,targets){
  if(!rooms.has(room))return [];
  const boxes=[];
  for(const target of targets){
    const shape=target.pointerShape;
    if(!shape || shape.priority<1 || target.kind==='ranch_outside_door')continue;
    if(shape.kind==='ellipse'){
      const {x,y,rx,ry}=shape;
      boxes.push({left:x-rx-2,right:x+rx+2,top:y-ry-2,bottom:y+ry+2});
    }
    for(const points of shape.polygons??(shape.points?[shape.points]:[])){
      const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
      boxes.push({left:Math.min(...xs)-2,right:Math.max(...xs)+2,top:Math.min(...ys)-2,bottom:Math.max(...ys)+2});
    }
  }
  return boxes;
}
