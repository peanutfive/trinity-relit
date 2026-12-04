import {SKINK_CREVICE,skinkCaptureView} from './skink-capture.js';
import {lanternView} from './lantern-story.js';

const middle='underground_2',west='underground_1';
const entered='underground_skink_seen',hidden='underground_skink_in_crevice';
const flag=(s,id)=>s?.hasFlag?.(id) ?? s?.flags?.has?.(id) ?? s?.flags?.includes?.(id) ?? false;
const bil=(en,cn)=>en+'\n\n'+cn;
const darkCrevice=bil("It's too dark to see anything in the crevice.",'裂缝里太暗，什么也看不清。');
const tooDeep=bil("You can't quite reach the skink. The crevice is too deep.",'你够不到石龙子。那道裂缝太深了。');

function tunnelLight(s){
  const near=loc=>loc==='inventory'||loc==='worn'||loc===s.room;
  const lamp=lanternView(s);
  if(lamp.lit && near(lamp.location))return 'lantern';
  if(s.room===west && s.itemLoc?.splinter===SKINK_CREVICE)return 'crevice';
  if(near(s.itemLoc?.splinter))return 'splinter';
  return null;
}
export function darkTunnel(s){
  return s?.chapter==='underground' && [middle,west].includes(s.room) && !tunnelLight(s);
}
export function skinkView(s){
  const capture=skinkCaptureView(s);
  if(capture.active)return {stage:capture.stage,room:['west','circling','crevice'].includes(capture.stage)?west:capture.stage==='middle'?middle:null,
    dark:darkTunnel(s),inCrevice:capture.stage==='crevice'};
  const stage=flag(s,hidden)?'crevice':flag(s,entered)?'west':'unseen';
  return {stage,room:stage==='unseen'?null:west,dark:darkTunnel(s),inCrevice:stage==='crevice'};
}

export function describeSkinkTunnel(s){
  if(darkTunnel(s))return bil("It's completely dark.",'四周一片漆黑。');
  const lamp=tunnelLight(s)==='lantern';
  if(s.room===middle){
    const light=lamp?(s.itemLoc.lantern==='inventory'?'dancing beam of the lantern':'beam of the lantern'):"splinter's flickering glow";
    const cnLight=lamp?(s.itemLoc.lantern==='inventory'?'手提灯摇曳的光束下':'手提灯的光束下'):'木片闪烁的微光下';
    const lines=[bil("The cables and pipes lining the tunnel's walls look like bloated veins and arteries in the "+light+'. Deep tunnels bend off to the east and west.',
      '在'+cnLight+'，沿着洞壁延伸的电缆和管道像是鼓胀的血管。深邃的隧道分别向东西两侧弯去。')];
    if(s.itemLoc?.walkie_talkie===middle)lines.push(bil('Some careless technician has left a walkie-talkie lying in the dirt.','某个粗心的技术员把一部对讲机落在了泥地上。'));
    return lines.join('\n\n');
  }
  if(s.itemLoc?.splinter===SKINK_CREVICE)
    return bil('The west end of the tunnel is sealed off with a landslide of rocks and dirt. Numerous cables and pipes emerge from the rubble, trailing away to the east. Feeble light shines from a narrow crevice in the wall of the tunnel.',
      '隧道西端被坍塌的碎石和泥土封住了。许多电缆和管道从瓦砾间探出，向东延伸。洞壁上的窄缝透出微光。');
  const light=lamp?"The lantern's beam":"The splinter's feeble glow";
  return bil('The west end of the tunnel is sealed off with a landslide of rocks and dirt. Numerous cables and pipes emerge from the rubble, trailing away to the east. '+light+' reveals a narrow crevice in the wall of the tunnel.',
    '隧道西端被坍塌的碎石和泥土封住了。许多电缆和管道从瓦砾间探出，向东延伸。'+(lamp?'手提灯的光束':'木片的微光')+'照出了洞壁上的一道窄缝。');
}

// First sight is an entry event. Leaving a room, loading a save or simply
// reading the room description never restarts either flight.
export function enterSkinkTunnel(s,e){
  if(skinkCaptureView(s).active)return;
  const view=skinkView(s);
  if(view.dark){
    if(s.room===west && view.stage==='west')e.print(bil('Something is scratching around in the darkness.','黑暗里有什么东西在窸窸窣窣地抓挠。'));
    return;
  }
  if(s.room===middle && view.stage==='unseen'){
    s.setFlag(entered);
    e.print(bil("As you study the equipment you spot something moving in the corner of your eye. It's... what do you call them?... yes! A skink.",
      '你正端详着设备，眼角忽然瞥见有什么东西在动。是……那东西叫什么来着？……对！一只石龙子。'));
    const lamp=tunnelLight(s)==='lantern';
    const light=lamp?'beam of the lantern':'glow of the splinter';
    e.print(bil('The skink blinks helplessly in the '+light+', and scrambles away down the west tunnel.',
      '石龙子被'+(lamp?'手提灯的光束':'木片的微光')+'照得直眨眼，慌忙向西侧隧道逃去。'));
  }
}

export function settleWestSkink(s,e){
  if(s.room!==west || skinkCaptureView(s).active)return;
  if(!darkTunnel(s) && skinkView(s).stage==='west'){
    s.setFlag(hidden);
    e.print(bil('A skink is squinting at you from the shadows nearby.','一只石龙子正从附近的阴影里眯起眼睛望着你。'));
    e.print(bil('With a nimble leap, the skink scrambles into the dark crevice.','石龙子灵巧地一跃，钻进了漆黑的裂缝。'));
  }
}

const commands=[
  ['skink','examine',['examine skink','examine lizard','观察石龙子','看蜥蜴']],
  ['skink','take',['take skink','take lizard','catch skink','够一够石龙子','抓蜥蜴']],
  ['skink','listen',['listen to skink','listen to lizard','听石龙子']],
  ['crevice','examine',['examine crevice','look in crevice','look inside crevice','search crevice','查看裂缝','往缝里看']],
  ['crevice','reach',['reach in crevice','reach into crevice','伸手探缝']],
];
export function parseSkinkAction(s,text){
  if(s?.chapter!=='underground')return null;
  const input=text.trim().toLowerCase().replace(/\bthe /g,'');
  const match=commands.find(([, ,forms])=>forms.includes(input));
  return match?{type:'simple',verb:match[1],noun:match[0]}:null;
}
export function freeSkinkAction(s,cmd){
  if(s?.chapter!=='underground'||!cmd)return null;
  if(cmd.noun==='skink' && skinkCaptureView(s).active)return null;
  if(cmd.noun==='skink' && (s.room!==west || !skinkView(s).inCrevice)){
    if(cmd.verb==='listen')return bil("You can't hear any skink here.",'这里听不到石龙子的动静。');
    return bil("You can't see any skink here.",'这里看不到石龙子。');
  }
  if(cmd.noun==='crevice' && s.room!==west)return bil("You can't see any crevice here.",'这里看不到裂缝。');
  return null;
}
export const skinkEvents=[
  {id:'underground_inspect_skink',match:{verb:'examine',noun:'skink'},text:darkCrevice},
  {id:'underground_take_hidden_skink',match:{verb:'take',noun:'skink'},text:tooDeep},
  {id:'underground_listen_skink',match:{verb:'listen',noun:'skink'},text:bil('At the moment, the skink is silent.','此刻，石龙子悄无声息。')},
  {id:'examine_crevice',match:{verb:'examine',noun:['crevice','裂缝']},text:darkCrevice},
  {id:'underground_reach_crevice',match:{verb:'reach',noun:'crevice'},text:bil('The crevice is too deep.','裂缝太深了。')},
];
