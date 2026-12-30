// The boy's passing bubbles are independent of the shadow clock and do
// not grant the soap film from the dish. Reuse the small local generator
// used for the skink. A restore resumes the same breeze, even with a locked dial.
const count='north_bog_breeze';
const next=seed=>(25173*seed+13849)%65536;
const overhead=seed=>seed<16384;
const en='A soap bubble appears high overhead. It hovers for a moment before it bursts with a flabby pop.';
const cn='高空飘来一只肥皂泡。它悬了片刻，噗的一声，软绵绵地破了。';
export const isBubblePage=text=>text===cn||text===en;

export const passingBubbles=s=>s.room==='north_bog'||s.room==='chasms_brink';

export function breezeWait(s){
  if(!passingBubbles(s))return Infinity;
  let seed=s.counters[count]??s.turns-1;
  for(let i=1;i<=4;i++){
    seed=next(seed);
    if(overhead(seed))return i;
  }
  return Infinity;
}

export function reportBreeze(s,e,moves,arrived){
  if(!passingBubbles(s)||s.dead)return;
  let seed=s.counters[count]??(arrived?s.turns:s.turns-moves);
  for(let i=0;i<moves;i++)seed=next(seed);
  s.setCnt(count,seed);
  if(overhead(seed))e.print(en+'\n\n'+cn);
}

export function blockedBog(s,dir){
  if(s.room!=='north_bog')return;
  if(dir===(s.flipped?'nw':'ne'))return 'Black trees block your path.\n\n黑黢黢的树木挡住了去路。';
  if((s.flipped?['e','ne']:['w','nw']).includes(dir))
    return 'The cliff blocks your path.\n\n峭壁挡住了去路。';
}
