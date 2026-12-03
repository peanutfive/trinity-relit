// Only the route through the door on the Wabe mesa starts on this landing.
// Earlier Pacific saves keep the exits and events of their original room.
const landing='bottom_scaffold';
const stairs=['stairs','stair','stairway','楼梯','阶梯'];
const doors=['door','doors','sliding door','sliding doors','门','滑门','推拉门'];
const modern=s=>s.hasFlag?.('mesa_scaffold_crossed') ?? s.flags?.has?.('mesa_scaffold_crossed') ?? s.flags?.includes?.('mesa_scaffold_crossed') ?? false;
const ascend={to:'scaffold',text:'You ascend the stairway.\n\n你沿楼梯走了上去。'};
const closed='The sliding doors are closed.\n\n推拉门关着。';

export const atClosedScaffoldLanding=s=>s.room===landing && modern(s);

export function freePacificShoreDirection(s,cmd){
  if(!atClosedScaffoldLanding(s) || !cmd?.dir)return null;
  switch(cmd.dir){
    case 'n':case 'u':return null;
    case 's':case 'out':return closed;
    case 'in':return "You're already inside.\n\n你已经在里面了。";
    default:return "There's no exit that way.\n\n那个方向没有出口。";
  }
}

export function withPacificShoreRoom(original){
  const observe=(id,verb,noun,text)=>({id,when:modern,match:{verb:[verb],noun},text});
  return {...original,
    desc(s){
      if(!modern(s))return original.desc(s);
      return 'A maze of plumbing rises before you like the back of a giant refrigerator. Stairs lead up to a scaffold overlooking the equipment. Turning south, you see a closed set of sliding doors, with a small box and a loudspeaker mounted on the wall beside them.\n\n错综复杂的管道在你面前高高竖起，仿佛一台巨型冰箱的背面。楼梯通往上方的脚手架，可以从那里俯瞰这里。转身朝南，你看见一组关闭的推拉门，旁边的墙上装着一个小盒子和一只扬声器。';
    },
    exits(s){return modern(s)?{n:ascend,u:ascend}:original.exits(s);},
    events:[
      observe('scaffold_bottom_stairs','examine',stairs,'The stairway leads up to the scaffold.\n\n楼梯向上通往脚手架。'),
      {id:'scaffold_bottom_climb_stairs',when:modern,match:{verb:['climb'],noun:stairs},act:async(s,e)=>e._handleDirection('u'),text:''},
      observe('scaffold_bottom_doors','examine',doors,'The closed sliding doors are tall and massive.\n\n关着的推拉门高大厚重。'),
      observe('scaffold_bottom_open_doors','open',doors,'The sliding doors are much too big.\n\n这组推拉门太大了。'),
      observe('scaffold_bottom_close_doors','close',doors,"It's already closed.\n\n门已经关着了。"),
      observe('scaffold_bottom_enter_doors','enter',doors,"That's impossible.\n\n办不到。"),
      ...(original.events ?? []).map(event=>({...event,when:s=>!modern(s) && (!event.when || event.when(s))})),
    ],
  };
}
