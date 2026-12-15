import {roadrunnerView} from './roadrunner-story.js';
import {southeastGateClosed} from './southeast-gate.js';
import {reservoirViews} from './reservoir-observation.js';
// Object names are kept separate from commands so water and the reservoir can
// have different close views while sharing one optical focus.
const bil=(en,cn)=>en+'\n\n'+cn;
const yard='front_yard',deck='front_deck',corner='nw_ranch';
const east='se_ranch',west='sw_ranch',insideEast='se_yard',insideWest='sw_yard';
const southernCorner=room=>room===east||room===west;
const westernGate=room=>room===west||room===insideWest;
const gateClosed=s=>westernGate(s.room)?!s.hasFlag('sw_yard_iron_gate_open'):southeastGateClosed(s);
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
export function yardFocusId(id,room){
  if(id==='gate'&&westernGate(room))return 17;
  return (objects[id]??southernObjects[id])?.focus;
}
const southernObjects={
  gate:{en:'iron gate',cn:'铁门',focus:15,names:['iron gate','gate','铁门','大门']},
  path:{en:'path',cn:'小径',focus:14,names:['path','paths','road','小径','小路','土路','路']},
  mountains:{en:'mountains',cn:'远山',focus:10,names:['mountains','mountain','远山','山脉']},
  desert:{en:'desert',cn:'沙漠',focus:16,names:['desert','沙漠','荒漠']},
  windmill:{en:'windmill',cn:'风车',names:['windmill','风车']},
  foothills:{en:'foothills',cn:'山麓',names:['foothills','山麓']},
  stairway:{en:'stairway',cn:'台阶',names:['stairway','台阶']},
  cement:{en:'cement reservoir',cn:'水泥蓄水池',names:['cement reservoir','水泥蓄水池']},
  icehouse:{en:'icehouse',cn:'冰库',names:['icehouse','冰库']},
  tower:{en:'tower',cn:'远塔',focus:18,names:['tower','塔','远塔','高塔']},
  ground:{en:'ground',cn:'地面',names:['ground','地面']},
  southwest:{en:'southwest corner',cn:'西南角',names:['southwest corner','西南角']},
};
const southernNames=new Map(Object.entries(southernObjects).flatMap(([id,spec])=>spec.names.map(name=>[name,id])));
const byName=new Map(Object.entries(objects).flatMap(([id,spec])=>spec.names.map(name=>[name,id])));
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const quiet=bil("You don't hear anything unusual.",'你没有听见什么异样的动静。');
const noGlasses=bil("You can't see any binoculars here.",'这里看不到望远镜。');
const holdGlasses=bil("You'd have to be holding the pair of binoculars to do that.",'得先把那副望远镜拿在手里，才能这么做。');
const deckTargets=new Set(['house','wall','ramp','deck','left','right']);
const yardTargets=new Set(['house','wall','ramp','deck','reservoir','water']);
const cornerTargets=new Set(['house','wall','road']);
const southTargets=new Set(['house','wall','path','gate','mountains','desert']);
const visibleTargets={[yard]:yardTargets,[deck]:deckTargets,[corner]:cornerTargets,
  [east]:southTargets,[west]:new Set([...southTargets,'tower']),[insideEast]:new Set(['gate']),
  [insideWest]:new Set([...southTargets,'tower','ground','ramp','deck'])};
function getTarget(room,text){
  const name=text.trim().replace(/^the /,'').replace(/ of the /,' of ');
  if(southernCorner(room)||room===insideEast||room===insideWest){
    if(name==='tin roof'||name==='adobe walls'||name==='adobe')return name.split(' ')[0];
    const local=southernNames.get(name);
    if(local)return local;
  }
  return byName.get(name);
}

export function parseRanchYardObservation(s,raw){
  if(!visibleTargets[s.room])return null;
  const input=raw.trim().toLowerCase();
  if(southernCorner(s.room)||s.room===insideWest){
    const view=/^look (n|ne|e|se|s|sw|w|nw)$/.exec(input);
    if(view)return {type:'simple',verb:'yard_direction',noun:view[1]};
  }
  if(input==='listen'||input==='听听')return {type:'simple',verb:'yard_listen',noun:'surroundings'};
  let verb,noun;
  const through=input.match(/^(?:look at |examine )(.+?) (?:through|with) (?:the )?(?:pair of )?binoculars$/)
    ||input.match(/^look through (?:the )?(?:pair of )?binoculars at (.+)$/)
    ||input.match(/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(.+)$/);
  if(through){verb='focus';noun=getTarget(s.room,through[1]);}
  else{
    const match=input.match(/^(examine|x|look at|look over|look inside|look through|look in|listen to|read) (.+)$/)
      ||input.match(/^(观察|查看|往里看|透过|贴近听|倾听|阅读)(.+)$/);
    if(!match)return null;
    noun=getTarget(s.room,match[2]);
    const action=match[1];
    if(['read','阅读'].includes(action))verb='read';
    else if(['listen to','贴近听','倾听'].includes(action))verb='listen';
    else if(['look inside','look through','look in','往里看','透过'].includes(action))verb='inside';
    else verb='examine';
  }
  if(!noun||(s.room===insideEast&&noun!=='gate'))return null;
  if(noun==='ground'&&verb!=='focus'&&(!roadrunnerView(s).visible||s.roomItems().length))return null;
  if(noun==='gate'&&verb!=='read')return {type:'simple',verb:'yard_'+verb,noun};
  if(noun==='road' && s.room!==corner)return null;
  if(s.room===corner && (!cornerTargets.has(noun)||!['focus','examine'].includes(verb)))return null;
  if(verb==='read'&&!['left','right','sign','door'].includes(noun))return null;
  if(verb==='listen'&&!['left','right','door'].includes(noun))return null;
  if(verb==='inside'&&!['left','right','house','reservoir','door'].includes(noun))return null;
  return {type:'simple',verb:'yard_'+verb,noun};
}

export function freeRanchYardObservation(s,cmd){
  if(cmd?.type==='direction'&&westernGate(s.room)&&gateClosed(s)&&
    (s.room===west?['ne','in']:['sw','out']).includes(cmd.dir))return bil('The iron gate is closed.','铁门关着。');
  if(!cmd?.verb?.startsWith('yard_')||!visibleTargets[s.room]||cmd.noun==='surroundings')return null;
  const id=cmd.noun;
  if(cmd.verb==='yard_direction')return null;
  if(id==='tin'||id==='adobe')return bil('[The word "'+id+'" isn\'t in the vocabulary that you can use.]','[这里不能使用“'+id+'”这个词。]');
  if(id==='water'&&(southernCorner(s.room)||s.room===insideWest))return bil('[To what are you referring?]','[你指的是什么？]');
  if(id==='door'&&s.room===deck)return bil('Which door do you mean, the right door or the left door?','你指哪扇门，右门还是左门？');
  if(!visibleTargets[s.room].has(id)){
    const spec=objects[id]??southernObjects[id],sense=cmd.verb==='yard_listen'?'hear':'see';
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
function focus(s,e,id){
  const spec=objects[id]??southernObjects[id],setting=yardFocusId(id,s.room);
  if(!s.carrying('binoculars')&&!s.wearing('binoculars')){e.print(holdGlasses);return;}
  if(id==='ground'){e.print(bil("The pair of binoculars won't focus that closely.",'距离太近，望远镜对不上焦。'));return;}
  const change=s.cnt('binoculars_shore_target')!==setting||s.hasFlag('binoculars_focused_on_roadrunner');
  s.setCnt('binoculars_shore_target',setting);s.clearFlag('binoculars_focused_on_roadrunner');
  const barren=id==='desert'||id==='mountains';
  const en=id==='tower'?'Peering closely, you can see that the searchlight is still shining on the tower.':barren?'Peering closely, you can see that the '+(id==='desert'?'desert is':'mountains are')+' barren and featureless.':'It appears much closer now.';
  const cn=id==='tower'?'仔细望去，探照灯依然照在塔上。':barren?'仔细望去，'+spec.cn+'一片荒芜，看不出有什么特别之处。':'眼前的景物近了许多。';
  e.print(bil((change?'You focus the binoculars on the '+spec.en+'. ':'')+en,
    (change?'你把望远镜对准'+spec.cn+'，调好焦距。':'')+cn));
}
export function handleRanchYardObservation(s,e,cmd){
  if(!cmd?.verb?.startsWith('yard_')||!visibleTargets[s.room])return false;
  const verb=cmd.verb.slice(5),id=cmd.noun,onDeck=s.room===deck;
  if(id==='surroundings'){e.print(quiet);return true;}
  if(verb==='direction'){
    if(s.room===insideWest){
      const visible={n:['hallway','走廊'],ne:['ranch house','牧场房屋'],sw:['iron gate','铁门']};
      const [en,cn]=visible[id]??['stone wall','石墙'];
      e.print(bil('You see the '+en+' that way.','往那边看，能看见'+cn+'。'));
      return true;
    }
    e.print(id===(s.room===east?'nw':'ne')?bil('You see the iron gate that way.','往那边看，能看见铁门。'):
      bil('You see the desert that way.','往那边望去是一片沙漠。'));
    return true;
  }
  if(verb==='focus'){focus(s,e,id);return true;}
  if(id==='gate'){
    const shut=gateClosed(s);
    if(verb==='inside')e.print(shut?bil('The iron gate is closed.','铁门关着。'):limited);
    else if(verb==='listen')e.print(bil('At the moment, the iron gate is silent.','此刻，铁门那边没有动静。'));
    else e.print(shut?bil('It looks as if the iron gate is closed.','铁门关着。'):bil('It looks as if the iron gate is open.','铁门开着。'));
    return true;
  }
  if(id==='left'||id==='right'){observeDoor(s,e,verb,id);return true;}
  if(verb==='inside'){
    e.print(id==='reservoir'?reservoirViews.inside:limited);return true;
  }
  switch(id){
    case 'path':
    case 'desert':e.describeRoom();break;
    case 'tower':e.print(bil('The tower is a gray finger on the horizon.','远塔像一根灰色的手指，竖在地平线上。'));break;
    case 'ground':e.print(bil('You see a roadrunner on the ground.','你看见一只走鹃站在地上。'));break;
    case 'mountains':e.print(bil('The mountains loom on the eastern horizon.','群山隐隐耸立在东方的地平线上。'));break;
    case 'house': {
      const detail=onDeck?[' Two doors lead inside.','两扇门通往屋内。']
        :s.room===insideWest?[' A hallway opens to the north.','北面是走廊的入口。']
        :s.room===yard||s.room===east?[' A deck is attached to the front.','屋前连着一座平台。']:['',''];
      e.print(bil('The ranch house is squat and ugly, with adobe walls and a cheap tin roof.'+detail[0],
        '牧场房屋低矮丑陋，墙用土坯砌成，屋顶覆着廉价铁皮。'+detail[1]));
      break;
    }
    case 'road':
      e.print(bil('The paved road leads northeast towards the tower, and bends east along the north side of the stone wall.',
        '铺面公路向东北通往高塔，沿石墙北侧向东拐去。'));break;
    case 'wall':
      e.print(bil('The stone wall is three or four feet high. It completely surrounds the ranch house.','石墙高三四英尺，把牧场房屋围了一圈。'));break;
    case 'ramp':
      e.print(onDeck||s.room===insideWest?bil('The gentle ramp leads down to the front yard.','缓坡向下通往前院。'):bil('The gentle ramp leads up to the deck.','缓坡向上通往平台。'));break;
    case 'reservoir':
      e.print(reservoirViews.reservoir);break;
    case 'water':
      e.print(reservoirViews.water);break;
    case 'deck':
      if(onDeck)e.describeRoom();else e.print(limited);
      break;
    default:return false;
  }
  return true;
}
