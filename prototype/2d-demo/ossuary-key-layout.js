import {rememberPossessionDrop,positionPossessionDrop} from './loose-items.js';
import {SKELETON_KEY} from './ossuary-key.js';

export function rememberSkeletonKeyDrop(before,state,scene){
  rememberPossessionDrop(before,state,scene,SKELETON_KEY,'skeleton_key');
}

export function positionDroppedSkeletonKey(state,object){
  if(object.itemId!==SKELETON_KEY || !state.inRoom(SKELETON_KEY))return object;
  return positionPossessionDrop(state,object,'skeleton_key');
}
