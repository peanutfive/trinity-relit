import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pointerTarget} from '../interaction-targets.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {exitDistance,isBlocked} from '../world.js';

const shore='south_reservoir',yard='front_yard',deck='front_deck';
const companion='companion:roadrunner',bag='inventory',beak='roadrunner_beak';

export async function playBirdGesture({device,evidence,state,page,point,until,menu,click,walk,walkWithKeys,approaches,
  saveReload,load,shot,drain,records}){
  const touch=device==='touch';
  const source=join(evidence,'t222-publish',device+'-both-recovered-after-fetch.json');
  const baseline=JSON.parse(await readFile(source)).engine.state;
  assert.equal(baseline.room,shore);
  assert.equal(baseline.itemLoc.bandage,bag);
  assert.equal(baseline.itemLoc.ruby,bag);
  const save=(name,where)=>saveReload(name,undefined,{ruby:where},baseline);

  async function inventory(where){
    const s=await state(),bird=s.objects.find(o=>o.id===companion);
    assert.ok(bird);
    assert.equal(s.roadrunner.birdRoom,s.room);
    assert.ok(s.inventory.includes('bandage'));
    assert.equal(s.inventory.includes('ruby'),where===bag);
    assert.equal(bird.visualOptions.beakItem==='ruby',where===beak);
    assert.equal(s.objects.filter(o=>o.itemId==='ruby').length,Number(where===s.room));
    assert.equal(s.score,baseline.score);
  }

  async function useObject(obj){
    assert.ok(obj);
    if(touch)return point(obj.pointerShape.x,obj.pointerShape.y);
    const s=await state();
    if(s.nearby!==obj.label){
      const layout=activeSceneLayout(s.room,s),sign=s.routeMarker;
      const offsets=[[0,8],[-9,9],[9,9],[-13,1],[13,1],[0,14],[-15,-3],[15,-3],[-22,12],[22,12]];
      const foot=offsets.map(([dx,dy])=>[obj.x+dx,obj.y+dy]).find(([x,y])=>!isBlocked(layout,x,y)
        &&!pointerTarget(s.objects,{x,y})
        &&(obj.id===companion||!s.exits.some(exit=>exitDistance(exit,{x,y})<=exit.radius+5))
        &&!(sign&&x>=sign.left&&x<=sign.left+sign.width&&y>=sign.top&&y<=sign.top+sign.height));
      if(foot){await point(...foot);await until(s=>!s.navigation.path.length,'走到物体旁');}
      if((await state()).nearby!==obj.label)await walkWithKeys(s.room,[[obj.x,obj.y]]);
    }
    assert.equal((await state()).nearby,obj.label,'F 对准'+obj.id);
    await page.keyboard.press('f');
  }

  async function command(input,expected,{next,cost=1,to,photo,reply}={}){
    const before=await state();
    await input();
    const after=await until(s=>[expected].flat().includes(s.lastCommand)&&s.turns===before.turns+cost&&s.room===(to||before.room),String(expected));
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,cost*15);
    assert.equal(after.score,before.score);
    if(photo){
      const frame=await until(s=>s.narrative.currentEvent==='companion_exchange'&&s.narrative.elapsed>=s.narrative.duration*.48,'等待动作 '+photo);
      assert.equal(frame.dialogue,null);
      assert.equal(await page.locator('#dialogue').isVisible(),false);
      await shot(photo);
    }
    const lines=[];
    if(next){
      for(let i=0;i<10&&!await page.locator(next).isVisible();i++){
        await until(s=>s.mode==='dialogue','等候选项');
        lines.push((await state()).dialogue.text);
        await click('#next');
      }
      assert.ok(await page.locator(next).isVisible(),next);
      if(next==='#bird-show-ruby'){
        const choices=await page.locator('#choices button:visible').evaluateAll(nodes=>nodes.map(node=>{
          const r=node.getBoundingClientRect();
          return [node.id,document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')?.id];
        }));
        for(const [id,hit] of choices)assert.equal(hit,id,'查看走鹃后能直接点击每个选项');
        const canvas=await page.locator('canvas').boundingBox(),panel=await page.locator('#dialogue').boundingBox();
        const scene=await state(),bird=scene.objects.find(o=>o.id===companion);
        for(const [label,actor,halfWidth,height] of [['人物',scene.player,8,36],['走鹃',bird,14,18]]){
          const left=canvas.x+(actor.x-halfWidth)*canvas.width/480,right=canvas.x+(actor.x+halfWidth)*canvas.width/480;
          const top=canvas.y+(actor.y-height)*canvas.height/288,bottom=canvas.y+actor.y*canvas.height/288;
          assert.ok(right<panel.x||left>panel.x+panel.width||bottom<panel.y||top>panel.y+panel.height,
            '互动面板不应遮住'+label+'从头部到脚点的画面');
        }
        await shot('front-yard-bird-choices');
      }
    }else lines.push(...await drain());
    if(reply)assert.match(lines.join('\n'),reply,after.lastCommand);
    records.push({command:after.lastCommand,room:after.room,turn:after.turns,delta:cost,time:after.desertClock.display,lines});
    return after.lastCommand;
  }
  async function address(commandText,opts){
    const bird=(await state()).objects.find(o=>o.id===companion);
    return command(()=>useObject(bird),commandText,opts);
  }
  async function choice(id,text,opts){
    await address('examine roadrunner',{next:id});
    await command(()=>click(id),text,opts);
  }
  async function equipRuby(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const ruby=page.getByRole('button',{name:'红宝石',exact:true});
    if(touch)await ruby.tap();else await ruby.click();
    assert.equal((await state()).heldItem,'ruby');
  }
  async function checkDrop(label){
    const scene=await state(),item=scene.objects.find(o=>o.itemId==='ruby');
    const exit=scene.exits.find(e=>e.dir==='se'),bird=scene.objects.find(o=>o.id===companion);
    const roadClearance=exitDistance(exit,item),actorClearance=Math.hypot(item.x-scene.player.x,item.y-scene.player.y);
    const birdClearance=Math.hypot(item.x-bird.x,item.y-bird.y);
    records.push({object:label,x:item.x,y:item.y,player:[scene.player.x,scene.player.y],roadClearance,actorClearance,birdClearance});
    assert.ok(roadClearance>=36,'宝石避开返回南岸的路口');
    assert.ok(actorClearance>=18,'宝石未被人物遮挡');
    assert.ok(birdClearance>=18,'宝石未被走鹃遮挡');
    return item;
  }
  await load(source);
  approaches[shore]={nw:[[100,143],[80,118],[62,92],[49,69],[40,48],[29,20]]};
  await walk('nw',yard,'se',{moves:1});await inventory(bag);
  const arrived=await save('front-yard-before-gestures',bag);
  await choice('#bird-show-ruby','show ruby to roadrunner',{photo:'show-without-giving',reply:/点.*头/});
  await inventory(bag);
  await choice('#bird-pet','pet roadrunner',{photo:'pet-roadrunner',reply:/蹭.*腿/});
  await choice('#bird-call','call roadrunner',{cost:0,photo:'call-roadrunner',reply:/咯咯|叽喳/});
  await choice('#bird-listen','listen to roadrunner',{reply:/一声不吭/});
  await inventory(bag);

  await load(arrived);await equipRuby();
  await address('give ruby to roadrunner');
  if((await state()).heldItem)await click('#clear-hand');
  await inventory(beak);await save('front-yard-ruby-before-pointing',beak);
  await choice('#bird-inspect-ruby','examine ruby',{next:'#bird-point-ruby'});
  await command(()=>click('#bird-point-ruby'),'point at ruby',{photo:'point-at-ruby-in-beak'});
  await inventory(yard);
  await checkDrop('ruby released from beak');
  await save('front-yard-pointed-ruby',yard);
  await choice('#bird-point-ruby','point at ruby',{photo:'point-at-ground-ruby'});
  await inventory(yard);
  const groundItem=()=>state().then(s=>s.objects.find(o=>o.itemId==='ruby'));
  const item=await checkDrop('ruby delivered from ground');
  assert.ok(Math.hypot(item.x-(await state()).player.x,item.y-(await state()).player.y)<65,'走鹃将物品衔回身边');
  await shot('ground-ruby-after-pointing');
  const picked=await command(()=>useObject(item),['examine ruby','take ruby']);
  if(picked==='examine ruby')await command(async()=>useObject(await groundItem()),'take ruby');
  await inventory(bag);
  await command(()=>point(142,113),'w',{to:deck});
  await inventory(bag);await save('front-deck-after-bird-gestures',bag);
}
