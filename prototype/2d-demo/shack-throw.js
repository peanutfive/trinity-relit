import {shackDoorOpen} from './shack-door.js';
import {BOOKMARK_ID,PAPERBACK_ID,unavailablePaperback} from './exploration-items.js';

const names=new Map([
  ['book',PAPERBACK_ID],['paperback',PAPERBACK_ID],['paperback book',PAPERBACK_ID],
  ['书',PAPERBACK_ID],['平装书',PAPERBACK_ID],
  ['bookmark',BOOKMARK_ID],['slip',BOOKMARK_ID],['slip of cardboard',BOOKMARK_ID],
  ['书签',BOOKMARK_ID],['夹页',BOOKMARK_ID],['硬纸片',BOOKMARK_ID],
]);

// A card still tucked in a book in hand can be tossed separately. It
// never goes through a scored pickup on its way out of the cover.
function notHeld(s,id){
  if(s.carrying(id)||s.inPocket(id)||
      (id===BOOKMARK_ID&&s.itemAt(id)===PAPERBACK_ID&&s.carrying(PAPERBACK_ID)))return null;
  if(unavailablePaperback(s,{itemId:id,verb:'examine'}))
    return "You're not holding that.\n\n你手里没有那个东西。";
  return id===PAPERBACK_ID?"You're not holding a book.\n\n你手里没有书。":
    "You're not holding a slip of cardboard.\n\n你手里没有硬纸片。";
}

export function parseDoorThrow(s,text){
  if(s?.room!=='shack')return null;
  const words=text.replace(/\bthe /g,'');
  const match=/^throw (.+) (?:through|at) (?:white )?door$/.exec(words)
    ||/^put (.+) in (?:white )?door$/.exec(words)
    ||/^(?:把|将)?(平装书|书签|书|夹页|硬纸片)(?:扔|投|掷|丢)(?:过|向|进)(?:白门|门)$/.exec(words)
    ||/^(?:向|往)(?:白门|门)(?:扔|投|掷)(平装书|书签|书|夹页|硬纸片)$/.exec(words);
  const itemId=match&&names.get(match[1]);
  if(!itemId)return null;
  const reply=notHeld(s,itemId);
  return reply?{type:'simple',verb:'tower_missing',reply}:{type:'simple',verb:'door_throw',itemId};
}

export function handleDoorThrow(s,e,cmd){
  const id=cmd.itemId;
  if(s.room!=='shack'||cmd.verb!=='door_throw'||(id!==PAPERBACK_ID&&id!==BOOKMARK_ID))return false;
  const refusal=notHeld(s,id);
  if(refusal)e.print(refusal);
  else if(s.inPocket(id))e.print("You'll have to take it out of your pocket first.\n\n得先把它从口袋里拿出来。");
  else{
    const open=shackDoorOpen(s),book=id===PAPERBACK_ID;
    s.placeItem(id,open?'beyond_shack_door':s.room);
    if(book)s.setFlag('paperback_moved');
    const en=book?'The book':'The slip of cardboard',cn=book?'书':'硬纸片';
    e.print(open?en+' disappears through the open door.\n\n'+cn+'穿过敞开的门，消失了。':
      en+' strikes the closed door and lands at your feet.\n\n'+cn+'撞上关着的门，落在你脚边。');
  }
  return true;
}
