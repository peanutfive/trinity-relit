import {vertexGnomonView,vertexShadowView} from './islet-shadow.js';
import {arborLight} from './arbor-light-state.js';
import {bogLogView} from './bog-log-story.js';

// Keep special control modes (the ferry, crypt, animal handling) separate.
export const dialWalk = s=>s.chapter==='wabe' &&
  ['meadow','summit','bottom_of_stairs','vertex','south_bog','north_bog',
   'forest_clearing','trellises','arborvitaes_n','arborvitaes_s','arboretum',
   'north_arbor','south_arbor','top_of_arbor','waterfall'].includes(s.room);
export const canSelectNearby=s=>s.chapter==='prologue'||dialWalk(s);

export function wabeClue(s,observed,canReturn=false){
  if(!dialWalk(s))return;
  const tried=observed.has('vertex:threads-mismatch') && s.has('gnomon');
  const mount=vertexGnomonView(s);
  const fits=tried && mount.holeThread===mount.boltThread;
  switch(s.room){
    case 'meadow':
      return observed.has('meadow:sundial')?'记下日晷的形状。往东走，石阶通向高处。':'刚才那声轻响是从草地中央传来的。靠近石台，看看阳光照到了哪里。';
    case 'summit':return '灌木丛挡住了正前方。沿着它的边缘找路，往南能回到草地。';
    case 'bottom_of_stairs':
      if(fits)return '再看一眼崖壁上的石阶。高处那枚螺孔现在是哪边旋的？';
      if(tried)return '石阶往南是两座一模一样的棚架。那里的小路会一直通向原来的方向吗？';
      return '顺着崖壁往上看，走到石阶脚下试试。';
    case 'forest_clearing':return '北侧的雾里有潮湿的木头气味。树丛往东渐渐收拢成拱形。';
    case 'north_bog':return '沿雾气往南走是另一片沼泽。东南边能看见石阶。';
    case 'trellises':
      if(fits)return '往北就能回到石阶。对照一下刚才的变化。';
      if(s.visited.has('top_of_arbor')&&!arborLight(s)&&!s.has('splinter'))
        return '树墙深处不透光。西北方的湿地里，有什么能在暗处发亮？';
      return '两座拱门并排立着。顺着两条向南分开的小路走，它们会在哪里相遇？';
    case 'arborvitaes_n':case 'arborvitaes_s':
      return '树墙挡住了直路。沿弯道往里走，另一边有一片空地。';
    case 'arboretum':
      if(!s.hasFlag('arbor_sculpture_examined'))return '两条隧道之间有东西在闪光。看看底座上刻着什么。';
      if(fits)return '底座上的字和来时一样吗？想想留在外面的东西，再看看随身带的那一件。';
      if(s.flipped)return '从年号读起。刚才走过的那一圈，让什么变了？';
      return '记下底座上文字的顺序。沿一边上去，再从另一边下来试试。';
    case 'north_arbor':case 'south_arbor':
      return '脚下的坡道转了个弯。明处通向雕塑，暗处还在往上攀。';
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
      if(mount.controls){
        const shadow=vertexShadowView(s);
        if(!observed.has('vertex:ring'))return '看清铜环上的箭头，再对照指针投下的影子。两者指在同一处吗？';
        if(!shadow.leverUp)return '影子停下了。看清影尖和刻痕之间还差多少。';
        return '铜环转一格，影子挪多少？再看看旁边的拉杆。';
      }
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
  'vertex:hole':[245,123], 'vertex:sundial':[214,114], 'vertex:lever':[183,117],
  'vertex:ring':[291,141], 'vertex:fixed-gnomon':[241,104], 'vertex:dial-gnomon':[262,131],
  'arboretum:sculpture':[240,107],'waterfall:spray':[126,69],'waterfall:steps':[212,45],
  'waterfall:water':[103,54],'waterfall:mushroom':[350,105],
  'meadow:sundial':[245,118], 'south_bog:log':[316,115], 'south_bog:heap':[316,118],
};
export function dialFocus(target){
  const point=target.visualOptions?.drawAt || focusPoints[target.id];
  if(!point)return target;
  return {...target,focusPoint:point};
}
