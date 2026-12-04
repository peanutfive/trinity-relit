// Object names are kept separate from commands so water and the reservoir can
// have different close views while sharing one optical focus.
const bil=(en,cn)=>en+'\n\n'+cn;
const yard='front_yard',deck='front_deck',corner='nw_ranch';
const objects={
  house:{en:'ranch house',cn:'牧场房屋',focus:3,names:['ranch house','house','ranch','牧场房屋','牧场房子','房屋','房子']},
  wall:{en:'stone wall',cn:'石墙',focus:4,names:['stone wall','wall','石墙','围墙']},
  road:{en:'paved road',cn:'铺面公路',focus:9,names:['road','paved road','公路','铺面公路']},
  ramp:{en:'ramp',cn:'坡道',focus:5,names:['ramp','坡道','缓坡']},
  deck:{en:'deck',cn:'前平台',focus:6,names:['deck','front deck','平台','前平台']},
  reservoir:{en:'reservoir',cn:'蓄水池',focus:1,names:['reservoir','pool','concrete sides','sides','sides of reservoir','wall of reservoir','水库','蓄水池','池壁','混凝土池壁']},
  water:{en:'reservoir',cn:'蓄水池',focus:1,names:['water','水面','池水']},
  left:{en:'left door',cn:'左门',focus:7,names:['left door','左门','左边的门']},
  right:{en:'right door',cn:'右门',focus:8,names:['right door','右门','右边的门']},
  door:{en:'door',cn:'门',names:['door','门']},
  sign:{en:'sign',cn:'告示牌',names:['sign','告示牌']},
};
const byName=new Map(Object.entries(objects).flatMap(([id,spec])=>spec.names.map(name=>[name,id])));
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const quiet=bil("You don't hear anything unusual.",'你没有听见什么异样的动静。');
const noGlasses=bil("You can't see any binoculars here.",'这里看不到望远镜。');
const holdGlasses=bil("You'd have to be holding the pair of binoculars to do that.",'得先把那副望远镜拿在手里，才能这么做。');
const deckTargets=new Set(['house','wall','ramp','deck','left','right']);
const yardTargets=new Set(['house','wall','ramp','deck','reservoir','water']);
const cornerTargets=new Set(['house','wall','road']);
const visibleTargets={[yard]:yardTargets,[deck]:deckTargets,[corner]:cornerTargets};
const getTarget=text=>byName.get(text.trim().replace(/^the /,'').replace(/ of the /,' of '));

export function parseRanchYardObservation(s,raw){
  if(!visibleTargets[s.room])return null;
  const input=raw.trim().toLowerCase();
  if(input==='listen'||input==='听听')return {type:'simple',verb:'yard_listen',noun:'surroundings'};
  let verb,noun;
  const through=input.match(/^(?:look at |examine )(.+?) (?:through|with) (?:the )?(?:pair of )?binoculars$/)
    ||input.match(/^look through (?:the )?(?:pair of )?binoculars at (.+)$/)
    ||input.match(/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(.+)$/);
  if(through){verb='focus';noun=getTarget(through[1]);}
  else{
    const match=input.match(/^(examine|x|look at|look over|look inside|look through|look in|listen to|read) (.+)$/)
      ||input.match(/^(观察|查看|往里看|透过|贴近听|倾听|阅读)(.+)$/);
    if(!match)return null;
    noun=getTarget(match[2]);
    const action=match[1];
    if(['read','阅读'].includes(action))verb='read';
    else if(['listen to','贴近听','倾听'].includes(action))verb='listen';
    else if(['look inside','look through','look in','往里看','透过'].includes(action))verb='inside';
    else verb='examine';
  }
  if(!noun)return null;
  if(noun==='road' && s.room!==corner)return null;
  if(s.room===corner && (!cornerTargets.has(noun)||!['focus','examine'].includes(verb)))return null;
  if(verb==='read'&&!['left','right','sign','door'].includes(noun))return null;
  if(verb==='listen'&&!['left','right','door'].includes(noun))return null;
  if(verb==='inside'&&!['left','right','house','reservoir','door'].includes(noun))return null;
  return {type:'simple',verb:'yard_'+verb,noun};
}

export function freeRanchYardObservation(s,cmd){
  if(!cmd?.verb?.startsWith('yard_')||!visibleTargets[s.room]||cmd.noun==='surroundings')return null;
  const id=cmd.noun;
  if(id==='door'&&s.room===deck)return bil('Which door do you mean, the right door or the left door?','你指哪扇门，右门还是左门？');
  if(!visibleTargets[s.room].has(id)){
    const spec=objects[id],sense=cmd.verb==='yard_listen'?'hear':'see';
    return bil("You can't "+sense+' any '+spec.en+' here.','在这里'+(sense==='hear'?'听不到':'看不到')+spec.cn+'。');
  }
  if(cmd.verb==='yard_focus'&&!s.has('binoculars')&&!s.inRoom('binoculars'))return noGlasses;
  return null;
}
function observeDoor(s,e,verb,side){
  const cn=objects[side].cn,opened=s.hasFlag('front_deck_'+side+'_door_open');
  if(verb==='listen'){
    e.print(bil('At the moment, the '+side+' door is silent.','此刻，'+cn+'后没有动静。'));return;
  }
  if(verb==='inside'){
    e.print(opened?limited:bil('The '+side+' door is closed.',cn+'关着。'));return;
  }
  if(side==='right'){
    e.print(bil('The words PLEASE WIPE FEET are scrawled across the top of the '+(opened?'open':'closed')+' right door.',
      '右门'+(opened?'开着':'关着')+'。门的上部潦草地写着“请擦净鞋底”。'));return;
  }
  if(verb==='read'){e.print(bil('How can you read a left door?','左门上有什么可读的？'));return;}
  e.print(bil('It looks as if the left door is '+(opened?'open.':'closed.'),opened?'左门开着。':'左门关着。'));
}
function focus(s,e,spec){
  if(!s.carrying('binoculars')&&!s.wearing('binoculars')){e.print(holdGlasses);return;}
  const change=s.cnt('binoculars_shore_target')!==spec.focus||s.hasFlag('binoculars_focused_on_roadrunner');
  s.setCnt('binoculars_shore_target',spec.focus);s.clearFlag('binoculars_focused_on_roadrunner');
  e.print(bil((change?'You focus the binoculars on the '+spec.en+'. ':'')+'It appears much closer now.',
    (change?'你把望远镜对准'+spec.cn+'，调好焦距。':'')+'眼前的景物近了许多。'));
}
export function handleRanchYardObservation(s,e,cmd){
  if(!cmd?.verb?.startsWith('yard_')||!visibleTargets[s.room])return false;
  const verb=cmd.verb.slice(5),id=cmd.noun,onDeck=s.room===deck;
  if(id==='surroundings'){e.print(quiet);return true;}
  if(verb==='focus'){focus(s,e,objects[id]);return true;}
  if(id==='left'||id==='right'){observeDoor(s,e,verb,id);return true;}
  if(verb==='inside'){
    e.print(id==='reservoir'?bil('The reservoir is filled to the brim with black, murky water.','蓄水池里盛满了黑沉浑浊的水。'):limited);return true;
  }
  switch(id){
    case 'house':
      e.print(bil('The ranch house is squat and ugly, with adobe walls and a cheap tin roof.'+
        (onDeck?' Two doors lead inside.':s.room===yard?' A deck is attached to the front.':''),
        '牧场房屋低矮丑陋，墙用土坯砌成，屋顶覆着廉价铁皮。'+(onDeck?'两扇门通往屋内。':s.room===yard?'屋前连着一座平台。':'')));break;
    case 'road':
      e.print(bil('The paved road leads northeast towards the tower, and bends east along the north side of the stone wall.',
        '铺面公路向东北通往高塔，沿石墙北侧向东拐去。'));break;
    case 'wall':
      e.print(bil('The stone wall is three or four feet high. It completely surrounds the ranch house.','石墙高三四英尺，把牧场房屋围了一圈。'));break;
    case 'ramp':
      e.print(onDeck?bil('The gentle ramp leads down to the front yard.','缓坡向下通往前院。'):bil('The gentle ramp leads up to the deck.','缓坡向上通往平台。'));break;
    case 'reservoir':
      e.print(bil('The reservoir resembles a big aboveground swimming pool, sixty feet long and thirty across, with tall concrete sides.','蓄水池像座大型地上游泳池，长六十英尺、宽三十英尺，四周是高高的混凝土池壁。'));break;
    case 'water':
      e.print(bil('You stand on tiptoe and peer into the reservoir. But little can be seen beneath the murky water.','你踮起脚朝蓄水池里看，浑浊的水下几乎什么也看不清。'));break;
    case 'deck':
      if(onDeck)e.describeRoom();else e.print(limited);
      break;
    default:return false;
  }
  return true;
}
