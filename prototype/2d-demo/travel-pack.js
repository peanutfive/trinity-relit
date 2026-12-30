import {onKeyRoute,steelKey} from './shed-key.js';
import {pocketTrail,trailPacking,trailBlocked} from './arbor-pocket.js';
import {pickupTooHeavy} from './item-mass.js';

// These are ordinary one-turn actions. Opening and canceling the panel
// neither changes the selected object nor performs a second pickup.
export function packingMoves(s,room){
  if(!s.dead&&pocketTrail(s))return trailPacking(s);
  if(s.dead||!onKeyRoute(s))return [];
  const moves=[];
  const hasEvent=id=>room?.events?.some(event=>event.id===id);
  if(s.carrying('binoculars')&&hasEvent('ranch_wear_binoculars'))
    moves.push({id:'strap',label:'挂上望远镜',command:'wear binoculars'});
  if(s.carrying('shroud')&&hasEvent('wear_shroud'))
    moves.push({id:'cloak',label:'披上裹尸布',command:'wear shroud'});
  if(s.carrying('slip')){
    if(s.carrying('paperback')&&s.hasFlag('paperback_open'))
      moves.push({id:'insert',label:'把书签夹回书里',command:'put slip in book'});
    moves.push({id:'slip',label:'书签放进口袋',command:'put slip in pocket'});
  }
  if(s.carrying('paperback'))moves.push({id:'book',label:'书放进口袋',command:'put book in pocket'});
  if(s.carrying(steelKey))moves.push({id:'key',label:'钢钥匙放进口袋',command:'put steel key in pocket'});
  return moves;
}

export function handStatus(s){
  if(!pocketTrail(s)&&!onKeyRoute(s))return '';
  const n=s.carryCount();
  return '手持 '+n+' 件'+(n>=8?' · 已满':'');
}

// Packing a slip in its book reduces the number of objects, not their
// weight. A worn pair of binoculars or a pocketed book can do both.
export function blockedPickup(s,input){
  if(!s.dead&&pocketTrail(s))return trailBlocked(s,input);
  if(s.dead||!onKeyRoute(s))return false;
  const target={
    'take steel key':steelKey,'take all':steelKey,'take steel key from pocket':steelKey,
    'take bookmark from roadrunner':'slip','take book from roadrunner':'paperback',
    'take steel key from roadrunner':steelKey,'take slip from book':'slip',
    'take slip':'slip','take bookmark':'slip','take book':'paperback',
  }[input];
  if(!target||s.carrying(target))return false;
  const place=s.itemAt(target);
  if(input==='take all'&&place!==s.room)return false;
  if(![s.room,'pocket','roadrunner_beak'].includes(place)&&
     !(target==='slip'&&place==='paperback'&&s.carrying('paperback')&&s.hasFlag('paperback_open')))return false;
  return s.carryCount()>=8||pickupTooHeavy(s,target);
}
