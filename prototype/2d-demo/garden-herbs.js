const garden='herb_garden';
const bil=(en,cn)=>en+'\n\n'+cn;
const objects={
  herbs:['herbs','herb','rows','rows of herbs','plants','plant','neat rows','parallel rows','药草','草药','药草行','成排的药草'],
  thyme:['thyme','patch','patch of thyme','百里香','百里香丛'],
  refuse:['refuse','pile','pile of refuse','heap','stalk','stalks','dry stalks','杂物堆','枯枝堆','枯茎堆','废茎堆'],
  garden:['garden','herb garden','药草园','草药园'],
  air:['air','空气'],
};
const rancid=bil('You make out a distinctly rancid odor.','你闻到一股明显的酸败气味。');
const smells={
  herbs:rancid,garden:rancid,air:rancid,ambient:rancid,
  thyme:bil('The scent is vaguely aromatic.','有一股淡淡的芳香。'),
  refuse:bil('It smells just like a pile of refuse.','闻起来就是一堆废弃杂物的气味。'),
};
const descriptions={
  herbs:bil('The herbs are lovingly planted in neat, parallel rows.','药草被精心地种植在整齐的平行行列中。'),
  thyme:bil('The patch of thyme must have looked nice before the toadstool ruined it.','巨菌毁掉这片百里香以前，这里想必很好看。'),
};
const undisturbed={
  herbs:bil("It would be a shame to disturb the rows of herbs. They're so nice and symmetrical.",'这些药草栽得整齐对称，弄乱它们实在可惜。'),
  thyme:bil("Better not. There isn't much thyme left.",'还是算了。百里香所剩无几。'),
};

function parseHerbs(raw){
  const t=raw.trim().toLowerCase();
  if(['smell','sniff','闻','闻一闻'].includes(t))return {verb:'smell',noun:'ambient',word:'air'};
  const en=t.match(/^(smell|sniff|examine|look at|look in|look into|look inside|search|look under|dig in|eat|taste|touch) (?:the )?(.+)$/);
  const cn=t.match(/^(闻一闻|嗅一嗅|嗅|闻|观察|查看|看|翻查|翻看|挖|尝尝|触摸)(.+)$/);
  if(!en && !cn)return null;
  const [,action,object]=en||cn;
  const noun=Object.keys(objects).find(id=>objects[id].includes(object));
  if(!noun)return null;
  const word=en?object.split(' ').at(-1):noun;
  let verb='examine';
  if(['smell','sniff','闻一闻','嗅一嗅','嗅','闻'].includes(action))verb='smell';
  else if(['look under','dig in','eat','taste','挖','尝尝'].includes(action))verb='disturb';
  else if(action==='touch'||action==='触摸')verb='touch';
  return {verb,noun,word};
}

export function parseGardenHerbs(s,raw){
  if(s.room!==garden && s.room!=='cottage')return null;
  // The smell of the beds is perceptible before the clove itself is visible.
  // Once revealed, its existing item handler owns all its interactions.
  const clove=raw.trim().toLowerCase().match(/^(?:smell|sniff) (?:the )?(garlic|clove)$|^(?:闻一闻|嗅|闻)(蒜瓣|大蒜|蒜)$/);
  if(clove && !s.has('garlic') && !s.inRoom('garlic'))
    return {type:'simple',verb:'smell',noun:'garlic',gardenHerb:true,word:clove[1]||'garlic'};
  const action=parseHerbs(raw);
  if(!action)return null;
  const {verb,noun,word}=action;
  // Searching the heap belongs to the clove discovery. A legacy carried
  // thyme item outside its bed keeps the inventory's ordinary actions.
  if(verb!=='smell' && !['herbs','thyme'].includes(noun))return null;
  if(s.room!==garden && noun==='thyme' && s.has?.('thyme'))return null;
  return {type:'simple',verb,noun,gardenHerb:true,word};
}

export function freeGardenHerbs(s,cmd){
  if(!cmd?.gardenHerb)return null;
  if(cmd.noun==='garlic')return bil("You can't smell any "+cmd.word+" here.",'这里闻不到蒜瓣的气味。');
  if(s.room===garden)return null;
  if(cmd.noun==='air')return bil("You can't see the sky from here.",'从这里看不到天空。');
  if(['ambient','garden'].includes(cmd.noun))return null;
  const sense=cmd.verb==='smell'?'smell':'see';
  const name={herbs:'药草',thyme:'百里香',refuse:'枯枝堆'}[cmd.noun];
  return bil("You can't "+sense+" any "+cmd.word+" here.",'这里'+(sense==='smell'?'闻不到':'看不到')+name+'。');
}

export function handleGardenHerbs(s,e,cmd){
  if(!cmd?.gardenHerb)return false;
  const {verb,noun}=cmd;
  if(s.room==='cottage' && noun==='ambient'){
    e.print(bil('The hot, greasy odor makes your head spin.','炙热油腻的气味熏得你头晕。'));return true;
  }
  if(s.room!==garden && !(s.room==='cottage' && noun==='garden'))return false;
  if(verb==='smell')e.print(smells[noun]);
  else if(verb==='examine')e.print(descriptions[noun]);
  else if(verb==='disturb')e.print(undisturbed[noun]);
  else if(verb==='touch')e.print(noun==='thyme'
    ?bil("Fiddling with the patch of thyme wouldn't do anything useful.",'摆弄这片百里香也没有什么用。')
    :bil("Fiddling with the rows of herbs wouldn't do anything useful.",'摆弄这一行行药草也没有什么用。'));
  else return false;
  return true;
}

export function gardenHerbChoices(s,input){
  if(s.room!==garden || typeof input!=='string')return [];
  // After examining a bed, F tries to pick it. The herb patch remains in
  // place, so the player can still smell it then or after sifting the heap.
  const t=input.trim().toLowerCase().replace(/^(?:take|get|pick) /,'examine ')
    .replace(/^(?:采摘|摘取|采|摘|拿起|拿)/,'查看');
  const action=parseHerbs(t);
  if(action?.verb!=='examine' || !['herbs','thyme','refuse'].includes(action.noun))return [];
  if(action.noun==='thyme' && s.itemLoc?.thyme && s.itemLoc.thyme!==garden)return [];
  return [{id:'garden-smell',label:'闻一闻',command:'smell '+action.noun}];
}
