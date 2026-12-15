// Both views show one initially open leaf. Older saves have no flag for it.
export const gateFlag='se_yard_iron_gate_closed';
export const southeastGateClosed=s=>Boolean(s?.hasFlag?.(gateFlag)??s?.flags?.includes?.(gateFlag)??s?.flags?.has?.(gateFlag));
const closedText='The iron gate is closed.\n\n铁门关着。';
const sides={
  se_ranch:{dirs:['nw','in'],target:'se_yard',feet:[225,124],openTip:[171,77],closedTip:[219,81],
    barrier:[[183,65],[206,59],[227,70],[223,91],[190,108],[178,90]]},
  se_yard:{dirs:['se','out'],target:'se_ranch',feet:[349,183],openTip:[311,166],closedTip:[393,193],
    barrier:[[337,202],[400,189],[483,243],[483,291],[416,291],[351,222]]},
};

export function southeastPassage(s,cmd){
  if(cmd.type==='direction'&&sides[s.room]?.dirs.includes(cmd.dir)&&southeastGateClosed(s))return closedText;
  return null;
}

export function withSoutheastGate(id,room){
  const side=sides[id],nouns=['gate','iron gate','大门','铁门'];
  return {
    ...room,
    desc(s){
      const text=room.desc(s);
      return southeastGateClosed(s)?text.replace('an open iron gate','a closed iron gate')
        .replace('敞开的铁门','关闭的铁门'):text;
    },
    exits(s){
      const exits={...room.exits(s)};
      if(southeastGateClosed(s)){
        const blocked={to:id,when:()=>false,fail:closedText};
        if(s.hasFlag(gateFlag+'_crossed'))blocked.rememberedTo=side.target;
        for(const dir of side.dirs)exits[dir]=blocked;
      }
      return exits;
    },
    events:[
      {id:id+'_open_southeast_gate',match:{verb:['open'],noun:nouns},
        act(s,e){
          if(!southeastGateClosed(s))e.print("It's already open.\n\n门已经开着了。");
          else{s.clearFlag(gateFlag);e.print('You open the iron gate.\n\n你打开了铁门。');}
        },text:''},
      {id:id+'_close_southeast_gate',match:{verb:['close'],noun:nouns},
        act(s,e){
          if(southeastGateClosed(s))e.print("It's already closed.\n\n门已经关着了。");
          else{s.setFlag(gateFlag);e.print('You close the iron gate.\n\n你关上了铁门。');}
        },text:''},
      ...room.events,
    ],
  };
}

export function noteSoutheastCrossing(s,next){
  if(sides[s.room]?.target===next)s.setFlag(gateFlag+'_crossed');
}

export function southeastHandle(s){
  const side=sides[s.room];
  if(!side)return null;
  const closed=southeastGateClosed(s),label=closed?'推开铁门':'合上铁门';
  const [x,y]=side.feet,[tx,ty]=closed?side.closedTip:side.openTip;
  return {id:s.room+':gate-handle',kind:'ranch_outside_door',baked:true,label:'门把手',x,y,radius:14,
    physicalHint:label,pointerShape:{kind:'ellipse',x:tx,y:ty,rx:6,ry:8,priority:5},
    actions:[{label,command:closed?'open iron gate':'close iron gate'}]};
}

const blockedLayouts=new WeakMap();
export function closedSoutheastLayout(id,scene,state){
  if(!sides[id]||!southeastGateClosed(state))return null;
  if(!blockedLayouts.has(scene)){
    // Only the aperture changes. The closed scene must keep all three
    // approaches to the hills and leave the handle on reachable ground.
    const inside=id==='se_yard';
    blockedLayouts.set(scene,{...scene,
      blockedPolygons:[...(inside?[]:scene.blockedPolygons),sides[id].barrier],
      occluders:inside?scene.occluders.filter(o=>o.material!=='iron-bars'):scene.occluders,
      omitSelfExitDirs:[...(scene.omitSelfExitDirs||[]),...sides[id].dirs]});
  }
  return blockedLayouts.get(scene);
}
