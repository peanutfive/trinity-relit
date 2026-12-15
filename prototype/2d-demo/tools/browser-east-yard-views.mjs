import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const west='sw_yard',east='se_yard',deck='front_deck',north='ne_yard',bedroom='bedroom';
const passages={
  [west]:{e:[[421,92],[465,92],east,[60,144]]},
  [east]:{w:[[34,149],[16,144],west,[425,99]],n:[[181,61],[181,16],deck,[157,226]]},
  [deck]:{s:[[156,236],[155,273],east,[184,85]],n:[[194,54],[194,16],north,[183,228]]},
  [north]:{s:[[184,234],[184,272],deck,[190,54]]},
};
const points={
  [east]:{house:[[129,94],[71,59]],wall:[[236,189],[239,229]],deck:[[226,87],[256,42]],path:[[108,160],[73,143]]},
  [deck]:{deck:[[198,155],[230,172]],path:[[167,233],[142,250]]},
  [north]:{house:[[142,119],[59,125]],wall:[[283,104],[285,39]],deck:[[226,234],[252,238]],path:[[174,165],[143,188]]},
};

export async function playEastYardViews({load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,shot,walkWithKeys}){
  const touch=device==='touch',file=join(process.env.PLAYED_SW_YARD_DIR||join(evidence,'t192-southwest-yard-verified'),device+'-inside-southwest-yard.json');
  const baseline=JSON.parse(await readFile(file)).engine.state;
  const checkpoint=name=>saveReload(name,undefined,{},baseline);
  async function reached(before,command,room){
    const end=await until(s=>s.lastCommand===command&&s.room===room&&s.turns===before.turns+1,command+' '+room);
    assert.equal(end.desertClock.seconds-before.desertClock.seconds,15);assert.equal(end.score,before.score);assert.deepEqual(end.inventory,before.inventory);
    return end;
  }
  async function road(dir){
    const before=await state(),[near,portal,room,foot]=passages[before.room][dir];
    await point(...near);await until(s=>!s.navigation.path.length,'靠近院中路口');
    if(touch)await point(...portal);else await walkWithKeys(before.room,[portal]);
    const end=await reached(before,dir,room);assert.deepEqual([end.player.x,end.player.y],foot);
    await drain();records.push({from:before.room,command:dir,to:room,turn:end.turns});
  }
  async function selectGlasses(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');
    const item=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await item.tap();else await item.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function use(command,at,{to,answer,focus,name}={}){
    if(focus!==undefined)await selectGlasses();
    if(touch&&(await state()).room===north&&command==='look at deck through binoculars'){
      const stage=await page.locator('canvas').boundingBox(),kit=await page.locator('#hand-kit').boundingBox();
      assert.ok(kit&&kit.y>=stage.y+stage.height-1,'手中栏位于竖屏画面下方');
      await shot('hand-kit-clear-of-northeast-deck');
      const held=await state();await click('#held-item');
      await reached(held,'examine binoculars',north);
      const lines=await drain();records.push({room:north,command:'examine binoculars',lines});
      await click('#clear-hand');assert.ok(!(await state()).heldItem);
      await selectGlasses();
    }
    const before=await state(),room=to??before.room;
    const target=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(target,before.room+' 实物 '+command);
    const [feet,hit,near]=at;
    if(touch){
      const receiver=await page.locator('canvas').evaluate((canvas,[x,y])=>{
        const bounds=canvas.getBoundingClientRect();
        const node=document.elementFromPoint(bounds.left+x*bounds.width/480,bounds.top+y*bounds.height/288);
        return node===canvas?'canvas':node?.id||node?.tagName;
      },hit);
      assert.equal(receiver,'canvas',before.room+' 实物不应被界面遮挡 '+command);
      await point(...hit);
    }else if(command.endsWith('outside door')&&focus===undefined)await point(...hit);
    else{
      await point(...(near||feet));await until(s=>!s.navigation.path.length,'走近目标 '+target.label);
      if(near)await walkWithKeys(before.room,[feet]);
      const here=await until(()=>true,'门槛结算');
      if(here.room===before.room&&here.turns===before.turns){
        assert.equal(here.nearby,target.label);await page.keyboard.press('f');
      }
    }
    const end=await reached(before,command,room);
    if(focus!==undefined){
      await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.05,'望远镜取景');
      assert.equal(await page.locator('.location').isVisible(),false);
    }
    if(name)await shot(name);const lines=await drain();
    if(answer)assert.match(lines.join(' '),answer);
    if(focus!==undefined){
      assert.match(lines.join(' '),/近了许多/);
      assert.equal(lines.some(l=>l.includes('调好焦距')),focus);
    }
    records.push({room:before.room,to:room,command,turn:end.turns,lines});
  }
  async function observe(noun,{focus,answer}={}){
    const room=(await state()).room;
    const command=focus===undefined?'examine '+noun:'look at '+noun+' through binoculars';
    await use(command,points[room][noun],{answer,focus,name:room+'-'+noun+(focus===undefined?'-direct':'-lens')});
  }

  await load(file);if((await state()).heldItem)await click('#clear-hand');
  await road('e');await checkpoint('first-inside-southeast-yard');
  await observe('house',{answer:/北.+平台|平台.+北/});
  await observe('wall',{answer:/三四英尺|三四尺/});
  await observe('path',{answer:/石墙|围墙/});
  await observe('deck',{answer:/看不清/});
  await observe('deck',{focus:true});
  await road('n');const atDeck=await checkpoint('first-on-front-deck');await observe('deck',{focus:false});
  await observe('path',{focus:true});await load(atDeck);
  await road('n');const northeast=await checkpoint('first-inside-northeast-yard');
  await observe('deck',{focus:false});await observe('wall',{focus:true});await observe('path',{focus:true});await observe('house',{focus:true});
  await road('s');await road('s');await observe('house',{focus:false});await road('w');
  await load(northeast);
  if((await state()).heldItem)await click('#clear-hand');
  await use('look at outside door through binoculars',[[136,148],[90,144]],{focus:true,name:'closed-door-lens'});
  await click('#clear-hand');
  await use('open outside door',[[112,168],[90,154]]);
  await use('look at outside door through binoculars',[[136,148],[100,134]],{focus:false,name:'open-door-lens'});
  await click('#clear-hand');
  await use('w',[[94,170],[86,148],[115,167]],{to:bedroom});
  await checkpoint('inside-bedroom-from-yard');
  await use('close outside door',[[419,177],[441,145]]);
  await use('open outside door',[[416,158],[434,138]]);
  await use('e',[[435,155],[430,141],[412,157]],{to:north});
  await road('s');await road('s');await road('w');
}
