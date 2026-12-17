// Objects that span several rooms share a focus. Indoor walls are distinct
// from the stone wall surrounding the ranch.
const common=['floor','ground'];
export const interiorViews={
  se_room:new Set([...common,'front door','window']),
  bedroom:new Set(['window','corner','floor','room']),spare_room:new Set([...common,'window','screen door','map','wall']),
  bathroom:new Set([...common,'window','sink','bandage','wall','ceiling']),
  nw_room:new Set([...common,'window']),
  kitchen:new Set([...common,'window','outer door','stove pipes','wall','ceiling']),
  hallway:new Set([...common,'outer door','stairway','wall','ceiling']),
  icehouse:new Set([...common,'stairway','wall','ceiling']),
};

export const indoorSubjects={
  window:{en:'windows',cn:'窗户',focus:41},
  sink:{en:'sink',cn:'洗手池',focus:42},
  corner:{en:'corner',cn:'角落',focus:43},
  room:{en:'room',cn:'房间',focus:44},
  map:{en:'map',cn:'挂图',focus:45},
  bandage:{en:'bandage',cn:'绷带',focus:46},
  'screen door':{en:'screen door',cn:'纱门',focus:22},
  'front door':{en:'front door',cn:'前门',focus:23},
  floor:{en:'floor',cn:'地板',focus:24},
  'outer door':{en:'outer door',cn:'外门',focus:25},
  'stove pipes':{en:'stove pipes',cn:'炉管',focus:26},
  stairway:{en:'stairway',cn:'楼梯',focus:27},
  wall:{en:'wall',cn:'墙面',focus:28},
  ceiling:{en:'ceiling',cn:'天花板',focus:29},
  ground:{en:'ground',cn:'地面'},
  door:{en:'door',cn:'门'},
  light:{en:'light',cn:'光源'},
  steps:{en:'steps',cn:'台阶'},
  stairs:{en:'stairs',cn:'楼梯'},
};
const names=new Map(Object.entries(indoorSubjects).flatMap(([key,{en,cn}])=>[[en,key],[cn,key]]));
for(const [noun,id] of [['pipe','stove pipes'],['pipes','stove pipes'],['墙','wall'],['墙壁','wall'],['walls','wall']])
  names.set(noun,id);
export function indoorTarget(room,name){
  if(['window','windows','glass','窗','窗子','窗户','玻璃'].includes(name))
    return interiorViews[room].has('window')?'window':undefined;
  if(room==='spare_room'&&['screen door','screen','door','纱门','门'].includes(name))return 'screen door';
  if(room==='spare_room'&&name==='地图')return 'map';
  if(room==='bedroom'&&['area','区域'].includes(name))return 'room';
  if(room==='bedroom'&&['印迹','地板痕迹','痕迹'].includes(name))return 'corner';
  if(room==='bathroom'&&['basin','drain','mildew','排水口','霉斑','水池'].includes(name))return 'sink';
  const id=names.get(name);
  if(['bedroom','spare_room','bathroom'].includes(room))return interiorViews[room].has(id)?id:undefined;
  if(id==='door'){
    if(room==='se_room')return 'front door';
    if(room==='kitchen'||room==='hallway')return 'outer door';
  }
  if(id==='stairs'&&interiorViews[room].has('stairway'))return 'stairway';
  return id;
}
