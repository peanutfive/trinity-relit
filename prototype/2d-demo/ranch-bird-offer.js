import {bandageDescription} from './reservoir-salvage.js';
import {fromTowerLid,surfaceFloor} from './bathroom-objects.js';
import {pickupTooHeavy} from './item-mass.js';
import {exchangeOrder} from './bird-order.js';
import {isBirdPage,roadGift,awardTowerRuby,TOWER_RUBY_BOX,birdGifts,carriedByRoadrunner as cargo,roadrunnerView,towerGift,wallBirdArea,wallGift} from './roadrunner-story.js';
import {deadLemmingItem} from './ranch-carry-story.js';
import {closetView} from './ranch-closet-story.js';
import {towerHandoffReply} from './tower-bird-wait.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const body='dead_lemming',beak='roadrunner_beak';
const names={
  paperback:['book','平装书'],
  slip:['slip of cardboard','硬纸书签'],
  key_padlock:['steel key','钢钥匙'],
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
const lidRuby=(s,id)=>s.room==='base_of_tower'&&id==='ruby'&&s.itemAt(id)===TOWER_RUBY_BOX;
function isAvailable(s,id){
  return lidRuby(s,id)||s.has(id)||s.inRoom(id)||(s.itemAt(id)==='cage'&&(s.has('cage')||s.inRoom('cage')))||(s.itemAt(id)===beak&&follower(s));
}

const bothAbsent=bil("Those things aren't here.",'那两样东西都不在这里。');
const noRuby=bil("You can't see any ruby here.",'这里看不到红宝石。');
const hasRuby=s=>lidRuby(s,'ruby')||s.has('ruby')||s.inRoom('ruby')||(follower(s)&&s.itemAt('ruby')===beak);
const towerItems=['ruby','bandage'];
const pointTo=id=>({id:'bird-point-'+id,label:'指向'+names[id][1],command:'point at '+id});
const fetchLoose=id=>[pointTo(id),{id:'bird-fetch-'+id,label:'让它叼取'+names[id][1],command:'roadrunner, take '+id}];
export function birdChoices(s,input){
  const page=cargo(s);
  if(isBirdPage(page)&&!s.dead&&follower(s)){
    const name=page==='paperback'?'book':'bookmark';
    if(input==='examine roadrunner'||input==='give '+name+' to roadrunner')
      return [{id:'bird-inspect-'+page,label:'细看'+names[page][1],command:'examine '+name},
        {id:'bird-take-'+page,label:'伸手取回',command:'take '+name+' from roadrunner'},
        {id:'bird-request-'+page,label:'开口索回',command:'ask roadrunner for '+name}];
  }
  if(s.room==='base_of_tower'){
    if(s.dead||!follower(s))return [];
    const loose=towerItems.find(item=>s.inRoom(item)&&input==='examine '+item);
    if(loose)return fetchLoose(loose);
    const id=cargo(s);
    if(!towerGift(s,id)||input!=='give '+id+' to roadrunner')return [];
    const other=towerItems.find(item=>s.inRoom(item));
    // With two visible objects, name the one on the ground explicitly.
    return [{id:'bird-request-'+id,label:'开口索回',command:'ask roadrunner for '+id},
      ...(other?fetchLoose(other):[pointTo(id)])];
  }
  const wall=wallBirdArea(s);
  if(s.dead||(!wall&&s.chapter!=='ranch')||!follower(s))return [];
  const id=cargo(s),bird=input==='examine roadrunner';
  if(wall&&!wallGift(s,id)&&!towerItems.some(item=>s.inRoom(item)))return [];
  if(!bird&&!(birdGifts.includes(id)&&input==='examine '+names[id][0]))return [];
  const choices=[];
  if(bird&&['bathroom','nw_room'].includes(s.room)){
    const cloth=s.itemAt('bandage');
    if(s.carrying('bandage')||s.inPocket('bandage'))
      choices.push({id:'bird-show-bandage',label:'亮出绷带',command:'show bandage to roadrunner'});
    if([beak,'ranch_basin',s.room].includes(cloth))
      choices.push({id:'bird-point-bandage',label:'指向绷带',command:'point at bandage'});
    if(s.inRoom('bandage'))
      choices.push({id:'bird-fetch-bandage',label:'让它叼取绷带',command:'roadrunner, take bandage'});
  }
  if(bird)for(const other of ['bandage','binoculars']){
    if(inBasin(s,other))choices.push({id:'bird-basin-'+other,label:'让它叼取'+names[other][1],command:'roadrunner, take '+other});
  }
  if(birdGifts.includes(id)){
    const name=names[id][0];
    if(bird)choices.push({id:'bird-inspect-'+id,label:'细看'+names[id][1],command:'examine '+name});
    choices.push({id:'bird-take-'+id,label:'伸手取回',command:'take '+name+' from roadrunner'},
      {id:'bird-request-'+id,label:'开口索回',command:'ask roadrunner for '+name});
  }
  if(bird)for(const other of wall?towerItems:birdGifts){
    if(!s.inRoom(other)||(['bathroom','nw_room'].includes(s.room)&&other==='bandage'))continue;
    choices.push({id:'bird-request-'+other,label:'请它捡回'+names[other][1],command:'ask roadrunner for '+names[other][0]});
  }
  return choices;
}
// A gesture refers to an object the player has already seen. Keep the
// carrier's hands free to show it without automatically giving it away.
export function gestureChoices(s,input){
  if(s.dead||(s.chapter!=='ranch'&&s.room!=='base_of_tower')||!follower(s))return [];
  const greetings=[
    {id:'bird-pet',label:'摸摸它',command:'pet roadrunner'},
    {id:'bird-call',label:'唤它一声',command:'call roadrunner'},
    {id:'bird-listen',label:'侧耳听',command:'listen to roadrunner'},
  ];
  if(isBirdPage(cargo(s)))return [];
  if(s.room==='base_of_tower'){
    // Using the item on the bird still gives it away. Inspecting it in
    // the traveller's own hand is a separate way to get its attention.
    for(const id of towerItems){
      if(input==='examine '+id&&s.has(id))
        return [{id:'bird-show-'+id,label:'向走鹃亮出'+names[id][1],command:'show '+id+' to roadrunner'}];
    }
    return input==='examine roadrunner'||greetings.some(g=>input===g.command)?greetings:[];
  }
  const gem=s.itemAt('ruby'),bird=input==='examine roadrunner';
  const point={id:'bird-point-ruby',label:'指向红宝石',command:'point at ruby'};
  if(input==='examine ruby'&&[s.room,beak].includes(gem))return [point];
  if(!bird)return [];
  if(s.inRoom('ruby'))return [point];
  if(cargo(s)||birdGifts.some(id=>s.inRoom(id)))return [];
  const choices=[];
  if(s.has('ruby'))choices.push({id:'bird-show-ruby',label:'亮出红宝石',command:'show ruby to roadrunner'});
  return choices.concat(greetings);
}
export function parseGesture(t){
  const point=t.match(/^point (?:at|to) (?:the )?(ruby|bandage)$/)||t.match(/^指向(红宝石|绷带|布条)$/);
  if(point)return {action:'point',noun:itemNames[point[1]]};
  const show=t.match(/^show (?:the )?(ruby|bandage) to (?:the )?roadrunner$/)||t.match(/^给走鹃看(红宝石|绷带|布条)$/);
  if(show)return {action:'show',noun:itemNames[show[1]]};
  if(/^(?:(?:touch|pet) (?:the )?roadrunner|摸摸走鹃|抚摸走鹃)$/.test(t))return {action:'pet',noun:'roadrunner'};
  if(/^(?:listen to (?:the )?roadrunner|倾听走鹃)$/.test(t))return {action:'listen',noun:'roadrunner'};
  if(/^(?:(?:call|hello|talk to) (?:the )?roadrunner|呼唤走鹃|和走鹃说话)$/.test(t))return {action:'call',noun:'roadrunner'};
  if(/^(?:roadrunner, *take (?:the )?ruby|走鹃[，,]拿红宝石)$/.test(t))return {action:'order',noun:'ruby'};
  return null;
}
// A spoken request is free. Retrieve a loose item at the player's feet,
// without treating it as a pickup or consuming another breath underwater.
export function requestFromBird(s,e,cmd){
  if(cmd.verb==='ranch_gesture'&&cmd.action==='call'){
    if(!follower(s))e.print(missingBird);
    else{
      s.setCnt('runner_call_count',s.cnt('runner_call_count')+1);
      e.print((s.cnt('runner_call_count')+(s.room==='base_of_tower'?s.cnt('tower_bird_steps'):0))%2?
        bil('The bird clucks something in precise Roadrunner.','走鹃用一口地道的走鹃语咯咯应了一声。'):
        bil('The bird chatters something in precise Roadrunner.','走鹃用一口地道的走鹃语叽喳应了几声。'));
    }
    return true;
  }
  if(cmd.verb!=='ranch_request')return false;
  const id=cmd.noun,[name,cn]=names[id],previous=cargo(s);
  const basin=inBasin(s,id);
  const lid=lidRuby(s,id);
  const available=basin||lid||s.has(id)||s.inRoom(id)||(previous===id&&follower(s));
  if(!follower(s))e.print(available?missingBird:bothAbsent);
  else if(!available)e.print(id==='ruby'?noRuby:bil('The roadrunner looks perplexed.','走鹃一脸困惑。'));
  else if(cmd.action==='order'&&previous===id)e.print(bil('The roadrunner already has the '+name+'.','走鹃已经叼着'+cn+'了。'));
  else if(cmd.action==='order'&&tooLarge(id))refuseSize(e,name,cn);
  else if(cmd.action==='order'&&id==='bandage'&&s.inPocket(id))
    e.print(bil('You probably ought to take the bandage out of your pocket first.','你最好先把绷带从口袋里拿出来。'));
  else if(cmd.action==='order'&&s.has(id))e.print(bil("The roadrunner couldn't reach the "+name+" while you're holding it.",cn+'在你手里，走鹃够不着。'));
  else if(s.has(id)||tooLarge(id)||((basin||lid)&&cmd.action!=='order'))e.print(bil('The roadrunner glances at the '+name+', turns back to you and cocks its head as if to say, "So?"',
    '走鹃瞥了眼'+cn+'，转过来歪着头看你，仿佛在问：“所以呢？”'));
  else{
    if(previous)s.drop(previous);
    if(id==='ruby'||previous==='ruby')s.clearFlag('runner_returned_to_ruby');
    if(id===previous)e.print(bil('The roadrunner drops the '+name+' at your feet.','走鹃松开喙，'+cn+'落在你脚边。'));
    else{
      if(basin||lid)s.drop(id);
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
// Limit implicit pickups to the actual contents of the bill. Otherwise
// the usual book, pocket, shelf and underwater handlers own the command.
function pageOrder(s,t){
  const order=exchangeOrder(t);
  if(!isBirdPage(order?.id)||!s.itemAt(order.id))return null;
  const {id:noun,verb}=order;
  if(verb==='give')return {type:'compound',verb:'ranch_offer',noun,noun2:'roadrunner'};
  if(verb==='take'){
    if(s.itemAt(noun)!==beak)return null;
    return {type:'simple',verb:'ranch_reclaim',noun,explicit:t.includes(' from ')||t.startsWith('从走鹃')};
  }
  if(verb==='point')return isAvailable(s,noun)?{type:'simple',verb:'ranch_gesture',action:verb,noun}:null;
  return {type:'simple',verb:'ranch_request',noun,action:verb};
}
const slipInHandBook=(s,id)=>id==='slip'&&s.itemAt(id)==='paperback'&&s.carrying('paperback');
export function parseRanchBirdOffer(s,raw){
  if(!area(s))return null;
  const t=raw.trim().toLowerCase();
  const page=pageOrder(s,t);
  if(page)return page;
  if(s.room==='base_of_tower'||wallBirdArea(s)){
    if(s.room==='base_of_tower'&&['take all','get all','拿全部','全部拿起'].includes(t)
      &&(s.inRoom('ruby')||s.inRoom('bandage')||lidRuby(s,'ruby'))
      &&s.itemAt('screwdriver')!==TOWER_RUBY_BOX&&s.roomItems().every(id=>towerItems.includes(id)))
      return {type:'simple',verb:'tower_gather'};
    const gesture=parseGesture(t);
    if(gesture&&(gesture.noun==='roadrunner'?s.room==='base_of_tower':gesture.action!=='order'&&isAvailable(s,gesture.noun)))
      return {type:'simple',verb:'ranch_gesture',...gesture};
    if(/^(?:(?:examine|look at) (?:the )?bandage|(?:查看|观察)绷带)$/.test(t)&&isAvailable(s,'bandage'))
      return {type:'simple',verb:'ranch_inspect_gift',noun:'bandage'};
    const request=t.match(/^ask (?:the )?(?:roadrunner|bird) for (?:the )?(ruby|bandage)$/)
      ||t.match(/^向走鹃(?:索要|要回|索回)(红宝石|绷带|布条)$/);
    const order=t.match(/^(?:(?:roadrunner|bird), *|tell (?:the )?roadrunner to )(?:take|get) (?:the )?(ruby|bandage)$/)
      ||t.match(/^走鹃[，,] *(?:拿|叼取)(红宝石|绷带|布条)$/);
    if(request||order){
      const noun=itemNames[(request||order)[1]];
      if(isAvailable(s,noun))return {type:'simple',verb:'ranch_request',noun,action:order?'order':'ask'};
    }
  }
  if(s.chapter==='ranch'){
    const fetch=t.match(/^(?:(?:roadrunner|bird), *|tell (?:the )?roadrunner to )(?:take|get) (?:the )?(bandage|binoculars)$/)||t.match(/^走鹃[，,] *(?:拿|叼取)(绷带|望远镜)$/);
    const clothHere=['bathroom','nw_room'].includes(s.room)&&(inBasin(s,'bandage')||s.inRoom('bandage')||s.carrying('bandage')||s.inPocket('bandage')||cargo(s)==='bandage');
    if(fetch&&(s.room==='bathroom'||s.room==='nw_room'&&itemNames[fetch[1]]==='bandage')){
      const noun=itemNames[fetch[1]];
      if(noun==='bandage'?clothHere:inBasin(s,noun)||s.has(noun))
        return {type:'simple',verb:'ranch_request',action:'order',noun};
    }
    const gesture=parseGesture(t);
    if(gesture&&(gesture.noun!=='bandage'||clothHere))
      return {type:'simple',verb:gesture.action==='order'?'ranch_request':'ranch_gesture',...gesture};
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
    const byDog=s.room==='desert_blockhouse'&&['ruby','bandage'].includes(noun);
    if(noun!==body&&s.chapter!=='ranch'&&!towerGift(s,noun)&&!wallGift(s,noun)&&!roadGift(s,noun)&&!byDog&&!(cargo(s)===body&&['ruby','credit_card'].includes(noun)))return null;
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
  if(take&&itemNames[take[1]]==='bandage'&&fromTowerLid(s,'bandage')&&!t.includes(' from ')&&!t.startsWith('从走鹃'))
    return {type:'simple',verb:'ranch_pickup_gift',noun:'bandage'};
  if(take&&(s.chapter==='ranch'||roadGift(s,itemNames[take[1]])||wallGift(s,itemNames[take[1]]))&&follower(s)&&!t.includes(' from ')&&!t.startsWith('从走鹃')){
    const id=itemNames[take[1]];
    if(s.room==='kitchen'&&id==='bandage'&&s.inRoom(id))return {type:'simple',verb:'take',noun:id};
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
    if(cmd.action==='show'&&!s.has(cmd.noun)){
      const [name,cn]=names[cmd.noun];
      return bil("You're not holding a "+name+'.','你手里没有'+cn+'。');
    }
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
  if(cmd.verb==='ranch_offer_caged_live'||slipInHandBook(s,cmd.noun))return null;
  if(cmd.noun!==body&&!s.has(cmd.noun)&&(s.inRoom(cmd.noun)||cargo(s)===cmd.noun||inBasin(s,cmd.noun))){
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
  if(cmd.verb==='tower_gather'){
    // Items just deposited come before the fixed box. Its lid follows it.
    const loose=surfaceFloor(s,s.roomItems());
    const onBox=lidRuby(s,'ruby');
    for(const id of [...loose,'box',...(onBox?['ruby']:[])]){
      if(id==='box'){
        e.print(bil('The box: The box is much too big.','木箱太大，拿不起来。'));
        continue;
      }
      const [name,cn]=names[id],prefix='The '+name+': ';
      if(s.carryCount()>=8)e.print(bil(prefix+"You're holding too much already.",cn+'拿不下了。'));
      else if(pickupTooHeavy(s,id))e.print(bil(prefix+'Your load is too heavy.','负重太大，拿不动'+cn+'。'));
      else{
        s.take(id);
        e.print(bil(prefix+'Taken.','你拿起了'+cn+'。'));
        if(id==='ruby')awardTowerRuby(s,e);
      }
    }
    return true;
  }
  if(cmd.verb==='ranch_gesture'){
    if(cmd.action==='point'&&s.inPocket(cmd.noun)){
      e.print(bil("You'll have to take it out of your pocket first.",'得先把它从口袋里拿出来。'));return true;
    }
    if(cmd.action==='show'&&s.inPocket(cmd.noun)){
      const [name,cn]=names[cmd.noun];
      s.take(cmd.noun);
      e.print(bil('[taking the '+name+' out of your pocket first]','[先从口袋里取出'+cn+']'));
    }
    if(cmd.action==='point')return requestFromBird(s,e,{verb:'ranch_request',noun:cmd.noun});
    const reply=text=>e.print(towerHandoffReply(s,text));
    if(cmd.action==='show'){
      if(cmd.noun==='ruby')reply(bil('The roadrunner nods slyly when you show it the ruby.','你亮出红宝石，走鹃狡黠地点点头。'));
      else if(s.room==='base_of_tower'&&(s.cnt('tower_bird_steps')+s.cnt('runner_call_count'))%2)
        reply(bil('The roadrunner glances at the bandage, but shows little interest.','走鹃瞥了绷带一眼，似乎没什么兴趣。'));
      else reply(bil('The roadrunner cocks its head when you show it the bandage.','你亮出绷带，走鹃歪了歪脑袋。'));
    }
    if(cmd.action==='pet')reply(bil('The roadrunner rubs its head against your leg.','走鹃用脑袋蹭了蹭你的腿。'));
    if(cmd.action==='listen')reply(bil('At the moment, the roadrunner is silent.','这会儿，走鹃一声不吭。'));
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
    else if(s.room==='base_of_tower'&&pickupTooHeavy(s,cmd.noun))
      e.print(bil('Your load is too heavy.','负重太大，拿不动了。'));
    else{
      s.take(cmd.noun);
      const prefix=(s.room==='base_of_tower'||s.room==='nw_room'||wallBirdArea(s))&&cmd.noun==='bandage'?'You pick up the ':'You take the ';
      e.print(bil(prefix+name+'.','你拾起了'+cn+'。'));
    }
    return true;
  }
  if(cmd.verb==='ranch_reclaim'){
    const [name,cn]=names[cmd.noun];
    if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else if(isBirdPage(cmd.noun)&&pickupTooHeavy(s,cmd.noun))e.print(bil('Your load is too heavy.','负重太大，拿不动了。'));
    else{s.take(cmd.noun);e.print(towerHandoffReply(s,bil('You take the '+name+' from the roadrunner.','你从走鹃喙中取回'+cn+'。')));}
    return true;
  }
  if(cmd.verb!=='ranch_offer')return false;
  const id=cmd.noun,[name,cn]=names[id];
  if(id===body&&s.itemAt(body)==='cage'){e.print(inCage);return true;}
  if((s.room==='desert_blockhouse'||towerGift(s,id)||wallGift(s,id))&&id==='bandage'&&s.wearing(id)){
    s.take(id);e.print(bil('[taking off the bandage first]','[先解下绷带]'));
  }
  if(slipInHandBook(s,id)){
    if(!s.hasFlag('paperback_open')||s.carryCount()>=8){
      e.print(bil("You'd have to take the slip of cardboard off of the book first.",'你得先从书中抽出硬纸片。'));
      return true;
    }
    s.take(id);e.print(bil('[taking the slip of cardboard out of the book first]','[先从书里抽出硬纸片]'));
  }
  if(s.inPocket(id)){
    if(isBirdPage(id)&&(s.carryCount()>=8||pickupTooHeavy(s,id))){
      e.print(bil("You'd have to take the "+name+" out of your pocket first.",'你得先从口袋里拿出'+cn+'。'));
      return true;
    }
    if(id==='key_padlock'&&(s.carryCount()>=8||pickupTooHeavy(s,id))){
      e.print(bil("You'd have to take the steel key out of your pocket first.",'你得先从口袋里拿出钢钥匙。'));
      return true;
    }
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
  e.print(towerHandoffReply(s,bil('The roadrunner '+change+' the '+name+' away from you with its beak.',
    '走鹃'+(previous?'松开'+names[previous][1]+'，':'')+'用喙从你手里叼走了'+cn+'。')));
  return true;
}
