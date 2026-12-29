import {birdPageHere} from './roadrunner-story.js';
import {reservoirBottomLit} from './ranch-story.js';
const inDarkWater=s=>s.room==='underwater'&&!reservoirBottomLit(s);

// The card is one object. Recognition of its reverse survives putting
// the slip down or tucking it back in the paperback, but not leaving it behind.
const diagramRead='bookmark_diagram_read',poemRead='bookmark_poem_read';
const printing='bookmark_printing';
const both=(en,cn)=>en+'\n\n'+cn;
const pocket=both("You'll have to take it out of your pocket first.",'得先把它从口袋里拿出来。');
const unseen=both("You haven't seen any here.",'你在这儿还没见过这样的图样。');
const praise=both("It's a send-up of a famous Emerson poem.",'这是对爱默生一首名诗的戏仿。');
const lines=both(
  'From this crude lab that spawned a dud,\nTheir necks to Truman\'s axe uncurled,\nLo, the embattled savants stood\nAnd fired the flop heard \'round the world.\n    -- Los Alamos ditty, circa 1945',
  '这简陋实验室造了个哑弹，\n脖子伸向杜鲁门的利斧。\n看哪，严阵以待的学者们，\n放了个响彻全球的空炮。\n    ——洛斯阿拉莫斯小调，约一九四五年');
const marks=['RD','BL','ST','WH'];
// The four printed abbreviations stay in place. Their corresponding
// labels can occur in any of 24 orders, fixed on entering the shack.
export function setPrinting(s,legacy=false){
  const n=s.cnt(printing);
  if(!Number.isInteger(n)||n<1||n>24)s.setCnt(printing,legacy?1:Math.floor(Math.random()*24)+1);
}
export function printedLegend(s){
  let n=s.cnt(printing)-1;
  if(!Number.isInteger(n)||n<0||n>23)return '';
  const rest=['DET','GND','INF','POS'];
  return marks.map(mark=>{
    const i=n%rest.length;
    n=Math.floor(n/rest.length);
    return mark+'='+rest.splice(i,1)[0];
  }).join(' ');
}
const library=s=>s.chapter==='desert'||s.chapter==='ranch';
const inBook=s=>s.itemAt('slip')==='paperback'&&(s.has('paperback')||s.inRoom('paperback')||birdPageHere(s,'paperback'));
const visible=s=>s.has('slip')||s.inRoom('slip')||inBook(s)||birdPageHere(s,'slip');
const hidden=s=>s.inPocket('slip');
const recognized=s=>s.hasFlag('paperback_bookmark_scored')||s.carrying('slip');
export function parseCardDetail(s,t){
  if(!library(s))return null;
  if(/^(?:turn (?:the )?(?:bookmark|slip|slip of cardboard) over|turn over (?:the )?(?:bookmark|slip)|翻转书签|翻过书签)$/.test(t))
    return {type:'simple',verb:'turn',noun:'bookmark'};
  const poem=/^(?:(?:read|examine|x|look at) (?:the )?(?:poem|poetry)|(?:看|查看|读|阅读)(?:诗|诗句|小诗))$/.test(t);
  if(poem||/^(?:(?:read|examine|x|look at) (?:the )?diagram|(?:看|查看|读|阅读)(?:图|图样|图例|图解))$/.test(t))
    return {type:'simple',verb:'card_detail',noun:poem?'poem':'diagram'};
  return null;
}

// First reading the verse interrupts the ordinary turn. Later inspections
// and reaching into a pocket take one turn, just like reading the slip.
export function freeCardDetail(s,e,cmd){
  if(cmd.verb!=='card_detail')return false;
  const poem=cmd.noun==='poem';
  if(!visible(s)){
    e.print(poem?both("You can't see any poem here.",'这里看不到诗句。'):
      both("You can't see any diagram here.",'这里看不到图样。'));
    return true;
  }
  if(hidden(s))return false;
  if(!poem&&!recognized(s)){e.print(unseen);return true;}
  if(!poem||s.hasFlag(poemRead))return false;
  s.setFlag(poemRead);
  e.print(lines);e.print(praise);
  e._autosave();
  return true;
}
export function readCardDetail(s,e,cmd){
  if(hidden(s))e.print(pocket);
  else if(cmd.noun==='poem')e.print(praise);
  else {
    // Older 2D exports predate the imprint. Issue it once, never reshuffle it.
    setPrinting(s,true);
    const key=printedLegend(s);
    e.print(both('The diagram is a meaningless network of intersecting lines. The legend "'+key+'" is scribbled across the bottom.',
      '图上尽是交错的线条，看不出什么名堂。底下潦草地写着一行图例：“'+key+'”。'));
    if(!s.hasFlag(diagramRead)){
      s.setFlag(diagramRead);s.addScore(3);
      e.print(both('[Your score just went up by 3 points. The total is now '+s.score+' out of 100.]',
        '[你得了3分，现在共'+s.score+'分，满分100分。]'));
    }
  }
  return true;
}

// Keep the stanza together, rather than turning every verse line into
// a separate keystroke. In a narrow English column allow for wrapping.
const stanzas=lines.split('\n\n').map(block=>block.split('\n'));
export function versePages(pages,width){
  const result=[];
  for(let i=0;i<pages.length;i++){
    const version=stanzas.findIndex(rows=>rows.every((line,j)=>pages[i+j]===line));
    if(version!==-1){
      if(width<600&&version===0){
        result.push(pages.slice(i,i+2).join('\n'),pages.slice(i+2,i+5).join('\n'));
      }else result.push(pages.slice(i,i+5).join('\n'));
      i+=4;
    }else result.push(pages[i]);
  }
  return result;
}

// Text can be interrupted by the searchlight or voices. Return the
// physical card on the last page, when its actions are available.
export function cardFace(input){
  if(['examine slip','examine bookmark','read bookmark'].includes(input))return 'card';
  if(input==='read poem')return 'poem';
  if(input==='examine diagram')return 'diagram';
}
export function bookmarkDetail(s,input){
  const face=cardFace(input);
  if(!face||!library(s)||inDarkWater(s)||!visible(s)||hidden(s))return null;
  const canSeeBack=recognized(s);
  if(face==='diagram'&&(!canSeeBack||!s.hasFlag(diagramRead)))return null;
  return {face,canSeeBack,legend:face==='diagram'?printedLegend(s):''};
}
export function bookmarkChoices(s,input,before){
  if(!library(s)||s.dead||inDarkWater(s))return [];
  if(input==='take all'&&s.room==='tower_roadside_shed'&&s.carrying('slip')&&
     before?.itemLoc.slip===s.room&&!before.flags.includes('paperback_bookmark_scored'))
    return [{id:'leaf-poem',label:'读诗句',command:'read poem'},
      {id:'leaf-diagram',label:'看图样',command:'examine diagram'}];
  if(input==='examine book'&&birdPageHere(s,'paperback')){
    if(!s.hasFlag('paperback_open'))return [{id:'leaf-open',label:'翻开书',command:'open book'}];
    const moves=[{id:'leaf-close',label:'合上书',command:'close book'}];
    if(s.carrying('slip'))moves.unshift({id:'leaf-insert',label:'夹入书签',command:'put slip in book'});
    if(inBook(s))moves.unshift({id:'leaf-take',label:'抽出书签',command:'take slip from book'});
    return moves;
  }
  if(input==='take book'&&s.carrying('paperback')&&!s.hasFlag('paperback_open'))
    return [{id:'leaf-open',label:'翻开书',command:'open book'}];
  if(['take slip','take bookmark','take slip from book'].includes(input)&&s.carrying('slip'))
    return [{id:'leaf-look',label:'细看纸片',command:'read bookmark'}];
  if((input==='examine book'||input==='read book')&&inBook(s))
    return [{id:'leaf-edge',label:'看夹页',command:'examine bookmark'}];
  const detail=bookmarkDetail(s,input);
  if(!detail)return [];
  const choices=[];
  if(detail.face!=='poem')choices.push({id:'leaf-poem',label:'读诗句',command:'read poem'});
  if(detail.canSeeBack&&detail.face!=='diagram')
    choices.push({id:'leaf-diagram',label:'看图样',command:'examine diagram'});
  if(s.inRoom('slip'))choices.push({id:'leaf-take',label:'拾起纸片',command:'take slip'});
  return choices;
}
export function directBookPickup(s,o,options){
  if(s.room!=='shack'||!['paperback','slip'].includes(o.itemId)||!s.inRoom(o.itemId))return;
  if(o.drawAt)o.focusPoint=[o.drawAt[0],o.drawAt[1]-10];
  // The card falls just beyond the coat hem, within an arm's reach.
  if(o.itemId==='slip')o.radius=Math.max(o.radius,23);
  if(options.heldItem==='slip')return;
  const card=o.itemId==='slip';
  if(options.observed?.has(o.id)){
    if(!card&&!s.hasFlag('paperback_moved'))return;
    o.physicalHint=card?'拾起书签':'拾起书';
    const label=card?'细看书签':'看书封';
    o.alternate={...o,id:'study:'+o.itemId,kind:'shack_page_detail',label,physicalHint:label,
      actions:[{label,command:card?'examine slip':'examine book'}]};
    return;
  }
  const label=card?'拾起纸片':'拿起书';
  o.alternate={...o,kind:'page_pickup',id:'leaf:'+o.itemId,label,physicalHint:label,
    actions:[{label,command:card?'take slip':'take book'}]};
}
