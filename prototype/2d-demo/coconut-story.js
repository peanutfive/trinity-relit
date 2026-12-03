// The coconut keeps its original item slot when the shell cracks. Milk can
// dribble away in a different room, but only a witness hears the drops.
const amount='coconut_milk_remaining',last='coconut_milk_turn';
const words=(en,cn)=>en+'\n\n'+cn;
const flag=(s,id)=>s?.hasFlag?.(id)??s?.flags?.has?.(id)??s?.flags?.includes?.(id)??false;
const tools={spade:['spade','铲子'],axe:['axe','斧头'],lump:['lump of metal','金属块']};
const milkLine=n=>n
  ?words('Liquid dribbles out of the cracked coconut.','汁液正从椰壳的裂缝里滴出来。')
  :words('The last drops of milk dribble out of the cracked coconut.','最后几滴椰奶从裂开的椰壳里滴了出来。');

export function coconutView(s){
  const loc=s?.itemLoc?.coconut;
  const held=['inventory','pocket','worn'].includes(loc);
  const local=held||Boolean(loc&&loc===s.room);
  const cracked=flag(s,'coconut_cracked'),shattered=flag(s,'coconut_shattered');
  const remaining=cracked&&!shattered?Math.max(0,Math.min(2,s.counters?.[amount]||0)):0;
  return {retrieved:flag(s,'pacific_coconut_retrieved'),held,local,cracked,milk:local&&remaining>0,remaining,shattered};
}

export function parseCoconut(s,input){
  if(!flag(s,'pacific_coconut_retrieved'))return null;
  let match=input.match(/^(?:open|crack|break|hit|cut) (?:the )?(?:cracked )?coconut(?: with (?:the )?(spade|axe|lump(?: of metal)?))?$/);
  const cn=input.match(/^(?:用(铲子?|铁铲|斧头?|银斧|金属块))?(?:敲开|劈开|砸开|打开)(?:裂开的)?椰子$/);
  if(match||cn){
    const tool=match?.[1]?.split(' ')[0]||({铲:'spade',铲子:'spade',铁铲:'spade',斧:'axe',斧头:'axe',银斧:'axe',金属块:'lump'})[cn?.[1]];
    return {type:'simple',verb:'crack',noun:'coconut',noun2:tool};
  }
  match=input.match(/^(drink|take|examine) (?:the )?(?:coconut )?milk$/);
  if(match || /^(喝|查看|拿取)椰奶$/.test(input))return {type:'simple',verb:match?.[1]||{喝:'drink',查看:'examine',拿取:'take'}[input.slice(0,-2)],noun:'milk'};
  if(/^(?:look (?:in|inside) (?:the )?(?:cracked )?coconut|查看椰壳内部)$/.test(input))return {type:'simple',verb:'examine',noun:'coconut'};
  if(/^drink (?:from )?(?:the )?coconut$/.test(input))return {type:'simple',verb:input.includes('from')?'drink_from':'drink',noun:'coconut'};
  return null;
}

export function freeCoconutAction(s,cmd){
  if(!flag(s,'pacific_coconut_retrieved'))return null;
  const view=coconutView(s);
  if(cmd.noun==='milk'&&!view.milk)return words("You can't see any milk here.",'这里看不到椰奶。');
  if(view.shattered && !view.local && s.room!=='west_beach' && cmd.noun==='coconut'
    && ['examine','take','drink','drink_from'].includes(cmd.verb)){
    return words("You can't see any coconut here.",'这里看不到椰子。');
  }
  if(cmd.verb==='crack' && cmd.noun==='coconut'){
    if(cmd.noun2 && !s.has(cmd.noun2)){
      const name=tools[cmd.noun2];
      if(!name)return null;
      return s.inRoom(cmd.noun2)?words("You're not holding "+(cmd.noun2==='axe'?'an ':'a ')+name[0]+'.','你手上没有'+name[1]+'。')
        :words("You're not holding that.",'你手里没拿着它。');
    }
    if(!view.local && s.room!=='west_beach')return words("You can't see any coconut here.",'这里看不到椰子。');
  }
  return null;
}

export function advanceCoconut(s,e){
  const view=coconutView(s);
  if(!view.remaining)return;
  const moves=Math.max(0,s.turns-(s.counters[last]??s.turns));
  if(!moves)return;
  const left=Math.max(0,view.remaining-moves);
  s.setCnt(amount,left);s.setCnt(last,s.turns);
  if(view.local)e.print(milkLine(left));
}

export function handleCoconutAction(s,e,cmd){
  if(!flag(s,'pacific_coconut_retrieved'))return false;
  const view=coconutView(s);
  if(cmd.noun==='milk'&&view.milk){
    if(cmd.verb==='drink')e.print(words('The pale liquid is rich and slightly sweet.','乳白色的汁液味道浓郁，略带甜味。'));
    else if(cmd.verb==='take')e.print(words('The milk splashes all over the place.','椰奶溅得到处都是。'));
    else if(cmd.verb==='examine'){
      s.setCnt(amount,view.remaining-1);
      e.print(milkLine(view.remaining-1));
    }else return false;
    return true;
  }
  if(cmd.noun!=='coconut')return false;
  if(cmd.verb==='crack'&&!view.local && s.room==='west_beach'){
    e.print(words("You couldn't do that from where you're standing.",'从你站的地方够不到。'));return true;
  }
  if(!view.local)return false;
  const shell=view.cracked?'cracked coconut':'coconut';
  if(cmd.verb==='crack'){
    const tool=tools[cmd.noun2];
    if(!tool)e.print(words('Your best karate technique has no effect on the '+shell+'.','你使出浑身解数，也没能徒手劈开椰子。'));
    else if(view.cracked){
      s.destroy('coconut');s.setFlag('coconut_shattered');s.setCnt(amount,0);
      e.print(words('The cracked coconut shatters into useless fragments'+(view.milk?', with milk splattering everywhere.':'.'),
        '裂开的椰子碎成了没用的碎片'+(view.milk?'，椰奶四溅。':'。')));
    }else if(view.held)e.print(words('While holding the coconut? Unwise.','椰子还拿在手上？这样做可不明智。'));
    else{
      s.setFlag('coconut_cracked');s.setCnt(amount,2);s.setCnt(last,s.turns);s.addScore(1);
      e.print(words('You deal the coconut a mortal blow with the '+tool[0]+'. Pale milk dribbles out of a crack in the shell.\n\n[Your score just went up by 1 point. The total is now '+s.score+' out of 100.]',
        '你用'+tool[1]+'重重地敲在椰子上。乳白色的椰奶从壳上的裂缝里滴了出来。\n\n[你得了 1 分，现在是 '+s.score+' / 100 分。]'));
    }
  }else if(cmd.verb==='examine' && view.cracked){
    e.print(words('The coconut has a deep crack where you hit it.'+(view.milk?' Pale milk is dribbling out.':''),
      '椰子被你敲过的地方裂开了一道深缝。'+(view.milk?'乳白色的椰奶正往外滴。':'')));
  }else if(cmd.verb==='drink_from'||cmd.verb==='drink'){
    e.print(cmd.verb==='drink_from'?words("You can't drink from that.",'你没法从它里面喝。'):words("You can't drink that.",'这个不能喝。'));
  }else return false;
  return true;
}
