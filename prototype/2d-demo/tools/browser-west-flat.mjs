import assert from 'node:assert/strict';

const flat='highway_western_desert',road='tower_south_highway';

// Start with the full exports made after crossing the eastern flat.
export async function playWestFlat(ctx,route){
  const {state,load,act,sign,tick,mark,help,sprint,preview,check,follow}=ctx;
  const reload=async file=>{await load(file);await tick(540);};
  const free=(m,spots)=>{
    for(const [x,y] of spots)assert.ok(x<m.left||x>m.left+m.width||y<m.top||y>m.top+m.height,
      m.text+' 遮住 '+x+','+y);
  };
  const ridge=[[354,98],[413,101],[219,186]];
  if(route==='--track-west-shoulder'){
    await check(18795,423,181);
    await help(/西边.*三处/,'west-shoulder');
    for(const [out,edge,landing,back,home] of [
      ['nw',[51,113],[346,235],'se',[94,148]],
      ['w',[5,178],[424,176],'e',[56,176]],
      ['sw',[13,277],[348,153],'ne',[56,232]],
    ]){
      if(out!=='nw')await reload();
      const m=await preview(out,edge,/西侧荒地.*分/,'out-'+out);
      free(m,[[65,122],[16,176],[29,258],[155,100]]);
      await act('run '+out,follow(...edge),flat,{cost:10});
      await check(18945,...landing);
      await mark('west-'+out);await tick(540);
      await help(/东北、正东和东南.*塔南公路/,'inland-'+out);
      const returnSign=await sign(back,/塔南公路.*分/);
      free(returnSign,[...ridge,[378,261],[463,176],[379,123]]);
      await sprint(back,null,road,20);
      await check(19245,...home);
      await mark('returned-'+back);
    }
    return;
  }
  if(route==='--track-west-skyline'){
    await preview('sw',[29,258],/西侧荒地/);
    await sprint('sw',null,flat);
    await check(18945,348,153);
    const highGround=await mark('tower-bearing');await tick(540);
    for(const [id,xy] of [['tower',ridge[0]],['mountains',ridge[1]],['path',ridge[2]]]){
      await act('examine '+id,xy,flat);
    }
    await check(18990);
    for(const [dir,xy] of [['n',[231,114]],['w',[6,176]],['nw',[71,113]]]){
      const m=await preview(dir,xy,/去向不定/,'uncertain-'+dir);
      assert.equal(m.exit.possibleTargets.length,2);
      free(m,ridge);
    }
    await reload(highGround);
    await preview('e',[475,183],/塔南公路.*分/,'east-edge');
    await act('e',[475,183],road,{cost:30});
    await check(19395,56,176);
    await mark('walked-east');
    return;
  }
  const south='south_of_tower',bend='tower_crossroads_highway',fork='tower_far_south_highway';
  if(route==='--track-west-tower'){
    await check(18495);
    await help(/西南.*沙地/,'south-of-tower');
    await preview('sw',[76,279],/西侧荒地/,'cross-west');
    await sprint('sw',null,flat);
    await check(18645,348,153);
    await help(/塔影.*东北.*回到塔南。/,'back-by-tower');
    await sign('ne',/塔南 ·/);
    await mark('from-south');await tick(540);
    await sprint('ne',null,south,20);
    await check(18945,134,238);
    await mark('south-again');
    return;
  }
  if(route==='--track-west-bend'||route==='--track-west-late'){
    const late=route==='--track-west-late';
    if(!late){
      await check(18795);
      await sprint('s',[94,246],fork);
    }
    await check(late?19245:18945);
    await sprint('nw',[95,133],bend);
    await check(late?19395:19095);
    await help(/北、东北和正东.*西侧荒地/,'northern-turn');
    const start=await mark('bend');
    const ways=[
      ['n',[221,113],[240,239],'s',[230,158]],
      ['ne',[397,112],[139,236],'sw',[348,151]],
      ['e',[475,159],[57,176],'w',[424,171]],
    ];
    for(const [dir,p,there,back,home] of ways){
      await reload(start);
      const m=await preview(dir,p,late?/来不及折返/:/至少跑一程/,'bend-'+dir);
      free(m,[[290,99],[417,99],[273,202],[229,121],[378,123],[463,171]]);
      if(late&&dir!=='e')continue;
      await sprint(dir,null,flat);
      await check(late?19545:19245,...there);
      await help(/往南、西南或正西.*路口东南公路/,'return-bend-'+back);
      await sign(back,late?/赶路也来不及/:/路口东南公路.*分/);
      await mark('from-bend-'+dir);await tick(540);
      if(late)return;
      await sprint(back,null,bend,20);
      await check(19545,...home);
      await mark('back-to-bend-'+back);
    }
    return;
  }
  const flank='sw_of_tower',paved='tower_southwest_road',crossing='tower_desert_crossroads';
  const junction='junction_western_desert';
  const circuit=async (from,seconds,ways,places,clue,destination=flat)=>{
    const first=await mark('origin');
    for(const [dir,edge,arrival,back,home] of ways){
      await reload(first);
      const marker=await preview(dir,edge,/西侧荒地.*(分|至少跑一程)/,'gravel-'+dir);
      free(marker,places);
      await act('run '+dir,follow(...edge),destination,{cost:10});
      await check(seconds+150,...arrival);
      await help(clue,'back-'+back);
      await ctx.map(new Set((await ctx.saved()).visited),'map-'+dir,null,[[from,destination]]);
      await sign(back,/分/);
      const there=await mark('flat-'+dir);await tick(540);
      if(from===fork && dir==='w'){
        for(const [item,pos] of [['tower',[284,101]],['mountains',[370,103]],['path',[214,196]]]){
          await act('examine '+item,pos,destination);
        }
        await check(seconds+195);
        for(const [d,p] of [['n',[215,113]],['w',[6,125]]]){
          const m=await preview(d,p,/去向不定/,'fork-'+d);
          assert.equal(m.exit.possibleTargets.length,2);
        }
        const m=await preview('se',[408,278],/可能无路.*分/,'uncertain-southeast');
        free(m,[[284,101],[370,103],[214,196],[395,268]]);
        await reload(there);
      }
      await sprint(back,null,from,20);
      await check(seconds+450,...home);
      await mark('returned-'+back);
    }
  };
  if(route==='--track-west-junction'){
    await check(18795);
    await sprint('s',[94,246],fork);
    await check(18945);
    await circuit(fork,18945,[
      ['w',[6,179],[423,140],'e',[58,164]],
      ['sw',[75,279],[351,142],'ne',[124,239]],
    ],[[239,96],[360,96],[93,261],[16,164]],/东或东北.*南部公路岔口/,junction);
    return;
  }
  if(route==='--track-west-rocks'){
    await check(19095);
    await circuit(bend,19095,[
      ['s',[218,280],[224,153],'n',[236,239]],
      ['sw',[74,276],[351,142],'ne',[120,237]],
      ['w',[8,187],[423,140],'e',[56,173]],
    ],[[290,99],[417,99],[273,202],[236,273],[92,259],[17,173]],/北、东北或正东.*弯道/,junction);
    return;
  }
  if(route==='--track-west-south'){
    await check(18945);
    await circuit(crossing,18945,[
      ['s',[259,281],[224,153],'n',[245,237]],
    ],[[426,62],[298,69],[302,103],[245,275],[303,168]],/向北.*十字路口/,junction);
    return;
  }
  await check(18495);
  await sprint('w',[55,170],flank);
  if(route==='--track-west-flank'){
    await check(18645);
    await circuit(flank,18645,[
      ['s',[153,281],[239,154],'n',[174,236]],
      ['se',[357,231],[114,152],'nw',[312,212]],
    ],[[422,61],[316,66],[301,123],[218,131],[165,185],[168,274],[350,226]],/北或西北.*塔西南/);
    return;
  }
  await sprint('sw',[63,237],paved);
  if(route==='--track-west-road'){
    await check(18795);
    await circuit(paved,18795,[
      ['e',[475,162],[57,176],'w',[422,180]],
      ['se',[466,276],[114,152],'nw',[434,234]],
      ['s',[216,278],[239,154],'n',[237,236]],
    ],[[429,66],[387,67],[278,125],[180,191],[461,173],[447,267],[237,275]],/北、西北和正西.*西南公路/);
    return;
  }
  if(route==='--track-west-crossing'){
    await sprint('sw',[62,239],crossing);
    await check(18945);
    await circuit(crossing,18945,[
      ['e',[474,171],[57,176],'w',[422,159]],
    ],[[426,62],[298,69],[302,103],[460,159],[303,168]],/小径向西.*十字路口/);
    return;
  }
  assert.fail(route);
}
