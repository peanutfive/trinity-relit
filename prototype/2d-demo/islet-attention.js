import {sandbarShade,missingShade} from './sandbar-shadow.js';
import {roadrunnerView} from './roadrunner-story.js';
import {isletDoorView,vertexShadowView} from './islet-shadow.js';

const subjects=[
  {id:'islet:sun',word:'sun',noun:'sun',label:'太阳',silence:'interesting'},
  {id:'islet:shadow',word:'shadow',noun:'shadow',label:'影尖',silence:'unusual'},
  {id:'islet:gate',word:'door',noun:'white door',label:'白门',silence:'extraordinary'},
  {id:'islet:crown',word:'toadstool',noun:'toadstool',label:'毒菌',silence:'special'},
];

const island=s=>s?.room==='islet'&&!isletDoorView(s).legacy;
export function attentionChoice(s,input){
  if(input==='examine roadrunner'&&island(s)&&!s.dead&&roadrunnerView(s).perched)
    return [{id:'perch-focus',label:'引它留意…'}];
  return [];
}

// Refer only to objects drawn in this frame. In particular, never reveal
// the shadow's future arrival by offering it as a choice in advance.
export function attentionTargets(objects){
  return subjects.flatMap(subject=>{
    const o=objects.find(item=>item.id===subject.id);
    if(!o)return [];
    const focusPoint=subject.word==='door'?[363,135]:subject.word==='toadstool'?[409,85]:o.faceAt;
    return [{...o,...subject,focusPoint}];
  });
}

export function attentionInput(target,point){
  return (point?'point at ':'ask roadrunner about ')+target.word;
}

export function parseAttention(s,text){
  const shoal=s?.room==='sand_bar'&&!isletDoorView(s).legacy;
  if(!island(s)&&!shoal)return;
  const match=/^(ask (?:the )?(?:roadrunner|bird) (?:about|for)|point (?:at|to)) (?:the )?(white door|door|crown|mushroom|toadstool|shadow|sun)$/.exec(text);
  if(!match)return;
  const ask=match[1].startsWith('ask');
  const word=({'white door':'door',crown:'toadstool',mushroom:'toadstool'})[match[2]]||match[2];
  if(shoal&&(word==='door'||word==='toadstool')){
    const reply=ask?"Those things aren't here.\n\n这里两样都没有。":word==='door'
      ?"You can't see any door here.\n\n你在这里看不见门。"
      :"You can't see any toadstool here.\n\n你在这里看不见毒菌。";
    return {type:'simple',verb:'islet_attention',free:true,reply};
  }
  const target=subjects.find(o=>o.word===word);
  const bird=roadrunnerView(s).perched;
  const absent=word==='shadow'&&(shoal?!sandbarShade(s):vertexShadowView(s).sector!==12);
  const turn=bird&&!absent&&word!=='sun';
  let reply;
  if(ask&&!bird)reply="You can't see any roadrunner here.\n\n这里看不到走鹃。";
  else if(!ask&&absent)reply=shoal?missingShade:"You can't see any at the moment.\n\n眼下看不到影子。";
  else if(!bird)reply='You point at the '+target.noun+', but nothing '+target.silence+' happens.\n\n你指向'+target.label+'，没发生什么特别的事。';
  else if(turn)reply='The roadrunner glances at the '+target.noun+', turns back to you and cocks its head as if to say, "So?"\n\n走鹃瞥了一眼'+target.label+'，回头望着你，歪了歪脑袋，好像在问：“然后呢？”';
  else reply='The roadrunner looks perplexed.\n\n走鹃一脸困惑。';
  return {type:'simple',verb:'islet_attention',free:ask||absent,reply,turn,word};
}

export function attentionBeat(before,input,now,heroX){
  const cmd=parseAttention(before,input);
  if(!cmd||!roadrunnerView(before).perched)return;
  return {start:now,duration:1.2,turn:cmd.turn,lookRight:cmd.word==='toadstool',
    heroRight:heroX>374,carrying:roadrunnerView(before).rubyInBeak};
}

const wave=t=>t>0&&t<1?Math.sin(Math.PI*t):0;
export function attentionFrame(motion,now){
  if(!motion)return;
  const t=now-motion.start;
  if(t<0||t>=motion.duration)return;
  const glance=motion.turn?wave((t-.07)/.56):0;
  const tilt=motion.turn?wave((t-.54)/.66):wave((t-.13)/1.07);
  const right=t<.09?true:glance>0?motion.lookRight:motion.heroRight;
  const bird={pose:'gesture',carrying:motion.carrying,beakItem:motion.carrying?'ruby':null,
    facing:right?'right':'left',lean:glance,headTilt:.44*glance-.34*tilt,gape:0};
  return {gaze:true,bird};
}
