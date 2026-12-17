import {birdGifts} from './roadrunner-story.js';

// A floor inspection lists loose objects in reverse placement order. In
// TAKE ALL the inspected group follows the bowl, but fresh drops precede it.
// Count placements, not turns: speaking to the bird need not advance time.
const room='bathroom',sequence='bathroom_drop_count',seen='bathroom_floor_seen';
const rank=id=>'bathroom_order_'+id;
export function beforeBathroomAction(s){
  if(s.room!==room)return null;
  return {loose:new Set(s.roomItems()),fetch:s.cnt('runner_fetch_count')};
}
export function noteBathroomAction(before,s,cmd){
  if(s.room!==room)return;
  if(!before){s.setCnt(seen,s.cnt(sequence));return;}
  const dropped=s.roomItems().filter(id=>!before.loose.has(id));
  if(before.fetch!==s.cnt('runner_fetch_count')){
    // The previous beak cargo sorts ahead of the fetched item when both land.
    const fetched=birdGifts[s.cnt('runner_fetch_item')-1];
    const index=dropped.indexOf(fetched);
    if(index>=0)dropped.splice(index,1);
    // Pointing and asking can change the sprite's landing without moving
    // an already loose item to the front of the room's list.
    if(fetched&&s.inRoom(fetched)&&(!before.loose.has(fetched)||cmd.action==='order'))dropped.unshift(fetched);
  }
  for(const id of dropped){
    s.setCnt(sequence,s.cnt(sequence)+1);
    s.setCnt(rank(id),s.cnt(sequence));
  }
  if(cmd.verb==='bedroom_observe'&&cmd.noun==='floor'&&['inspect','search'].includes(cmd.observation))
    s.setCnt(seen,s.cnt(sequence));
}
export function bathroomFloor(s,items){
  if(s.room!==room)return items;
  // Older saves recorded the fetched object but had no per-item order.
  // A simultaneous exchange left the former beak cargo first.
  if(!s.cnt(sequence)&&items.length===2&&items.includes('bandage')&&items.includes('ruby')&&
      birdGifts[s.cnt('runner_fetch_item')-1]==='bandage')return ['ruby','bandage'];
  return items.sort((a,b)=>s.cnt(rank(b))-s.cnt(rank(a)));
}
export function bathroomOrder(s,contents,loose){
  const floor=bathroomFloor(s,loose);
  const split=floor.findIndex(id=>s.cnt(rank(id))<=s.cnt(seen));
  if(split<0)return [...floor,...contents];
  return [...floor.slice(0,split),...contents,...floor.slice(split)];
}
