// Objects that span several rooms share a focus. Indoor walls are distinct
// from the stone wall surrounding the ranch.
const common=['floor','ground'];
export const interiorViews={
  se_room:new Set([...common,'front door','window']),
  bedroom:new Set(['window']),spare_room:new Set(['window','screen door']),
  nw_room:new Set([...common,'window']),
  kitchen:new Set([...common,'window','outer door','stove pipes','wall','ceiling']),
  hallway:new Set([...common,'outer door','stairway','wall','ceiling']),
  icehouse:new Set([...common,'stairway','wall','ceiling']),
};

export const indoorSubjects={
  window:{en:'windows',cn:'窗户',focus:41},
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
  if(room==='bedroom'||room==='spare_room')return undefined;
  const id=names.get(name);
  if(id==='door'){
    if(room==='se_room')return 'front door';
    if(room==='kitchen'||room==='hallway')return 'outer door';
  }
  if(id==='stairs'&&interiorViews[room].has('stairway'))return 'stairway';
  return id;
}
