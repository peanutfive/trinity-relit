import {haltEn,haltCn,detentionEn,detentionCn} from './desert-detention.js';
import {roadrunnerView} from './roadrunner-story.js';
import {observationEvents,parseDetail,missingDetail} from './blockhouse-observations.js';
import {shepherdPresent,shepherdRecallDue} from './desert-clock.js';
import {fiveMinuteWarning,twoMinuteWarning} from './shed-clock.js';

export const BLOCKHOUSE='desert_blockhouse';
export const DOG_ENDING='blockhouse_terminal_river';
const first='runner_perched_on_shepherd',back='runner_returned_to_shepherd';
const bil=(en,cn)=>en+'\n\n'+cn;
const gifts={ruby:'红宝石',bandage:'绷带'};
export const dogDrop={x:162,y:166};
function deposit(s,e,id){
  const name=gifts[id];
  if(s.inPocket(id))e.print(bil('[taking the '+id+' out of your pocket first]','[先从口袋里取出'+name+']'));
  if(s.wearing(id))e.print(bil('[taking off the bandage first]','[先解下绷带]'));
  s.drop(id);
  s.setCnt(id+'_floor_x_'+BLOCKHOUSE,dogDrop.x);
  s.setCnt(id+'_floor_y_'+BLOCKHOUSE,dogDrop.y);
  e.print(bil('You deposit the '+id+" under the sleeping dog's nose.",'你把'+name+'放在熟睡的牧羊犬鼻子底下。'));
}
const sleeping=bil('The German shepherd slobbers gently in its sleep.','德国牧羊犬睡得正香，嘴角淌着口水。');
const refusal=bil('Another look at the shepherd encourages you not to go that way.','你又看了牧羊犬一眼，打消了往那边走的念头。');
const narration=bil('The roadrunner notices the German shepherd and perches on its massive head. You stifle a shriek as the silly bird cocks its head this way and that, wondering what to make of the sleeping monster. Then it gives you a sly glance, ruffles its feathers and begins to peck at the sand fleas behind the dog\'s ears.',
  '走鹃发现了德国牧羊犬，一跃落在它硕大的脑袋上。你险些叫出声来。那只傻鸟左歪歪头，右歪歪头，像是在琢磨这头沉睡的怪物。随后，它狡黠地瞟了你一眼，抖抖羽毛，开始啄狗耳朵后面的沙蚤。');
const revisit=bil("The roadrunner remembers an especially tasty sand flea, returns to the dog's head and continues pecking where it left off.",
  '走鹃惦记着一只格外美味的沙蚤，跳回狗头上，继续在上次停下的地方啄起来。');

const recall='blockhouse_wolf_recalled';
const arrestEn=haltEn+
    ' The figure near the blockhouse studies you in the searchlight\'s glare. "You... you some kinda spy or somethin\'?"'+detentionEn;
const arrestCn=haltCn+
    '碉堡旁的人影借着刺眼的灯光打量你。“你……你是间谍还是什么人？”'+detentionCn;
const alarmEn='"Nice puppy," you mumble. The 110-pound "puppy" strains against its chain, opens its toothy maw and starts a commotion worthy of an American Kennel Club convention. You stumble backwards to hide as the searchlight sweeps across the road. '+arrestEn;
const alarmCn='“乖狗狗。”你嘟囔着。这条一百一十磅的“狗狗”把链子绷得笔直，露出满口尖牙，闹出的动静足够开一场美国养犬俱乐部大会。探照灯扫过公路，你踉跄着后退，想躲起来。'+arrestCn;
const heard='shepherd_heard_voice',voice='shepherd_woke_to_voice',touch='shepherd_woke_to_touch';
const growl=bil("The German shepherd curls its lip and rumbles at the sound of your voice. But you didn't wake it up... this time.",
  '德国牧羊犬听见你的声音，龇了龇牙，喉咙里发出低鸣。不过这一次……你没把它弄醒。');

export function dogEndingIntro(s){
  const flag=id=>s.hasFlag?.(id)??s.flags?.includes?.(id);
  if(flag(recall))return bil('A hinge squeaks on the far side of the blockhouse. "It\'s time, Wolf!" calls a voice. You stumble down the road, away from the crunch of footsteps. '+arrestEn,
    '碉堡另一头的门轴吱呀一响。“到时间了，沃尔夫！”有人喊道。你踉踉跄跄地沿公路走开，想甩掉身后沙沙作响的脚步声。'+arrestCn);
  if(flag(voice)||flag(touch)){
    const tapped=flag(touch);
    return bil('The German shepherd lifts a heavy eyelid '+(tapped?'at your touch.':'at the sound of your voice.')+
      ' It peers at you for a moment, yawns and drifts back to sleep. You wipe the sweat from your brow.\n'+
      'CLICK. A set of long, white fangs snaps together, an inch shy of your left leg. Looks as if sleepytime is over. '+alarmEn,
      (tapped?'你刚碰到它，':'听到你的声音，')+'德国牧羊犬抬起沉重的眼皮。它盯着你看了一会儿，打了个哈欠，又睡着了。你抹去额头的汗。\n'+
      '咔嚓！两排雪白的长獠牙猛地合拢，离你的左腿只差一英寸。看来它睡够了。\n'+alarmCn);
  }
  const again=flag(back);
  return bil('The shepherd lifts an eyelid and peeks up at the bird'+(again?'':' perched on its head')+
    '. Its expression hardens from sleepy distraction to annoyance... and then to outrage! In a single motion, the monster bounds to its feet and snaps at the roadrunner. The bird digs deep and holds on for dear life as the dog whirls in a frenzied circle, trying to throw off the squalling pest. Then the dog sees you. '+alarmEn,
    '牧羊犬掀起一只眼皮，向上瞄了瞄'+(again?'那只鸟':'栖在头顶的鸟')+'。睡眼惺忪的神情渐渐变成了恼怒……继而勃然大怒！它猛地蹿起来，张嘴就咬。走鹃死死扣住爪子，狗发疯似的原地打转，想把这只尖叫的捣蛋鬼甩下来。接着，狗看见了你。\n'+alarmCn);
}

// Addressing the sleeper once is free. A second disturbance interrupts
// immediately, before the ordinary turn in which the bird annoys the dog.
export function handleDogVoice(s,e,command){
  if(s.room!==BLOCKHOUSE)return false;
  const tapped=command.verb==='blockhouse_detail'&&command.noun==='pet';
  if(command.verb!=='shepherd_voice'&&!(tapped&&s.hasFlag(heard)))return false;
  if(command.noun==='soft'&&!s.hasFlag(heard)){
    s.setFlag(heard);e.print(growl);return true;
  }
  s.setFlag(tapped?touch:voice);s.setFlag(DOG_ENDING);s.dead=true;
  e.print(dogEndingIntro(s));return true;
}

export function blockhouseRoom(road,horizonEvents,north,crossroads,south){
  const inspect=(id,nouns,text)=>({id:'blockhouse_'+id,match:{verb:['examine'],noun:nouns},text});
  const overSand={to:south,canRun:true,text:road.text,walkTurns:20};
  return {
    name:'Outside Blockhouse',cn:'碉堡外',
    desc:s=>bil('The military blockhouse by the roadside is squat and windowless. A powerful searchlight, mounted on the roof, directs an intense beam towards the northeast horizon.'+
      (shepherdPresent(s)?' A great, big German shepherd is curled up against the blockhouse.':''),
      '路边的军用碉堡低矮厚实，没有窗户。屋顶的探照灯射出一道强光，直指东北方的地平线。'+(shepherdPresent(s)?'一条硕大的德国牧羊犬蜷卧在墙根。':'')),
    exits:()=>({
      n:{...north,act(s){
        north.act(s);
        if(shepherdPresent(s)&&roadrunnerView(s).visible)s.setFlag('runner_long_road_from_dog');
      }},ne:{to:crossroads,walkTurns:20,canRun:true,text:road.text},e:road,se:road,
      s:overSand,w:overSand,
      // After recall even a run runs out of time on the road, before
      // reaching a destination. Keep the departure scene for that ending.
      sw:{to:BLOCKHOUSE,canRun:true,walkTurns:20,text:road.text,when:s=>!shepherdPresent(s),fail:refusal},
      nw:{...north,walkTurns:1,text:bil('You skirt around the blockhouse.','你沿着墙根绕过碉堡。')},
    }),
    events:[...horizonEvents(BLOCKHOUSE),...observationEvents,
      ...Object.keys(gifts).map(id=>({id:'dog_offer_'+id,match:{verb:['dog_offer'],noun:[id]},
        act(s,e){deposit(s,e,id);},text:''})),
      inspect('dog',['dog','shepherd','german shepherd','狗','牧羊犬'],
        bil("You're looking at a hundred and ten pounds of hard, flea-bitten muscle, leashed to the blockhouse with a chain of the type used to moor ocean liners. Good thing it's sleeping.",
          '眼前这团长满跳蚤的结实肌肉重达一百一十磅，一条能拴住远洋轮船的粗链子把它拴在碉堡上。幸好它睡着了。')),
      inspect('structure',['blockhouse','碉堡'],bil("The blockhouse doesn't have any windows or entrances you can see from here.",'从这里看，碉堡上没有窗户，也看不到入口。')),
      inspect('light',['searchlight','探照灯'],bil("The searchlight's powerful beam slices over your head, towards a point on the northeast horizon.",'探照灯的强光从你头顶掠过，射向东北方地平线上的一点。')),
      inspect('road',['road','southwest road','paved road','公路','西南公路','铺面公路'],bil('The road leads northeast towards the tower, and southwest into the desert.','公路向东北通往高塔，向西南伸入荒漠。')),
      inspect('lines',['lines','instrument lines','poles','线缆','仪器线缆','矮杆'],bil('You see nothing unusual about the instrument lines.','这些线缆看上去没什么特别。')),
      {id:'blockhouse_listen',match:{verb:['shepherd_sound']},text:sleeping},
      {id:'blockhouse_quiet',match:{verb:['blockhouse_quiet']},text:bil("You don't hear anything unusual.",'你没听见什么异样。')}],
  };
}
export function parseBlockhouse(s,text){
  if(s.room!==BLOCKHOUSE)return null;
  const gift=/^give (?:the )?(ruby|bandage) to (?:the )?(?:german shepherd|dog)$/.exec(text)
    ||/^(?:把|将)?(红宝石|绷带)(?:递给|给)(?:牧羊犬|狗)$/.exec(text);
  if(gift)return {type:'simple',verb:'dog_offer',noun:gift[1]==='红宝石'?'ruby':gift[1]==='绷带'?'bandage':gift[1]};
  const detail=parseDetail(s,text);
  if(detail)return detail;
  if(['listen','听听四周','倾听'].includes(text))
    return shepherdPresent(s)?{type:'simple',verb:'shepherd_sound',noun:'dog'}:{type:'simple',verb:'blockhouse_quiet'};
  const target=/^(?:examine|look at|x) (?:the )?(dog|german shepherd|shepherd|searchlight|blockhouse|road|southwest road|paved road|lines|instrument lines|poles)$/.exec(text);
  if(target)return {type:'simple',verb:'examine',noun:target[1]};
  return null;
}
export function blockhouseRefusal(s,command){
  if(s.room!==BLOCKHOUSE)return null;
  if(command.verb==='dog_offer'&&!s.has(command.noun))return bil("You're not holding that.",'你手里没有那样东西。');
  if(!shepherdPresent(s)){
    if(command.verb==='shepherd_sound')return bil("You can't hear any dog here.",'这里听不到狗的声音。');
    if(command.verb==='dog_offer'||command.verb==='shepherd_voice'&&command.noun!=='shout'||
      command.verb==='blockhouse_detail'&&['pet','near','under','back','inside'].includes(command.noun)||
      ['dog','german shepherd','shepherd','狗','牧羊犬'].includes(command.noun)){
      const noun=command.noun==='german shepherd'?'German shepherd':command.noun==='shepherd'?'shepherd':'dog';
      return bil("You can't see any "+noun+" here.",'这里看不到牧羊犬。');
    }
    return missingDetail(command);
  }
  return command.type==='direction'&&command.dir==='sw'?refusal:missingDetail(command);
}
export function departingDog(s,e,cost){
  if(s.room!==BLOCKHOUSE||!shepherdPresent(s)||!roadrunnerView(s).visible)return;
  e.print(bil('The German shepherd twitches. The German shepherd growls softly. The German shepherd turns over.'+
    (cost===20?' The German shepherd whines gently. The German shepherd snuffles.':''),
    '牧羊犬抽动了一下，低低地咕哝着，翻了个身。'+(cost===20?'它轻声呜咽，抽了抽鼻子。':'')));
}
export function finishBlockhouse(s,e,from,start){
  if(s.room!==BLOCKHOUSE||!roadrunnerView(s).visible||s.dead)return false;
  if(!shepherdPresent(s,from===BLOCKHOUSE?start:s.turns)){
    if(from!==BLOCKHOUSE)e.print(bil('The roadrunner reappears at your side.','走鹃又出现在你身旁。'));
    return false;
  }
  if(from!==BLOCKHOUSE){
    e.print(bil('The roadrunner hops into view.','走鹃一蹦一跳地出现了。'));
    if(!s.hasFlag(first)){
      s.setFlag(first);e.print(narration);
      if(s.turns-s.counters?.desert_clock_arrival_turn===105)e.print(fiveMinuteWarning);
      if(!shepherdRecallDue(s))return false;
      e.print(twoMinuteWarning);s.setFlag(recall);
    }else{
      s.setFlag(back);e.print(revisit);
    }
  }
  // The terminal interrupt precedes posting the last move. A timed look
  // costs no further turns; a return trip still costs all its earlier steps.
  s.turns=from===BLOCKHOUSE?start:s.turns-1;
  s.setFlag(DOG_ENDING);s.dead=true;e.print(dogEndingIntro(s));return true;
}
