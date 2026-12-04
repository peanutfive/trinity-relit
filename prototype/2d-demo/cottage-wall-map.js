const studied='cottage_wall_map_studied';
const count='cottage_wall_map_rooms',lastRead='cottage_wall_map_last_read';
const marked=room=>'cottage_wall_map_lit_'+room;
const bil=(en,cn)=>en+'\n\n'+cn;

function record(s,room){
  if(!s.hasFlag(marked(room))){s.setFlag(marked(room));s.inc(count);}
}

function initializeRooms(s){
  if(s.counters[count]!==undefined)return;
  s.setCnt(count,0);
  for(const room of s.visited)record(s,room);
}

// The native map changes when a room is first described in light. Walking
// through an unlit room, or opening the navigation overlay, adds no marks.
export function noteCottageMapRoom(s){
  initializeRooms(s);
  record(s,s.room);
}

export function restoreCottageMap(s,observed=[]){
  if(s.hasFlag(studied) || !observed.includes('cottage:map'))return;
  initializeRooms(s);
  s.setFlag(studied);s.setCnt(lastRead,s.cnt(count));
}

const nouns=['map','diagram','box','boxes','line','lines','squiggle','squiggles','pattern','erasures','erasure','additions','addition','network'];
const chinese=['图','地图','旧地图','挂图','墙图','墙上的地图','方框','线条','图案','涂改','添注','潦草的笔迹'];
const make=(verb,noun)=>({type:'simple',verb:'wall_map_'+verb,noun});

export function parseCottageMap(s,raw){
  // Both adjacent rooms resolve references to the absent cottage map. More
  // distant rooms have homonyms, including a separate wall map at the ranch.
  if(!['cottage','herb_garden','bluff'].includes(s.room))return null;
  const t=raw.trim().toLowerCase().replace(/^turn (.+) over$/,'turn $1').replace(/^turn over /,'turn ')
    .replace(/^look beyond /,'look behind ').replace(/^look underneath /,'look under ');
  const en=t.match(/^(x|examine|inspect|read|study|search|look at|look on|look behind|look under|look inside|look in|take|get|pick up|turn|pull|push|lift|move|remove|flip) (?:the )?(?:(?:crude|hasty|scrawled) )?(\w+)$/);
  if(en && nouns.includes(en[2])){
    const [,,noun]=en;
    if(s.room==='cottage' && noun==='map' && ['examine','read'].includes(en[1]))
      return {type:'simple',verb:en[1],noun};
    if(['look behind','look under'].includes(en[1]))return make(en[1].split(' ')[1],noun);
    if(['look in','look inside'].includes(en[1]))return make('inside',noun);
    if(['take','get','pick up','turn','pull','push','lift','move','remove','flip'].includes(en[1]))return make('move',noun);
    return make('read',noun);
  }
  const back=t.match(/^(?:查看|看|翻看)(.+?)(背后|背面|后面|下方|下面)$/);
  if(back && chinese.includes(back[1]))return make(['下方','下面'].includes(back[2])?'under':'behind','map');
  const cn=t.match(/^(仔细查看|观察|查看|看|阅读|读|细看|搜查|试取|拿起|拿|摘下|取下|转动|转|推|拉|移动|翻动)(.+)$/);
  if(cn && chinese.includes(cn[2]))return make(/^(试取|拿起|拿|摘下|取下|转动|转|推|拉|移动|翻动)$/.test(cn[1])?'move':'read','map');
  return null;
}

export function freeCottageMap(s,cmd){
  if(!cmd?.verb?.startsWith('wall_map_') || s.room==='cottage')return null;
  return bil("You can't see any "+cmd.noun+" here.",'这里看不到'+(cmd.noun==='map'?'地图':'这种图上的标记')+'。');
}

export function handleCottageMap(s,e,cmd){
  if(s.room!=='cottage' || !cmd)return false;
  const action=cmd.noun==='map' && ['examine','read'].includes(cmd.verb)?'wall_map_read':cmd.verb;
  switch(action){
    case 'wall_map_read': {
      noteCottageMapRoom(s);
      const again=s.hasFlag(studied);
      e.print(bil('The map shows a network of boxes connected by lines and arrows, with many erasures and scrawled additions. Something about the pattern is maddeningly familiar; but you '+(again?'still ':'')+"can't put your finger on where you've seen it before.",
        '图上一个个方框由线条和箭头相连，随处可见涂改和潦草的添注。这图案眼熟得叫人心烦，可你'+(again?'还是':'')+'想不起在哪里见过。'));
      if(again && s.cnt(count)!==s.cnt(lastRead)){
        e.print(bil("As you ponder over the map, you discover a number of hasty squiggles that you didn't notice the first time you looked.",
          '你琢磨着这张图，发现了几笔仓促的涂画，头一次看的时候并没有留意。'));
        s.setFlag('cottage_wall_map_additions');
      }
      s.setFlag(studied);s.setCnt(lastRead,s.cnt(count));break;
    }
    case 'wall_map_behind': e.print(bil("There's nothing behind the map.",'地图背后什么也没有。'));break;
    case 'wall_map_under': e.print(bil('You see nothing unusual under the map.','地图下方没什么特别的。'));break;
    case 'wall_map_inside': e.print(bil("You can't look inside a map.",'地图没有可供查看的内部。'));break;
    case 'wall_map_move': {
      const moveCount=s.cnt('cottage_wall_map_moves');
      const fixed=[
        bil('The map is firmly attached to the wall.','地图紧紧地贴在墙上。'),
        bil('The map is permanently affixed to the wall.','地图牢牢地固定在墙上。'),
        bil('The map is immovably attached to the wall.','地图固定在墙上，纹丝不动。'),
        bil('The map is securely affixed to the wall.','地图贴在墙上，很牢固。')
      ];
      e.print(fixed[moveCount%fixed.length]);
      s.inc('cottage_wall_map_moves');break;
    }
    default:return false;
  }
  return true;
}
