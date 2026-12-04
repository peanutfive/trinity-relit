import {hiveOpeningView} from './hive-opening.js';
import {cageView} from './cottage-cage.js';

const words=(en,cn)=>en+'\n\n'+cn;
const hive=words('The gray mass of the beehive hangs down from the overhanging cliff. A dark opening in the bottom is low enough to reach.',
  '灰色的蜂巢从头顶凸出的岩壁上垂下来。巢底有个黑洞，位置很低，伸手就能够到。');
const unseen=words("You can't see any bees at the moment. But their buzz is making your ears ring.",
  '眼下看不见蜜蜂，可它们的嗡嗡声震得你耳朵发响。');
const hum=words("The faint buzzing sound from the hive is magnified by the cliff's acoustics into a loud, frightening drone.",
  '蜂巢里微弱的嗡嗡声在岩壁间回荡，放大成一阵响亮、骇人的低鸣。');
const ringing=words('Their buzz is making your ears ring.','嗡嗡声震得你耳朵发响。');
const sweet=words('The beehive fills the air with a sweet odor.','蜂巢散发的甜香弥漫在空气中。');
const clues=[
  words('"Milk and honey, fresh whole lizard," squawks the magpie.','“牛奶和蜂蜜，新鲜整只的蜥蜴。”喜鹊嘎嘎地叫道。'),
  words('The magpie makes a croaking sound.','喜鹊嘎地叫了一声。'),
  words('"Fresh whole lizard. Awk!"','“新鲜整只的蜥蜴。嘎！”'),
  words('"Killed in the light of a crescent moon," squawks the magpie.','“弯月的清光下杀的。”喜鹊嘎嘎地叫道。'),
  words('"Awk! Mix \'em with a pinch o\' garlic. Awk!"','“嘎！掺上一撮蒜。嘎！”'),
  words('"Then stand back! \'Cause it go BOOM. Awk!"','“然后往后站！它会砰地炸开。嘎！”'),
];

// The ordinary cliff visit reveals a low opening and the amplified buzz.
// Seeing a flying swarm would require a separate encounter.
export function hiveObservationView(s){
  const cliff=s?.room==='under_cliff';
  const cage=s?.room==='cottage'?cageView(s):null;
  return {hiveVisible:cliff,beesVisible:hiveOpeningView(s).beeVisible,buzzAudible:cliff,
    magpieAudible:Boolean(cage?.magpie&&(cage.here||cage.held))};
}

const closeLook=[
  {id:'hive-opening',label:'看看巢口',command:'examine opening'},
  {id:'hive-bees',label:'找找蜜蜂',command:'examine bees'},
  {id:'hive-listen',label:'听听巢里的声音',command:'listen to hive'},
  {id:'hive-listen-bees',label:'细听蜂鸣',command:'listen to bees'},
  {id:'hive-smell',label:'闻一闻',command:'smell hive'},
];
export function hiveObservationChoices(s){
  return hiveObservationView(s).hiveVisible?closeLook:[];
}

const commands={
  hive:['examine hive','examine beehive','看蜂巢','观察蜂巢','查看蜂窝'],
  opening:['examine opening','examine hole','看巢口','观察洞口'],
  bees:['examine bees','examine bee','look at bees','看蜜蜂','观察蜂群'],
  hum:['listen','listen to hive','listen to beehive','listen to opening','听','听蜂巢','听巢内'],
  buzz:['listen to bee','listen to bees','听蜂群','听蜜蜂','听蜂鸣'],
  smell:['smell','smell hive','smell beehive','smell bees','闻蜂巢','闻蜂窝','闻一闻'],
  honey:['examine honey','查看蜂蜜','看蜂蜜'],
  magpie:['listen to magpie','listen to bird','听喜鹊','听喜鹊说话'],
  ask:['ask magpie about honey','问喜鹊蜂蜜','向喜鹊打听蜂蜜'],
};
const ids=new Map(Object.entries(commands).flatMap(([id,forms])=>forms.map(form=>[form,id])));
export function parseHiveObservation(s,text){
  if(s?.room!=='under_cliff'&&s?.room!=='cottage')return null;
  const id=ids.get(text.replace(/\bthe /g,''));
  if(!id || ((id==='magpie'||id==='ask')!==(s.room==='cottage')))return null;
  if(id==='hive'||id==='bees')return {type:'simple',verb:'examine',noun:id};
  return {type:'simple',verb:'observe_hive_story',noun:id};
}

export function freeHiveObservation(s,cmd){
  if(cmd?.verb!=='observe_hive_story')return null;
  if(s.room==='under_cliff' && cmd.noun==='honey')
    return words("You can't see any honey here.",'这里看不见蜂蜜。');
  if(s.room==='cottage' && !hiveObservationView(s).magpieAudible){
    if(cmd.noun==='magpie')return words("You can't hear any magpie here.",'这里听不见喜鹊。');
    if(cmd.noun==='ask')return words("Those things aren't here.",'它们不在这里。');
  }
  return null;
}

const observations={hive,opening:hive,bees:unseen,hum,buzz:ringing,smell:sweet};
export function handleHiveObservation(s,e,cmd){
  const familiar=s.room==='under_cliff' && cmd?.verb==='examine' && ['hive','bees'].includes(cmd.noun);
  if(!familiar && cmd?.verb!=='observe_hive_story')return false;
  const view=hiveObservationView(s);
  if(view.beesVisible && cmd.noun==='bees')e.print(words('You see only one bee here.','这里看得见的蜜蜂只有一只。'));
  else if(view.hiveVisible && Object.hasOwn(observations,cmd.noun))e.print(observations[cmd.noun]);
  else if(view.magpieAudible&&cmd.noun==='magpie'){
    const index=s.cnt('magpie_listened_lines')%clues.length;
    e.print(clues[index]);s.setCnt('magpie_listened_lines',index+1);
  }else if(view.magpieAudible&&cmd.noun==='ask')e.print(words('"Ask magpie about honey! Awk!"','“问喜鹊蜂蜜！嘎！”'));
  else return false;
  return true;
}
