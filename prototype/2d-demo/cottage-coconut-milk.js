import {coconutView} from './coconut-story.js';

const offeredFlag='cottage_milk_offered';
const words=(en,cn)=>en+'\n\n'+cn;
const pots=['pot','cauldron','iron pot','iron cauldron'];

export function cottageMilkView(state){
  const shell=coconutView(state);
  const offered=state?.hasFlag?.(offeredFlag)??state?.flags?.has?.(offeredFlag)??state?.flags?.includes?.(offeredFlag)??false;
  return {offered,canPour:state?.room==='cottage'&&shell.retrieved&&shell.milk&&state.itemLoc?.coconut==='inventory'};
}

export function parseCottageMilk(s,text){
  if(s?.room!=='cottage'||!coconutView(s).retrieved)return null;
  const en=text.match(/^(pour|empty|put|hold) (?:the )?(milk|coconut milk|(?:cracked )?coconut) (in|into|over) (?:the )?(.+)$/);
  if(en && pots.includes(en[4])){
    if((en[1]==='hold')!==(en[3]==='over'))return null;
    return {type:'compound',verb:en[1]==='empty'?'pour':en[1],noun:en[2].includes('milk')?'milk':'coconut',prep:en[3],noun2:'cauldron'};
  }
  const cn=text.match(/^(?:把|将)?(椰奶|椰汁|(?:裂开的)?椰子)(倒入|倒进|放入|放进|投入)(?:沸锅|大锅|铁锅|锅)(?:里|中)?$/);
  if(cn)return {type:'compound',verb:cn[2].startsWith('倒')?'pour':'put',noun:cn[1].endsWith('子')?'coconut':'milk',prep:'in',noun2:'cauldron'};
  return null;
}

function matches(s,cmd){
  return s.room==='cottage'&&coconutView(s).retrieved && cmd?.type==='compound'
    && ['milk','coconut'].includes(cmd.noun) && pots.includes(cmd.noun2)
    && ((['pour','put'].includes(cmd.verb)&&['in','into'].includes(cmd.prep)) || (cmd.verb==='hold'&&cmd.prep==='over'));
}

export function freeCottageMilk(s,cmd){
  if(!matches(s,cmd))return null;
  const shell=coconutView(s);
  if(cmd.noun==='milk'&&!shell.milk || !shell.local)return words("You're not holding that.",'你手里没拿着它。');
  if(s.itemLoc.coconut==='inventory')return null;
  if(cmd.noun==='milk')return words("You're not holding any milk.",'你手上没有椰奶。');
  return shell.cracked?words("You're not holding a cracked coconut.",'你没拿着裂开的椰子。'):words("You're not holding a coconut.",'你没拿着椰子。');
}

export function handleCottageMilk(s,e,cmd){
  if(!matches(s,cmd))return false;
  const shell=coconutView(s);
  const refusal=freeCottageMilk(s,cmd);
  if(refusal){e.print(refusal);return true;}
  const wholeShell=cmd.verb==='put' && cmd.noun==='coconut';
  if(wholeShell){
    const label=shell.cracked?'cracked coconut':'coconut';
    e.print(words('The '+label+' disappears into the cauldron in a greasy puff of steam.',
      '一股油腻的蒸汽腾起，'+(shell.cracked?'裂开的椰子':'椰子')+'消失在锅里。'));
    s.destroy('coconut');
  }else if(shell.milk){
    e.print(words('You hold the cracked coconut over the cauldron.\n\nThe last few drops of milk dribble into the boiling liquid.',
      '你把裂开的椰子举到锅上方。\n\n最后几滴椰奶滴进了翻滚的液体里。'));
  }else{
    if(cmd.verb==='hold')e.print(words("There's no point in doing that.",'这样做没有意义。'));
    else if(shell.cracked)e.print(words("There's nothing in the cracked coconut.",'裂开的椰壳里什么也没有了。'));
    else e.print(words("You can't possibly empty the coconut.",'你没法把完整椰子里的东西倒出来。'));
    return true;
  }
  if(shell.milk){
    s.setCnt('coconut_milk_remaining',0);
    if(!s.hasFlag(offeredFlag)){
      s.setFlag(offeredFlag);s.addScore(1);
      e.print(words('[Your score just went up by 1 point. The total is now '+s.score+' out of 100.]',
        '[你得了 1 分，现在是 '+s.score+' / 100 分。]'));
    }
  }
  return true;
}
