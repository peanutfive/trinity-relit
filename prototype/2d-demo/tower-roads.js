const base='base_of_tower';
const bil=(en,cn)=>en+'\n\n'+cn;
const view=reply=>({type:'simple',verb:'tower_view',reply});
const clarify=reply=>({type:'simple',verb:'tower_missing',reply});

export const towerRoadView=bil('Paved roads and instrument lines lead off into the surrounding desert.',
  '铺面公路和仪器线缆向四面延伸，隐没在沙漠中。');

const lines=new Map([
  ['examine',bil("You don't see anything unusual about the instrument lines.",'这些线缆看上去没什么特别。')],
  ['listen to',bil('At the moment, the instrument lines are silent.','此刻，线缆没有发出声响。')],
  ['look under',bil("You don't see anything unusual under the instrument lines.",'线缆下方没什么异样。')],
  ['look behind',bil("There's nothing behind the instrument lines.",'线缆后面什么也没有。')],
  ['touch',bil("Fiddling with the instrument lines wouldn't do anything useful.",'摆弄这些线缆也没什么用。')],
  ['pull',bil("Pulling on the instrument lines wouldn't do anything useful.",'拉这些线缆也没什么用。')],
  ['take',bil("That's impossible.",'那不可能。')]
]);

// Looking along a road never initiates travel. The original has eight
// compass exits but only four named paved roads here.
const roads=[
  ['nw','northwest','西北',bil('The road leads northwest into the desert.','公路向西北伸入沙漠。')],
  ['sw','southwest','西南',bil('The road leads southwest into the desert.','公路向西南伸入沙漠。')],
  ['s','south','南',bil('The road leads south into the desert.','公路向南伸入沙漠。')],
  ['se','southeast','东南',bil('The road bends southeast, into the desert.','公路向东南拐去，伸入沙漠。')]
];

export function parseTowerRoads(s,text){
  if(s.room!==base)return null;
  const line=text.match(/^(examine|listen to|look under|look behind|touch|pull|take) (?:(?:instrument )?lines?|poles)$/);
  if(line)return view(lines.get(line[1]));
  if(/^(?:查看|观察)(?:仪器线缆|线缆|矮杆)$/.test(text))return view(lines.get('examine'));
  if(text==='听线缆')return view(lines.get('listen to'));
  const cable=text.match(/^(?:examine|pull|listen to|touch|take|climb|look under|look behind|look in) (cables?|wires?)$/);
  if(cable)return clarify(bil('Which '+cable[1]+' do you mean, the ropes and cables or the instrument lines?',
    '你指的是塔上垂下的绳缆，还是矮杆上的仪器线缆？'));
  if(['examine road','examine paved road','查看公路','查看路'].includes(text)){
    const name=text==='examine paved road'?'paved road':'road';
    return clarify(bil('Which '+name+' do you mean, the northwest road, the southwest road, the south road, or the southeast road?',
      '你想看哪条公路？'));
  }
  if(text==='examine roads')return {type:'meta',cmd:'look'};
  for(const [dir,name,cn,reply] of roads)
    if(text==='examine '+name+' road'||text==='examine '+dir+' road'||text==='查看'+cn+'公路')return view(reply);
  const missing=text.match(/^examine ((?:north|northeast|west|east|dirt) road|paved roads)$/);
  if(missing)return clarify(bil("You can't see any "+missing[1]+" here.",'在这儿看不见那样的公路。'));
  return null;
}

export function towerRoadChoices(s,input){
  if(s.room!==base||s.dead)return [];
  if(input==='look')return [{id:'tower-roads',label:'辨认公路',command:'examine road'}];
  if(input==='examine road'||input==='examine paved road')
    return roads.map(([dir,name,cn])=>({id:'road-'+dir,label:'看'+cn+'方',command:'examine '+name+' road'}));
  if(input==='examine lines'||input==='examine instrument lines')return [
    {id:'lines-under',label:'俯身看看',command:'look under lines'},
    {id:'lines-listen',label:'侧耳听听',command:'listen to lines'}
  ];
  if(/^examine (?:cables?|wires?)$/.test(input))return [
    {id:'see-ropes',label:'塔上的绳缆',command:'examine ropes'},
    {id:'see-lines',label:'矮杆上的线缆',command:'examine lines'}
  ];
  return [];
}
