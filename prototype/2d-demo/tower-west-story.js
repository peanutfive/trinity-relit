const towerView='The tower is a gray finger on the horizon.\n\n高塔像一根灰色的手指，竖在地平线上。';
const mountainView='The mountains loom on the eastern horizon.\n\n群山的轮廓隐现在东方的地平线上。';
const westernTrail='The dirt trail bends north and south around the tower.\n\n土路向南北两头弯去，绕着高塔延伸。';
const northwesternTrail='The dirt trail bends south around the tower.\n\n土路向南弯去，绕着高塔延伸。';
const pavedRoad='The road leads southeast towards the tower, and northwest into the desert.\n\n这条公路向东南通往高塔，向西北伸入沙漠。';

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
      examine('nw_of_tower_paved_road',['road','paved road','路','公路'],pavedRoad),
    ],
  },
  tower_nw_road:{
    name:'Paved Road',cn:'塔西北公路',
    desc:()=> 'A paved road leads northwest across the gray desert, and southeast towards the tower.\n\n一条铺面公路向西北穿过灰色的沙漠，向东南通往高塔。',
    exits:()=>({se:'nw_of_tower'}),
    events:[
      ...horizonEvents('tower_nw_road'),
      examine('tower_nw_road_pavement',['road','paved road','路','公路'],pavedRoad),
      examine('tower_nw_road_lines',['lines','instrument lines','poles','线缆','矮杆','杆子'],
        "You don't see anything unusual about the instrument lines.\n\n这些线缆看上去没什么特别。"),
      {id:'tower_nw_road_landscape',match:{verb:['examine'],noun:['desert','trail','沙漠','土路']},
        act(s,e){e.describeRoom();},text:''},
    ],
  },
};
