import {carriedItemMass} from './item-mass.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const cabin='parked_jeep_interior',road='tower_outer_road';
const opened='parked_wallet_open',handled='parked_wallet_handled',door='tower_outer_jeep_door_open';
const flag=(s,key)=>s?.hasFlag?.(key)??s?.flags?.has?.(key)??s?.flags?.includes?.(key)??false;
export const outerJeepDoorOpen=s=>flag(s,door);
export const parkedWalletOpen=s=>flag(s,opened);
export const walletFloorIntro=bil("Whoever was driving this jeep left it in an awful hurry. There's a wallet on the floor at your feet.",'开车的人走得十分匆忙。你脚边的地板上落着一个钱包。');
const doorClosed=bil('The door is closed.','车门关着。');
const picture=bil('The black-and-white snapshot shows a boy staring at the camera.','黑白照片中，一个男孩盯着镜头。');
const boyInPicture=bil("The boy in the snapshot seems familiar. Maybe it's the wand he's holding.",'照片里的男孩有些眼熟。也许是因为他手里拿着的那根泡泡棒。');
const walletDesc=s=>parkedWalletOpen(s)?bil('It looks as if the wallet is open.','钱包敞开着。'):bil('It looks as if the wallet is closed.','钱包合着。');
export const PARKED_JEEP_ITEMS={
  wallet:{cn:'钱包',aliases:['wallet','billfold','leather wallet','钱包','皮夹'],start:cabin,desc:walletDesc},
  snapshot:{cn:'黑白照片',aliases:['snapshot','photo','photograph','picture','照片','相片','黑白照片'],start:'wallet',desc:picture},
};
const doorNouns=['door','jeep door','车门','吉普车门','门'];
export function parkedDoorEvents(prefix){
  return [
    {id:prefix+'_door',match:{verb:['examine'],noun:doorNouns},text:s=>outerJeepDoorOpen(s)
      ?bil('It looks as if the door is open.','车门开着。'):bil('It looks as if the door is closed.','车门关着。')},
    ...['open','close'].map(verb=>({id:prefix+'_'+verb,match:{verb:[verb],noun:doorNouns},text:'',
      act(s,e){
        if(verb==='open'){
          if(outerJeepDoorOpen(s))return e.print(bil("It's already open.",'车门已经开着了。'));
          s.setFlag(door);e.print(bil('You open the door.','你打开了车门。'));
        }else{
          if(!outerJeepDoorOpen(s))return e.print(bil("It's already closed.",'车门已经关着了。'));
          s.clearFlag(door);e.print(bil('You close the door.','你关上了车门。'));
        }
      }})),
  ];
}
export const parkedJeepEntrance={to:cabin,act(s,e){
  if(!outerJeepDoorOpen(s)){
    s.setFlag(door);e.print(bil('[opening the door first]','[先打开车门。]'));
  }
  e.print(bil('You climb into the jeep.','你爬进吉普车。'));
}};
export const parkedJeepRoom={
  name:'Jeep',cn:'吉普车内',
  desc(s){
    const [floorEn,floorCn]=s.itemAt('wallet')===cabin&&!flag(s,handled)?walletFloorIntro.split('\n\n'):['',''];
    return bil('Comfort was clearly not a consideration in the design of this jeep. The seat is narrow and hard, and your shin is scrunched up against a radio bolted to the floor.'+(floorEn?' '+floorEn:''),'设计这辆吉普车的人显然没考虑过坐得舒不舒服。座位又窄又硬，你的小腿抵在一台用螺栓固定在地板上的收音机上。'+floorCn);
  },
  exits:()=>({out:{to:road,when:outerJeepDoorOpen,fail:doorClosed,text:bil('You clamber out of the jeep.','你从吉普车里爬了出来。')}}),
  events:[...parkedDoorEvents('parked_jeep'),
    {id:'parked_jeep_seat',match:{verb:['examine'],noun:['seat','座椅','座位']},text:'',act(s,e){e.describeRoom();}},
    {id:'parked_jeep_radio',match:{verb:['examine'],noun:['radio','收音机','车载收音机']},
      text:bil("The radio is firmly bolted to the floor of the jeep. This is probably just as well, because it's big and awkward, probably too heavy to carry. Among its many controls are an oversized dial and a toggle switch.",'收音机用螺栓牢牢固定在车厢地板上。这样也好，它又大又笨重，恐怕很难搬动。面板上有个硕大的旋钮和一个拨动开关。')},
  ],
};

const objName=new Map(Object.entries(PARKED_JEEP_ITEMS).flatMap(([id,obj])=>obj.aliases.map(n=>[n,id])));
const cnVerbs={查看:'examine',观察:'examine',检查:'examine',翻看:'inside',打开:'open',合上:'close',关闭:'close',取出:'take',拿起:'take',拾起:'take',拿:'take',放下:'drop'};
const itemCmd=(verb,label)=>{
  const noun=objName.get(label);
  return noun?{type:'simple',verb:'parked_item',op:verb,noun,label} :null;
};
const vehicleCmd=verb=>({type:'simple',verb:'parked_vehicle',op:verb});
export function parseParkedJeep(s,raw){
  const t=raw.trim().toLowerCase().replace(/\bthe /g,'');
  if(s.room===road||s.room===cabin){
    if(/^(?:enter jeep|get (?:in|into) jeep|climb (?:in|into) jeep|上车|进入吉普车|爬进吉普车)$/.test(t))
      return s.room===road?{type:'direction',dir:'in'}:vehicleCmd('already');
    if(/^(?:leave jeep|exit(?: jeep)?|get out(?: of jeep)?|下车|离开吉普车)$/.test(t))
      return s.room===cabin?(outerJeepDoorOpen(s)?{type:'direction',dir:'out'}:vehicleCmd('closed')):vehicleCmd('outside');
    if(s.room===cabin&&/^(?:sit (?:in|on) seat|坐下|坐在座椅上)$/.test(t))return vehicleCmd('seat');
  }
  const detail=/^(?:examine|x|look at) (boy|wand)( in (?:snapshot|photo|photograph|picture))?$/.exec(t)
    ||/^(?:查看|观察|细看)(?:(照片|相片)(?:中|里)的?)?(男孩|魔杖|泡泡棒)$/.exec(t);
  if(detail){
    const explicit=Boolean(detail[0].match(/ in |照片|相片/));
    if(s.room!==cabin&&!explicit)return null;
    const label=/wand|魔杖|泡泡棒/.test(t)?'wand':'boy';
    return {type:'simple',verb:'parked_item',op:'detail',noun:'snapshot',label};
  }
  if(s.room!==road&&s.room!==cabin&&!nearby(s,'wallet')&&!nearby(s,'snapshot'))return null;
  if(/^(?:put|place) (?:snapshot|photo|photograph|picture) (?:in|into) (?:wallet|billfold)$|^(?:把|将)?(?:照片|相片|黑白照片)放(?:回|入|进)(?:钱包|皮夹)$/.test(t))
    return itemCmd('insert','snapshot');
  let m=/^(?:put|place) (.+?) (?:in|into) (?:your )?pocket$/.exec(t)||/^(?:把|将)?(.+?)放(?:入|进)口袋$/.exec(t);
  if(m)return itemCmd('pocket',m[1]);
  m=/^(?:take|get) (.+?) (?:from|out of) (?:your )?pocket$/.exec(t)||/^从口袋(?:中|里)?取出(.+)$/.exec(t);
  if(m)return itemCmd('take',m[1]);
  m=/^(?:take|get) (.+?) (?:from|out of) (?:wallet|billfold)$/.exec(t);
  if(m)return itemCmd('take',m[1]);
  m=/^(?:look (?:in|inside)|search) (.+)$/.exec(t);
  if(m&&objName.get(m[1])==='wallet')return itemCmd('inside',m[1]);
  m=/^(x|examine|look at|read|take|get|drop|open|close) (.+)$/.exec(t);
  if(m)return itemCmd(({x:'examine','look at':'examine',get:'take'})[m[1]]||m[1],m[2]);
  m=/^(查看|观察|检查|翻看|打开|合上|关闭|拿起|拾起|取出|放下|拿)(.+)$/.exec(t);
  return m?itemCmd(cnVerbs[m[1]],m[2]):null;
}
function nearby(s,id){return s.has(id)||s.inRoom(id);}
function visible(s,id){
  return nearby(s,id)||(id==='snapshot'&&s.itemAt(id)==='wallet'&&nearby(s,'wallet')&&!s.inPocket('wallet')&&parkedWalletOpen(s));
}
function missing(id,label){
  const noun=/^[a-z ]+$/.test(label)?label:id;
  const cn=({boy:'男孩',wand:'泡泡棒'})[label]||PARKED_JEEP_ITEMS[id].cn;
  return bil("You can't see any "+noun+' here.','这里看不到'+cn+'。');
}
const notHolding=id=>bil("You're not holding a "+id+'.','你没拿着'+PARKED_JEEP_ITEMS[id].cn+'。');
export function freeParkedJeep(s,cmd){
  if(s.room===cabin&&cmd?.type==='direction'){
    if(cmd.dir==='out'&&!outerJeepDoorOpen(s))return doorClosed;
    if(cmd.dir==='in')return bil("You're already in the jeep as far as you can go.",'你已经在车里了，没法再往里走。');
  }
  if(cmd?.verb!=='parked_item')return null;
  const {noun:id,op,label}=cmd;
  if(['drop','pocket','insert'].includes(op)&&!s.has(id))return notHolding(id);
  if(op==='insert'&&!nearby(s,'wallet'))return missing('wallet','wallet');
  return visible(s,id)?null:missing(id,label);
}

// Worn objects each count as one. Pocket contents are excluded; closed containers still carry their contents.
function pickupRefusal(s,id){
  const nested=Object.entries(s.itemLoc);
  function weight(obj,seen=new Set()){
    if(seen.has(obj))return 0;
    seen.add(obj);
    return carriedItemMass(obj)+nested.filter(([,parent])=>parent===obj).reduce((n,[child])=>n+weight(child,seen),0);
  }
  const load=nested.reduce((total,[obj,location])=>total+(location==='inventory'?weight(obj):location==='worn'?1:0),0);
  if(!s.carrying(s.itemAt(id))&&load+weight(id)>25)return bil('Your load is too heavy.','你身上的东西太重了。');
  return s.carryCount()>=8?bil("You're holding too much already.",'你手里已经拿不下更多东西了。'):null;
}
const pocketFirst=bil("You'll have to take it out of your pocket first.",'你得先把它从口袋里拿出来。');
export function handleParkedWallet(s,e,cmd){
  if(cmd?.verb==='parked_vehicle'){
    const lines={closed:doorClosed,already:bil("You're already in the jeep.",'你已经在吉普车里了。'),
      outside:bil("You're not in the jeep.",'你没有坐在吉普车里。'),seat:bil("You're already in the seat.",'你已经坐在座位上了。')};
    e.print(lines[cmd.op]);return true;
  }
  if(cmd?.verb!=='parked_item')return false;
  const {op,noun:id}=cmd,cn=PARKED_JEEP_ITEMS[id].cn;
  const say=(en,zh)=>e.print(bil(en,zh));
  const photoInside=s.itemAt('snapshot')==='wallet';
  if(s.inPocket(id)&&!['take','pocket'].includes(op)){e.print(pocketFirst);return true;}
  if(op==='take'){
    if(s.carrying(id))say("You're already holding the "+id+'.','你手里已经拿着'+cn+'了。');
    else{
      const fromPocket=s.inPocket(id);
      const denied=fromPocket?null:pickupRefusal(s,id);
      if(denied){e.print(denied);return true;}
      s.take(id);
      if(id==='wallet')s.setFlag(handled);
      if(fromPocket)say('You take the '+id+' out of your pocket.','你从口袋里取出了'+cn+'。');
      else if(id==='snapshot'&&photoInside)say('You take the snapshot out of the wallet.','你从钱包里抽出了照片。');
      else say('You take the '+id+'.','你拿起了'+cn+'。');
    }
  }else if(op==='drop'){
    s.drop(id);
    say(id==='wallet'?'You drop the wallet.':'You put down the snapshot.','你放下了'+cn+'。');
  }else if(op==='pocket'){
    if(s.inPocket(id))say('The '+id+' is already in your pocket.',cn+'已经在你的口袋里了。');
    else{
      if(id==='wallet'&&parkedWalletOpen(s)){s.clearFlag(opened);say('[closing the wallet first]','[先合上钱包。]');}
      s.toPocket(id);say('You put the '+id+' in your pocket.','你把'+cn+'放进了口袋。');
    }
  }else if(op==='insert'){
    if(s.inPocket('wallet'))e.print(pocketFirst);
    else if(!parkedWalletOpen(s))say("The wallet isn't open.",'钱包还没打开。');
    else{s.moveItem(id,'wallet');say('You put the snapshot in the wallet.','你把照片放进了钱包。');}
  }else if(op==='detail')e.print(boyInPicture);
  else if(op==='examine'||(id==='snapshot'&&op==='read'))e.print(id==='wallet'?walletDesc(s):picture);
  else if(id==='wallet'&&op==='read')say('How can you read a wallet?','钱包怎么读？');
  else if(id==='wallet'&&op==='inside'){
    if(!parkedWalletOpen(s))say('The wallet is closed.','钱包合着。');
    else if(photoInside)say('You see a snapshot in the wallet.','钱包里有一张照片。');
    else say('You see nothing unusual in the wallet.','钱包里没什么特别的东西。');
  }else if(id==='wallet'&&op==='open'){
    if(parkedWalletOpen(s))say("It's already open.",'钱包已经打开了。');
    else{s.setFlag(opened);say('You open the wallet.'+(photoInside?' You see a snapshot inside.':''),'你打开钱包。'+(photoInside?'里面有一张照片。':''));}
  }else if(id==='wallet'&&op==='close'){
    if(!parkedWalletOpen(s))say("It's already closed.",'钱包已经合上了。');
    else{s.clearFlag(opened);say('You close the wallet.','你合上了钱包。');}
  }else return false;
  return true;
}
