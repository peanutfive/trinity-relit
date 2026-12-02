// On the close painting the hull's lit left rim starts near (336, 81).
// The traveller's enclosing film has a radius of 30 world pixels.
export const hullContact={x:309,y:99,face:'right'};

export function approachingOrbitDoor(age){
  if(age<5 || age>7)return null;
  return [
    {x:183,y:82,scale:.20},
    {x:221,y:95,scale:.53},
    {x:258,y:110,scale:.89},
  ][age-5];
}
