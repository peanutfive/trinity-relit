import {inaccessibleWatch,watchAtTime,freeWatchAction,handleWatchAction} from './local-watch.js';

// The island clock starts when the player steps through the mesa door.
// It uses completed game moves. The precharged EXAMINE turn is still in progress.
const arrival='pacific_watch_arrival_turn';
const estimated='pacific_watch_estimated';
const dawn=4*3600+52*60+15;
const shoreside=['wabe_mesa','chasms_brink'];
const flag=(s,id)=>s.hasFlag?.(id) ?? s.flags?.has?.(id) ?? s.flags?.includes?.(id) ?? false;
const island=s=>s.chapter==='pacific' && flag(s,'mesa_scaffold_crossed');
const scope=s=>island(s) || (s.chapter==='wabe' && shoreside.includes(s.room));
const flashing="Your wristwatch's digits are flashing randomly.\n\n你的手表数字正在无规律地闪烁。";
export function initializePacificWatch(state,{restored=false}={}){
  if(!island(state) || Number.isInteger(state.counters?.[arrival]))return;
  state.setCnt(arrival,state.turns);
  if(restored)state.setFlag(estimated);
}

export function pacificWatchView(state,completedMoves=state.turns){
  if(!scope(state))return null;
  const blocked=inaccessibleWatch(state);
  if(blocked)return blocked;
  if(!island(state))return {kind:'flashing',text:flashing};
  const start=state.counters?.[arrival];
  const age=Number.isInteger(start)?Math.max(0,completedMoves-start):0;
  const seconds=(dawn+15*age)%86400;
  return {...watchAtTime(seconds),estimated:!Number.isInteger(start) || flag(state,estimated)};
}

export function freePacificWatchAction(state,cmd){return freeWatchAction(state,cmd,pacificWatchView);}
export function handlePacificWatchAction(state,engine,cmd){return handleWatchAction(state,engine,cmd,pacificWatchView);}
