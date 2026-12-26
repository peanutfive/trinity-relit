// A visual retry rewinds the entire trip. Never copy only the cage or the clock.
const water=new Set(['reservoir','underwater']);
const visits=new Set([...water,'north_reservoir','south_reservoir','under_windmill','edge_reservoir']);
const broken=s=>s.hasFlag?.('binoculars_broken')??s.flags.includes('binoculars_broken');

export function bankEntry(from,to){
  if(from==='under_windmill')return to==='windmill'||to==='reservoir';
  return (from==='edge_reservoir'||from==='south_reservoir') && to==='reservoir';
}

export function canRewindBank(origin,current){
  if(!origin || origin.chapter!=='ranch'||current.chapter!=='ranch'||origin.turns>=current.turns ||
    origin.counters.desert_clock_arrival_turn!==current.counters.desert_clock_arrival_turn)return false;
  if(origin.room==='under_windmill'){
    if(broken(origin))return false;
    // A safe descent ends the attempt. A failed ascent can fold the deck
    // before the traveller gets a single action at the top.
    if(current.room==='windmill')return !broken(current);
    return visits.has(current.room) && broken(current);
  }
  return (origin.room==='edge_reservoir'||origin.room==='south_reservoir') &&
    broken(origin)===broken(current) && (water.has(current.room)||['edge_reservoir','south_reservoir'].includes(current.room));
}

export function bankRetryLabel(origin){
  return origin.room==='under_windmill'?'回到登梯前':'回到入水前';
}

// Only report changes on this entry. Gear in pockets stays put and a cage
// carried into the water by choice can stay in hand while its occupant drowns.
export function waterLoss(before,after){
  if(after.room!=='reservoir'||before.room==='reservoir')return null;
  const sunk=Object.keys(before.itemLoc).filter(id=>before.itemLoc[id]==='inventory' && after.itemLoc[id]==='underwater');
  const drowned=before.itemLoc.lemming==='cage' && after.itemLoc.dead_lemming==='cage' && after.itemLoc.lemming==='destroyed';
  return sunk.length||drowned?{sunk,drowned}:null;
}
