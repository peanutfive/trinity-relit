const base='base_of_tower',west='west_of_tower',flank='sw_of_tower',sand='tower_southwest_desert';

const flankApproaches={
  n:[[217,137],[214,124],[220,99]],
  ne:[[397,116],[416,107],[440,96]],
  nw:[[91,125],[65,117],[40,111]],
};
const sandSoutheast=[[372,223],[356,243],[371,271]];

// Exercise both circuits from the exported tower-foot save, before the deadline.
export async function playTowerFlank({load,walk,saveReload,shot,approaches}){
  approaches[base].sw=[[148,242],[139,253],[123,260],[101,275]];
  approaches[west].s=[[185,231],[170,249],[164,276]];
  approaches[flank]=flankApproaches;
  approaches[sand]={...approaches[sand],se:sandSoutheast};
  await load();
  await walk('sw',flank,'ne');
  const junction=await saveReload('tower-flank-junction');
  await walk('n',west,'s');
  await walk('s',flank,'n');
  await walk('ne',base,'sw');
  await shot('returned-to-foot');
  await load(junction);
  await walk('nw',sand,'se');
  await saveReload('desert-from-tower-flank');
  await walk('se',flank,'nw',{moves:30});
  await shot('returned-to-flank');
}
