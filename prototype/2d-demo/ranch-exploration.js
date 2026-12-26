import {ranchRoadTurns} from './ranch-road-time.js';
import {reservoirBottomLit} from './ranch-story.js';

// Only the established perimeter and bank trails have predictable destinations.
// In particular a direction towards the hills can have several different costs.
const perimeter=new Set(['shallow_crater','nw_ranch','ne_ranch','sw_ranch','se_ranch',
  'front_yard','north_reservoir','south_reservoir','under_windmill']);
const banks=new Set(['north_reservoir','south_reservoir','under_windmill','edge_reservoir']);

export function isRanchTrail(room,exit){
  return !!exit && !exit.locked && !exit.interactionOnly && !exit.possibleTargets?.length &&
    room!==exit.target && perimeter.has(room) && perimeter.has(exit.target);
}

export function trailTime(s,exit,running){
  if(!isRanchTrail(s.room,exit) || !Number.isSafeInteger(s.counters?.desert_clock_arrival_turn) ||
     s.itemLoc.watch!=='worn' || ranchRoadTurns(s.room,exit.target)!==20)return '';
  return running?'跑 2分30秒':'步行 5分';
}

export function canRestCage(s,held){
  return held==='cage' && banks.has(s.room) && s.itemLoc.cage==='inventory';
}

export function trailControl(room,touch){
  if(!perimeter.has(room))return '';
  return touch?'长按路标赶路':'Shift 赶路';
}

export function ranchClue(s){
  const room=s.room;
  const broken=s.hasFlag('binoculars_broken');
  const live=s.itemLoc.lemming==='cage';
  const carrying=live && s.itemLoc.cage==='inventory';
  if(room==='shallow_crater')return '西北能望见高塔。坑沿东南那段平整的路面，一直伸到沙丘背后。';
  if(room==='nw_ranch')return '铁门里是后院。沿墙往东，车辙比北面上山的岔路宽得多。';
  if(room==='ne_ranch'||room==='se_ranch')return '朝东的小路一直伸到池边。贴着院墙绕进前院，或许有更近的路。';
  if(room==='sw_ranch')return '石墙沿着宽路折向东边。再往南就看不见车辙了。';
  if(room==='front_yard')return '顺着坡道往东看，两条窄路绕过池壁，一条通北岸，一条通南岸。';
  if(!banks.has(room) && !['windmill','reservoir','underwater'].includes(room))return;
  if(live && banks.has(room) && s.itemLoc.cage===room)return '笼子还在岸上，里面传来细小的抓挠声。';
  if(room==='underwater')return reservoirBottomLit(s)?
    '每动一次，胸口的气就少一点。留意气泡，等换过气再潜下来。':
    '水底一片漆黑。空手摸不出东西，先浮上去换气。有什么光到了水下也不会熄？';
  if(room==='reservoir')return '贴近南面的水泥沿就能攀上去。游到开阔处，试着往水下看。';
  if(room==='edge_reservoir')return carrying?'笼里的旅鼠不停扒着笼门。要是水漫过头顶，它怎么呼吸？':
    '脚下的短阶通回南岸。沿池壁走，比在水里找风车容易。';
  if(room==='windmill')return '木板一响，木台就跟着晃。往左看，池水就在木台边缘下方。';
  if(room==='under_windmill'){
    if(broken)return '折下的木台已经承不住人。绕去南岸，那里有一截水泥台阶。';
    if(carrying)return '木梯旁有块干燥的沙地。笼里的小家伙怕水，最好给它找个稳当的地方。';
    return '梯子通到池水上方。木头已经朽了，留意脚下的动静。';
  }
  if(broken && s.itemLoc.binoculars==='underwater' && !reservoirBottomLit(s))return room==='south_reservoir'?
    '池壁中间的短阶通往水边。水下很暗，有什么能在水里发光？':'池壁太高。绕回前院，南岸那段台阶离水更近。';
  if(broken && room==='south_reservoir' && s.has('binoculars'))return '拿起望远镜，顺着池壁朝风车望一望。西北边的小路通向前院。';
  return room==='north_reservoir'?'风车在东南边。沿池壁右侧向下弯的路走，别拐进山里。':
    '池壁下有一截短阶。另一条路从风车的影子旁绕向右上方。';
}

// Give the motion the first beat, then show its consequence. Fold only known
// arrival lines so an interruption (a flare, for example) retains its own page.
export function reservoirPages(lines,room,command,effects){
  if(room==='windmill' && command==='u' && lines[0]==='你扶着摇晃的梯子爬了上去。' &&
     lines[1]?.startsWith('风车顶端的方形木台') && /^(木台承受|脚下的木板|木板危险)/.test(lines[2])){
    return [lines.slice(effects?1:0,3).join(''),...lines.slice(3)];
  }
  if(room==='reservoir' && command==='take binoculars' && lines[0]?.startsWith('木板发出刺耳') &&
     lines[1]?.includes('伸出手') && lines[2]?.startsWith('咔嚓！') && lines[3]?.startsWith('……水便') &&
     lines[4]?.startsWith('你在一座大型水泥蓄水池')){
    const beat=effects?'':'你伸手去够望远镜。';
    return [beat+'咔嚓！脚下的木台猛然倾翻。水灌进嘴里，双脚怎么也踩不到底。',...lines.slice(5)];
  }
  if(['reservoir','underwater','edge_reservoir'].includes(room) && ['n','s','u','d','jump in water'].includes(command)){
    const together=lines.join('');
    if(together.length<=85 && lines.every(line=>/^(扑通！|你在一座大型水泥|你沿台阶走|你站在一座盛满|你爬出了蓄水池|你浮上水面|\[你先屏住|你沉入水下|四周一片漆黑)/.test(line)))
      return [together];
  }
  return lines;
}
