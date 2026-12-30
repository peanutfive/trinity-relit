import {ferryView} from './ferry-state.js';
import {keyRoad} from './roadrunner-story.js';
import {wallTargets} from './ranch-wall.js';
import {markName} from './dial-inspection.js';
import {vertexGnomonView,vertexShadowView,projectedDoorView,moorDoorOpen} from './islet-shadow.js';
import {tundraDoorView} from './tundra-door.js';
import {barrowView} from './barrow-story.js';
import {arborLight} from './arbor-light-state.js';
import {bogLogView} from './bog-log-story.js';

// Keep special control modes (the ferry, crypt, animal handling) separate.
export const dialWalk = s=>s.chapter==='wabe' &&
  ['meadow','summit','bottom_of_stairs','vertex','south_bog','north_bog',
   'forest_clearing','trellises','arborvitaes_n','arborvitaes_s','arboretum',
   'north_arbor','south_arbor','top_of_arbor','waterfall'].includes(s.room);
export const canSelectNearby=s=>s.chapter==='prologue'||s.room==='islet'||s.room==='sand_bar'||
  (s.room==='the_river'&&ferryView(s).docked&&!ferryView(s).onboard)||dialWalk(s)||s.room==='cliff_edge'||
  (s.chapter==='desert' && (s.room==='shack'||s.room==='base_of_tower'||keyRoad(s)))||
  (s.chapter==='ranch' && (s.room==='windmill'||s.room==='underwater'||!!wallTargets[s.room]))||
  (s.chapter==='ranch' && s.room==='assembly_room' && s.hasFlag('ranch_snake_gone'))||
  (s.chapter==='wabe' && ['ossuary','barrow','ice_cavern','cottage'].includes(s.room))||
  (s.room==='orbit_space'&&s.hasFlag?.('orbit_free_arrival'))||
  (['playground','shelter'].includes(s.room)&&s.hasFlag?.('japan_air_landed'));

export function canReadBolt(s){
  return s.chapter==='wabe' && s.has('gnomon') &&
    (dialWalk(s) || ['the_bend','moor'].includes(s.room)) &&
    (s.room!=='top_of_arbor'||Boolean(arborLight(s)));
}

export function wabeFeedback(s,item,target){
  if(s.chapter!=='wabe'||item!=='gnomon')return;
  if(target.id==='meadow:sundial')return '这里已经有一枚指针了。';
  if(['vertex:sundial','vertex:ring'].includes(target.id))return '螺栓沿着盘面滑开了。靠近盘心再看看。';
}

// Reflection and optional hints use the same landmarks. The paths stay
// fixed even when the dial is mirrored.
const projections={
  2:['waterfall','瀑布旁的巨菌','西边的沼泽能听到水声。'],
  4:['ossuary','墓地深处的巨菌','西边的水声上方有一片墓地。'],
  6:['wabe_mesa','台地上的巨菌','远处的高台上有一片阴影。'],
  8:['herb_garden','药草园里的巨菌','断崖上的小屋后面能闻到草药味。'],
  10:['moor','荒野上的巨菌','东边的路绕过弯道，通向荒野。'],
  12:[null,'河心的小岛','东南边传来渡船的水声。'],
};
// Only the stopped, live projection lights the threshold. Old saves can
// have open doors unrelated to the shadow, so check both ends.
export function thresholdMark(s,object){
  if(s.chapter!=='wabe' || !['mushroom_gate','mesa_door','tundra_gate'].includes(object.kind))return;
  const open=object.kind==='mesa_door'?object.actions?.some(a=>a.command==='in'):object.visualOptions?.open;
  if(!open)return;
  const v=vertexShadowView(s);
  if(v.leverUp||!v.centered||projections[v.sector]?.[0]!==s.room||!vertexGnomonView(s).controls)return;
  if(projectedDoorView(s,s.room).open)return v.symbol;
}
// A glimpse of the terrain in the polished brass, never an extra room
// visit. A preview is not an alignment. Spent doors leave no reflection.
export function shadowLandmark(s){
  if(s.room!=='vertex'||!vertexGnomonView(s).controls)return null;
  const v=vertexShadowView(s);
  const site=projections[v.sector];
  if(v.leverUp||!v.centered||!site)return null;
  const [room]=site;
  if(room && projectedDoorView(s,room).gone)return null;
  return room||'the_river';
}

function shadowClue(s){
  const v=vertexShadowView(s);
  if(v.leverUp){
    if(s.room==='vertex')return '影尖还在慢慢移动。看看铜环左边的拉杆，它和脚下的振动有什么关系？';
    if(s.room==='bottom_of_stairs')return '地上的长影还在移动。高处的拉杆能让它停下来吗？';
    return;
  }
  const site=v.centered && projections[v.sector];
  if(!site){
    if(['vertex','bottom_of_stairs'].includes(s.room))return v.centered?
      '影尖停下了，正对欧米伽。山下没有白门落在影子里。试转到另一道刻痕看看。':
      '影子停下了，影尖却偏离了刻痕。拨动铜环，试试另一格。';
    return;
  }
  const [room,landmark,approach]=site;
  if(room && projectedDoorView(s,room).gone){
    if(['vertex','bottom_of_stairs',room].includes(s.room))return '影子又落在'+landmark+'上。那扇白门已经消失了，换一道刻痕看看。';
    return;
  }
  if(s.room==='vertex')return '影尖停下了，正对'+markName(v.symbol)+'。顺着长影往山下看，影子落在'+landmark+'上。';
  if(s.room==='bottom_of_stairs')return (s.flipped?approach.replace(/[东西]/g,d=>d==='东'?'西':'东'):approach)+'长影的一端落在'+landmark+'上。';
  if(room==='ossuary'){
    if(s.room==='waterfall')return '抬头看水帘边，石阶一路通向高处。长影越过瀑布，落在山后。';
    if(s.room==='cemetery')return '长影越过石棺，消失在北边的墓道里。里面一点光也没有。';
    if(s.room==='barrow')return barrowView(s).dark?'墓道里没有一点光。南边的墓地还有天光。':'顺着墓道往北看，远处的天光下散着白骨。';
    if(s.room===room)return '菌柄上的白门朝里敞着。影尖在门槛上截断了。';
  }
  if(['herb_garden','ossuary','moor','waterfall','chasms_brink','wabe_mesa'].includes(s.room) && s.room!==room){
    return '这里没有影尖。长影停在'+landmark+'上，白门会跟着影子改变吗？';
  }
  if(room==='waterfall'){
    const wrapped=s.hasFlag('giant_bubble_wrapped');
    if(s.room==='promontory'&&!wrapped)return s.hasFlag('giant_bubble_dish')?
      '别急着爬出去。等男孩把泡泡棒浸下来。':'男孩一口气就能吹出一个大泡泡。那碟子里站得下一个人吗？';
    if(s.room==='north_bog' && !wrapped && s.visited.has('waterfall'))
      return (s.flipped?'东南':'西南')+'方的白门还开着。往北看，岬角上飘起的泡泡里裹着空气。';
    const approach={
      promontory:'趁泡膜还没破，往南穿过沼泽。',bluff:'西南方的深渊通往沼泽。',
      north_bog:s.flipped?'水声从东南方传来。':'水声从西南方传来。',south_bog:s.flipped?'循着东边的水声走。':'循着西边的水声走。',forest_clearing:s.flipped?'东北方传来水声。':'西北方传来水声。',
      trellises:(s.flipped?'东北':'西北')+'方的沼泽里水声更响。',the_bend:s.flipped?'水声在石阶以东。':'水声在石阶以西。',cottage:'屋外的断崖下，沿深渊往西就是沼泽。',
    }[s.room];
    if(approach)return approach+'留意水帘旁被长影罩住的巨菌。';
    if(s.room===room)return s.hasFlag('giant_bubble_wrapped')?'看向水帘旁的菌柄，影尖正好压在门槛上。':
      '白门开了。门那头没有空气。岬角的肥皂膜能兜住些什么？';
  }
  if(room==='moor'){
    if(s.room==='the_bend')return '影子越过弯道，伸进'+(s.flipped?'西':'东')+'边的荒野。';
    if(s.room===room && moorDoorOpen(s)){
      if(s.carrying('umbrella')&&s.hasFlag('umbrella_open'))return '伞面比门框还宽。能先把它收起来吗？';
      return '影尖落在白门上。门后风声呼啸，手边有没有能兜住风的东西？';
    }
  }
}

export function wabeClue(s,observed,canReturn=false){
  if(s.chapter!=='wabe')return;
  const returning=s.hasFlag('ossuary_door_spent');
  if(s.itemLoc?.lemming==='cage' && s.has('cage') && s.hasFlag('herb_door_spent')){
    if(s.room==='herb_garden')return '笼里传来窸窣声。门闩还扣着。沿着药草间的小径，能回到小屋的后门。';
    if(s.room==='cottage')return '笼里的旅鼠在拱门闩。前门外是断崖，沿着来路可以回到日晷。';
  }
  if(s.room==='cottage' && s.has('skink')){
    if(!s.inPocket('skink'))return '它挣扎得厉害，再做一件事就会松手。口袋里倒是一直很安稳。';
    if(s.itemLoc.cage==='cottage' || s.has('cage'))return '口袋里传来窸窣声。看看它的身子有多细，再看看笼条之间的空隙。';
    return '它在口袋里动了动。拿出来之前，先看看身边有没有能安放它的地方。';
  }
  if(s.room==='herb_garden'){
    const door=tundraDoorView(s);
    if(door.gone)return '菌柄上已经找不到门缝。看看篱笆角落的枯枝堆，或沿小路回屋。';
    if(door.legacyGround)return door.open?'菌柄上有一扇敞开的白门。':'白门关着。看看日晷指向哪里。';
    if(door.open)return vertexShadowView(s).leverUp?
      '门缝亮起来了，地上的长影还在移动。它会在这里停多久？':
      '菌柄上的白门敞开了，门槛上正好压着影尖。';
    return '白门关着。看看脚边，日晷投下的影尖落在这儿了吗？';
  }
  if(s.room==='ossuary' && returning){
    if(!barrowView(s).carriedLight)return s.has('lantern')?'洞里一点光也没有。看看灯笼的开关。':'南边的洞口漆黑一片。先找一找能带进去的光源。';
    if(!s.has('key_barrow') && s.itemLoc?.key_barrow==='ossuary_fingers')
      return s.hasFlag('ossuary_bones_searched')?'骨堆里伸出一只手，指节之间还夹着什么？':'光照在森森白骨上。哪一堆像是埋着什么？';
    return '南边小径的尽头沉在阴影里。回到墓道，留意北隧道旁的岩壁。';
  }
  if(s.room==='barrow'){
    const v=barrowView(s);
    if(v.dark && s.has('lantern'))return '手边的灯笼没有亮。摸摸开关，留意还有没有电。';
    if(v.dark && v.gateClosed)return '铁门已经落下，北侧隧道通向露天的纳骨堂。';
    if(!v.dark && v.slopeOpen)return '脚下的冷气从哪里来？地面陷下去的地方还在冒雾。';
    if(!v.dark && v.keyFitted)return '北隧道旁，露出墙面的钥匙柄上有一圈磨痕。它还能活动吗？';
    if(!v.dark && s.has('key_barrow'))return '铁门上只有尖刺。看看北侧隧道右边，哪里有容得下钥匙的孔？';
    if(!v.dark && returning && !v.keyOnWight)return s.inRoom('key_barrow')?'借着光看看脚边，别落下刚才那把钥匙。':'北边的天光下，那堆白骨里还藏着什么？';
  }
  if(s.room==='ice_cavern' && s.hasFlag('barrow_used_slope'))
    return '顺着冰面上的反光往左看。洞口那头传来水声。';
  if(vertexGnomonView(s).controls){
    const clue=shadowClue(s);
    if(clue)return clue;
  }
  if(s.room==='cottage'){
    if(s.hasFlag('cottage_back_open'))return '从后门透进来一股药草的气味。看看门外种了什么。';
    if(s.hasFlag('cottage_wall_map_studied'))return '墙上的旧地图记着走过的路。两扇门里，哪一扇背后还没有足迹？';
    return '炉火照着墙上一张旧地图。图上的线条和走过的路似乎有些眼熟。';
  }
  if(!dialWalk(s))return;
  const tried=observed.has('vertex:threads-mismatch') && s.has('gnomon');
  const mount=vertexGnomonView(s);
  const fits=tried && mount.holeThread===mount.boltThread;
  switch(s.room){
    case 'meadow':
      return observed.has('meadow:sundial')?'记下日晷的形状。往东走，石阶通向高处。':'刚才那声轻响是从草地中央传来的。靠近石台，看看阳光照到了哪里。';
    case 'summit':return '往南能回到草地。沿山脊走到'+(s.flipped?'西':'东')+'边，山腰的小路分成了两条。';
    case 'bottom_of_stairs':
      if(fits)return '再看一眼崖壁上的石阶。高处那枚螺孔现在是哪边旋的？';
      if(tried)return '石阶往南是两座一模一样的棚架。那里的小路会一直通向原来的方向吗？';
      return '顺着崖壁往上看，走到石阶脚下试试。';
    case 'forest_clearing':return '北侧的雾里有潮湿的木头气味。树丛往'+(s.flipped?'西':'东')+'渐渐收拢成拱形。';
    case 'north_bog':return '沿雾气往南走是另一片沼泽。'+(s.flipped?'西南':'东南')+'边能看见石阶。';
    case 'trellises':
      if(fits)return '往北就能回到石阶。对照一下刚才的变化。';
      if(s.visited.has('top_of_arbor')&&!arborLight(s)&&!s.has('splinter'))
        return '树墙深处不透光。'+(s.flipped?'东北':'西北')+'方的湿地里，有什么能在暗处发亮？';
      return '两座拱门并排立着。顺着两条向南分开的小路走，它们会在哪里相遇？';
    case 'arborvitaes_n':case 'arborvitaes_s':
      return '树墙挡住了直路。沿弯道往里走，另一边有一片空地。';
    case 'arboretum':
      if(!s.hasFlag('arbor_sculpture_examined'))return '两条隧道之间有东西在闪光。看看底座上刻着什么。';
      if(fits)return '底座上的字和来时一样吗？想想留在外面的东西，再看看随身带的那一件。';
      if(s.flipped)return '从年号读起。刚才走过的那一圈，让什么变了？';
      return '记下底座上文字的顺序。沿一边上去，再从另一边下来试试。';
    case 'north_arbor':return '远端的拱门通向雕塑。转过身，脚下的坡道还在往高处延伸。';
    case 'south_arbor':return '背后的亮处通向雕塑。顺着坡道往前，枝叶在头顶渐渐合拢。';
    case 'top_of_arbor':
      if(!arborLight(s))return '这里没有一点光。沿坡道向北或向南摸索，留心哪一边是来路。';
      if(s.inRoom('axe')&&!s.hasFlag('arbor_axe_moved'))return '借着微光看树干。那道银白的反光会跟着树叶一起晃动吗？';
      return '两条坡道都能下去。还记得你是从哪边上来的吗？';
    case 'waterfall':
      if(s.hasFlag('waterfall_opening_found'))return '水帘边缘露出了岩壁。沿着刚才看到的缺口试试。';
      return observed.has('waterfall:water')?'站到水帘边，看看飞溅的水沫后面。':'走近瀑布看看。水幕两侧有什么不同？';
    case 'south_bog':
      if(s.inRoom('splinter'))return '雾里有一点幽绿的磷光。靠近散开的腐木看看。';
      if(s.has('splinter'))return '看看木片在暗处还会不会发光。';
      if(bogLogView(s).intact)return observed.has('south_bog:log')?'木头已经裂开，稍一用力会怎样？':'雾气最浓的地方，有一截朽木横在脚边。';
      return;
    case 'vertex':{
      if(mount.onDial)return '刚才的金属声来自盘面。小心别把松脱的零件落在这里。';
      if(!observed.has('vertex:hole'))return '从外沿往盘心看。那里有个很小的凹口。';
      if(s.has('gnomon')){
        if(observed.has('vertex:threads-mismatch') && mount.holeThread!==mount.boltThread)
          return '螺纹的方向正好相反。留心沿途那些能让左右位置颠倒的地方。';
        return '把指针底端和盘心放在一起看。两边的螺纹朝哪边旋？';
      }
      if(['the_wabe','long_water'].includes(s.itemLoc?.gnomon)){
        const where=s.itemLoc.gnomon==='the_wabe'?'花园的日晷上还有一枚指针。':'撞车时，日晷指针掉在了长水湖岸。';
        return where+(canReturn?'可在菜单的「探索进度」里回到上车前。':'可以读取穿门前的进度，看看指针底部的螺纹。');
      }
      return '盘心有螺纹。即使没有合适的零件，外圈也可以单独试一试。';
    }
  }
}

// One cue on the arrival line, independent of language and of how quickly
// the ending pages were advanced. It never advances the game clock.
export const meadowGustLine=line=>/gnomon on the sundial wobbles|日晷上的指针微微晃动/.test(line);
export function meadowWobble(t){
  if(t<0 || t>=1.8)return 0;
  return -.22*Math.sin(t*13)*Math.exp(-1.85*t)*(1-t/1.8);
}

export function threadDetail(s,command){
  if(command==='examine bolt' && canReadBolt(s))return {boltThread:vertexGnomonView(s).boltThread};
  if(s.room!=='vertex')return null;
  const {boltThread,holeThread,installed,onDial}=vertexGnomonView(s);
  if(installed)return null;
  if(command==='examine hole')return {holeThread};
  if(command==='examine bolt'&&(s.has('gnomon')||onDial||s.inRoom('gnomon')))return {boltThread};
  if(command==='put gnomon in hole' && s.carrying('gnomon') && holeThread!==boltThread)
    return {boltThread,holeThread};
  return null;
}

const focusPoints={
  'barrow:keyhole':[277,65],'barrow:fitted-key':[288,57],'barrow:slope':[240,152],
  'barrow:door':[240,247],'barrow:north':[240,59],'ossuary:opening':[240,261],
  'ossuary:bones':[135,57],'ice_cavern:exit':[47,91],'ice_cavern:icicles':[266,66],
  'vertex:hole':[245,123], 'vertex:sundial':[214,114], 'vertex:lever':[183,117],
  'vertex:ring':[291,141], 'vertex:fixed-gnomon':[241,104], 'vertex:dial-gnomon':[262,131],
  'arboretum:sculpture':[240,107],'waterfall:spray':[126,69],'waterfall:steps':[212,45],
  'waterfall:water':[103,54],'waterfall:mushroom':[350,105],
  'meadow:sundial':[245,118], 'south_bog:log':[316,115], 'south_bog:heap':[316,118],
};
export function dialFocus(target){
  if(target.focusPoint)return target;
  const art=target.visualOptions?.art;
  if(target.kind==='cottage_cage' && art)return {...target,focusPoint:[art.x,art.y-art.height/2-1]};
  if(target.kind==='cottage_cage_door')return {...target,focusPoint:[target.pointerShape.x,target.pointerShape.y-2]};
  const point=target.visualOptions?.drawAt || focusPoints[target.id];
  if(!point)return target;
  return {...target,focusPoint:Array.isArray(point)?point:[point.x,point.y]};
}
