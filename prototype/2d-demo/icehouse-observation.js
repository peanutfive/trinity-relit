// Light through the stairwell is part of the room. In the original the
// portable noun "light" can instead refer to the decaying splinter.
const bil=(en,cn)=>en+'\n\n'+cn;
const answers={
  bottom:bil("You're already at the bottom of the stairway.",'你已经在楼梯底下了。'),
  inside:bil("You can't look inside a stairway.",'你没法往楼梯里面看。'),
  behind:bil("There's nothing behind the stairway.",'楼梯后面什么也没有。'),
  limited:bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。'),
  ceiling:bil("You don't see anything unusual about the ceiling.",'天花板看不出什么异样。'),
  touch:bil("Fiddling with the ceiling wouldn't do anything useful.",'摸索天花板也没什么用。'),
  ground:bil("Fiddling with the ground wouldn't do anything useful.",'在地上摸索也没什么用。'),
  plain:bil("You don't see anything unusual.",'你没看出什么异样。'),
  read:bil('How can you read a splinter?','木片怎么读呢？'),
  under:bil("You don't see anything unusual under the floor.",'地板下面没什么异样。'),
  smell:bil("You don't smell anything unusual.",'你没闻到什么异味。'),
  impossible:bil("That's impossible.",'那不可能。'),
  splinter:bil('The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.',
    '木片约一英尺长，边缘闪烁着腐朽的诡异磷光。'),
  feel:bil('The splinter feels old and squishy.','木片摸起来又朽又软。'),
  dank:bil('The splinter is dank with corruption.','木片散发出一股潮湿的腐朽气味。'),
  quiet:bil('At the moment, the splinter is silent.','此刻，木片没有发出声响。'),
  off:bil("You couldn't turn that off.",'你没法把它关掉。'),
  on:bil("You couldn't turn that on.",'你没法把它打开。'),
  holding:bil("You're already holding the splinter.",'木片已经在你手里了。')
};
const view=id=>({type:'simple',verb:'ice_view',reply:answers[id]});
const missing=reply=>({type:'simple',verb:'ice_missing',reply});
const absent=new Map([
  ['daylight',bil('[The word "daylight" isn\'t in the vocabulary that you can use.]','[这里不能使用“daylight”这个词。]')],
  ['cellar',bil("You can't see any cellar here.",'这里看不到地窖。')],
  ['gray light',bil("You can't see any gray light here.",'这里看不到那样的灰光。')],
  ['door',bil("You can't see any door here.",'这里看不到门。')],
  ['chamber',bil("You can't see any chamber here.",'这里看不到那样的房间。')]
]);
const verbs=new Map([
  ['read','read'],
  ['examine','splinter'],['touch','feel'],['smell','dank'],['listen to','quiet'],
  ['turn off','off'],['turn on','on'],['take','take'],['查看','splinter'],['观察','splinter'],
  ['触摸','feel'],['摸','feel'],['闻','dank'],['倾听','quiet'],['拿起','take']
]);
function woodCommand(s,text){
  const match=/^(examine|touch|smell|listen to|turn off|turn on|take|read) (light|splinter)$/.exec(text)
    ||/^(查看|观察|触摸|摸|闻|倾听|拿起)(木片|光源|光)$/.exec(text);
  if(!match)return null;
  const action=verbs.get(match[1]);
  const wood=match[2]==='splinter'||match[2]==='木片';
  if(!s.has('splinter')&&!s.inRoom('splinter')){
    const sense=action==='quiet'?'hear':action==='dank'?'smell':'see';
    const cn=sense==='hear'?'听不到':sense==='smell'?'闻不到':'看不到';
    return missing(bil("You can't "+sense+' any '+(wood?'splinter':'light')+' here.',
      '这里'+cn+(wood?'木片。':'那样的光源。')));
  }
  // Keep the usual weight limits and item transfer on the normal take path.
  if(action==='take')return s.has('splinter')?view('holding'):{type:'simple',verb:'take',noun:'splinter'};
  return view(action);
}
export function parseIcehouse(s,raw){
  if(s.room!=='icehouse')return null;
  const text=raw.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  const wood=woodCommand(s,text);
  if(wood)return wood;
  const subject=/^examine (.+)$/.exec(text)?.[1];
  if(absent.has(subject))return missing(absent.get(subject));
  if(['examine room','examine icehouse','search icehouse','look in icehouse','查看冰库'].includes(text))return {type:'meta',cmd:'look'};
  if(/^look over (?:stairs|stairway)$/.test(text))return {type:'simple',verb:'examine',noun:'stairs'};
  if(text==='look in darkness')return {type:'simple',verb:'hall_view',noun:'darkness'};
  if(text==='touch ground')return view('ground');
  if(text==='search ceiling')return view('plain');
  if(/^(?:look (?:down|under) (?:stairs|stairway)|查看楼梯下方|往楼梯下看)$/.test(text))return view('bottom');
  if(/^(?:look (?:in|into|through|inside) (?:stairs|stairway))$/.test(text))return view('inside');
  if(/^look behind (?:stairs|stairway)$/.test(text))return view('behind');
  if(/^(?:look up (?:stairs|stairway)|look out(?:side)?|examine hallway|向楼梯上看|往外看)$/.test(text))return view('limited');
  if(['examine ceiling','查看天花板','观察天花板'].includes(text))return view('ceiling');
  if(['touch ceiling','触摸天花板'].includes(text))return view('touch');
  if(['look under floor','查看地板下面'].includes(text))return view('under');
  if(['smell','闻闻'].includes(text))return view('smell');
  if(text==='take ice')return view('impossible');
  return null;
}

export function icehouseChoices(s,input){
  if(s.room!=='icehouse'||s.dead)return [];
  if(input==='look up')return [
    {id:'ice-stairs',label:'沿楼梯往上看',command:'look up stairs'},
    {id:'ice-bottom',label:'看看梯脚',command:'look under stairs'}
  ];
  if(input==='touch wall')return [{id:'ice-ceiling',label:'抬眼看天花板',command:'examine ceiling'}];
  if(input==='examine ceiling')return [{id:'ice-quiet',label:'屏息听听',command:'listen to ceiling'}];
  if(input==='look')return [
    {id:'ice-floor',label:'低头看',command:'look down'},
    {id:'ice-smell',label:'闻一闻',command:'smell'}
  ];
  if(input==='examine floor')return [{id:'ice-under',label:'查看下方',command:'look under floor'}];
  if(input==='examine splinter'&&(s.has('splinter')||s.inRoom('splinter')))return [
    ...(s.inRoom('splinter')?[{id:'ice-pickup',label:'捡起来',command:'take splinter'}]:[]),
    {id:'ice-touch',label:'摸一摸',command:'touch splinter'},
    {id:'ice-dank',label:'闻一闻',command:'smell splinter'}
  ];
  return [];
}
