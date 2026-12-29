import {watchTravelBudget} from './desert-clock.js';

const inside='shack',outside='tower_platform';
const bil=(en,cn)=>en+'\n\n'+cn;
const heard=[
  null,
  [
    bil("You hear the voice again, followed by a sharp clatter. There's definitely somebody outside.",
      '又是那个声音，接着一阵清脆的撞击声。外面肯定有人。'),
    bil("You hear the voice again, followed by a sharp clatter. There's definitely somebody down below.",
      '又是那个声音，接着一阵清脆的撞击声。塔下肯定有人。')
  ],
  bil('Another voice joins the first. You strain to listen. "Towerside breaker closed. Check." "Pittsburg\'s on the line, Lieutenant." "Give him to me, Joe."',
    '又有人开口了。你竖起耳朵听。\n“塔边的断路器已合闸。确认。”\n“中尉，匹兹堡来电话了。”\n“乔，给我接过来。”'),
  [
    bil('A gust of wind obscures the conversation outside for a few moments. You can pick out the words "focus," "groves" and "surveillance," but little else.',
      '一阵风刮过，外面的谈话声断断续续。你只能听清“焦点”“格罗夫斯”和“监视”这几个词。'),
    bil('A gust of wind obscures the conversation below for a few moments. You can pick out the words "focus," "groves" and "surveillance," but little else.',
      '一阵风刮过，塔下的谈话声断断续续。你只能听清“焦点”“格罗夫斯”和“监视”这几个词。')
  ],
  [
    bil('All at once the shack is filled with light! It seems to be coming from somewhere outside. "Lower!" shouts one of the voices. The light brightens to a hard, steady glare.',
      '棚屋里突然亮如白昼！光像是从外面照进来的。\n“再低些！”有人喊道。光越来越亮，最后稳稳地照着，刺得人睁不开眼。'),
    bil('All at once the platform is filled with light! It seems to be coming from a point on the southwest horizon. "Lower!" shouts one of the voices. The light brightens to a hard, steady glare.',
      '平台上突然亮如白昼！光似乎来自西南方地平线上的一点。\n“再低些！”有人喊道。光越来越亮，最后稳稳地照着，刺得人睁不开眼。')
  ],
  bil('The wind rises again, drowning out the voices altogether.','风又大了起来，彻底盖过了说话声。'),
  [
    bil("You hear a motor revving to life below. One of the voices barks something; there's a squeal of rubber, and the motor fades into the distance. Then all is still.",
      '塔下响起发动机的轰鸣。有人吼了一声，轮胎尖啸，马达声渐渐远去。四周又静了下来。'),
    bil("You hear a motor revving to life below. One of the voices barks something; there's a squeal of rubber, and a jeep appears on the south road. You watch the headlights dwindle into the distance.",
      '塔下响起发动机的轰鸣。有人吼了一声，轮胎尖啸，一辆吉普车驶上南边的公路。你望着车灯一点点消失在远方。')
  ]
];

export function towerWatch(s){
  if(s.room!==inside&&s.room!==outside)return null;
  const origin=s.counters?.desert_clock_arrival_turn;
  if(!Number.isSafeInteger(origin)||s.turns<origin)return null;
  const beat=s.turns-origin;
  return {beat,lit:beat>=4};
}

// On the ground the lamp is still on, but standing here does not add
// exposure. Going back onto the landing would put the player in the beam.
export function towerInSight(s){
  const origin=s.counters?.desert_clock_arrival_turn;
  return Number.isSafeInteger(origin) && s.turns-origin>=4 && s.counters.tower_exposure>=3;
}

export function towerLadderWarning(s,dir){
  const left=s.itemLoc?watchTravelBudget(s):null;
  const cost=s.room==='base_of_tower'?2:1;
  if(left!==null && left<cost)return '时间不够了';
  if(dir==='d')return '';
  if(towerInSight(s))return '会被探照灯发现';
  return left===cost?'来不及折返':'';
}

export function towerClue(s){
  if(s.room==='tower_landing'){
    const light=s.itemLoc&&watchTravelBudget(s)===0?'表针已到最后一刻，来不及下梯了。':
      towerInSight(s)?'探照灯正照着你。再在亮处停留，就会被发现。':'这里连片遮光的屋檐都没有。';
    return light+'左下的梯子通向地面，右上那截通往塔顶。';
  }
  if(s.room==='base_of_tower'){
    const left=s.itemLoc?watchTravelBudget(s):null;
    const light=left!==null&&left<2?'爬到梯台要半分钟，已经来不及了。':
      towerInSight(s)?'探照灯已经对准梯台，再爬上去会被发现。':
      left===2?'爬到梯台就得用掉剩下的半分钟。':'';
    return light+'宽路向南通往塔南，右下方的沙路通向浅坑。梯子左边的岔口，下路通往塔西，上路沿线缆伸向西北的灯光。';
  }
  const moment=towerWatch(s);
  if(!moment)return;
  if(s.room===inside && towerInSight(s))return '屋里能避开探照灯。西边的平台仍在灯下，现在出去会被发现。';
  if(s.room===outside && towerInSight(s))return '探照灯照着平台和下面的梯台。右边的棚屋能遮住光，左侧梯子通往梯台。';
  if(moment.beat<6)return s.room===inside?
    '隔着墙也能听见塔下的动静。待在这里听一会儿，比走到亮处安全。':
    moment.lit?'梯子底下有人。探照灯照得见平台，却照不进身后的棚屋。':'梯子底下还有说话声。身后的棚屋能藏身。';
  return s.room===inside?'马达声已经远去。西边的平台上露出几级梯子。':
    '车灯远了，探照灯却还亮着。梯子通往塔下。';
}

export function reportTowerWatch(s,e,start){
  if(s.dead||s.turns<=start)return;
  const moment=towerWatch(s);
  if(!moment)return;
  const lines=heard[moment.beat];
  if(lines)e.print(Array.isArray(lines)?lines[s.room===inside?0:1]:lines);
}

export function platformDescription(s){
  // On the fourth action the light comes on after the room description.
  const lit=towerWatch(s)?.beat>4;
  return bil("A metal rail is all that stands between you and a hundred-foot drop. Miles of barren desert lie below, gray and still in the gathering dawn. Black roads radiate outward like the hands of a great clock. This narrow platform opens east into a metal shack. "+
    (lit?"A searchlight on the southwest horizon floods the platform in a raw white glare. ":"")+"A ladder is sticking up over the platform's edge.",
    '一道金属栏杆外，就是一百英尺的落差。脚下数英里荒漠在晨曦中一片灰寂。黑色公路像一座巨钟的指针，向四面伸展。狭窄的平台向东通往一间金属棚屋。'+
    (lit?'西南方地平线上的探照灯把平台照得一片惨白。':'')+'一架梯子从平台边缘探出头来。');
}

export function parseTowerWatch(s,input){
  const moment=towerWatch(s);
  if(!moment)return null;
  const text=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  const reply=(en,cn,free=false)=>({type:'simple',verb:free?'tower_missing':'tower_view',reply:bil(en,cn)});
  if(/^(?:listen(?: to voices?)?|听听四周|听人声|聆听)$/.test(text)){
    if(moment.beat<6)return reply('You pause, listening intently.','你停下来，凝神细听。');
    if(text.includes('voice')||text==='听人声')return reply("You can't hear that here.",'这里听不见人声。',true);
    return reply("You don't hear anything unusual.",'你没听到什么异常的动静。');
  }
  if(['examine searchlight','查看探照灯'].includes(text)){
    if(!moment.lit)return reply("You can't see any at the moment.",'你现在看不见。',true);
    return s.room===inside?reply('The distant searchlight bathes the shack in a raw white glare.','远处的探照灯把棚屋照得一片惨白。')
      :reply('The distant searchlight bathes the tower in a raw white glare.','远处的探照灯把高塔照得一片惨白。');
  }
  if(['look southwest','look sw','向西南看'].includes(text))
    return s.room===inside?reply('You see the wall that way.','那边是一面墙。'):reply('You see the searchlight that way.','你看见那边有一盏探照灯。');
  if(s.room!==outside)return null;
  if(['examine rail','look over rail','查看栏杆','查看护栏'].includes(text))
    return reply("You don't see anything unusual about the rail.",'栏杆看上去没什么异样。');
  if(['touch rail','摸栏杆'].includes(text))return reply("Fiddling with the rail wouldn't do anything useful.",'摆弄栏杆也没什么用。');
  if(/^(?:look (?:north|south|west|n|s|w)|向[北南西]看)$/.test(text))
    return reply('You see the desert that way.','朝那边望去，只有一片沙漠。');
  if(['look east','look e','向东看'].includes(text))return reply('You see the opening that way.','你看见那边有个开口。');
  if(['examine horizon','眺望地平线'].includes(text))
    return reply("Little can be seen from where you're standing.",'从你站的地方看不清远处。');
  if(['examine shack','查看棚屋'].includes(text))
    return reply('An opening in the shack leads inside.','棚屋有个通往里面的开口。');
  if(/^(?:examine (?:desert|roads|tower)|查看(?:沙漠|公路|高塔))$/.test(text))
    return {type:'meta',cmd:'look'};
  if(['examine sky','examine clouds','查看天空','查看云层'].includes(text))
    return reply("You can't see that here.",'在这儿看不见。',true);
  return null;
}

export function railHotspots(s){
  const moment=towerWatch(s);
  if(!moment||s.room!==outside)return [];
  // Follow the handrail, leaving the gaps between the bars free for
  // walking. Never cover the rungs, door jamb or dropped book.
  const rail={id:'tower:rail',kind:'tower_view',label:'栏杆',inspectionHint:'看栏杆',baked:true,
    x:219,y:155,radius:12,faceAt:[204,97],
    pointerShape:{kind:'polygons',priority:1,touchPadding:5,polygons:[
      [[138,101],[343,70],[343,80],[138,112]],
      [[139,130],[344,96],[344,104],[139,139]],
      [[137,104],[151,103],[151,149],[137,152]],
      [[254,85],[267,84],[267,126],[254,130]],
    ]},
    actions:[{label:'看栏杆',command:'examine rail'}]};
  const light={id:'tower:searchlight',kind:'tower_view',label:'探照灯',inspectionHint:'看光源',baked:true,
    x:290,y:142,radius:11,faceAt:[68,79],
    pointerShape:{kind:'ellipse',x:68,y:79,rx:16,ry:12,priority:1},
    actions:[{label:'看光源',command:'examine searchlight'}]};
  return moment.lit?[rail,light]:[rail];
}

export function watchChoices(s,input){
  if(s.dead)return [];
  const moment=towerWatch(s);
  if(!moment)return [];
  if(input==='examine rail'&&s.room===outside)return [
    {id:'rail-down',label:'往下看',command:'look down'},
    {id:'rail-south',label:'望向南边',command:'look south'},
    {id:'rail-horizon',label:'眺望地平线',command:'examine horizon'}
  ];
  if(input!=='look')return [];
  const choices=[];
  if(moment.beat<6)choices.push({id:'tower-listen',label:'凝神听听',command:'listen'});
  if(moment.lit)choices.push({id:'tower-light',label:'细看光源',command:'examine searchlight'});
  return choices;
}
