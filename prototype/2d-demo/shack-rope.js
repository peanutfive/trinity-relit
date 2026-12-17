const bil=(en,cn)=>en+'\n\n'+cn;
const lines={
  rope:bil('The rope lies in a hopeless tangle at your feet.','脚边的绳子缠成一团，乱得没法理清。'),
  hardware:bil('The hardware is all tangled up in the rope.','滑轮和五金件全缠在绳子里了。'),
  pull:bil("You try to sort out the rope, but it's a hopeless tangle.",'你想把绳子理顺，可怎么也解不开这团乱结。'),
  lift:bil("You try to sort out the hardware, but it's a hopeless tangle.",'你想把五金件分开，可它们和绳子缠得太紧了。'),
  beneath:bil("You don't see anything unusual under the rope.",'绳子底下没什么异样。'),
  below:bil("You don't see anything unusual under the hardware.",'五金件底下没什么异样。'),
  behind:bil("There's nothing behind the rope.",'绳团后面什么也没有。'),
  loose:bil("You can't untie a rope.",'你没法解开绳子。'),
  feel:bil("Fiddling with the rope wouldn't do anything useful.",'拨弄绳子也没什么用。'),
  metal:bil("Fiddling with the hardware wouldn't do anything useful.",'摆弄这些五金件也没什么用。'),
  silent:bil('At the moment, the hardware is silent.','此刻，五金件没有发出声响。'),
};

const actions=new Map([
  ['examine rope','rope'],['查看绳团','rope'],['查看绳子','rope'],
  ['examine hardware','hardware'],['查看五金件','hardware'],['查看滑轮','hardware'],
  ['pull rope','pull'],['take rope','pull'],['move rope','pull'],['拉绳子','pull'],['拿绳子','pull'],
  ['take hardware','lift'],['move hardware','lift'],['拿滑轮','lift'],['拿五金件','lift'],
  ['look under rope','beneath'],['查看绳子下面','beneath'],
  ['look under hardware','below'],['查看滑轮下面','below'],
  ['look behind rope','behind'],['untie rope','loose'],['解开绳子','loose'],
  ['touch rope','feel'],['touch hardware','metal'],['listen to hardware','silent']
]);

export function parseShackRope(s,input){
  if(s.room!=='shack')return null;
  const text=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ')
    .replace(/\bropes$/,'rope').replace(/\bpulleys?$/,'hardware');
  const action=actions.get(text);
  return action?{type:'simple',verb:'tower_view',reply:lines[action]}:null;
}

export function ropeChoices(s,input){
  if(s.dead||s.room!=='shack')return [];
  if(input==='examine rope')return [
    {id:'rope-pull',label:'抽一抽绳头',command:'pull rope'},
    {id:'rope-under',label:'看绳团下面',command:'look under rope'}
  ];
  if(input==='examine hardware')return [
    {id:'hardware-pull',label:'拿起滑轮',command:'take hardware'},
    {id:'hardware-under',label:'看滑轮下面',command:'look under hardware'}
  ];
  return [];
}

export function ropeHotspots(){
  return [
    {id:'shack:rope',kind:'shack_tangle',label:'绳团',baked:true,x:87,y:169,radius:9,faceAt:[120,152],
      pointerShape:{kind:'ellipse',x:120,y:152,rx:19,ry:10,priority:1},
      actions:[{label:'查看绳团',command:'examine rope'}]},
    {id:'shack:hardware',kind:'shack_tangle',label:'滑轮',baked:true,x:179,y:169,radius:10,faceAt:[150,151],
      pointerShape:{kind:'ellipse',x:150,y:151,rx:12,ry:9,priority:1},
      actions:[{label:'查看滑轮',command:'examine hardware'}]}
  ];
}
