import {birdGifts,TOWER_RUBY_BOX} from './roadrunner-story.js';
import {usesTrailGround} from './mountain-optics.js';

// A floor inspection lists loose objects in reverse placement order. In
// TAKE ALL the inspected group follows the bowl, but fresh drops precede it.
// Count placements, not turns: speaking to the bird need not advance time.
const tracked=s=>s.room==='tower_roadside_shed'||s.room==='bathroom'||s.room==='kitchen'||s.room==='base_of_tower'||usesTrailGround(s.room);
const rank=(s,id)=>s.room+'_order_'+id;
export function beforeSurfaceAction(s){
  if(!tracked(s))return null;
  return {loose:new Set(s.roomItems()),fetch:s.cnt('runner_fetch_count'),
    lid:s.room==='base_of_tower'&&s.itemAt('ruby')===TOWER_RUBY_BOX};
}
export function noteSurfaceAction(before,s,cmd){
  if(!tracked(s))return;
  const seen=s.room+'_floor_seen',sequence=s.room+'_drop_count';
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
  // Returning with the steel key leaves the old cargo ahead of the key
  // in the floor list. A later, separate release gets a newer rank.
  if(s.room==='tower_roadside_shed'&&cmd.verb==='shed_key'&&dropped.includes('key_padlock'))
    dropped.unshift(...dropped.splice(dropped.indexOf('key_padlock'),1));
  const fromLid=before.lid&&before.fetch!==s.cnt('runner_fetch_count')&&dropped.includes('ruby');
  for(const id of dropped){
    s.setCnt(sequence,s.cnt(sequence)+1);
    s.setCnt(rank(s,id),s.cnt(sequence));
    // Each parcel retains its own pickup gesture when its neighbour
    // leaves. Putting it down again gets a fresh, unrelated floor rank.
    if(fromLid)s.setCnt('tower_delivery_'+id,s.cnt(sequence));
  }
  if(cmd.verb==='bedroom_observe'&&cmd.noun==='floor'&&['inspect','search'].includes(cmd.observation))
    s.setCnt(seen,s.cnt(sequence));
}
export function fromTowerLid(s,id){
  return s.room==='base_of_tower'&&s.inRoom(id)&&s.cnt('tower_delivery_'+id)>0&&
    s.cnt('tower_delivery_'+id)===s.cnt(rank(s,id));
}
export function surfaceFloor(s,items){
  if(!tracked(s))return items;
  // Older saves recorded the fetched object but had no per-item order.
  // A simultaneous exchange left the former beak cargo first.
  if(s.room==='bathroom'&&!s.cnt('bathroom_drop_count')&&items.length===2&&items.includes('bandage')&&items.includes('ruby')&&
      birdGifts[s.cnt('runner_fetch_item')-1]==='bandage')return ['ruby','bandage'];
  return items.sort((a,b)=>s.cnt(rank(s,b))-s.cnt(rank(s,a)));
}
export function surfaceOrder(s,contents,loose){
  const floor=surfaceFloor(s,loose);
  const split=floor.findIndex(id=>s.cnt(rank(s,id))<=s.cnt(s.room+'_floor_seen'));
  if(split<0)return [...floor,...contents];
  return [...floor.slice(0,split),...contents,...floor.slice(split)];
}
