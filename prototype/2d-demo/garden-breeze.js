// Root points in the planted borders of each 480 × 288 garden panel.
// The sweep across Broad Walk leaves the runner and the birds unobstructed.
const gardens={
  broad_walk:{beds:[[96,125,17],[121,126,14],[305,179,17],[337,179,15],[76,230,20]],
    lanes:[93,114,120,218,232,240]},
  round_pond:{beds:[[42,131,12],[158,149,17],[347,179,14],[358,183,18],[138,223,18]],
    lanes:[68,84,112,198,207,230]},
  lancaster_gate:{beds:[[87,161,13],[113,170,15],[341,216,20],[357,222,17],[402,203,16]],
    lanes:[76,97,145,186,226,245]},
  lancaster_walk:{beds:[[126,126,14],[301,133,14],[326,135,17],[87,245,18],[114,251,20]],
    lanes:[70,93,147,177,191,224]},
};

const smooth=value=>{
  const t=Math.min(1,Math.max(0,value));
  return t*t*(3-2*t);
};

export function gardenWind(state,story){
  // The command has already set the flag while the bird is still carrying
  // the jewel. Wait for the director's second beat before turning the stems.
  if(story.queued?.includes('wind_reversal'))return -1;
  if(story.currentEvent==='wind_reversal'){
    const t=story.elapsed/story.duration;
    return t<.48 ? -((1-t/.48)**2) : smooth((t-.60)/.40);
  }
  const changed=state.hasFlag?.('wind_changed') ?? (state.flags instanceof Set
    ? state.flags.has('wind_changed') : state.flags?.includes('wind_changed'));
  const gust=story.currentEvent==='umbrella_gust'
    ? smooth((story.elapsed-3.7)/1.1)*(1-smooth((story.elapsed-5.7)/1.8)):0;
  return (changed?1:-1)*(1+.55*gust);
}

function flowerSpike(c,x,y,h,lean,light){
  const tilt=lean*h;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+tilt*.08,y-h*.58,x+tilt,y-h);
  c.strokeStyle='#3d5020';c.lineWidth=.82;c.stroke();
  for(let j=0;j<5;j++){
    const t=1-j*.085,px=x+tilt*t*t+(j%2 ? .52 : -.52),py=y-h*t;
    c.fillStyle=light?'#8f5948':'#523466';c.fillRect(px-.8,py-.6,1.6,1.8);
    c.fillStyle=light?'#ffe0af':'#cd9ccb';c.fillRect(px-.83,py-.8,1.2,1.15);
  }
}

const wrap=(x,width)=>((x%width)+width)%width;
function mote(c,x,y,tilt,length,width,colour){
  c.fillStyle=colour;c.beginPath();c.ellipse(x,y,length,width,tilt,0,Math.PI*2);c.fill();
}

export function drawGardenBreeze(c,room,state,story,time,effects){
  const garden=gardens[room];
  if(!garden)return;
  const wind=gardenWind(state,effects?story:{}),offset=story.leafOffset??0;
  c.save();
  for(const [x,y,h] of garden.beds){
    const flutter=effects ? .08*Math.sin(time*3-x*.035)+.05*Math.sin(time*5-y) : 0;
    const lean=wind*(.34+flutter);
    flowerSpike(c,x,y,h,lean,false);
    flowerSpike(c,x+3,y+.5,h*.74,lean*.83+.09,true);
  }
  if(effects){
    // Use the director's integrated displacement, not time × direction.
    // That keeps each leaf in place as the wind dies, then lifts it again.
    garden.lanes.forEach((ground,i)=>{
      const x=wrap(38+i*89+offset*(1.88+i*.13),504)-12;
      const wave=Math.sin(time*2.9+i*4.8),lift=Math.abs(wind)*(7+wave*4);
      const y=ground-lift,tilt=wave*wind*.58,petal=i%3===2;
      if(room!=='round_pond'||ground>190)
        mote(c,x-lift*.42,ground,-.05,2.1,.57,'#3d281956');
      mote(c,x,y,tilt,petal?1.45:2.5,.96,petal?'#ba6a47':'#585420');
      mote(c,x-.16,y-.36,tilt,petal?1.28:2.3,.62,petal?'#ffdfbc':i%2?'#d9ae39':'#afba56');
    });
    if(room==='round_pond'){
      // Flecks of sunlight slide across open water below the boats.
      for(let i=0;i<7;i++){
        const u=wrap(i*29+offset*.66,163);
        const y=141+(i*7)%13;
        c.globalAlpha=.48*Math.sin(Math.PI*u/163);
        mote(c,249+u,y,-.04,2+i%3,.55,'#ffe8ac');
        mote(c,252+u,y+1.4,-.04,1.5,.35,'#fff7d2');
      }
    }
  }
  c.restore();
}
