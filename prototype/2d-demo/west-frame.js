import {roadrunnerView} from './roadrunner-story.js';

// Keep the frame and its suspended barrel distinct from the distant tower.
const phrases=new Map();
export const frameEvents=[];
function view(id,commands,en,cn){
  for(const cmd of commands)phrases.set(cmd,id);
  frameEvents.push({id:'west_frame_'+id,match:{verb:['west_detail'],noun:[id]},text:en+'\n\n'+cn});
}
for(const [part,name] of [['framework','钢架'],['barrel','悬筒']]){
  view(part+'_climb',['climb '+part,'爬'+name,'攀爬'+name],
    "It doesn't look as if there's any way to climb onto the "+part+'.','看来没办法爬上'+name+'。');
  view(part+'_below',['look under '+part,'看'+name+'下面','查看'+name+'下方'],
    "You don't see anything unusual under the "+part+'.',name+'底下没什么异样。');
  view(part+'_behind',['look behind '+part,'看'+name+'后面'],
    "There's nothing behind the "+part+'.',name+'后面什么也没有。');
  view(part+'_sound',['listen to '+part,'听'+name,'倾听'+name],
    'At the moment, the '+part+' is silent.','此刻，'+name+'没有发出声响。');
  view(part+'_touch',['touch '+part,'摸'+name,'触碰'+name],
    "Fiddling with the "+part+" wouldn't do anything useful.",'摆弄'+name+'也没什么用。');
}
view('inside',['look in barrel','look inside barrel','往悬筒里看'],
  "If there's any way into this oversized barrel, you sure can't find it.",'这只巨筒就算有入口，你也没能找到。');
view('sky',['look up','抬头看'],"You don't see anything unusual.",'你没看出什么异样。');
view('ground',['look down','低头看'],'You see a roadrunner on the ground.','你看见地上有一只走鹃。');
view('listen',['listen','听听四周','倾听'],"You don't hear anything unusual.",'你没听到什么异常的动静。');

export function parseWestFrame(s,raw){
  if(s.room!=='west_of_tower')return null;
  const text=raw.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  if(['examine steel','look inside framework','look in framework','查看钢梁','往钢架里看'].includes(text))
    return {type:'simple',verb:'examine',noun:'framework'};
  const noun=phrases.get(text);
  if(!noun||noun==='ground'&&!roadrunnerView(s).visible)return null;
  return {type:'simple',verb:'west_detail',noun};
}
