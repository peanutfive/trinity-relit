import {roadrunnerView} from './roadrunner-story.js';
import {deadLemmingItem} from './ranch-carry-story.js';
import {closetView} from './ranch-closet-story.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const body='dead_lemming',beak='roadrunner_beak';
const names={
  dead_lemming:['dead lemming','溺死的旅鼠'],
  ruby:['ruby','红宝石'],
  credit_card:['credit card','信用卡'],
};
const missingBird=bil("You can't see any roadrunner here.",'这里看不到走鹃。');
const missingSnake=bil("You can't see any snake here.",'这里看不到蛇。');
const notHeld=bil("You're not holding a dead lemming.",'你手里没有溺死的旅鼠。');
const missingBody=bil("You can't see any dead lemming here.",'这里看不到溺死的旅鼠。');
const inCage=bil("You'd have to take the dead lemming out of the birdcage first.",'你得先把溺死的旅鼠从鸟笼里取出来。');
const snakeAnswer=bil('Your offer elicits a brief, angry rattle.','响尾蛇愤怒地短促摇响了尾巴。');
const follower=s=>{
  const bird=roadrunnerView(s);
  return bird.visible&&!bird.perched;
};
const area=s=>['ranch','desert'].includes(s.chapter);
const cargo=s=>Object.keys(names).find(id=>s.itemAt(id)===beak);
const targetNames={roadrunner:'roadrunner',bird:'roadrunner','走鹃':'roadrunner',snake:'snake',rattlesnake:'snake','蛇':'snake','响尾蛇':'snake'};
const itemNames={lemming:body,'dead lemming':body,'drowned lemming':body,'死旅鼠':body,'溺死的旅鼠':body,'旅鼠':body,'credit card':'credit_card','信用卡':'credit_card',ruby:'ruby','红宝石':'ruby'};
function isAvailable(s,id){
  return s.has(id)||s.inRoom(id)||(s.itemAt(id)==='cage'&&(s.has('cage')||s.inRoom('cage')))||(s.itemAt(id)===beak&&follower(s));
}

const bothAbsent=bil("Those things aren't here.",'那两样东西都不在这里。');
const noRuby=bil("You can't see any ruby here.",'这里看不到红宝石。');
const hasRuby=s=>s.has('ruby')||s.inRoom('ruby')||(follower(s)&&s.itemAt('ruby')===beak);
export function rubyChoices(s,input){
  if(!area(s)||!follower(s)||s.itemAt('ruby')!==beak)return [];
  if(input!=='examine roadrunner'&&input!=='examine ruby')return [];
  const choices=[
    {id:'bird-take-ruby',label:'伸手取回',command:'take ruby from roadrunner'},
    {id:'bird-request-ruby',label:'开口索回',command:'ask roadrunner for ruby'},
  ];
  if(input==='examine roadrunner')choices.unshift({id:'bird-inspect-ruby',label:'细看红宝石',command:'examine ruby'});
  return choices;
}
// Asking the bird does not consume a turn. Keep the actual handover and
// the subsequent pickup separate, including in saves made between them.
export function requestRuby(s,e,cmd){
  if(cmd.verb!=='ranch_request_ruby')return false;
  if(!follower(s))e.print(hasRuby(s)?missingBird:bothAbsent);
  else if(!hasRuby(s))e.print(noRuby);
  else if(s.has('ruby'))e.print(bil('The roadrunner glances at the ruby, turns back to you and cocks its head as if to say, "So?"',
    '走鹃瞥了眼红宝石，转过来歪着头看你，仿佛在问：“所以呢？”'));
  else{
    const carried=s.itemAt('ruby')===beak;
    s.drop('ruby');
    s.clearFlag('runner_returned_to_ruby');
    e.print(carried?bil('The roadrunner drops the ruby at your feet.','走鹃松开喙，红宝石落在你脚边。'):
      bil('The roadrunner picks up the ruby and drops it at your feet.','走鹃叼起红宝石，又把它放在你脚边。'));
  }
  return true;
}
export function parseRanchBirdOffer(s,raw){
  if(!area(s))return null;
  const t=raw.trim().toLowerCase();
  if(s.chapter==='ranch'){
    if(/^(?:ask (?:the )?(?:roadrunner|bird) for (?:the )?(?:ruby|gem)|向走鹃(?:索要|要回|索回)红宝石)$/.test(t))
      return {type:'simple',verb:'ranch_request_ruby',noun:'ruby'};
    if(/^(?:look at (?:the )?(?:ruby|gem) through (?:the )?binoculars|用望远镜看红宝石)$/.test(t))
      return {type:'simple',verb:'ranch_focus_ruby',noun:'ruby'};
  }
  const give=t.match(/^(?:give|offer|feed) (?:the )?(dead lemming|drowned lemming|lemming|ruby|credit card) to (?:the )?(roadrunner|bird|rattlesnake|snake)$/)
    ||t.match(/^(?:把|将)?(溺死的旅鼠|死旅鼠|旅鼠|红宝石|信用卡)(?:给|递给|喂给)(走鹃|响尾蛇|蛇)$/);
  if(give){
    const noun=itemNames[give[1]],noun2=targetNames[give[2]];
    if(['lemming','旅鼠'].includes(give[1]) && (isAvailable(s,'lemming')||!s.itemAt(body)||s.itemAt(body)==='destroyed')){
      if(s.itemAt('lemming')==='cage' && (s.has('cage')||s.inRoom('cage')))
        return {type:'compound',verb:'ranch_offer_caged_live',noun:'lemming',noun2};
      return null;
    }
    if(noun!==body&&(noun2!=='roadrunner'||(s.room!=='front_deck'&&cargo(s)!==body&&!(noun==='ruby'&&s.chapter==='ranch'))))return null;
    if(noun2==='snake'&&!['assembly_room','front_deck'].includes(s.room))return null;
    return {type:'compound',verb:'ranch_offer',noun,noun2};
  }
  const see=t.match(/^(?:examine|x|look at) (?:the )?(dead lemming|drowned lemming|lemming)$/)
    ||t.match(/^(?:查看|观察)(溺死的旅鼠|死旅鼠|旅鼠)$/);
  if(see&&s.room==='front_deck'&&['lemming','旅鼠'].includes(see[1])&&s.itemAt('lemming')==='cage'&&isAvailable(s,'lemming'))
    return {type:'simple',verb:'ranch_inspect_caged_live',noun:'lemming'};
  if(see&&s.itemAt(body)===beak){
    const bare=['lemming','旅鼠'].includes(see[1]);
    if(bare&&isAvailable(s,'lemming'))return null;
    const named=bare?'lemming':see[1]==='drowned lemming'?'drowned lemming':'dead lemming';
    return {type:'simple',verb:'ranch_inspect_beak',noun:body,named};
  }
  const take=t.match(/^(?:take|get) (?:the )?(dead lemming|drowned lemming|lemming|ruby|credit card)(?: from (?:the )?(?:roadrunner|bird))?$/)
    ||t.match(/^(?:从走鹃(?:喙中|嘴里))?(?:拿回|取回|拿起|拿)(溺死的旅鼠|死旅鼠|旅鼠|红宝石|信用卡)$/);
  if(take&&s.itemAt(itemNames[take[1]])===beak)
    return {type:'simple',verb:'ranch_reclaim',noun:itemNames[take[1]],explicit:t.includes(' from ')||t.startsWith('从走鹃')};
  return null;
}

export function freeRanchBirdOffer(s,cmd){
  if(!area(s)||!cmd)return null;
  if(cmd.verb==='ranch_focus_ruby'){
    if(!hasRuby(s))return noRuby;
    if(!s.has('binoculars')&&!s.inRoom('binoculars'))return bil("You can't see any binoculars here.",'这里看不到望远镜。');
  }
  if(cmd.noun==='ruby'&&cmd.verb==='ranch_reclaim'&&cmd.explicit&&!follower(s))return bothAbsent;
  if(cmd.verb==='ranch_reclaim'&&!follower(s))
    return cmd.noun===body?missingBody:bil("You can't see any "+names[cmd.noun][0]+' here.','这里看不到'+names[cmd.noun][1]+'。');
  if(cmd.verb==='ranch_inspect_beak'&&!follower(s))
    return bil("You can't see any "+cmd.named+' here.',cmd.named==='lemming'?'这里看不到旅鼠。':'这里看不到溺死的旅鼠。');
  if(!['ranch_offer','ranch_offer_caged_live'].includes(cmd.verb))return null;
  if(cmd.noun===body&&!isAvailable(s,body))return bil("You're not holding that.",'你手里没有那样东西。');
  if(cmd.noun2==='snake'&&closetView(s).snake!=='warning')return missingSnake;
  if(cmd.noun2==='roadrunner'&&!follower(s))return missingBird;
  if(cmd.verb==='ranch_offer_caged_live')return null;
  if(cmd.noun==='ruby'&&!s.has('ruby')&&hasRuby(s))return bil("You're not holding a ruby.",'你手里没有红宝石。');
  if(cmd.noun===body){
    if(!s.has(body)&&s.itemAt(body)!=='cage')return notHeld;
  }else if(!s.has(cmd.noun))return bil("You're not holding that.",'你手里没有那样东西。');
  return null;
}

export function handleRanchBirdOffer(s,e,cmd){
  if(!area(s)||!cmd)return false;
  if(cmd.verb==='ranch_focus_ruby'){
    if(!s.has('binoculars'))e.print(bil("You'd have to be holding the pair of binoculars to do that.",'得先把那副望远镜拿在手里，才能这么做。'));
    else if(s.has('ruby'))e.print(bil("The pair of binoculars won't focus that closely.",'距离太近，望远镜对不上焦。'));
    else{
      const change=s.cnt('binoculars_shore_target')!==40||s.hasFlag('binoculars_focused_on_roadrunner');
      s.setCnt('binoculars_shore_target',40);s.clearFlag('binoculars_focused_on_roadrunner');
      e.print(bil((change?'You focus the binoculars on the ruby. ':'')+'It appears much closer now.',
        (change?'你把望远镜对准红宝石，调好焦距。':'')+'红宝石看起来近了许多。'));
    }
    return true;
  }
  if(cmd.verb==='ranch_inspect_caged_live'){
    e.print(bil('The lemming looks something like a hamster, with long brown fur and beady eyes that glare at you defiantly.',
      '这只旅鼠有些像仓鼠，长着棕色的长毛，一双小圆眼倔强地瞪着你。'));return true;
  }
  if(cmd.verb==='ranch_inspect_beak'){
    e.print(deadLemmingItem.desc);return true;
  }
  if(cmd.verb==='ranch_offer_caged_live'){
    e.print(bil("You'd have to take the lemming out of the birdcage first.",'你得先把旅鼠从鸟笼里取出来。'));return true;
  }
  if(cmd.verb==='ranch_reclaim'){
    const [name,cn]=names[cmd.noun];
    if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else{s.take(cmd.noun);e.print(bil('You take the '+name+' from the roadrunner.','你从走鹃喙中取回'+cn+'。'));}
    return true;
  }
  if(cmd.verb!=='ranch_offer')return false;
  const id=cmd.noun,[name,cn]=names[id];
  if(id===body&&s.itemAt(body)==='cage'){e.print(inCage);return true;}
  if(s.inPocket(id)){
    s.take(id);e.print(bil('[taking the '+name+' out of your pocket first]','[先从口袋里取出'+cn+']'));
  }
  if(cmd.noun2==='snake'){e.print(snakeAnswer);return true;}
  const previous=cargo(s);
  if(previous)s.drop(previous);
  s.moveItem(id,beak);
  const change=previous?'drops the '+names[previous][0]+' and snatches':'snatches';
  e.print(bil('The roadrunner '+change+' the '+name+' away from you with its beak.',
    '走鹃'+(previous?'松开'+names[previous][1]+'，':'')+'用喙从你手里叼走了'+cn+'。'));
  return true;
}
