import {vertexGnomonView,vertexShadowView} from './islet-shadow.js';
import {bogLogView} from './bog-log-story.js';

// Keep special control modes (the ferry, crypt, animal handling) separate.
export const dialWalk = s=>s.chapter==='wabe' &&
  ['meadow','summit','bottom_of_stairs','vertex','south_bog','north_bog'].includes(s.room);
export const canSelectNearby=s=>s.chapter==='prologue'||dialWalk(s);

export function wabeClue(s,observed){
  if(!dialWalk(s))return;
  switch(s.room){
    case 'meadow':
      return observed.has('meadow:sundial')?'记下日晷的形状。往东走，石阶通向高处。':'刚才那声轻响是从草地中央传来的。靠近石台，看看阳光照到了哪里。';
    case 'summit':return '灌木丛挡住了正前方。沿着它的边缘找路，往南能回到草地。';
    case 'bottom_of_stairs':return '顺着崖壁往上看，走到石阶脚下试试。';
    case 'south_bog':
      if(s.inRoom('splinter'))return '雾里有一点幽绿的磷光。靠近散开的腐木看看。';
      if(s.has('splinter'))return '看看木片在暗处还会不会发光。';
      if(bogLogView(s).intact)return observed.has('south_bog:log')?'木头已经裂开，稍一用力会怎样？':'雾气最浓的地方，有一截朽木横在脚边。';
      return;
    case 'vertex':{
      const mount=vertexGnomonView(s);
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
  'meadow:sundial':[245,118], 'south_bog:log':[316,115], 'south_bog:heap':[316,118],
};
export function dialFocus(target){
  const point=focusPoints[target.id];
  if(!point)return target;
  return {...target,focusPoint:point};
}
