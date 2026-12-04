import {completeProjectedReturn} from './islet-shadow.js';
import {JAPAN_SANDPILE} from './japan-air-story.js';

export const JAPAN_BIRD_AIR='japan_bird_air', BIRD_ENDING='japan_bird_terminal_river';
const bil=(en,cn)=>en+'\n\n'+cn;
const modern=s=>s.hasFlag('japan_air_landed');
const ground=s=>['playground','shelter'].includes(s.room);
const giant='japan_giant_bird', girl='japan_girl';
const folded='scored_paper_to_girl', gifted='umbrella_given_to_girl', met='girl_found_playground';
const girlHere=s=>s.hasFlag(met) && (!s.hasFlag(gifted)||s.room==='shelter');
const arrivalDue=s=>s.cnt('japan_air_entry_turn')+8;
const umbrellaVisible=s=>s.carrying('umbrella')||s.inRoom('umbrella')||(s.room==='playground'&&s.itemAt('umbrella')===JAPAN_SANDPILE);
const girlOutside=[
  bil("The girl can't keep her eyes off the umbrella.",'女孩一直盯着那把雨伞。'),
  bil('The girl gazes at the umbrella, then at you.','女孩看看雨伞，又看看你。'),
  bil('The girl looks at you, then at the umbrella.','女孩看看你，又看看雨伞。'),
  bil('The girl eyes the umbrella longingly.','女孩眼巴巴地望着雨伞。')
];
const girlInside=[
  bil('The girl gazes lovingly at the umbrella.','女孩满心欢喜地望着雨伞。'),
  bil('The girl twirls the umbrella and giggles.','女孩转动雨伞，咯咯直笑。'),
  bil('The girl admires the umbrella from all sides.','女孩左看右看，细细端详着雨伞。'),
  bil('The girl turns the umbrella over and over in her hands.','女孩把雨伞拿在手里翻来覆去地看。')
];
const time=bil('Time passes.','时间流逝。');
const fear="At first, you're sure she's going to scream. Her eyes dart back and forth between you and the teachers; you can see a cry forming on her lips.";
const fearCn='起初，你确信她要叫出声了。她的目光在你和老师之间来回游移，嘴唇微张。';
const growth=bil('Something twitches in your hand. The paper bird is GROWING! The wings and tail are unfolding like the petals of a flower, the long neck craning further and further out of the expanding body... You drop the demonic thing with a yelp of dismay. In moments, it opens up into a monstrous construction of folded paper the size of a foreign car.',
  '手里有什么东西动了一下。纸鸟在长大！双翅和尾羽像花瓣一样展开，细长的鸟颈从不断膨胀的身体中越伸越远……你惊叫一声，松开了手。转眼间，这只折纸巨鸟已有一辆进口汽车那么大。');
const perched=[
  bil('The giant bird turns to look at you. Though the paper face is utterly featureless, you somehow get the feeling that it likes you.','巨鸟回头看你。那张纸脸上什么也没有，你却觉得它很喜欢你。'),
  bil('The giant bird beckons to you with a friendly wing.','巨鸟友好地向你招了招翅膀。'),
  bil("The giant bird beats its paper wings a few times, raising a whirlpool of dust. It looks as if it's getting ready to fly!",'巨鸟拍动纸翼，扬起一圈尘土。它好像要起飞了！'),
  bil('The giant bird looks at you once more with a sad expression. Then, with a stroke of its paper wings, the creature lifts itself into the sky. When the dust clears, the paper bird is nowhere to be seen.','巨鸟哀伤地回头望了你一眼，纸翼一振，腾空而起。等尘土落定，早已不见它的踪影。')
];
const mounting=bil("Gulping with fear, you climb into the crackling folds of the giant bird's back. With a powerful beat of its wings, the strange creature lifts away from the ground. Blowing sand obscures the view, but you can hear voices crying out in wonder. When the air clears, the playground is far below.",
  '你害怕地咽了口唾沫，爬进巨鸟背上沙沙作响的折痕。它用力一振翅，离开了地面。飞沙遮住视线，你听见人群惊呼。尘沙散去时，游乐场已经远在脚下。');
const firstFlight=bil('The giant bird soars high over the city, banking left and right with effortless grace. You hear the rhythmic pump of its great wings, wind whipping past your ears... and, far overhead, the drone of approaching aircraft. A speck in the sky grows into the familiar outline of the white door. The bird circles once, slows to a stall and hovers only a few feet from the threshold.',
  '巨鸟飞越城市上空，轻盈地左右倾转。你听见巨翼有节奏地拍打，风从耳际掠过……头顶远处传来飞机逼近的嗡鸣。天边一点渐渐显出熟悉的白门轮廓。巨鸟盘旋一圈，放慢速度，悬停在离门槛几英尺的地方。');
const warning=bil('The drone of the aircraft becomes a roaring power dive; and a new object appears in the sky, falling towards you at great speed. The giant bird looks at you again. Its urgency is overpowering!',
  '飞机的嗡鸣变成俯冲的咆哮。空中出现一个物体，朝你飞速下坠。巨鸟再次望向你，眼神急切得让人无法忽视！');
export const birdEndingIntro=bil('The falling object shatters the white door, then promptly envelops the bird, the city and you in a flash of nuclear fire.',
  '坠落的物体击碎白门。刹那间，核爆的火光吞没了巨鸟、城市和你。');
const girlEnding=bil('With a sudden yelp of fright, the girl races away towards the teachers. One teacher, a young woman, sees you standing by the sandpile and shrieks something in Japanese. Her companions quickly surround you, shouting accusations and sneering at your vacation shorts. You respond by pointing desperately at the sky, shouting "Bomb! Big boom!" and struggling to escape into the shelter. This awkward scene is cut short by a searing flash.',
  '女孩突然惊叫一声，向老师们奔去。一位年轻女教师看见你站在沙堆旁，用日语尖叫起来。其他人很快围住你，一边指责你，一边嘲笑你的度假短裤。你拼命指着天空喊“炸弹！要爆炸了！”，挣扎着想逃进避难所。一道灼目的闪光打断了这窘迫的一幕。');
export function birdEndingText(s){
  const flag='japan_girl_alerted_teachers';
  return (s.hasFlag?.(flag) || s.flags?.includes?.(flag) || s.flags?.has?.(flag))?girlEnding:birdEndingIntro;
}
const fade=bil('The white door fades away into the texture of the toadstool.','白门渐渐隐入蘑菇的纹理。');
const hesitate=bil('You hesitate as the paper bird glows brighter.','纸鸟越发明亮，你迟疑了一下。');
const giantDescription=bil('It looks like a sixteen-foot version of the paper bird you found in the Round Pond.','它像是圆池塘里那只纸鸟的放大版，足有十六英尺长。');
const impossible=bil("That's impossible.",'那不可能。');
const notHoldingUmbrella=bil("You're not holding an umbrella.",'你手里没有雨伞。');
const missingGirl=bil("You can't see any girl here.",'这里看不到女孩。');

function meetGirl(s,e){
  const playing=s.hasFlag('japan_girl_playing');
  const waiting=s.hasFlag('japan_girl_waiting');
  const first=waiting?'A little girl is crouched in the sandpile'+(playing?', playing with the umbrella':'')+'. She leaps to her feet as you appear.':'A little girl races between the swings, hot on the trail of a dragonfly. She trips and sprawls across the sand, laughing with hysterical glee. Then she sees you.';
  const firstCn=waiting?'一个小女孩正蹲在沙堆里'+(playing?'摆弄雨伞':'')+'。你一出现，她就跳了起来。':'一个小女孩从秋千间跑过，追着一只蜻蜓。她绊了一跤，摔趴在沙地上，咯咯直笑。接着，她看见了你。';
  let last,cn;
  if(playing){
    last='Suddenly, she remembers the umbrella in her hands. Her expression changes from fear to embarrassment. With a red face, she lays the thing at your feet.';
    cn='她忽然想起手中的伞，惊恐的神情变成了窘迫。她红着脸把伞放在你脚边。';s.placeItem('umbrella','playground');
  }else if(umbrellaVisible(s)){
    const holding=s.carrying('umbrella');
    last='Suddenly, the umbrella '+(holding?'in your hand':'at your feet')+' catches her eye. You watch her expression soften from fear to curiosity.';
    cn='忽然，你'+(holding?'手里':'脚边')+'的雨伞吸引了她的目光。她的表情柔和下来，恐惧渐渐变成了好奇。';
  }
  s.setFlag(met);e.print(bil(first+' '+fear+(last?' '+last:''),firstCn+fearCn+(cn||'')));
}

function advanceGirl(s,e,startedRoom){
  if(!girlHere(s))return;
  if(!s.hasFlag(gifted) && ['playground','shelter'].includes(startedRoom) && startedRoom!==s.room){
    e.print(s.room==='shelter'?bil('The girl appears in the doorway of the shelter.','女孩出现在避难所门口。'):
      bil('The girl silently follows you out of the shelter.','女孩默默地跟着你走出避难所。'));
    s.setCnt('japan_girl_fright',0);return;
  }
  if(!s.hasFlag(gifted) && !umbrellaVisible(s)){
    s.inc('japan_girl_fright');
    if(s.cnt('japan_girl_fright')===1)e.print(bil('The girl looks anxiously towards the teachers and begins to whimper.','女孩不安地望向老师们，开始呜咽。'));
    else{s.setFlag('japan_girl_alerted_teachers');s.setFlag(BIRD_ENDING);s.dead=true;e.print(girlEnding);}
    return;
  }
  s.setCnt('japan_girl_fright',0);
  const inside=s.hasFlag(gifted),cycle=inside?girlInside:girlOutside;
  const counter=inside?'japan_girl_umbrella_turns':'japan_girl_longing_turns';
  s.inc(counter);
  const age=s.cnt(counter);
  e.print(cycle[(age-1)%cycle.length]);
}

function awardBird(s,e){
  s.take('paper_bird');
  if(s.hasFlag(folded))return;
  s.addScore(3);s.setFlag(folded);
  e.print(bil('The edges of the paper bird begin to flicker faintly.','纸鸟的边缘开始泛起微光。'));
}
function giveUmbrella(s,e){
  const exchange=s.itemAt('paper_bird')===girl;
  const en="The girl's mouth opens into a little \"o\" at the magnificence of your gift. She humbly "+(exchange?'exchanges the paper bird for':'accepts')+' the umbrella, smiles shyly and '+(s.room==='shelter'?'joins you in':'descends into')+' the shelter with her prize.';
  e.print(bil(en,'看到这份厚礼，女孩惊得嘴巴微张。她'+(exchange?'用纸鸟换过雨伞':'郑重地接过雨伞')+'，腼腆地一笑，'+(s.room==='shelter'?'抱着宝贝走进来陪你。':'抱着宝贝走下避难所。')));
  s.moveItem('umbrella',girl);s.setFlag(gifted);
  if(exchange)awardBird(s,e);
}
function givePaper(s,e){
  if(s.hasFlag(folded) && s.carrying('paper_bird')){e.print(hesitate);return;}
  if(!s.has('paper_bird')){e.print(bil("You're not holding that.",'你手里没有那样东西。'));return;}
  if(s.inPocket('paper_bird'))e.print(bil('[taking the piece of paper out of your pocket first]','[先从口袋里取出那张纸]'));
  const returned=s.hasFlag(gifted);
  const end=returned?'hands it back to you.':'holds it up for you to see.';
  e.print(bil('The girl\'s eyes brighten with surprise when she sees the piece of paper. "Origami," she squeaks, accepting the piece of paper with a gracious bow. Her fingers explore the creases in the paper, bending them this way and that. Then, with a few deft maneuvers, she refolds the sheet to its original shape and '+end,
    '女孩看到这张纸，惊喜得眼睛一亮。“折纸！”她细声叫道，鞠躬接过。她的手指沿着折痕来回翻折，灵巧地折了几下，纸恢复了原来的模样。她'+(returned?'把它递还给你。':'举起来让你看。')));
  s.clearFlag('bird_unfolded');
  if(returned)awardBird(s,e);else s.moveItem('paper_bird',girl);
}
const action=(id,verb,noun,act)=>({id,match:{verb:[verb],noun:[noun]},when:modern,act,text:''});
const gifts=[
  {...action('give_umbrella_to_girl','give','umbrella',giveUmbrella),match:{verb:['give','hand'],noun:['umbrella'],noun2:['girl']}},
  {...action('give_paper_to_girl','give','paper_bird',givePaper),match:{verb:['give','hand'],noun:['paper_bird','paper','paper bird'],noun2:['girl']}},
  action('japan_examine_girl','examine','girl',(s,e)=>e.print(bil('The girl is a cute four or five years old.'+(s.hasFlag(gifted)?" She's holding an umbrella.":''),'女孩看上去四五岁，模样可爱。'+(s.hasFlag(gifted)?'她手里拿着一把雨伞。':'')))),
  action('japan_take_pocket_paper','take_pocket_paper','paper_bird',(s,e)=>{
    if(s.inPocket('paper_bird')){s.take('paper_bird');e.print(bil('You take the piece of paper out of your pocket.','你从口袋里取出那张纸。'));}
    else if(s.hasFlag(folded) && s.carrying('paper_bird'))e.print(hesitate);
    else e.print(bil("You're not holding that.",'你手里没有那样东西。'));
  })
];
const legacyOnly=ev=>({...ev,when:s=>!modern(s) && (!ev.when||ev.when(s))});
export function withJapanBirdRooms(base){
  const park=base.playground,shelter=base.shelter;
  const ride=action('ride_bird','ride','bird',(s,e)=>{
    if(s.itemAt('paper_bird')!==giant){e.print(bil("You can't ride that.",'你没法骑它。'));return;}
    s.moveItem('paper_bird','japan_mounted_bird');s.setCnt('japan_mount_turn',s.turns);
    e.print(mounting);e.moveTo(JAPAN_BIRD_AIR);
  });
  const passage={to:'moor',text:bil('You climb off the giant bird and leap through the white door.','你翻下巨鸟的背，纵身跃过白门。'),
    act(s){s.chapter='wabe';s.setFlag('chapter_wabe_entered');s.setFlag('moor_door_spent');s.destroy('paper_bird');completeProjectedReturn(s);}};
  return {...base,
    playground:{...park,
      exits(s){
        const exits=park.exits(s);
        if(!modern(s))return exits;
        const {out,...routes}=exits;
        const entry={to:'shelter',text:s.hasFlag('japan_standing_in_sandpile')
          ?bil('[climbing out of the sandpile first] You descend into the darkness.','[先爬出沙堆] 你走下去，没入黑暗。')
          :bil('You descend into the darkness.','你走下去，没入黑暗。')};
        return {...routes,e:entry,in:entry};
      },
      events:[...gifts,ride,
        action('japan_bird_pick_up_giant','japan_take_giant','bird',(s,e)=>e.print(impossible)),
        action('japan_bird_look_ground_giant','japan_examine_giant','bird',(s,e)=>e.print(giantDescription)),
        ...park.events.map(legacyOnly)],onWait(s,e){if(!modern(s))park.onWait?.(s,e);}},
    shelter:{...shelter,exits(s){
      const exits=shelter.exits(s);
      if(!modern(s))return exits;
      const surface={to:'playground',text:bil('You ascend into daylight.','你走上地面，重见天光。')};
      return {...exits,out:surface,w:surface};
    },desc(s){
      if(!modern(s))return shelter.desc(s);
      let en="You wouldn't want to spend much time in this wretched hole. The bare floor is damp and filthy, and the corners reek of urine. Luckily, there's an opening to the west.";
      let cn='你不会想在这破洞里久留。地面潮湿肮脏，角落里一股尿臊味。幸好西边有个出口。';
      if(s.inRoom('spade')){en+=' A spade is leaning against the wall.';cn+='一把铲子靠在墙上。';}
      if(s.hasFlag(gifted)){en+=' The little girl is in the corner, clutching an umbrella.';cn+='小女孩在角落里，紧紧抱着雨伞。';}
      return bil(en,cn);
    },events:[...gifts,...shelter.events.map(ev=>ev.id==='take_spade_shelter'?{...ev,text:s=>modern(s)?bil('Taken.','拿到了。'):ev.text}:legacyOnly(ev))]},
    [JAPAN_BIRD_AIR]:{name:'Thin Air',cn:'高空 · 巨鸟背上',desc:s=>s.turns===s.cnt('japan_mount_turn')?firstFlight:bil("You're soaring high over the city on a giant paper bird.",'你正骑着一只巨大的纸鸟，飞翔在城市上空。'),
      exits:()=>({in:passage}),events:[
        action('japan_bird_enter_door','enter','white door',(s,e)=>e._handleDirection('in')),
        action('japan_bird_inspect_door','examine','white door',(s,e)=>e.print(bil('The open white door is of stately residential design.','敞开的白门式样庄重，像一扇住宅大门。'))),
        action('japan_bird_inspect_mount','japan_examine_giant','bird',(s,e)=>e.print(giantDescription)),
        action('japan_bird_take_mount','japan_take_giant','bird',(s,e)=>e.print(impossible)),
        action('japan_bird_open_air_door','open','white door',(s,e)=>e.print(bil("It's already open.",'门已经敞开了。'))),
        action('japan_bird_close_air_door','close','white door',(s,e)=>e.print(bil("That's odd. The white door won't budge.",'真奇怪，白门纹丝不动。')))
      ]}
  };
}
export function parseJapanBird(s,raw){
  if(!modern(s)||(!ground(s)&&s.room!==JAPAN_BIRD_AIR))return null;
  const t=raw.trim().toLowerCase();
  const simple=(verb,noun)=>({type:'simple',verb,noun});
  if(/^(?:give (?:the )?(?:piece of |paper )?paper(?: bird)? to (?:the )?girl|给女孩纸(?:鸟)?|把纸(?:鸟)?给女孩)$/.test(t))return {...simple('give','paper_bird'),type:'compound',noun2:'girl'};
  if(/^(?:give (?:the )?umbrella to (?:the )?girl|给女孩(?:雨)?伞|把(?:雨)?伞给女孩)$/.test(t))return {...simple('give','umbrella'),type:'compound',noun2:'girl'};
  if(/^(?:(?:take|get|remove) (?:the )?(?:piece of )?(?:paper|bird|paper bird) (?:out of|from) (?:your |my |the )?pocket|从口袋(?:里)?取出纸(?:鸟)?)$/.test(t))return simple('take_pocket_paper','paper_bird');
  if(/^(?:(?:examine|look at|x) (?:the )?girl|观察女孩)$/.test(t))return simple('examine','girl');
  if(s.room===JAPAN_BIRD_AIR || (s.room==='playground'&&s.itemAt('paper_bird')===giant)){
    if(/^(?:x|look at|examine) (?:the )?(?:giant |paper )?bird$|^观察巨鸟$/.test(t))return simple('japan_examine_giant','bird');
    if(/^(?:get|take) (?:the )?(?:giant |paper )?bird$|^拿(?:起)?巨鸟$/.test(t))return simple('japan_take_giant','bird');
  }
  if(s.room===JAPAN_BIRD_AIR){
    const door=t.match(/^(open|close) (?:the )?(?:white )?door$/);
    if(door)return simple(door[1],'white door');
    if(/^(?:enter|go through) (?:the )?(?:white )?door$|^(?:进入|穿过)白门$/.test(t))return simple('enter','white door');
    if(/^(?:x|look at|examine) (?:the )?(?:white )?door$|^观察白门$/.test(t))return simple('examine','white door');
  }
  if(s.room==='playground' && /^(?:(?:ride|mount|board|climb (?:on|onto)) (?:the )?(?:giant |paper )?bird|骑(?:上)?(?:巨|纸)鸟)$/.test(t))return simple('ride','bird');
  return null;
}
export function freeJapanBird(s,cmd){
  if(!modern(s))return null;
  if(s.room===JAPAN_BIRD_AIR && cmd.type==='direction' && cmd.dir!=='in')
    return cmd.dir==='out'?bil("You're already outside.",'你已经在外面了。'):bil('Unassisted flight is not one of your talents.','你没有凭空飞行的本领。');
  if(ground(s) && (cmd.noun==='girl'||cmd.noun2==='girl')){
    if(!girlHere(s))return missingGirl;
    if(cmd.verb==='give' && cmd.noun==='umbrella' && !s.carrying('umbrella'))return notHoldingUmbrella;
    if(cmd.verb==='give' && cmd.noun==='paper_bird' && !s.has('paper_bird')){
      return s.itemAt('paper_bird')===girl?bil("You're not holding a paper bird.",'你手里没有纸鸟。'):bil("You're not holding that.",'你手里没有那样东西。');
    }
  }
  return null;
}
export function waitJapanBird(s,e){
  if(!modern(s)||(!ground(s)&&s.room!==JAPAN_BIRD_AIR))return false;
  e.print(time);
  if(ground(s)&&!s.hasFlag(met)){
    const stop=arrivalDue(s);
    const lemmingBeat=s.cnt('japan_air_entry_turn')+6;
    const next=s.has('cage')&&s.itemAt('lemming')==='cage'&&s.turns<=lemmingBeat?lemmingBeat:stop;
    s.turns+=s.room==='shelter'?3:Math.max(0,Math.min(3,next-s.turns));
  }
  return true;
}
export function advanceJapanBird(s,e,startedRoom){
  if(!modern(s)||s.dead)return;
  if(startedRoom===JAPAN_BIRD_AIR){
    if(s.room==='moor'){e.print(fade);return;}
    if(s.room!==JAPAN_BIRD_AIR)return;
    if(s.turns-s.cnt('japan_mount_turn')===1)e.print(warning);
    else{s.dead=true;s.setFlag(BIRD_ENDING);e.print(birdEndingIntro);}
    return;
  }
  if(!ground(s))return;
  if(!s.hasFlag(met) && s.turns>=arrivalDue(s)){
    if(s.room==='playground'){meetGirl(s,e);return;}
    s.setFlag('japan_girl_waiting');
    if([JAPAN_SANDPILE,'playground'].includes(s.itemAt('umbrella')))s.setFlag('japan_girl_playing');
  }
  if(s.hasFlag(met))advanceGirl(s,e,startedRoom);
  if(s.dead)return;
  if(s.room==='playground' && s.hasFlag(folded) && s.carrying('paper_bird')){
    s.moveItem('paper_bird',giant);s.setCnt('japan_bird_growth_turn',s.turns);e.print(growth);return;
  }
  if(s.itemAt('paper_bird')===giant){
    const age=s.turns-s.cnt('japan_bird_growth_turn');
    if(age>=1 && age<=4 && s.room==='playground')e.print(perched[age-1]);
    if(age>=4)s.destroy('paper_bird');
  }
}
