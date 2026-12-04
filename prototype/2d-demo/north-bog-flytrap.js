// A normal move is charged before its action. The plant opens in the turn
// epilogue, so examining it on its last closed move still sees closed jaws.
const reopenAt='north_bog_flytrap_reopen_turn';
const caught='north_bog_flytrap_caught_bee';
const bil=(en,cn)=>en+'\n\n'+cn;
const inside=bil('The inside of the flytrap is coated with a glistening ichor that resembles morning dew.',
  '捕蝇草的内壁覆着一层闪亮的黏液，像晨露一样。');

export function northBogTrapView(s){
  const due=s?.counters?.[reopenAt] || 0;
  const beeCaught=s?.hasFlag?.(caught) ?? s?.flags?.has?.(caught) ?? s?.flags?.includes?.(caught) ?? false;
  return {here:s?.chapter==='wabe' && s.room==='north_bog',open:due===0,beeCaught,
    remaining:due?Math.max(0,due-s.turns):0};
}

export function northBogTrapChoices(s){
  const view=northBogTrapView(s);
  if(!view.here)return [];
  return [
    {id:'flytrap-inside',label:'看看颚内',command:'look in flytrap'},
    {id:'flytrap-listen',label:'听听捕蝇草',command:'listen to flytrap'},
    ...(view.beeCaught?[{id:'flytrap-listen-bee',label:'听听巨蜂的动静',command:'listen to bee'}]:[]),
    {id:'flytrap-smell',label:'闻一闻',command:'smell flytrap'},
    view.open?{id:'flytrap-touch',label:'轻触叶颚',command:'touch flytrap'}
      :{id:'flytrap-open',label:'试着掰开叶颚',command:'open flytrap'},
  ];
}

export function parseFlytrapAction(s,input){
  const view=northBogTrapView(s);
  if(!view.here)return null;
  const text=input.trim().toLowerCase().replace(/\bthe /g,'').replace(/venus flytrap/g,'flytrap');
  const forms={
    examine_flytrap:['examine flytrap','examine jaws','观察捕蝇草','观察叶颚'],
    peer_flytrap:['look in flytrap','look inside flytrap','search flytrap','看看颚内'],
    listen_flytrap:['listen to flytrap','听听捕蝇草'],
    listen_bog:['listen','听听四周'],
    smell_flytrap:['smell flytrap','闻捕蝇草'],
    touch_flytrap:['touch flytrap','轻触叶颚'],
    close_flytrap:['close flytrap','合上叶颚'],
    open_flytrap:['open flytrap','试着掰开叶颚'],
  };
  for(const [verb,words] of Object.entries(forms)){
    if(words.includes(text))return {type:'simple',verb,noun:'flytrap'};
  }
  if(view.beeCaught || !s.counters?.hive_stings){
    if(['listen to bee','listen to giant bee','听巨蜂'].includes(text))return {type:'simple',verb:'missing_bee_sound',noun:'bee'};
    if(['examine bee','examine giant bee','观察巨蜂'].includes(text))return {type:'simple',verb:'missing_bee_sight',noun:'bee'};
  }
  return null;
}

export function freeFlytrapAction(s,cmd){
  if(!northBogTrapView(s).here)return null;
  if(cmd?.verb==='missing_bee_sound')return bil("You can't hear any bee here.",'这里听不见蜜蜂。');
  if(cmd?.verb==='missing_bee_sight')return bil("You can't see any bee here.",'这里看不到蜜蜂。');
  return null;
}

export function handleFlytrapAction(s,e,cmd){
  const view=northBogTrapView(s);
  if(!view.here || cmd?.noun!=='flytrap')return false;
  let response;
  switch(cmd.verb){
    case 'examine_flytrap':
      response=view.open
        ?bil("The flytrap's open jaws are fully three feet across. The inside is coated with a glistening ichor that resembles morning dew.",
          '捕蝇草张开的双颚足有三英尺宽。内壁覆着一层闪亮的黏液，像晨露一样。')
        :bil("The flytrap's tightly closed jaws are fully three feet across.",'捕蝇草紧闭的双颚足有三英尺宽。');break;
    case 'peer_flytrap':response=view.open?inside:bil('The flytrap is closed.','捕蝇草的双颚合上了。');break;
    case 'listen_flytrap':response=bil('At the moment, the flytrap is silent.','此刻，捕蝇草悄无声息。');break;
    case 'listen_bog':response=bil('You can hear dripping liquids and other moist sounds close by.','附近传来液体滴落和其他湿漉漉的声音。');break;
    case 'smell_flytrap':response=bil("The flytrap's smell reminds you of corn syrup.",'捕蝇草的气味让你想起玉米糖浆。');break;
    case 'touch_flytrap':response=view.open
      ?bil('You barely manage to leap away from the flytrap before the crimson jaws snap shut.','猩红的双颚猛然合拢，你刚好跳开。')
      :bil("The closed flytrap doesn't respond.",'闭合的捕蝇草毫无反应。');break;
    case 'close_flytrap':response=view.open
      ?bil('The flytrap closes instantly at your touch.','你一碰，捕蝇草就合上了。')
      :bil('Your attempt to close the flytrap ends in failure.','你试图合上捕蝇草，却没成功。');break;
    case 'open_flytrap':response=view.open
      ?bil('Your attempt to open the flytrap ends when it snaps its jaws shut, nearly severing your hand.','你试图掰开捕蝇草，它却猛地咬合，差点夹断你的手。')
      :bil('Despite your best efforts, the flytrap refuses to open.','你用尽力气，也掰不开捕蝇草。');break;
    default:return false;
  }
  if(view.open && ['touch_flytrap','close_flytrap','open_flytrap'].includes(cmd.verb))s.setCnt(reopenAt,s.turns+9);
  e.print(response);return true;
}

// Called for the pursuing bee, after printing its arrival if it changed rooms.
// On a closed plant the bee only investigates it once, on arrival.
export function captureHiveBee(s,e,{arrived=false}={}){
  const view=northBogTrapView(s);
  if(!view.here || view.beeCaught || !s.cnt('hive_stings') || s.dead)return false;
  if(!view.open){
    if(arrived)e.print(bil('The bee hovers near the flytrap for a moment, drawn by the tantalizing aroma. Finding no means of entry, it shrugs its little shoulders and buzzes back to annoy you.',
      '那股诱人的香气把巨蜂引到捕蝇草旁。它盘旋片刻，没找到入口，只好耸耸小肩膀，又嗡嗡地飞回来纠缠你。'));
    return false;
  }
  s.setFlag(caught);s.setCnt(reopenAt,s.turns+10);
  e.print(bil('The sweet smell of the flytrap stops the bee in mid-buzz. Forgetting its anger, the insect hovers above the open jaws, then touches down to sample the glistening ichor.\n\nClick! The flytrap snaps shut. After a few minutes, the faint buzzing dies away.',
    '捕蝇草的甜香使巨蜂骤然停住。它忘了怒气，在张开的双颚上方悬停，接着落下去尝那闪亮的黏液。\n\n咔哒！捕蝇草猛地合上。几分钟后，微弱的蜂鸣逐渐消失。'));
  return true;
}

export function advanceFlytrap(s,e){
  const view=northBogTrapView(s);
  if(s.dead || view.open || view.remaining>0)return;
  s.setCnt(reopenAt,0);
  if(view.here)e.print(bil('The jaws of the flytrap slowly reopen.','捕蝇草的双颚慢慢重新张开。'));
}
