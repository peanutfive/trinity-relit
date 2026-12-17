const flag='shack_bulb_lit';
export const bulbOn=s=>s.hasFlag?.(flag)??s.flags?.includes?.(flag)??false;
const bil=(en,cn)=>en+'\n\n'+cn;
const view=bil("It's an ordinary 60-watt bulb, with a chain to turn it on and off.",'一只普通的六十瓦灯泡，拉一下旁边的细链就能开关。');
const touch=bil('The hanging bulb swings back and forth for a moment, then stops.','吊灯来回晃了几下，渐渐停住了。');
const fixed=bil('The hanging bulb would be of little use. You decide to leave it alone.','吊灯带在身上没什么用。你决定把它留在原处。');

export function bulbHotspots(){
  return [
    {id:'shack:bulb',kind:'shack_bulb',baked:true,label:'灯泡',inspectionHint:'看灯泡',
      x:214,y:156,radius:10,faceAt:[240,62],
      pointerShape:{kind:'ellipse',x:240,y:61,rx:10,ry:11,priority:3},
      actions:[{label:'细看灯泡',command:'examine bulb'}]},
    {id:'shack:chain',kind:'shack_chain',baked:true,label:'灯链',physicalHint:'拉动灯链',
      x:276,y:156,radius:10,faceAt:[251,87],
      pointerShape:{kind:'polygon',points:[[245,74],[257,74],[257,98],[245,98]],priority:3,touchPadding:5},
      actions:[{label:'拉动灯链',command:'pull chain'}]}
  ];
}

export function parseBulb(s,input){
  if(s.room!=='shack')return null;
  const text=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  let action;
  if(/^(?:examine (?:light bulb|bulb|chain)|查看(?:灯泡|灯链))$/.test(text))action='view';
  else if(/^(?:pull chain|拉动?灯链)$/.test(text))action='toggle';
  else if(/^(?:touch (?:light bulb|bulb)|轻碰灯泡)$/.test(text))action='touch';
  else if(/^(?:take (?:light bulb|bulb)|拿灯泡)$/.test(text))action='take';
  else if(/^(?:turn on (?:light|light bulb|bulb)|打开灯泡|开灯)$/.test(text))action='on';
  else if(/^(?:turn off (?:light|light bulb|bulb)|关掉灯泡|关灯)$/.test(text))action='off';
  return action?{type:'simple',verb:'shack_bulb',action}:null;
}

export function handleBulb(s,e,command){
  if(command.verb!=='shack_bulb'||s.room!=='shack')return false;
  const on=bulbOn(s);
  switch(command.action){
    case 'view':e.print(view);break;
    case 'touch':e.print(touch);break;
    case 'take':e.print(fixed);break;
    case 'on':case 'off':case 'toggle':
      if(command.action===(on?'on':'off')){
        e.print(on?bil("It's already on.",'灯已经亮着了。'):bil("It's already off.",'灯已经关了。'));
      }else if(on){
        s.clearFlag(flag);
        e.print(bil('You pull the chain, and the bulb goes out.','你拉了一下灯链，灯泡灭了。'));
      }else{
        s.setFlag(flag);
        e.print(bil('You pull the chain, and the bulb begins to glow.','你拉了一下灯链，灯泡亮了起来。'));
      }
      break;
    default:return false;
  }
  return true;
}

export function bulbChoices(s,input){
  if(s.dead||s.room!=='shack'||input!=='examine bulb')return [];
  return [{id:'bulb-chain',label:'拉动灯链',command:'pull chain'},
    {id:'bulb-touch',label:'轻碰灯泡',command:'touch bulb'}];
}
