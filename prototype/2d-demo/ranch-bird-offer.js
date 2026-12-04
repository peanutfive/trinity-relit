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

export function parseRanchBirdOffer(s,raw){
  if(!area(s))return null;
  const t=raw.trim().toLowerCase();
  const give=t.match(/^(?:give|offer|feed) (?:the )?(dead lemming|drowned lemming|lemming|ruby|credit card) to (?:the )?(roadrunner|bird|rattlesnake|snake)$/)
    ||t.match(/^(?:把|将)?(溺死的旅鼠|死旅鼠|旅鼠|红宝石|信用卡)(?:给|递给|喂给)(走鹃|响尾蛇|蛇)$/);
  if(give){
    const noun=itemNames[give[1]],noun2=targetNames[give[2]];
    if(['lemming','旅鼠'].includes(give[1]) && (isAvailable(s,'lemming')||!s.itemAt(body)||s.itemAt(body)==='destroyed')){
      if(s.itemAt('lemming')==='cage' && (s.has('cage')||s.inRoom('cage')))
        return {type:'compound',verb:'ranch_offer_caged_live',noun:'lemming',noun2};
      return null;
    }
    if(noun!==body&&(noun2!=='roadrunner'||(s.room!=='front_deck'&&cargo(s)!==body)))return null;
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
    return {type:'simple',verb:'ranch_reclaim',noun:itemNames[take[1]]};
  return null;
}

export function freeRanchBirdOffer(s,cmd){
  if(!area(s)||!cmd)return null;
  if(cmd.verb==='ranch_reclaim'&&!follower(s))
    return cmd.noun===body?missingBody:bil("You can't see any "+names[cmd.noun][0]+' here.','这里看不到'+names[cmd.noun][1]+'。');
  if(cmd.verb==='ranch_inspect_beak'&&!follower(s))
    return bil("You can't see any "+cmd.named+' here.',cmd.named==='lemming'?'这里看不到旅鼠。':'这里看不到溺死的旅鼠。');
  if(!['ranch_offer','ranch_offer_caged_live'].includes(cmd.verb))return null;
  if(cmd.noun===body&&!isAvailable(s,body))return bil("You're not holding that.",'你手里没有那样东西。');
  if(cmd.noun2==='snake'&&closetView(s).snake!=='warning')return missingSnake;
  if(cmd.noun2==='roadrunner'&&!follower(s))return missingBird;
  if(cmd.verb==='ranch_offer_caged_live')return null;
  if(cmd.noun===body){
    if(!s.has(body)&&s.itemAt(body)!=='cage')return notHeld;
  }else if(!s.has(cmd.noun))return bil("You're not holding that.",'你手里没有那样东西。');
  return null;
}

export function handleRanchBirdOffer(s,e,cmd){
  if(!area(s)||!cmd)return false;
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
