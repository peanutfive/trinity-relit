import {parseWallAction,handleWallAction} from './ranch-wall.js';
import {parseDeckSteps} from './deck-steps.js';
import {parseYardEdge} from './front-yard-edge.js';
import {interiorViews,indoorSubjects,indoorTarget} from './ranch-interior-optics.js';
import {floorDescription} from './ranch-bedroom-observation.js';
import {ROOMS} from '../js/data/ranch.js';
import {southeastGateClosed} from './southeast-gate.js';
import {reservoirViews} from './reservoir-observation.js';
// Object names are kept separate from commands so water and the reservoir can
// have different close views while sharing one optical focus.
const bil=(en,cn)=>en+'\n\n'+cn;
const yard='front_yard',deck='front_deck',corner='nw_ranch';
const east='se_ranch',west='sw_ranch',insideEast='se_yard',insideWest='sw_yard';
const north='ne_yard',back='back_yard',northeast='ne_ranch';
const perimeter=room=>room===corner||room===northeast||room===yard;
const eastSide=new Set([insideEast,deck,north]);
const sightlines={
  [yard]:{e:'reservoir',w:'house',nw:'wall',sw:'wall'},
  [corner]:{se:'gate',nw:'road'},
  [northeast]:{se:'reservoir',sw:'house',w:'road'},
  [back]:{ne:'house',se:'house',e:'screen door',s:'hallway',nw:'gate'},
  [insideWest]:{n:'hallway',ne:'house',sw:'gate'},
  [insideEast]:{n:'deck',nw:'house',se:'gate'},
  [deck]:{e:'ramp',sw:'left',nw:'right',w:'house'},
  [north]:{s:'deck',sw:'house',w:'outside door'},
};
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
const subject=(id,room)=>interiorViews[room]?indoorSubjects[id]:objects[id]??southernObjects[id];
export function yardFocusId(id,room){
  if(id==='gate'&&(room===back||room===corner))return 21;
  if(id==='gate'&&westernGate(room))return 17;
  return subject(id,room)?.focus;
}
const southernObjects={
  hallway:{en:'hallway',cn:'走廊',focus:20,names:['hallway','走廊']},
  'screen door':{en:'screen door',cn:'纱门',focus:22,names:['screen door','纱门']},
  corner:{en:'corner',cn:'角落',names:['corner','角落']},
  'outside door':{en:'outside door',cn:'外门',focus:19,names:['outside door','外门']},
  steps:{en:'steps',cn:'台阶',names:['steps']},
  stairs:{en:'stairs',cn:'楼梯',names:['stairs','楼梯']},
  slope:{en:'slope',cn:'斜坡',names:['slope','斜坡']},
  floor:{en:'floor',cn:'地板',focus:24,names:['floor','地板']},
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
const eastViews=['house','wall','deck','path','mountains','desert','tower','ground'];
const deckTargets=new Set([...eastViews,'ramp','left','right']);
const perimeterViews=['house','wall','road','mountains','ground'];
const southTargets=new Set(['ground','house','wall','path','gate','mountains','desert']);
const visibleTargets={[yard]:new Set([...perimeterViews,'ramp','deck','reservoir','water']),[deck]:deckTargets,[corner]:new Set([...perimeterViews,'gate','tower']),
  ...interiorViews,
  [northeast]:new Set([...perimeterViews,'reservoir','water']),
  [east]:southTargets,[west]:new Set([...southTargets,'tower']),[insideEast]:new Set([...eastViews,'gate']),
  [back]:new Set(['house','wall','gate','screen door','hallway','mountains','ground','path','tower']),
  [north]:new Set([...eastViews,'ramp','outside door']),
  [insideWest]:new Set([...southTargets,'tower','hallway','ramp','deck'])};
function getTarget(room,text){
  const name=text.trim().replace(/^the /,'').replace(/ of the /,' of ');
  if(interiorViews[room])return indoorTarget(room,name);
  if(perimeter(room)){
    // Inside the wall "road" denotes the path. Outside, even "path"
    // refers to the same paved road along the north and east sides of the wall.
    const id=southernNames.get(name)??byName.get(name);
    return id==='path'?'road':id;
  }
  if(room===back){
    if(['door','screen','门'].includes(name))return 'screen door';
    if(name==='dust')return name;
    return southernNames.get(name)??byName.get(name);
  }
  if(eastSide.has(room)){
    if(name==='platform'||name==='raised deck')return 'deck';
    if(name==='staircase')return name;
    if(room===north&&name==='door')return 'outside door';
  }
  if(southernCorner(room)||eastSide.has(room)||room===insideWest){
    if(name==='tin roof'||name==='adobe walls'||name==='adobe')return name.split(' ')[0];
    const local=southernNames.get(name);
    if(local)return local;
  }
  return byName.get(name);
}

const cornerDirections=new Map([
  ['north','n'],['northeast','ne'],['east','e'],['southeast','se'],['south','s'],['southwest','sw'],['west','w'],['northwest','nw'],
  ['北','n'],['东北','ne'],['东','e'],['东南','se'],['南','s'],['西南','sw'],['西','w'],['西北','nw']
]);

export function cornerChoices(s,input){
  if(s.dead||(s.room!==corner&&s.room!==back))return [];
  if(s.room===back&&input==='look')return [
    {id:'yard-nw',label:'望向西北',command:'look northwest'},
    {id:'yard-e',label:'望向东',command:'look east'},
    {id:'yard-s',label:'望向南',command:'look south'}
  ];
  if(input==='look')return [
    {id:'corner-nw',label:'望向西北',command:'look northwest'},
    {id:'corner-se',label:'望向东南',command:'look southeast'}
  ];
  if(input==='look northwest')return [{id:'corner-tower',label:'眺望远方',command:'examine tower'}];
  return [];
}

export function parseRanchYardObservation(s,raw){
  if(!visibleTargets[s.room])return null;
  const input=raw.trim().toLowerCase();
  const detail=parseDeckSteps(s,input)||parseYardEdge(s,input);
  if(detail)return detail;
  const wall=parseWallAction(s,input);
  if(wall)return wall;
  if(s.room===northeast&&/^(?:open (?:the )?(?:iron )?gate|打开铁门)$/.test(input))
    return {type:'simple',verb:'yard_examine',noun:'gate'};
  if(s.room===back){
    if(/^(?:search (?:the )?ground|搜寻地面)$/.test(input))return {type:'simple',verb:'yard_examine',noun:'ground'};
    if(/^(?:touch (?:the )?ground|触摸地面)$/.test(input))return {type:'simple',verb:'yard_touch',noun:'ground'};
    if(/^(?:look (?:toward|in) (?:the )?hallway|望向走廊)$/.test(input))return {type:'simple',verb:'yard_inside',noun:'hallway'};
    if(/^(?:listen to (?:the )?hallway|倾听走廊)$/.test(input))return {type:'simple',verb:'yard_listen',noun:'hallway'};
    if(input==='smell'||input==='闻闻')return {type:'simple',verb:'yard_smell',noun:'surroundings'};
    if(input==='examine patch')return {type:'simple',verb:'yard_examine',noun:'patch'};
    if(input==='enter hallway'||input==='进入走廊')return {type:'direction',dir:'s'};
    if(input==='look around')return {type:'simple',verb:'yard_around',noun:'surroundings'};
    if(input==='look into house')return {type:'simple',verb:'yard_inside',noun:'house'};
  }
  if(eastSide.has(s.room)||s.room===back||s.room===insideWest||southernCorner(s.room)||perimeter(s.room)){
    if(input==='look outside')return {type:'simple',verb:'yard_outside',noun:'surroundings'};
    if(['look up','抬头看'].includes(input))return {type:'simple',verb:'yard_up',noun:'sky'};
    if(['look down','低头看'].includes(input))return {type:'simple',verb:'yard_examine',noun:'ground'};
  }
  // Entering a named door is an action. Walking into it by direction
  // when closed is refused without advancing the clock.
  if(s.room===deck&&/^(?:enter (?:the )?left door|进入左门)$/.test(input))
    return s.hasFlag('front_deck_left_door_open')?{type:'direction',dir:'sw'}:{type:'simple',verb:'yard_inside',noun:'left'};
  if(s.room===yard){
    if(/^(?:(?:climb|go up|ascend) (?:the )?ramp|上坡|爬上坡道)$/.test(input))return {type:'direction',dir:'u'};
    if(/^(?:go down (?:the )?ramp|下坡)$/.test(input))return {type:'simple',verb:'yard_bottom',noun:'ramp'};
    if(/^(?:enter (?:the )?ramp|进入坡道)$/.test(input))return {type:'simple',verb:'yard_enter',noun:'ramp'};
  }
  if(eastSide.has(s.room)){
    if(input==='enter deck'||input==='进入平台'||(s.room===deck&&['get on deck','climb deck'].includes(input)))
      return {type:'simple',verb:'yard_enter',noun:'deck'};
    const climb=/^(?:climb|go up|go down) (?:the )?(steps|stairs|ramp)$/.exec(input);
    if(climb){
      if(climb[1]==='ramp'&&s.room!==insideEast){
        if(input.startsWith('go down'))return {type:'direction',dir:'d'};
        if(s.room===north)return {type:'direction',dir:'u'};
      }
      return {type:'simple',verb:'yard_climb',noun:climb[1]};
    }
  }
  if(southernCorner(s.room)||sightlines[s.room]){
    if(s.room===corner||s.room===back){
      const label=/^look ([a-z]+)$/.exec(input)?.[1]??/^向(.+)看$/.exec(input)?.[1];
      if(cornerDirections.has(label))return {type:'simple',verb:'yard_direction',noun:cornerDirections.get(label)};
    }
    const view=/^look (n|ne|e|se|s|sw|w|nw)$/.exec(input);
    if(view)return {type:'simple',verb:'yard_direction',noun:view[1]};
  }
  if(!['bedroom','spare_room'].includes(s.room)&&(input==='listen'||input==='听听'))return {type:'simple',verb:'yard_listen',noun:'surroundings'};
  let verb,noun;
  const through=input.match(/^(?:look at |examine )(.+?) (?:through|with) (?:the )?(?:pair of )?binoculars$/)
    ||input.match(/^look through (?:the )?(?:pair of )?binoculars at (.+)$/)
    ||input.match(/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(.+)$/);
  if(through){verb='focus';noun=getTarget(s.room,through[1]);}
  else{
    const match=input.match(/^(examine|x|look at|look over|look inside|look through|look into|look in|listen to|read) (.+)$/)
      ||input.match(/^(观察|查看|往里看|透过|贴近听|倾听|阅读)(.+)$/);
    if(!match)return null;
    noun=getTarget(s.room,match[2]);
    const action=match[1];
    if(['read','阅读'].includes(action))verb='read';
    else if(['listen to','贴近听','倾听'].includes(action))verb='listen';
    else if(['look inside','look through','look into','look in','往里看','透过'].includes(action))verb='inside';
    else verb='examine';
  }
  if(!noun||interiorViews[s.room]&&verb!=='focus')return null;
  if(noun==='bandage'&&s.itemAt('bandage')!=='ranch_basin')return null;
  if(through&&noun==='screen door'&&/^(?:the )?screen$/.test(through[1]))
    return {type:'simple',verb:'yard_focus',noun,implicit:true};
  if((s.room===yard||s.room===northeast)&&noun==='water'&&verb==='inside')verb='examine';
  if(s.room===back&&verb!=='focus'&&['screen door','gate','hallway','wall'].includes(noun))return null;
  if(noun==='outside door'&&verb!=='focus'&&input!=='examine outside door')return null;
  if(noun==='gate'&&verb!=='read')return {type:'simple',verb:'yard_'+verb,noun};
  if(noun==='road'&&!perimeter(s.room))return null;
  if(verb==='read'&&!['left','right','sign','door'].includes(noun))return null;
  if(verb==='listen'&&!['left','right','door'].includes(noun))return null;
  if(verb==='inside'&&!['left','right','house','reservoir','door'].includes(noun))return null;
  return {type:'simple',verb:'yard_'+verb,noun};
}

export function freeRanchYardObservation(s,cmd){
  if(cmd?.type==='direction'&&s.room===deck&&['sw','nw','in','w'].includes(cmd.dir)){
    const exit=ROOMS[deck].exits(s)[cmd.dir];
    if(!exit.when(s))return exit.fail;
  }
  if(cmd?.type==='direction'&&westernGate(s.room)&&gateClosed(s)&&
    (s.room===west?['ne','in']:['sw','out']).includes(cmd.dir))return bil('The iron gate is closed.','铁门关着。');
  if(cmd?.type==='direction'&&(s.room===north||s.room===insideEast||s.room===back||s.room===yard)){
    const exit=ROOMS[s.room].exits(s)[cmd.dir];
    if(exit?.to===s.room&&exit.fail)return exit.fail;
  }
  if(!cmd?.verb?.startsWith('yard_')||!visibleTargets[s.room]||cmd.noun==='surroundings')return null;
  const id=cmd.noun;
  if(cmd.verb==='yard_direction'||cmd.verb==='yard_up')return null;
  if(id==='patch'&&s.room===back)return bil("You can't see any patch here.",'这里看不到那块地方。');
  if(id==='outside door'&&cmd.verb==='yard_examine')return bil('[Please try to express that another way.]','[请换个说法。]');
  if(id==='gate'&&(s.room===northeast||s.room===deck||s.room===north))return bil("You can't see that here.",'在这里看不到它。');
  if(id==='tin'||id==='adobe'||id==='staircase'||id==='dust')return bil('[The word "'+id+'" isn\'t in the vocabulary that you can use.]','[这里不能使用“'+id+'”这个词。]');
  if(id==='water'&&(southernCorner(s.room)||s.room===insideWest))return bil('[To what are you referring?]','[你指的是什么？]');
  if(id==='door'&&s.room===deck)return bil('Which door do you mean, the right door or the left door?','你指哪扇门，右门还是左门？');
  if(!visibleTargets[s.room].has(id)){
    const spec=subject(id,s.room),sense=cmd.verb==='yard_listen'?'hear':'see';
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
function focus(s,e,id,implicit=false){
  const spec=subject(id,s.room),setting=yardFocusId(id,s.room);
  if(!s.carrying('binoculars')&&!s.wearing('binoculars')){e.print(holdGlasses);return;}
  if(id==='ground'){e.print(bil("The pair of binoculars won't focus that closely.",'距离太近，望远镜对不上焦。'));return;}
  const change=s.cnt('binoculars_shore_target')!==setting||s.hasFlag('binoculars_focused_on_roadrunner');
  s.setCnt('binoculars_shore_target',setting);s.clearFlag('binoculars_focused_on_roadrunner');
  const barren=id==='desert'||id==='mountains';
  const en=['stove pipes','window'].includes(id)?'They appear much closer now.':id==='tower'?'Peering closely, you can see that the searchlight is still shining on the tower.':barren?'Peering closely, you can see that the '+(id==='desert'?'desert is':'mountains are')+' barren and featureless.':'It appears much closer now.';
  const cn=id==='tower'?'仔细望去，探照灯依然照在塔上。':barren?'仔细望去，'+spec.cn+'一片荒芜，看不出有什么特别之处。':'眼前的景物近了许多。';
  e.print(bil((implicit?'[the screen door] ':'')+(change?'You focus the binoculars on the '+spec.en+'. ':'')+en,
    (implicit?'[纱门] ':'')+(change?'你把望远镜对准'+spec.cn+'，调好焦距。':'')+cn));
}
export function handleRanchYardObservation(s,e,cmd){
  if(cmd.verb==='deck_detail'||cmd.verb==='yard_detail'){e.print(cmd.reply);return true;}
  if(handleWallAction(s,e,cmd))return true;
  if(!cmd?.verb?.startsWith('yard_')||!visibleTargets[s.room])return false;
  const verb=cmd.verb.slice(5),id=cmd.noun,onDeck=s.room===deck;
  if(verb==='around'){e.describeRoom();return true;}
  if(verb==='outside'){e.print(bil("You're already outside.",'你已经在外面了。'));return true;}
  if(verb==='smell'){e.print(bil("You don't smell anything unusual.",'你没闻到什么异样的气味。'));return true;}
  if(verb==='touch'&&id==='ground'){e.print(bil("Fiddling with the ground wouldn't do anything useful.",'在地上摸索也没什么用。'));return true;}
  if(id==='hallway'&&s.room===back&&verb==='listen'){
    e.print(bil('At the moment, the hallway is silent.','走廊里静悄悄的。'));return true;
  }
  if(id==='surroundings'){e.print(quiet);return true;}
  if(verb==='up'){e.print(bil("You don't see anything unusual.",'你没看到什么异样。'));return true;}
  if(verb==='bottom'){e.print(bil("You're already at the bottom of the ramp.",'你已经在坡道底端了。'));return true;}
  if(verb==='enter'){
    if(id==='ramp'){e.print(bil("That's impossible.",'那不可能。'));return true;}
    e.print(onDeck?bil("You're already on the deck.",'你已经在平台上了。'):bil('[Which way do you want to go?]','[你想往哪边走？]'));
    return true;
  }
  if(verb==='climb'){e.print(bil("You're already at the top of the ramp.",'你已经在坡道顶端了。'));return true;}
  if(verb==='direction'){
    if(sightlines[s.room]){
      const target=sightlines[s.room][id]??(onDeck||perimeter(s.room)?'desert':'wall');
      const {en,cn}=objects[target]??southernObjects[target];
      e.print(bil('You see the '+en+' that way.','往那边看，能看见'+cn+'。'));
      return true;
    }
    e.print(id===(s.room===east?'nw':'ne')?bil('You see the iron gate that way.','往那边看，能看见铁门。'):
      bil('You see the desert that way.','往那边望去是一片沙漠。'));
    return true;
  }
  if(verb==='focus'){focus(s,e,id,cmd.implicit);return true;}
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
    case 'hallway':e.print(limited);break;
    case 'ground':e.print(floorDescription(s,true));break;
    case 'mountains':e.print(bil('The mountains loom on the eastern horizon.','群山隐隐耸立在东方的地平线上。'));break;
    case 'house': {
      const open=s.hasFlag('ne_yard_outside_door_open');
      const screenOpen=s.hasFlag('back_yard_screen_door_open');
      const detail=s.room===insideEast?[' A deck stands to the north.','北面有一座平台。']
        :s.room===north?[(open?' An open':' A closed')+' outside door leads west, and a deck stands to the south.',
          '西面有一扇'+(open?'敞开':'关闭')+'的外门，南面有一座平台。']
        :s.room===back?[(screenOpen?' An open':' A closed')+' screen door leads east, and a hallway opens to the south.',
          '东面有一扇'+(screenOpen?'敞开':'关闭')+'的纱门，南面通往走廊。']
        :onDeck?[' Two doors lead inside.','两扇门通往屋内。']
        :s.room===insideWest?[' A hallway opens to the north.','北面是走廊的入口。']
        :s.room===yard||s.room===east||s.room===northeast?[' A deck is attached to the front.','屋前连着一座平台。']:['',''];
      e.print(bil('The ranch house is squat and ugly, with adobe walls and a cheap tin roof.'+detail[0],
        '牧场房屋低矮丑陋，墙用土坯砌成，屋顶覆着廉价铁皮。'+detail[1]));
      break;
    }
    case 'road':
      if(s.room===yard){
        e.print(bil('The paved road bends north, along the outside of the stone wall.','铺面公路沿石墙外侧向北弯去。'));
        break;
      }
      if(s.room===northeast){
        e.print(bil('The paved road bends west and south, along the outside of the stone wall.','铺面公路沿石墙外侧向西和向南弯去。'));
        break;
      }
      e.print(bil('The paved road leads northeast towards the tower, and bends east along the north side of the stone wall.',
        '铺面公路向西北延伸，经浅坑通往高塔，另一头沿石墙北侧向东拐去。'));break;
    case 'wall':
      e.print(bil('The stone wall is three or four feet high. It completely surrounds the ranch house.','石墙高三四英尺，把牧场房屋围了一圈。'));break;
    case 'ramp':
      e.print(onDeck||s.room===insideWest||s.room===north?bil('The gentle ramp leads down to the front yard.','缓坡向下通往前院。'):bil('The gentle ramp leads up to the deck.','缓坡向上通往平台。'));break;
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
