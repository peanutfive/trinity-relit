import {roadrunnerView} from './roadrunner-story.js';

// Local vocabulary: a missing target fails before the turn, whereas
// inspecting the dog, building or sky lets the scene advance normally.
const responses=new Map(),views=new Map(),missing=new Map();
function view(id,words,en,cn){
  responses.set(id,en+'\n\n'+cn);
  for(const word of words)views.set(word,id);
}
view('pet',['touch dog','pet dog','摸狗','摸牧羊犬','抚摸牧羊犬'],
  "The German shepherd curls its lip and rumbles at your touch. But you didn't wake it up... this time.",
  '你的手刚碰到牧羊犬，它就龇了龇牙，喉咙里发出低鸣。不过这一次……你没把它弄醒。');
view('near',['go to dog','靠近狗','靠近牧羊犬'],'But the German shepherd is right here.','牧羊犬就在你眼前。');
view('under',['look under dog','看狗身下'],"You don't see anything unusual under the German shepherd.",'牧羊犬身下没什么异样。');
view('back',['look behind dog','看狗身后'],"There's nothing behind the German shepherd.",'牧羊犬身后什么也没有。');
view('inside',['look in dog','看狗肚子里面'],"You're a tourist, not a surgeon.",'你是游客，又不是外科医生。');
view('structure_back',['look behind blockhouse','看碉堡后面'],"There's nothing behind the blockhouse.",'碉堡后面什么也没有。');
view('foundation',['look under blockhouse','看碉堡底下'],"You don't see anything unusual under the blockhouse.",'碉堡底下没什么异样。');
view('structure_touch',['touch blockhouse','摸碉堡'],"Fiddling with the blockhouse wouldn't do anything useful.",'摆弄碉堡也没什么用。');
view('lamp_back',['look behind searchlight','看探照灯后面'],"There's nothing behind the searchlight.",'探照灯后面什么也没有。');
view('roof',['look up at roof','仰望屋顶'],"You can't look up a blockhouse.",'你没法顺着碉堡往上看。');
view('sky',['look up','抬头看','向上看'],"You don't see anything unusual.",'你没看出什么异样。');
view('ground',['look down','examine ground','向下看','低头看','查看地面'],'You see a roadrunner on the ground.','你看见地上有一只走鹃。');
view('road',['look northeast','look ne','向东北看','往东北看'],'You see the southwest road that way.','往那边望去，能看到西南公路。');
view('sand',['look north','look n','look east','look e','look southeast','look se','look south','look s',
  'look southwest','look sw','look west','look w','look northwest','look nw',
  ...['北','东','东南','南','西南','西','西北'].flatMap(dir=>['向'+dir+'看','往'+dir+'看'])],
  'You see the desert that way.','往那边望去，是一片荒漠。');
for(const [noun,cn,words] of [
  ['searchlight','探照灯',['listen to searchlight','听探照灯']],
  ['blockhouse','碉堡',['listen to blockhouse','听碉堡']],
  ['southwest road','西南公路',['listen to road','听公路']],
  ['roadrunner','走鹃',['listen to roadrunner','listen to bird','听走鹃']],
])view('listen_'+noun.replace(' ','_'),words,'At the moment, the '+noun+' is silent.','此刻，'+cn+'没有发出声响。');

for(const [noun,cn] of [['chain','链子'],['window','窗户'],['wall','墙'],['door','门']]){
  const reply="You can't see any "+noun+" here.\n\n这里看不到"+cn+'。';
  missing.set(noun==='door'?'open door':'examine '+noun,reply);
  missing.set(noun==='door'?'开门':'查看'+cn,reply);
}
missing.set('touch chain',missing.get('examine chain'));
for(const [noun,cn] of [['leash','拴绳'],['collar','项圈'],['fleas','跳蚤']]){
  const response='[The word "'+noun+'" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“'+cn+'”这个词。]';
  missing.set('examine '+noun,response);missing.set('查看'+cn,response);
}
export const observationEvents=Array.from(responses,([id,text])=>({
  id:'blockhouse_detail_'+id,match:{verb:['blockhouse_detail'],noun:[id]},text,
}));
export function parseDetail(s,raw){
  const text=raw.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ').replace(/\b(?:german )?shepherd$/,'dog');
  const command=(verb,noun)=>({type:'simple',verb,noun});
  if(missing.has(text))return command('blockhouse_missing',text);
  if(['examine roof','enter blockhouse','look in blockhouse','look inside blockhouse','查看屋顶','进入碉堡','往碉堡里看'].includes(text))
    return command('examine','blockhouse');
  if(['examine beam','examine light','查看光束'].includes(text))return command('examine','searchlight');
  if(['listen to dog','听牧羊犬','听狗'].includes(text))return command('shepherd_sound','dog');
  if(['talk to dog','speak to dog','hello dog','dog, hello','call dog','ask dog about bird',
    '轻唤牧羊犬','轻唤狗','和狗说话','和牧羊犬说话'].includes(text))return command('shepherd_voice','soft');
  if(['shout','大喊'].includes(text))return command('shepherd_voice','shout');
  if(['wake dog','shout at dog','叫醒狗','叫醒牧羊犬'].includes(text))return command('shepherd_voice','loud');
  const id=views.get(text);
  if(!id)return null;
  if((id==='ground'||id==='listen_roadrunner')&&!roadrunnerView(s).visible)return null;
  return command('blockhouse_detail',id);
}
export const missingDetail=cmd=>cmd.verb==='blockhouse_missing'?missing.get(cmd.noun):null;
