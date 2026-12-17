// Both frames share their seal, but each pane remembers its own first inspection.
const windows=['window','windows','glass','窗','窗户','窗子','玻璃'];
const bil=(en,cn)=>en+'\n\n'+cn;
const sealed=bil('The windows are closed and sealed with tape.','两扇窗都关着，边缘用胶带封住了。');
const outside=bil("Little can be seen from where you're standing.",'从你站的地方往外看，看不清什么。');
const tapeOnly=bil("[You don't need to refer to the tape to complete this story.]",'[通关不需要指认这条胶带。]');
const scenery={
  listen:bil('At the moment, the windows are silent.','此刻，窗边没有动静。'),
  knock:bil("There's no point in doing that.",'敲玻璃也没什么用。'),
  touch:bil("Fiddling with the windows wouldn't do anything useful.",'摆弄窗户也没什么用。'),
  search:sealed,
  quiet:bil("You don't hear anything unusual.",'你没听见什么异响。'),
  floor:bil('At the moment, the floor is silent.','此刻，地板上没有动静。'),
  north:bil('You see the closet that way.','朝那边看，能看到壁橱。'),
  east:bil('You see the front door that way.','朝那边看，能看到前门。'),
  house:bil('You see the ranch house that way.','朝那边看，能看到牧场屋。'),
  up:bil("You don't see anything unusual.",'你没看到什么异常。'),
};
export function parseAssemblyView(s,text){
  if(s.room!=='assembly_room')return null;
  const key=text.replace(/\bthe /g,'');
  const view=noun=>({type:'simple',verb:'assembly_view',noun});
  if(/^(?:take|touch|pull|listen to|look under|knock on) tape$|^(?:拿|摸|拉|听|敲)(?:胶带|封条)$/.test(key))
    return view('tape');
  const pane=/^(listen to|knock on|touch|search|look through) (?:glass|windows?)$/.exec(key)
    ||/^(听|敲|摸|搜查|透过)(?:窗户|玻璃|窗)$/.exec(key);
  if(pane){
    if(pane[1]==='look through'||pane[1]==='透过')return {type:'simple',verb:'look',noun:'through window'};
    return view(({'listen to':'listen','knock on':'knock',听:'listen',敲:'knock',摸:'touch',搜查:'search'})[pane[1]]||pane[1]);
  }
  switch(key){
    case 'look down':case '低头看':return {type:'simple',verb:'bedroom_observe',noun:'floor',observation:'inspect'};
    case 'look north':case '向北看':return view('north');
    case 'look east':case '向东看':return view('east');
    case 'look west':case '向西看':case 'look south':case '向南看':return view('house');
    case 'look up':case '抬头看':return view('up');
    case 'listen to floor':case '听地板':return view('floor');
    case 'listen':case '静听':return view('quiet');
    default:return null;
  }
}
export function freeAssemblyView(s,cmd){
  return s.room==='assembly_room'&&cmd.verb==='assembly_view'&&cmd.noun==='tape'?tapeOnly:null;
}
export function sealedWindowChoices(s,input){
  if(s.room!=='assembly_room'||!s.hasFlag('ranch_snake_gone')||s.dead||s.hasFlag('ranch_snake_bitten'))return [];
  if(input==='examine tape')return [{id:'sealed-touch',label:'摸摸封条',command:'touch tape'}];
  if(!['examine window','look through window','open window'].includes(input))return [];
  return [
    {id:'sealed-listen',label:'贴窗听',command:'listen to window'},
    {id:'sealed-knock',label:'敲敲玻璃',command:'knock on glass'},
    {id:'sealed-tape',label:'查看封条',command:'examine tape'},
  ];
}
export const windowEvents=[
  {id:'assembly_examine_window',match:{verb:['examine'],noun:windows},text:sealed},
  {id:'assembly_look_through_window',match:{verb:['look'],noun:['through window','through the window','through windows','through the windows']},text:outside},
  {id:'assembly_open_window',match:{verb:['open'],noun:windows},
    text:bil('The tape on the windows prevents this.','窗上的胶带封得严实，窗户打不开。')},
  {id:'assembly_close_window',match:{verb:['close'],noun:windows},
    text:bil('The windows are already closed.','窗户已经关着了。')},
  {id:'assembly_examine_tape',match:{verb:['examine'],noun:['tape','胶带','封条']},
    text:bil("You don't see anything unusual about the tape.",'这胶带看起来没什么特别。')},
  ...Object.entries(scenery).map(([noun,text])=>({id:'assembly_view_'+noun,match:{verb:['assembly_view'],noun:[noun]},text})),
];
