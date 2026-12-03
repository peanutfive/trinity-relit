import {mesaDoorView} from './chasm-bridge.js';
import { ROOMS } from './pacific-mesa-story.js';
import { pacificFloor } from './pacific-layout.js';
import { passageHotspots } from './scene-passages.js';

export function getPacificPassages(state) {
  const layout=pacificFloor(state.room,state);
  const portals=passageHotspots(state,layout,ROOMS[state.room]);
  if(state.room!=='scaffold' || !mesaDoorView(state).modern)return portals;

  if(mesaDoorView(state).insideClosed){
    portals.push({id:'scaffold:door',kind:'mesa_door',x:163,y:112,radius:30,baked:true,
      ...layout.passageVisuals.in,actions:[{label:'观察白门',command:'examine white door'}]});
  }
  return portals;
}
