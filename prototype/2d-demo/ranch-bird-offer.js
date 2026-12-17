import {bandageDescription} from './reservoir-salvage.js';
import {birdGifts,carriedByRoadrunner as cargo,roadrunnerView} from './roadrunner-story.js';
import {deadLemmingItem} from './ranch-carry-story.js';
import {closetView} from './ranch-closet-story.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const body='dead_lemming',beak='roadrunner_beak';
const names={
  dead_lemming:['dead lemming','溺死的旅鼠'],
  ruby:['ruby','红宝石'],
  credit_card:['credit card','信用卡'],
  bandage:['bandage','绷带'],
  splinter:['splinter','木片'],
  binoculars:['pair of binoculars','望远镜'],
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
const tooLarge=id=>id==='splinter'||id==='binoculars';
const inBasin=(s,id)=>s.room==='bathroom'&&s.itemAt(id)==='ranch_basin';
function refuseSize(e,name,cn){
  e.print(bil("The roadrunner gives you a sour look. It obviously couldn't hold the "+name+" in its beak.",
    '走鹃不悦地看了你一眼。它显然叼不住'+cn+'。'));
}
const targetNames={roadrunner:'roadrunner',bird:'roadrunner','走鹃':'roadrunner',snake:'snake',rattlesnake:'snake','蛇':'snake','响尾蛇':'snake'};
const itemNames={bandage:'bandage','绷带':'bandage','布条':'bandage',gem:'ruby',
  splinter:'splinter','木片':'splinter',binoculars:'binoculars','望远镜':'binoculars',
  lemming:body,'dead lemming':body,'drowned lemming':body,'死旅鼠':body,'溺死的旅鼠':body,'旅鼠':body,'credit card':'credit_card','信用卡':'credit_card',ruby:'ruby','红宝石':'ruby'};
function isAvailable(s,id){
  return s.has(id)||s.inRoom(id)||(s.itemAt(id)==='cage'&&(s.has('cage')||s.inRoom('cage')))||(s.itemAt(id)===beak&&follower(s));
}

const bothAbsent=bil("Those things aren't here.",'那两样东西都不在这里。');
const noRuby=bil("You can't see any ruby here.",'这里看不到红宝石。');
const hasRuby=s=>s.has('ruby')||s.inRoom('ruby')||(follower(s)&&s.itemAt('ruby')===beak);
export function birdChoices(s,input){
  if(s.chapter!=='ranch'||!follower(s))return [];
  const id=cargo(s),bird=input==='examine roadrunner';
  if(!bird&&!(birdGifts.includes(id)&&input==='examine '+names[id][0]))return [];
  const choices=[];
  if(bird)for(const other of ['bandage','binoculars']){
    if(inBasin(s,other))choices.push({id:'bird-basin-'+other,label:'让它叼取'+names[other][1],command:'roadrunner, take '+other});
  }
  if(birdGifts.includes(id)){
    const name=names[id][0];
    if(bird)choices.push({id:'bird-inspect-'+id,label:'细看'+names[id][1],command:'examine '+name});
    choices.push({id:'bird-take-'+id,label:'伸手取回',command:'take '+name+' from roadrunner'},
      {id:'bird-request-'+id,label:'开口索回',command:'ask roadrunner for '+name});
  }
  if(bird)for(const other of birdGifts){
    if(!s.inRoom(other))continue;
    choices.push({id:'bird-request-'+other,label:'请它捡回'+names[other][1],command:'ask roadrunner for '+names[other][0]});
  }
  return choices;
}
// A gesture refers to an object the player has already seen. Keep the
// carrier's hands free to show it without automatically giving it away.
export function gestureChoices(s,input){
  if(s.chapter!=='ranch'||!follower(s))return [];
  const gem=s.itemAt('ruby'),bird=input==='examine roadrunner';
  const point={id:'bird-point-ruby',label:'指向红宝石',command:'point at ruby'};
  if(input==='examine ruby'&&[s.room,beak].includes(gem))return [point];
  if(!bird)return [];
  if(s.inRoom('ruby'))return [point];
  if(cargo(s)||birdGifts.some(id=>s.inRoom(id)))return [];
  const choices=[];
  if(s.has('ruby'))choices.push({id:'bird-show-ruby',label:'亮出红宝石',command:'show ruby to roadrunner'});
  choices.push({id:'bird-pet',label:'摸摸它',command:'pet roadrunner'},
    {id:'bird-call',label:'唤它一声',command:'call roadrunner'},
    {id:'bird-listen',label:'侧耳听',command:'listen to roadrunner'});
  return choices;
}
export function parseGesture(t){
  if(/^(?:point at (?:the )?ruby|指向红宝石)$/.test(t))return 'point';
  if(/^(?:show (?:the )?ruby to (?:the )?roadrunner|给走鹃看红宝石)$/.test(t))return 'show';
  if(/^(?:(?:touch|pet) (?:the )?roadrunner|摸摸走鹃|抚摸走鹃)$/.test(t))return 'pet';
  if(/^(?:listen to (?:the )?roadrunner|倾听走鹃)$/.test(t))return 'listen';
  if(/^(?:(?:call|hello) (?:the )?roadrunner|呼唤走鹃)$/.test(t))return 'call';
  if(/^(?:roadrunner, *take (?:the )?ruby|走鹃[，,]拿红宝石)$/.test(t))return 'order';
  return null;
}
// A spoken request is free. Retrieve a loose item at the player's feet,
// without treating it as a pickup or consuming another breath underwater.
export function requestFromBird(s,e,cmd){
  if(cmd.verb==='ranch_gesture'&&cmd.action==='call'){
    if(!follower(s))e.print(missingBird);
    else{
      s.setCnt('runner_call_count',s.cnt('runner_call_count')+1);
      e.print(s.cnt('runner_call_count')%2?
        bil('The bird clucks something in precise Roadrunner.','走鹃用一口地道的走鹃语咯咯应了一声。'):
        bil('The bird chatters something in precise Roadrunner.','走鹃用一口地道的走鹃语叽喳应了几声。'));
    }
    return true;
  }
  if(cmd.verb!=='ranch_request')return false;
  const id=cmd.noun,[name,cn]=names[id],previous=cargo(s);
  const basin=inBasin(s,id);
  const available=basin||s.has(id)||s.inRoom(id)||(previous===id&&follower(s));
  if(!follower(s))e.print(available?missingBird:bothAbsent);
  else if(!available)e.print(id==='ruby'?noRuby:bil('The roadrunner looks perplexed.','走鹃一脸困惑。'));
  else if(cmd.action==='order'&&previous===id)e.print(bil('The roadrunner already has the ruby.','走鹃已经叼着红宝石了。'));
  else if(cmd.action==='order'&&s.has(id))e.print(bil("The roadrunner couldn't reach the ruby while you're holding it.",'红宝石在你手里，走鹃够不着。'));
  else if(basin&&cmd.action==='order'&&tooLarge(id))refuseSize(e,name,cn);
  else if(s.has(id)||tooLarge(id)||(basin&&cmd.action!=='order'))e.print(bil('The roadrunner glances at the '+name+', turns back to you and cocks its head as if to say, "So?"',
    '走鹃瞥了眼'+cn+'，转过来歪着头看你，仿佛在问：“所以呢？”'));
  else{
    if(previous)s.drop(previous);
    if(id==='ruby'||previous==='ruby')s.clearFlag('runner_returned_to_ruby');
    if(id===previous)e.print(bil('The roadrunner drops the '+name+' at your feet.','走鹃松开喙，'+cn+'落在你脚边。'));
    else{
      if(basin)s.drop(id);
      s.setCnt('runner_fetch_count',s.cnt('runner_fetch_count')+1);
      s.setCnt('runner_fetch_item',birdGifts.indexOf(id)+1);
      const drop=previous?'drops the '+names[previous][0]+', ':'';
      const order=cmd.action==='order';
      e.print(bil('The roadrunner '+(order?'nods brightly, ':'')+drop+'picks up the '+name+(order?' and deposits':' and drops')+' it at your feet.',
        '走鹃'+(order?'欢快地点点头，':'')+(previous?'放下'+names[previous][1]+'，':'')+'叼起'+cn+'，又把它放在你脚边。'));
    }
  }
  return true;
}
export function parseRanchBirdOffer(s,raw){
  if(!area(s))return null;
  const t=raw.trim().toLowerCase();
  if(s.chapter==='ranch'){
    const fetch=t.match(/^(?:roadrunner|bird), *take (?:the )?(bandage|binoculars)$/)||t.match(/^走鹃[，,] *(?:拿|叼取)(绷带|望远镜)$/);
    if(fetch&&inBasin(s,itemNames[fetch[1]]))return {type:'simple',verb:'ranch_request',action:'order',noun:itemNames[fetch[1]]};
    const action=parseGesture(t);
    if(action)return {type:'simple',verb:action==='order'?'ranch_request':'ranch_gesture',action,
      noun:['order','show','point'].includes(action)?'ruby':'roadrunner'};
    const inspect=t.match(/^(?:examine|x|look at) (?:the )?(bandage|credit card)$/)||t.match(/^(?:查看|观察)(绷带|信用卡)$/);
    if(inspect&&(s.itemAt(itemNames[inspect[1]])===beak||(follower(s)&&s.inRoom(itemNames[inspect[1]]))))
      return {type:'simple',verb:'ranch_inspect_gift',noun:itemNames[inspect[1]]};
    const ask=t.match(/^ask (?:the )?(?:roadrunner|bird) for (?:the )?(ruby|gem|bandage|credit card|splinter|binoculars)$/)
      ||t.match(/^向走鹃(?:索要|要回|索回)(红宝石|绷带|布条|信用卡|木片|望远镜)$/);
    if(ask)return {type:'simple',verb:'ranch_request',noun:itemNames[ask[1]]};
    if(/^(?:look at (?:the )?(?:ruby|gem) through (?:the )?binoculars|用望远镜看红宝石)$/.test(t))
      return {type:'simple',verb:'ranch_focus_ruby',noun:'ruby'};
  }
  const give=t.match(/^(?:give|offer|feed) (?:the )?(dead lemming|drowned lemming|lemming|ruby|credit card|bandage|splinter|binoculars) to (?:the )?(roadrunner|bird|rattlesnake|snake)$/)
    ||t.match(/^(?:把|将)?(溺死的旅鼠|死旅鼠|旅鼠|红宝石|信用卡|绷带|布条|木片|望远镜)(?:给|递给|喂给)(走鹃|响尾蛇|蛇)$/);
  if(give){
    const noun=itemNames[give[1]],noun2=targetNames[give[2]];
    if(['lemming','旅鼠'].includes(give[1]) && (isAvailable(s,'lemming')||!s.itemAt(body)||s.itemAt(body)==='destroyed')){
      if(s.itemAt('lemming')==='cage' && (s.has('cage')||s.inRoom('cage')))
        return {type:'compound',verb:'ranch_offer_caged_live',noun:'lemming',noun2};
      return null;
    }
    if(noun!==body&&noun2!=='roadrunner')return null;
    if(noun!==body&&s.chapter!=='ranch'&&!(cargo(s)===body&&['ruby','credit_card'].includes(noun)))return null;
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
  const take=t.match(/^(?:take|get) (?:the )?(dead lemming|drowned lemming|lemming|ruby|credit card|bandage)(?: from (?:the )?(?:roadrunner|bird))?$/)
    ||t.match(/^(?:从走鹃(?:喙中|嘴里))?(?:拿回|取回|拿起|拿)(溺死的旅鼠|死旅鼠|旅鼠|红宝石|信用卡|绷带|布条)$/);
  if(take&&s.chapter==='ranch'&&follower(s)&&!t.includes(' from ')&&!t.startsWith('从走鹃')){
    const id=itemNames[take[1]];
    if(['bandage','credit_card'].includes(id)&&s.inRoom(id))
      return {type:'simple',verb:'ranch_pickup_gift',noun:id};
  }
  if(take&&s.itemAt(itemNames[take[1]])===beak)
    return {type:'simple',verb:'ranch_reclaim',noun:itemNames[take[1]],explicit:t.includes(' from ')||t.startsWith('从走鹃')};
  return null;
}

export function freeRanchBirdOffer(s,cmd){
  if(!area(s)||!cmd)return null;
  if(cmd.verb==='ranch_gesture'){
    if(!follower(s))return missingBird;
    if(cmd.noun==='ruby'&&!hasRuby(s))return noRuby;
    if(cmd.action==='show'&&!s.has('ruby'))return bil("You're not holding a ruby.",'你手里没有红宝石。');
    return null;
  }
  if(cmd.verb==='ranch_focus_ruby'){
    if(!hasRuby(s))return noRuby;
    if(!s.has('binoculars')&&!s.inRoom('binoculars'))return bil("You can't see any binoculars here.",'这里看不到望远镜。');
  }
  if(birdGifts.includes(cmd.noun)&&cmd.verb==='ranch_reclaim'&&cmd.explicit&&!follower(s))return bothAbsent;
  if(['ranch_reclaim','ranch_inspect_gift'].includes(cmd.verb)&&!follower(s))
    return cmd.noun===body?missingBody:bil("You can't see any "+names[cmd.noun][0]+' here.','这里看不到'+names[cmd.noun][1]+'。');
  if(cmd.verb==='ranch_inspect_beak'&&!follower(s))
    return bil("You can't see any "+cmd.named+' here.',cmd.named==='lemming'?'这里看不到旅鼠。':'这里看不到溺死的旅鼠。');
  if(!['ranch_offer','ranch_offer_caged_live'].includes(cmd.verb))return null;
  if(cmd.noun===body&&!isAvailable(s,body))return bil("You're not holding that.",'你手里没有那样东西。');
  if(cmd.noun2==='snake'&&closetView(s).snake!=='warning')return missingSnake;
  if(cmd.noun2==='roadrunner'&&!follower(s))return missingBird;
  if(cmd.verb==='ranch_offer_caged_live')return null;
  if(cmd.noun!==body&&!s.has(cmd.noun)&&(s.inRoom(cmd.noun)||cargo(s)===cmd.noun)){
    const [name,cn]=names[cmd.noun];
    return bil("You're not holding a "+name+'.','你手里没有'+cn+'。');
  }
  if(cmd.noun===body){
    if(!s.has(body)&&s.itemAt(body)!=='cage')return notHeld;
  }else if(!s.has(cmd.noun))return bil("You're not holding that.",'你手里没有那样东西。');
  return null;
}

export function handleRanchBirdOffer(s,e,cmd){
  if(!area(s)||!cmd)return false;
  if(cmd.verb==='ranch_gesture'){
    if(cmd.action==='point'&&s.inPocket('ruby')){
      e.print(bil("You'll have to take it out of your pocket first.",'得先把它从口袋里拿出来。'));return true;
    }
    if(cmd.action==='show'&&s.inPocket('ruby')){
      s.take('ruby');
      e.print(bil('[taking the ruby out of your pocket first]','[先从口袋里取出红宝石]'));
    }
    if(cmd.action==='point')return requestFromBird(s,e,{verb:'ranch_request',noun:'ruby'});
    if(cmd.action==='show')e.print(bil('The roadrunner nods slyly when you show it the ruby.','你亮出红宝石，走鹃狡黠地点点头。'));
    if(cmd.action==='pet')e.print(bil('The roadrunner rubs its head against your leg.','走鹃用脑袋蹭了蹭你的腿。'));
    if(cmd.action==='listen')e.print(bil('At the moment, the roadrunner is silent.','这会儿，走鹃一声不吭。'));
    return true;
  }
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
  if(cmd.verb==='ranch_inspect_gift'){
    e.print(cmd.noun==='bandage'?bandageDescription:
      bil('The credit card is embossed with the usual codes. It expires tomorrow.','信用卡上压印着常见的几组号码。明天就到期了。'));
    return true;
  }
  if(cmd.verb==='ranch_inspect_beak'){
    e.print(deadLemmingItem.desc);return true;
  }
  if(cmd.verb==='ranch_offer_caged_live'){
    e.print(bil("You'd have to take the lemming out of the birdcage first.",'你得先把旅鼠从鸟笼里取出来。'));return true;
  }
  if(cmd.verb==='ranch_pickup_gift'){
    const [name,cn]=names[cmd.noun];
    if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else{s.take(cmd.noun);e.print(bil('You take the '+name+'.','你拾起了'+cn+'。'));}
    return true;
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
  if(tooLarge(id)){
    refuseSize(e,name,cn);return true;
  }
  const previous=cargo(s);
  if(previous)s.drop(previous);
  s.moveItem(id,beak);
  const change=previous?'drops the '+names[previous][0]+' and snatches':'snatches';
  e.print(bil('The roadrunner '+change+' the '+name+' away from you with its beak.',
    '走鹃'+(previous?'松开'+names[previous][1]+'，':'')+'用喙从你手里叼走了'+cn+'。'));
  return true;
}
