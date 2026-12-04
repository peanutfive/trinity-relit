const towerView='The tower is a gray finger on the horizon.\n\n高塔像一根灰色的手指，竖在地平线上。';
const mountainView='The mountains loom on the eastern horizon.\n\n群山的轮廓隐现在东方的地平线上。';
const westernTrail='The dirt trail bends north and south around the tower.\n\n土路向南北两头弯去，绕着高塔延伸。';
const northwesternTrail='The dirt trail bends south around the tower.\n\n土路向南弯去，绕着高塔延伸。';
const pavedRoad='The road leads southeast towards the tower, and northwest into the desert.\n\n这条公路向东南通往高塔，向西北伸入沙漠。';
const linesView="You don't see anything unusual about the instrument lines.\n\n这些线缆看上去没什么特别。";
const roadLines=['lines','instrument lines','poles','线缆','矮杆','杆子'];
const roadNouns=['road','paved road','路','公路'];
const outerRoad='tower_outer_road';
const jeepDoor='tower_outer_jeep_door_open';
const jeepDoorNouns=['door','jeep door','车门','吉普车门','门'];
const warned='tower_outer_shelters_recognized';
const warning='Perhaps you should take a moment to examine the shelters.\n\n也许你该先花点时间，看看远处那几座房舍。';
const shelters='The area around the shelters is brightly illuminated by light spilling from the searchlights. Anyone looking this way will probably see you if you get much closer.\n\n探照灯的光把房舍四周照得透亮。你要是再往前走，朝这边看的人多半会发现你。';
export function outerJeepDoorOpen(s){
  return s.hasFlag?.(jeepDoor)??s.flags?.has?.(jeepDoor)??s.flags?.includes?.(jeepDoor)??false;
}
function jeepView(s){
  const open=outerJeepDoorOpen(s);
  return "The body of the jeep is caked with mud; it's obviously been used a lot lately. The door facing you is "+
    (open?'still open.':'closed.')+'\n\n吉普车上结着一层厚泥，看得出最近用得很勤。朝向你的那扇车门'+(open?'还开着。':'关着。');
}
export const OUTER_ROAD_ENDING='tower_outer_road_terminal_river';
export const outerRoadEndingIntro=
  'You march confidently towards the shelters. ' +
  'Excited shouts ring out as you approach the nearest shelter. One of the giant lights sweeps across the ground until its beam aims directly into your eyes. ' +
  '"Hold it!" The shout doesn\'t say anything about a gun. But you raise your hands over your head, just to be safe. Within moments you\'re surrounded by a dozen MPs, armed and trigger-happy. They answer your polite explanations with curt accusations, punctuated by a few well-placed kicks. Eventually you\'re dragged off to meet somebody they call the Lieutenant, who\'ll deal with you, you\'re promised, right after a very important test is concluded. ' +
  "But the Lieutenant never appears. Minutes later, he's obliterated by a multigigaton atomic blast, along with much of the state of New Mexico."+'\n\n'+
  '你径直朝那几座房舍走去。快到最近的一座时，四下响起急促的呼喊。一道强光扫过地面，直射你的双眼。\n'+
  '“站住！”对方没提到枪，你还是把双手举过了头顶。转眼之间，十来个持枪的宪兵围住了你。你客气地解释，他们只用几句生硬的指责和几脚踢打回应。最后，他们拖着你去见一名中尉，说等一场十分重要的试验结束，中尉就会来处置你。\n'+
  '可是中尉一直没有露面。几分钟后，一场威力达数十亿吨当量的原子爆炸吞没了他，也吞没了新墨西哥州的大半。';

// Both reading the distant scene and receiving the free warning acknowledge it.
export function handleTowerOuterApproach(s,e,cmd){
  if(s.room!==outerRoad||cmd?.type!=='direction'||cmd.dir!=='nw')return false;
  if(!s.hasFlag(warned)){
    s.setFlag(warned);
    e.print(warning);
    e._autosave();
  }else{
    s.setFlag(OUTER_ROAD_ENDING);
    s.dead=true;
    e.print(outerRoadEndingIntro);
  }
  return true;
}

const examine = (id,nouns,text)=>({id,match:{verb:['examine'],noun:nouns},text});
function horizonEvents(room){
  return [
    examine(room+'_distant_tower',['tower','distant tower','高塔','塔','远塔'],towerView),
    examine(room+'_mountains',['mountains','mountain','群山','山脉','远山'],mountainView),
  ];
}
function landscapeEvents(room,trail){
  return [
    ...horizonEvents(room),
    examine(room+'_dirt_trail',['trail','dirt trail','土路','小径'],trail),
  ];
}

export const TOWER_WEST_ROOMS={
  west_of_tower:{
    name:'West of Tower',cn:'塔西',
    desc:()=> 'A tall framework of steel has been erected here, cousin to the larger tower visible not far to the east. A dirt trail curves north and south.\n\n这里竖着一座高高的钢架，东边不远处能望见一座与它相似、更高大的塔。一条土路向南北两头弯去。',
    exits:()=>({e:'base_of_tower',n:'nw_of_tower'}),
    events:[
      ...landscapeEvents('west_of_tower',westernTrail),
      examine('west_of_tower_framework',['framework','frame','钢架','框架'],
        'The framework is a boxlike affair of steel girders, about fifty feet high. The enormous barrel hanging inside fills much of its open interior.\n\n钢梁搭成一个箱形框架，高约五十英尺。悬在里面的巨筒占去了钢架中大半的空间。'),
      examine('west_of_tower_barrel',['barrel','悬筒','巨筒','圆筒','金属筒'],
        "Why would anyone hang a giant barrel in the middle of nowhere like this? There don't seem to be any openings, windows or markings of any kind; as far as you can tell, the thing is utterly useless.\n\n谁会在这种荒无人烟的地方吊起一个巨筒？你看不出上面有什么开口、窗户或标记。就你所见，这东西一点用处也没有。"),
      {id:'west_of_tower_road',match:{verb:['examine'],noun:['road','paved road','路','公路']},
        act(s,e){e.describeRoom();},text:''},
    ],
  },
  nw_of_tower:{
    name:'Northwest of Tower',cn:'塔西北',
    desc:()=> 'Stubby poles draped with instrument lines follow a paved road northwest into the desert, while a dirt trail curves away to the south. The tower is a dim outline against the southeast mountains.\n\n矮杆上垂着线缆，沿着铺面公路向西北伸入沙漠，另一条土路则弯向南方。东南面的群山前，高塔只剩一道模糊的轮廓。',
    exits:()=>({s:'west_of_tower',se:'base_of_tower',nw:'tower_nw_road'}),
    events:[
      ...landscapeEvents('nw_of_tower',northwesternTrail),
      examine('nw_of_tower_paved_road',roadNouns,pavedRoad),
    ],
  },
  tower_nw_road:{
    name:'Paved Road',cn:'塔西北公路',
    desc:()=> 'A paved road leads northwest across the gray desert, and southeast towards the tower.\n\n一条铺面公路向西北穿过灰色的沙漠，向东南通往高塔。',
    exits:()=>({se:'nw_of_tower',nw:outerRoad}),
    events:[
      ...horizonEvents('tower_nw_road'),
      examine('tower_nw_road_pavement',roadNouns,pavedRoad),
      examine('tower_nw_road_lines',roadLines,linesView),
      {id:'tower_nw_road_landscape',match:{verb:['examine'],noun:['desert','trail','沙漠','土路']},
        act(s,e){e.describeRoom();},text:''},
    ],
  },
  [outerRoad]:{
    name:'Paved Road',cn:'灯光公路',
    desc:()=> 'Your eyes follow the instrument lines northwest, where a cluster of shelters and searchlights is visible on the horizon. The paved road continues in that direction, and also leads southwest. An abandoned jeep is parked nearby.\n\n你顺着线缆朝西北望去，地平线上能看见几座房舍和探照灯。铺面公路继续伸向西北，也通往西南。附近停着一辆弃置的吉普车。',
    exits:()=>({se:'tower_nw_road',nw:{to:outerRoad,when:()=>false,fail:warning}}),
    events:[
      ...horizonEvents(outerRoad),
      examine('tower_outer_road_pavement',roadNouns,pavedRoad),
      examine('tower_outer_road_lines',roadLines,linesView),
      examine('tower_outer_road_jeep',['jeep','吉普','吉普车'],jeepView),
      examine('tower_outer_jeep_door',jeepDoorNouns,s=>outerJeepDoorOpen(s)
        ?'It looks as if the door is open.\n\n车门开着。':'It looks as if the door is closed.\n\n车门关着。'),
      {id:'tower_outer_jeep_open',match:{verb:['open'],noun:jeepDoorNouns},
        act(s,e){
          if(outerJeepDoorOpen(s)){e.print("It's already open.\n\n车门已经开着了。");return;}
          s.setFlag(jeepDoor);e.print('You open the door.\n\n你打开了车门。');
        },text:''},
      {id:'tower_outer_jeep_close',match:{verb:['close'],noun:jeepDoorNouns},
        act(s,e){
          if(!outerJeepDoorOpen(s)){e.print("It's already closed.\n\n车门已经关着了。");return;}
          s.clearFlag(jeepDoor);e.print('You close the door.\n\n你关上了车门。');
        },text:''},
      {id:'tower_outer_road_shelters',match:{verb:['examine'],noun:['shelters','shelter','searchlights','lights','房舍','远处房舍','探照灯','灯光']},
        act(s){s.setFlag(warned);},text:shelters},
    ],
  },
};
