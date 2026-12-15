import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const back='back_yard',nw='nw_ranch',ne='ne_ranch',inside='ne_yard',front='front_yard',deck='front_deck';
const walls={
  [back]:{pair:nw,feet:[239,58],hit:[237,29],command:'examine stone wall'},
  [nw]:{pair:back,feet:[329,91],hit:[335,117]},
  [ne]:{pair:inside,feet:[163,94],hit:[157,121]},
  [inside]:{pair:ne,feet:[283,104],hit:[285,39],command:'examine stone wall'},
  [front]:{pair:deck,feet:[192,211],hit:[142,215]},
  [deck]:{pair:front,feet:[302,131],hit:[349,94],near:[332,141]},
};
const face={[back]:'down',[nw]:'up',[inside]:'down',[ne]:'up',[front]:'right',[deck]:'left'};
const doors=['back_yard_iron_gate_open','ne_yard_outside_door_open','front_deck_left_door_open','front_deck_right_door_open'];
const doorState=flags=>doors.map(id=>flags.includes(id));

export async function playNorthWall({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys,tick}){
  const touch=device==='touch';
  const files=[
    ['t208-verified','hall-after-both-yards',back,[234,153]],
    ['t202-final','first-northeast-perimeter',ne,[249,158]],
    ['t203-front-yard-verified','first-front-yard-from-north',front,[213,167]],
  ];
  let baseline;
  const checkpoint=(name,items={})=>saveReload(name,undefined,items,baseline);
  async function bag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function equip(){if((await state()).heldItem==='binoculars')return;await bag();
    const glasses=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await glasses.tap();else await glasses.click();}
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function ground(at){await point(...at);await until(s=>!s.navigation.path.length,'沿实景走近');}
  async function action(command,send,{to,choice,name,landing}={}){
    const before=await state();await send();
    const after=await until(s=>s.lastCommand===command&&s.turns===before.turns+1&&s.room===(to??before.room),command);
    assert.equal(after.roadrunner.birdRoom,after.room);assert.equal(after.score,before.score);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);
    if(to){assert.deepEqual(after.inventory,before.inventory);assert.deepEqual(doorState(after.flags),doorState(before.flags));}
    if(landing)assert.deepEqual([after.player.x,after.player.y],landing);
    if(name){
      assert.equal(after.navigation.arrival.entrance,null);assert.equal(after.player.facing,face[to]);
      const anim=after.narrative;
      assert.equal(anim.currentEvent,'ranch_wall_vault');assert.equal(anim.sceneRoom,before.room);assert.equal(after.dialogue,null);
      // The takeoff includes the distance from the actual player position. The landing side has a fixed run-out.
      const runOut={[nw]:.5902124,[back]:.6515877,[ne]:.6413955,[inside]:.9698639,[front]:.7458392,[deck]:.8332099};
      const cut=anim.duration-runOut[to];
      const brace=await until(s=>s.narrative.currentEvent==='ranch_wall_vault'&&s.narrative.elapsed>=cut-.205,'支撑墙顶');
      assert.equal(brace.narrative.sceneRoom,before.room);assert.equal(brace.dialogue,null);
      assert.equal(await page.locator('#dialogue').isVisible(),false);await shot(name+'-brace');
      const target=await until(s=>s.narrative.currentEvent==='ranch_wall_vault'&&s.narrative.elapsed>=cut+.185,'落到墙另一侧');
      assert.equal(target.narrative.sceneRoom,to);assert.equal(target.dialogue,null);
      assert.equal(await page.locator('#dialogue').isVisible(),false);await shot(name+'-landing');
      records.push({motion:name,from:before.room,to,brace:brace.narrative.elapsed,landing:target.narrative.elapsed});
    }
    const lines=[];
    if(choice){
      const button=page.locator('#wall-vault');
      for(let i=0;i<8&&!await button.isVisible();i++)await click('#next');
      const label=await button.innerText();assert.match(label,/翻|越/);assert.doesNotMatch(label,/东北|西北|平台|前院|后院/);
    }else lines.push(...await drain());
    records.push({from:before.room,to:after.room,command,turn:after.turns,time:after.desertClock.display,doorState:doorState(after.flags),lines});
  }
  async function vault(name,alternate){
    const before=await state(),spec=walls[before.room],command=spec.command||'examine wall';
    const {hit,feet,near}=alternate||spec;
    const obj=before.objects.find(o=>o.x===feet[0]&&o.y===feet[1]&&o.actions?.some(a=>a.command===command));
    assert.ok(obj,before.room+' 可检查墙 '+command);
    await action(command,async()=>{
      if(touch){await point(...hit);return;}
      const distance=Math.hypot(before.player.x-feet[0],before.player.y-feet[1]);
      if(distance>3){
        if(before.room===deck){
          if(before.player.x<235)await ground([196,121]);
          await walkWithKeys(deck,before.player.x<235?[[225,116],[247,122],[270,126],[286,129],feet]:[[286,129],feet]);
        }
        else{await ground(near||feet);if(near)await walkWithKeys(before.room,[feet]);}
      }
      assert.equal((await state()).nearby,obj.label);await page.keyboard.press('f');
    },{choice:true});
    await action('jump over wall',()=>click('#wall-vault'),{to:spec.pair,landing:walls[spec.pair].landing||walls[spec.pair].feet,name});
  }
  async function recover(){
    const s=await state(),item=s.objects.find(o=>o.itemId==='binoculars');assert.ok(item);
    await action('take binoculars',async()=>{
      if(touch)await point(item.pointerShape.x,item.pointerShape.y);else{
        await ground([item.x+12,item.y+11]);await walkWithKeys(s.room,[[item.x,item.y]]);
        assert.equal((await state()).nearby,item.label);await page.keyboard.press('f');
      }
    });
  }
  async function ramp(up){
    await action(up?'w':'e',()=>point(...(up?[142,113]:[310,136])),{to:up?deck:front,landing:up?[267,125]:[183,124]});
  }
  async function changeDoor(cmd,hit,flag,on){
    await clear();assert.equal((await state()).flags.includes(flag),!on);
    await action(cmd,()=>point(...hit));assert.equal((await state()).flags.includes(flag),on);await tick(550);
  }
  for(const [dir,filename,room,drop] of files){
    const file=join(evidence,dir,device+'-'+filename+'.json');
    baseline=JSON.parse(await readFile(file)).engine.state;await load(file);await clear();
    if(room===back)await action('n',async()=>{
      await ground([237,58]);if(touch)await point(237,17);else await walkWithKeys('hallway',[[237,17]]);
    },{to:back,landing:[236,231]});
    assert.equal((await state()).room,room);
    const start=await checkpoint(room+'-before-north-wall');
    await ground(drop);await equip();await bag();await action('drop binoculars',()=>click('#inventory-drop'));
    await vault(room+'-default-out');const crossed=await checkpoint(room+'-glasses-left-across-wall',{binoculars:room});
    await load(crossed);assert.ok(!(await state()).inventory.includes('binoculars'));await vault(room+'-default-back');await recover();
    await checkpoint(room+'-recovered-on-original-side');await load(start);
    if(room===back){
      await changeDoor('open iron gate',[90,53],doors[0],true);
      await vault('back-west-wall-open-gate',{feet:[53,154],hit:[20,162]});await vault('northwest-open-gate-back');
    }else if(room===ne){
      await vault('northeast-before-opening-door');await changeDoor('open outside door',[90,154],doors[1],true);
      await vault('northeast-yard-open-door-out');await vault('northeast-open-door-back');
    }else{
      await ramp(true);const onDeck=await checkpoint('platform-from-ramp');
      for(const [left,right] of [[true,false],[false,true],[true,true]]){
        await load(onDeck);
        if(left)await changeDoor('open left door',[74,191],doors[2],true);
        if(right)await changeDoor('open right door',[102,75],doors[3],true);
        const stateName='platform-'+Number(left)+Number(right);
        await vault(stateName+'-out');await vault(stateName+'-back');
      }
      await ramp(false);
    }
    await checkpoint(room+'-after-alternate-wall-route');
  }
}
