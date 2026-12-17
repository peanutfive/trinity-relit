import assert from 'node:assert/strict';

const room='assembly_room',paper='assembly_paper',tool='screwdriver',pair=[tool,'cage'];
const names={screwdriver:'螺丝刀',cage:'鸟笼',bandage:'绷带',splinter:'木片'};
const onPaper={screwdriver:paper,cage:paper},onFloor={bandage:room,splinter:room};
const bench=[[283,113],[280,80]],sheet=[[313,113],[301,70]],floor=[[205,193],[205,193]];
export async function playWorktable({start,save,load,state,page,device,action,clear,point,until,
  walkWithKeys,click,menu,shot,records,watch}){
  const touch=device==='touch';
  async function resume(name='assembly-after-workbench'){
    const folder=process.env.PLAYED_WORKBENCH_DIR||'t260-final';
    const origin=await start(folder,name,room,'windmill');
    assert.equal(origin.counters.desert_clock_arrival_turn,201);
    records.push({loaded:folder+'/'+device+'-'+name+'.json',turns:origin.turns,score:origin.score});
    return origin;
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function hold(id){
    await bag();
    const button=page.getByRole('button',{name:names[id],exact:true});
    if(touch)await button.tap();else await button.click();
    assert.equal((await state()).heldItem,id);
  }
  async function ground(x,y){
    await point(x,y);await until(s=>!s.navigation.path.length,'靠近目标');
  }
  async function interact(command,[feet,hit],opts){
    await action(command,async()=>{
      if(touch)return point(...hit);
      await ground(feet[0],feet[1]+26);
      await walkWithKeys(room,[feet]);
      await page.keyboard.press('f');
    },opts);
  }
  async function place(id){
    await hold(id);
    await interact('put '+id+' on workbench',bench,{lost:[id]});
    await clear();
  }
  async function drop(id){
    await hold(id);await bag();
    await action('drop '+id,()=>click('#inventory-drop'),{lost:[id]});
  }
  async function checkpoint(name,items={}){
    const file=await save(name,{screwdriver:'inventory',...items});
    const s=await state();
    assert.equal(s.score,35);assert.ok(s.roadrunner.visible&&!s.dead&&s.flags.includes('ranch_snake_gone'));
    for(const id of Object.keys(names))assert.equal(s.inventory.includes(id),!items[id],id);
    await shot(name);return file;
  }
  async function detail(name){
    const [canvas,panel]=await Promise.all(['canvas','#dialogue'].map(id=>page.locator(id).boundingBox()));
    assert.ok(panel.y>=canvas.y+136*canvas.height/288,'纸面特写不应被对话框盖住');
    const covered=await page.locator('#choices button').evaluateAll(buttons=>buttons.filter(b=>{
      const box=b.getBoundingClientRect();
      return document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('button')!==b;
    }).map(b=>b.id));
    await shot(name);
    assert.deepEqual(covered,[],'纸面所有选项都能直接点到');
  }
  async function gather(gained,caption,score=0){
    await clear();
    const opts={next:'#assembly-gather'};
    if(gained.length===1)await action('examine floor',()=>point(...floor[1]),opts);
    else await interact('examine floor',floor,opts);
    const line=records.at(-1).lines.join(' ');
    if(gained.length===4){
      assert.match(line,/走鹃.*木片.*光.*绷带/s);assert.doesNotMatch(line,/螺丝刀|鸟笼/);
    }else assert.match(line,/走鹃.*螺丝刀/s);
    await shot('floor-before-gather-'+gained.length);
    const [s,canvas,panel]=await Promise.all([state(),page.locator('canvas').boundingBox(),
      page.locator('#dialogue').boundingBox()]);
    const targets=s.objects.filter(o=>o.id.startsWith('ranch:item:')).map(o=>[o.label,o.x,o.y-3]);
    const bird=s.objects.find(o=>o.id==='companion:roadrunner');
    targets.push(['走鹃',bird.x,bird.y-7],['台面',300,69]);
    for(const [label,x,y] of targets){
      const px=canvas.x+canvas.width*x/480,py=canvas.y+canvas.height*y/288;
      assert.ok(px<panel.x||px>panel.x+panel.width||py<panel.y||py>panel.y+panel.height,
        '地板对话框不应挡住'+label);
    }
    await action('take all',()=>click('#assembly-gather'),{gained,caption,score});
    assert.equal((await state()).heldItem,null);
  }

  const origin=await resume();
  assert.equal(origin.turns,281);assert.equal(origin.score,35);await watch();
  for(const id of pair)await place(id);
  await checkpoint('both-on-paper',onPaper);
  await interact('examine workbench',bench,{next:'#bench-take-screwdriver',caption:/鸟笼.*螺丝刀/s});
  await detail('bench-both-items');
  if(touch){
    const initial=page.viewportSize();
    await page.setViewportSize({width:320,height:640});
    await detail('bench-both-items-320');
    await page.setViewportSize(initial);
  }
  await action('take screwdriver from paper',()=>click('#bench-take-screwdriver'),{gained:[tool]});
  await clear();
  await interact('examine paper',sheet,{next:'#bench-take-cage',caption:/鸟笼/});
  await detail('paper-cage');
  await action('take cage from paper',()=>click('#bench-take-cage'),{gained:['cage']});
  await checkpoint('paper-cleared');

  await resume();
  for(const id of pair)await place(id);
  await ground(314,151);await drop('bandage');
  await ground(255,150);await drop('splinter');
  const mixed=await checkpoint('table-and-floor',{...onPaper,...onFloor});
  await interact('examine workbench',bench,{next:'#bench-gather'});
  await action('take all from paper',()=>click('#bench-gather'),{gained:pair,caption:/鸟笼.*螺丝刀/s});
  await checkpoint('floor-only',onFloor);
  await load(mixed);
  await gather([...pair,'bandage','splinter'],/鸟笼.*螺丝刀.*木片.*绷带/s);
  await checkpoint('assembly-collected');await watch();
  await action('n',()=>point(237,58),{to:'closet'});
  await action('s',()=>point(238,136),{to:room});
  await checkpoint('collected-after-closet');

  const early=await resume('screwdriver-on-floor');
  assert.equal(early.turns,272);assert.equal(early.score,34);
  await place('cage');
  await gather(pair,/鸟笼.*螺丝刀/s,1);
  await checkpoint('first-tool-by-gather');
  await drop(tool);
  await gather([tool],/螺丝刀/);
  await checkpoint('tool-gathered-again');
}
