import {lanternView} from './lantern-story.js';
import {darkTunnel,skinkView} from './underground-skink.js';
import {skinkCaptureView} from './skink-capture.js';

// A failed experiment is a physical observation, not a command to toggle
// the lamp or a turn spent rummaging in the dark.
export function fissureFeedback(s,item,target){
  if(s.room!=='underground_1'||target?.kind!=='ug_crevice'||darkTunnel(s))return;
  if(item==='lantern')return lanternView(s).lit?
    '光斑只照到缝口。灯笼太宽，伸不进去。':'灯笼卡在缝口，连灯罩也伸不进去。';
  if(item==='spade'||item==='axe')return '刃口碰上了两边的岩石。里面是个窄弯。';
  if(item==='splinter'&&!skinkView(s).inCrevice)return '木片的微光掠过缝口，里面没有动静。';
}

// Observations only. Never move the animal, advance the lamp or use the
// bright-room hints to reveal an unseen part of the tunnel.
export function tunnelClue(s){
  if(s.chapter!=='underground')return;
  const view=skinkCaptureView(s),lamp=lanternView(s);
  if(darkTunnel(s)){
    if(s.has('lantern')&&lamp.remaining>0)return '摸摸灯笼上的开关。黑暗里还能凭来路辨认方向。';
    if(s.room==='underground_2'&&view.stage==='middle')return '脚边传来抓挠声。刚才它一见光，就往反方向逃。';
    return '沿电缆往东摸，白门在隧道东端。';
  }
  if(view.held)return '它在指间扭动，马上就要滑出去了。衣服上有没有能兜住它的地方？';
  if(view.pocketed)return '口袋里还在动。沿电缆向东，留意路上放下的东西。';
  if(view.canTake)return '缝底发亮，东边也有光。它每绕一圈，都会从你的鞋尖前跑过。';
  if(s.room==='underground_3'){
    if(lamp.remaining===0)return '灯光已经熄了。靠门一侧还有光。';
    if(lamp.location===s.room)return lamp.lit?'灯光照到了圆筒旁的碎石，西边的隧道却还是黑的。':'西边的电缆伸进黑暗。看看泥地上的灯笼，还能不能亮起来？';
    if(s.has('lantern')&&!lamp.lit&&lamp.remaining>0)return '灯笼上有个开关。亮起来以后，留意隧道里的动静。';
    return '沿电缆朝西走。亮处和暗处交接的地方，能看清什么？';
  }
  if(s.room==='underground_2'){
    if(view.lanternInMiddle)return '灯留在地上，光就留在了这个弯。西边还有别的光吗？';
    if(skinkView(s).stage==='unseen')return '管线顺着洞壁伸向两边。留意光束边缘。';
    if(lamp.lit && s.has('lantern'))return '它刚才躲开了光。你往西走，身后的光也跟着走了。';
    return '刚才那道光一晃，它就逃进了西边的隧道。这个弯能一直亮着吗？';
  }
  if(s.room!=='underground_1')return;
  if(view.stage==='middle')return '它从亮处逃进了东边的暗处。那边的光能一直留在原地吗？';
  if(!skinkView(s).inCrevice)return '塌方挡住了去路，只有东边的隧道还通着。';
  if(view.splinterFixed)return '缝底还亮着。它在里面待得住吗？';
  return s.has('splinter')?'缝里拐了个弯。外面的光照不进去，缝口倒是比那片朽木宽一点。':
    '缝底黑得看不见。沼泽里的腐木在黑暗中泛过微光。';
}

export function fissureScene(s,input,page,capture){
  if(s.room!=='underground_1'||darkTunnel(s))return null;
  const v=skinkCaptureView(s);
  if(v.splinterFixed && /east tunnel|向东侧隧道逃去|glow of the lantern|被灯光照|runs in circles|打起转来/.test(page)){
    if(['turn-back','bend-back'].includes(capture))return 'recoil';
    if(['flush-east','bend-east'].includes(capture))return 'escape';
  }
  if(input==='put splinter in crevice'&&v.splinterFixed){
    if(/twist it harder|使劲扭/.test(page))return 'wedge';
    if(/falls to the bottom|掉到了缝底/.test(page))return 'fall';
    return null;
  }
  if(input==='take skink'&&/太深|too deep/i.test(page))return 'reach';
  if(input==='take splinter'&&v.splinterFixed)return 'lit';
  if(input==='examine crevice')return v.splinterFixed?'lit':'inspect';
  return null;
}

// Keep the original sentences, grouped into the two observable actions.
// Don't shuffle bilingual text, warnings, or unrelated turn messages.
export function fissurePages(lines,language,catchAttempt=false){
  if(language==='both')return lines;
  if(catchAttempt){
    const joined=lines.join(language==='cn'?'　':' ');
    return lines.length>1 && joined.length<=(language==='cn'?105:270)?[joined]:lines;
  }
  const pages=[];
  for(const line of lines){
    if(pages.length && /^(?:咚。|Thunk\.|片刻之后|A moment later it reappears|无处藏身的石龙子|With no place to hide)/.test(line)
        && pages.at(-1).length+line.length<(language==='cn'?105:270)){
      pages[pages.length-1]+=(language==='cn'?'':' ')+line;
    }else pages.push(line);
  }
  return pages;
}
