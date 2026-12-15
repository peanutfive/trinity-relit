// These two failed observations leave the following ordinary action on the
// same turn. A save records a flag, not a count of failed attempts.
const pending={ne_ranch:'ne_ranch_unseen_gate',icehouse:'icehouse_unseen_ice'};
export function openTurnFlag(room){return pending[room];}
export function leavesTurnOpen(room,cmd){
  return (room==='ne_ranch'&&cmd.noun==='gate'&&cmd.verb?.startsWith('yard_'))||
    (room==='icehouse'&&cmd.verb==='hall_missing'&&cmd.noun==='ice');
}
export function completedOpenTurn(before,after){
  const key=openTurnFlag(before.room);
  return !!key&&after.turns===before.turns&&before.flags?.includes(key)&&!after.flags?.includes(key);
}
