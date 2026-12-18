import {canRunRanchDirection} from '../ranch-running.js';
import {desertClockView} from '../desert-clock.js';

// One continuous transcript per call. A restored game starts a new transcript.
// Unlike canvas exits, the original prompt reuses the last motion verb, even
// for an unsuccessful direction. Only long, runnable exits need translation.
export async function replayDesert(game,commands){
  let running=false;
  const steps=[];
  for(const raw of commands){
    const input=raw.trim().toLowerCase();
    if(!input)continue;
    if(game.state.dead)break;
    const parsed=game.parser.parse(input);
    const direction=parsed?.type==='direction';
    const bare=direction&&/^[a-z]+$/.test(input);
    if(!bare)running=direction&&parsed.running===true;
    const command=bare&&running&&canRunRanchDirection(game.state,game.currentRoom(),parsed.dir)
      ? 'run '+parsed.dir : input;
    const start=game.state.turns;
    await game.processInput(command);
    const s=game.state;
    steps.push({input,command,room:s.room,moves:s.turns-start,clock:desertClockView(s)?.display,dead:s.dead});
  }
  return steps;
}
