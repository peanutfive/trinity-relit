import assert from 'node:assert/strict';

const danger='assembly_room',west='nw_room',south='se_room';
const eastward=['e',danger,[392,146],[426,143],[73,161]];
const withdrawWest=['w',west,[73,161],[32,160],[386,143]];
const withdrawSouth=['s',south,[239,231],[239,273],[228,113]];
const event='companion_standoff';
export async function playBirdEncounter({start,save,load,state,shot,device,point,until,walkWithKeys,drain,records,crossRooms}){
  function check(s){
    const inside=s.room===danger;
    assert.ok(s.roadrunner.rubyInBeak);
    assert.equal(s.roadrunner.visible,!inside);
    assert.ok(!s.inventory.includes('ruby')&&!s.objects.some(o=>o.itemId==='ruby'));
    const birds=s.objects.filter(o=>o.id==='companion:roadrunner');
    assert.equal(birds.length,Number(!inside));
    if(inside){
      assert.equal(s.closet.snake,'warning');
      assert.ok(s.objects.some(o=>o.kind==='ranch_snake'));
    }else{
      assert.equal(birds[0].visualOptions.beakItem,'ruby');
      assert.equal(s.roadrunner.birdRoom,s.room);
    }
    assert.ok(!s.flags.includes('ranch_snake_bitten'));
  }
  async function checkpoint(name){
    const file=await save(name);
    const s=await state();check(s);
    assert.notEqual(s.narrative.currentEvent,event,'读档不能重复播放入室演出');
    return file;
  }
  async function cross([command,to,approach,exit,landing],name){
    const before=await state();
    assert.equal(before.mode,'exploring');check(before);
    if(device==='touch'){
      if(Math.hypot(approach[0]-before.player.x,approach[1]-before.player.y)>8){
        await point(...approach);await until(s=>!s.navigation.path.length,'走到门边');
      }
      await point(...exit);
    }else{
      const inputs=await walkWithKeys(before.room,[approach,exit]);
      const key={e:'d',w:'a',s:'s'}[command];
      assert.ok(inputs.some(code=>code.includes(key)),command+' 实际使用方向键');
    }
    const arrived=await until(s=>s.room===to&&s.lastCommand===command,'行走 '+name);
    assert.equal(arrived.turns,before.turns+1);
    assert.equal(arrived.desertClock.seconds,before.desertClock.seconds+15);
    assert.equal(arrived.score,before.score);
    assert.deepEqual(arrived.inventory,before.inventory);
    assert.deepEqual([arrived.player.x,arrived.player.y],landing);
    if(to===danger){
      const first=name==='first';
      const sample=async(seconds,suffix)=>{
        const s=await until(s=>s.narrative.currentEvent===event&&s.narrative.elapsed>=seconds,name+'-'+suffix);
        assert.equal(s.turns,arrived.turns);
        const actors=s.narrative.groundActors.filter(o=>o.kind==='companion_bird');
        assert.equal(actors.length,1);
        const bird=actors[0].visualOptions;
        assert.equal(bird.beakItem,'ruby');
        if(suffix==='airborne')assert.ok(bird.lift>3,'首遇须飞过蛇身');
        if(!first)assert.equal(bird.lift,0,'返访直接退出');
        await shot(name+'-'+suffix);
        return s.narrative.duration;
      };
      const duration=await sample(1.2,'approach');
      assert.ok(first?duration>4:duration<2.5,'第一次对峙比再次遇蛇长');
      if(first){
        await sample(2.1,'airborne');
        await sample(2.6,'pass');
      }
      await sample(duration-(first ? .78 : .45),'retreat');
    }
    const lines=await drain(),after=await state();check(after);
    assert.equal(after.mode,'exploring');
    assert.equal(after.turns,arrived.turns);
    assert.equal(after.desertClock.seconds,arrived.desertClock.seconds);
    assert.match(lines.join(' '),/响尾蛇/);
    if(to===danger)assert.match(lines.join(' '),name==='first'?/走鹃.*猛扑/:/走鹃.*又是/);
    else assert.match(lines.join(' '),/退|避开/);
    await shot(name+'-after-dialogue');
    records.push({from:before.room,to,command,turn:after.turns,delta:1,time:after.desertClock.display,lines});
  }
  const initial=await start('t244-final','cloth-unpocketed','bathroom');
  assert.equal(initial.itemLoc.ruby,'roadrunner_beak');
  assert.equal(initial.itemLoc.bandage,'inventory');
  await crossRooms([['s','spare_room',[236,205],[236,252]],['s',west,[230,235],[230,270]]]);
  await checkpoint('northwest-before-standoff');
  await cross(eastward,'first');
  const first=await checkpoint('west-door-after-standoff');
  await cross(withdrawWest,'west-return');
  await checkpoint('northwest-with-bird');
  await cross(eastward,'repeat');
  await checkpoint('west-door-after-repeat');
  await cross(withdrawSouth,'south-return');
  await checkpoint('southeast-with-bird');
  await load(first,{birdVisible:false});
  await cross(withdrawSouth,'direct-south');
  await checkpoint('southeast-from-first-warning');
}
