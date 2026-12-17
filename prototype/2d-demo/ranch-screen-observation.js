import {ROOMS as RANCH} from '../js/data/ranch.js';

const screenDoor = {name:'screen door', cn:'纱门', flag:'back_yard_screen_door_open'};
const ironGate = {name:'iron gate', cn:'铁门', flag:'back_yard_iron_gate_open'};
const doors = {screen:screenDoor, gate:ironGate};
const passages = {
  spare_room:{w:screenDoor},
  back_yard:{e:screenDoor, nw:ironGate, out:ironGate},
  nw_ranch:{se:ironGate, in:ironGate},
};
const reservoirWallDirections = {
  ne_ranch:'se', front_yard:'e', se_ranch:'ne', north_reservoir:'s', under_windmill:'w',
};
const wallDirections = new Set(['n','ne','w','sw']);
const targets = {
  'screen door':'screen', door:'screen', '纱门':'screen', '门':'screen',
  'iron gate':'gate', gate:'gate', '铁门':'gate', '大门':'gate',
  'stone wall':'wall', wall:'wall', '石墙':'wall', '围墙':'wall',
};
const verbs = {
  examine:'inspect', x:'inspect', 'look at':'inspect', '观察':'inspect', '查看':'inspect',
  'look through':'through', 'look in':'through', 'look inside':'through', '透过':'through', '往里看':'through',
  'listen to':'listen', '倾听':'listen', '贴近听':'listen',
  'look over':'over', '探看':'over', climb:'climb', '攀爬':'climb', '爬':'climb',
  search:'search', '搜寻':'search', '搜索':'search', touch:'touch', '触摸':'touch', '摸':'touch',
};

function localTarget(room, noun){
  if(noun==='screen')return room==='spare_room'||room==='back_yard';
  if(noun==='gate')return room==='back_yard'||room==='nw_ranch';
  return noun==='wall'&&room==='back_yard';
}

export function parseRanchScreenObservation(s,raw){
  if(!passages[s.room])return null;
  const input=raw.trim().toLowerCase();
  if(localTarget(s.room,'gate')&&/^(?:knock on (?:the )?(?:iron )?gate|敲(?:一敲)?(?:铁门|大门))$/.test(input))
    return {type:'simple',verb:'screen_observe',noun:'gate',observation:'knock'};
  if(localTarget(s.room,'gate')){
    const move=/^(push|pull|climb) (?:the )?(?:iron )?gate$/.exec(input)||/^(推|拉|爬|攀爬)(?:铁门|大门)$/.exec(input);
    if(move&&s.room==='nw_ranch')return {type:'simple',verb:'screen_observe',noun:'gate',
      observation:({推:'push',拉:'pull',爬:'climb',攀爬:'climb'})[move[1]]??move[1]};
    const glance=/^look (behind|over|under) (?:the )?(iron gate|gate|screen door)$/.exec(input)
      ||/^(探看门后|越过门看|查看门底)(铁门|纱门)$/.exec(input);
    if(glance){
      const noun=targets[glance[2]],observation=({behind:'through',over:'inspect',under:'under',
        '探看门后':'through','越过门看':'inspect','查看门底':'under'})[glance[1]];
      if(noun==='gate'||(observation==='through'&&localTarget(s.room,noun)))
        return {type:'simple',verb:'screen_observe',noun,observation};
    }
  }
  if(localTarget(s.room,'screen')){
    const press=input.match(/^(knock on|push|pull) (?:the )?(?:screen door|door)$/)
      ||input.match(/^(敲|推|拉)(?:纱门|门)$/);
    if(press)return {type:'simple',verb:'screen_observe',noun:'screen',
      observation:({'knock on':'knock','敲':'knock','推':'push','拉':'pull'})[press[1]]??press[1]};
    const abbreviated=/^(examine|look at|knock on|listen to|look through|touch) (?:the )?screen$/.exec(input);
    if(abbreviated)return {type:'simple',verb:'screen_observe',noun:'screen',implicit:true,
      observation:abbreviated[1]==='knock on'?'knock':verbs[abbreviated[1]]};
  }
  const match=input.match(/^(examine|x|look at|look through|look in|look inside|listen to|look over|climb|search|touch) (?:the )?(.+)$/)
    ||input.match(/^(观察|查看|透过|往里看|倾听|贴近听|探看|攀爬|爬|搜寻|搜索|触摸|摸)(.+)$/);
  if(!match)return null;
  const noun=s.room==='spare_room'&&match[2]==='doorway'?'screen':targets[match[2]];
  const action=verbs[match[1]];
  if(!localTarget(s.room,noun))return null;
  if((action==='climb'||action==='over')&&noun!=='wall')return null;
  return {type:'simple',verb:'screen_observe',noun,observation:action};
}

const bil=(en,cn)=>en+'\n\n'+cn;
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const closed=door=>bil('The '+door.name+' is closed.',door.cn+'关着。');

export function isReservoirWallDirection(room, direction) {
  return reservoirWallDirections[room] === direction;
}

export function freeRanchScreenObservation(s,cmd){
  if(cmd?.type!=='direction')return null;
  if(isReservoirWallDirection(s.room,cmd.dir))return RANCH[s.room].exits(s)[cmd.dir].fail;
  const door=passages[s.room]?.[cmd.dir];
  if(door&&!s.hasFlag(door.flag))return closed(door);
  if(s.room==='back_yard'&&wallDirections.has(cmd.dir))return bil('The stone wall blocks your path.','石墙挡住了去路。');
  return null;
}

export function handleRanchScreenObservation(s,e,cmd){
  if(cmd?.verb!=='screen_observe'||!localTarget(s.room,cmd.noun))return false;
  const door=doors[cmd.noun], name=door?.name||'stone wall', cn=door?.cn||'石墙';
  let text;
  switch(cmd.observation){
    case 'under':text=bil("You don't see anything unusual under the iron gate.",'铁门底下看不出什么异样。');break;
    case 'knock':text=s.hasFlag(door.flag)?bil("It's already open.",'门已经开着了。'):bil("There's no answer.",'无人应门。');break;
    case 'push':text=door===ironGate?bil("Pushing around the iron gate wouldn't do anything useful.",'推这扇铁门也没什么用。'):
      bil('Pushing around the screen door would accomplish nothing.','推这扇纱门无济于事。');break;
    case 'pull':text=door===ironGate?bil("Pulling on the iron gate wouldn't do anything useful.",'拉这扇铁门也没什么用。'):
      bil('Pulling on the screen door would have no desirable effect.','拉这扇纱门也没什么用。');break;
    case 'inspect':
    case 'over':
      if(!door)text=bil('The stone wall is three or four feet high. It completely surrounds the ranch house.','石墙高三四英尺，把牧场房屋围了一圈。');
      else{
        const open=s.hasFlag(door.flag);
        text=bil('It looks as if the '+name+' is '+(open?'open.':'closed.'),cn+(open?'开着。':'关着。'));
      }
      break;
    case 'through':
      if(!door){e.describeRoom();return true;}
      // The mesh still admits a limited view when the screen door is closed.
      text=door===ironGate&&!s.hasFlag(door.flag)?closed(door):limited;
      break;
    case 'listen':text=bil('At the moment, the '+name+' is silent.','此刻，'+cn+'没有动静。');break;
    case 'climb':text=door===ironGate?bil("That's impossible.",'那不可能。'):
      bil('The stone wall is too narrow for such gymnastics.','石墙太窄了，容不得你这样攀爬。');break;
    case 'touch':text=bil("Fiddling with the "+name+" wouldn't do anything useful.",'摆弄'+cn+'也没什么用。');break;
    case 'search':text=bil("You don't see anything unusual.",'你没看出什么异样。');break;
    default:return false;
  }
  e.print(cmd.implicit?'[the screen door] '+text.replace('\n\n','\n\n[纱门] '):text);
  return true;
}
