import {skinkCaptureView} from './skink-capture.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const offeredFlag='cottage_skink_offered';

export function parseSkinkCauldron(s,raw){
  if(!skinkCaptureView(s).active)return null;
  const en=raw.trim().toLowerCase().match(/^(put|throw) (?:the )?(?:skink|lizard) (in|into|on|at) (?:the )?(?:iron )?(pot|cauldron)$/);
  if(en && !(en[1]==='put' && en[2]==='at'))
    return {type:'compound',verb:en[1],noun:'skink',prep:en[2],noun2:en[3]};
  const cn=raw.trim().match(/^(?:把|将)?(?:石龙子|蜥蜴)(放进|放入|扔进|投入|放在|搁在)(?:沸锅|大锅|铁锅|锅)(上|里|中)?$/);
  if(!cn)return null;
  const on=cn[2]==='上' || (!cn[2] && ['放在','搁在'].includes(cn[1]));
  return {type:'compound',verb:'put',noun:'skink',prep:on?'on':'in',noun2:'cauldron'};
}

function matches(s,cmd){
  return skinkCaptureView(s).active && cmd?.type==='compound' && ['put','throw'].includes(cmd.verb)
    && cmd.noun==='skink' && ['cauldron','pot'].includes(cmd.noun2) && ['in','into','on','at'].includes(cmd.prep);
}

export function freeSkinkCauldron(s,cmd){
  if(!matches(s,cmd))return null;
  if(!s.has('skink'))return bil("You're not holding that.",'你手里没拿着它。');
  if(s.room!=='cottage')return bil("You can't see any "+cmd.noun2+" here.",'这里看不到铁锅。');
  return null;
}

export function handleSkinkCauldron(s,e,cmd){
  if(!matches(s,cmd) || s.room!=='cottage' || !s.has('skink'))return false;
  if(s.inPocket('skink')){
    e.print(bil("You'll have to take it out of your pocket first.",'你得先把它从口袋里拿出来。'));
  }else if(cmd.verb==='put' && cmd.prep==='on'){
    e.print(bil("There's no good surface on the cauldron.",'锅上没有能放东西的平面。'));
  }else{
    s.destroy('skink');
    // A live skink vanishes like any ordinary object. This records its fate,
    // independently of the original recipe ingredients and their score.
    s.setFlag(offeredFlag);
    e.print(bil('The skink disappears into the cauldron in a greasy puff of steam.',
      '一股油腻的蒸汽腾起，石龙子消失在锅里。'));
  }
  return true;
}
