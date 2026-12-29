import {paperItems} from './ranch-paper-items.js';

// The same points are used for the small tabletop, the inset and picking.
// A second row leaves the loose corner at the front of the table clear.
export const wireCurls=[[283,69,.3],[309,67,-.4],[318,71,.1],[294,66,.2]];
export function paperProps(state){
  const ids=paperItems(state).reverse();
  const cols=ids.length<=4?ids.length:Math.ceil(ids.length/2);
  return ids.map((id,i)=>{
    const row=i>=cols;
    const count=row?ids.length-cols:cols;
    const pitch=Math.min(16,46/count);
    const x=300+(i%cols-(count-1)/2)*pitch;
    const y=cols===ids.length?69:row?71:66;
    const scale=id==='spade'?.45:Math.min(.85,2.9/cols);
    return {id,x,y,scale,pitch};
  });
}

export function benchView(command,free){
  if(!['examine workbench','examine paper'].includes(command))return null;
  const paper=command==='examine paper';
  const [start,end]=free;
  const height=paper?36:56;
  const zoom=Math.min(paper?5:4,(end-start-14)/height);
  if(zoom<=0)return null;
  const cx=240,cy=Math.min((start+end)/2,start+height*zoom/2+18);
  const focusY=paper?66:76;
  return {paper,zoom,x:cx-300*zoom,y:cy-focusY*zoom,
    left:cx-36*zoom,top:cy-height*zoom/2,width:72*zoom,height:height*zoom};
}

// This returns an existing dialogue action only. No new verbs or turn costs.
export function benchHit(view,props,point){
  if(!view||point.x<view.left||point.x>view.left+view.width||
     point.y<view.top||point.y>view.top+view.height)return;
  const x=(point.x-view.x)/view.zoom,y=(point.y-view.y)/view.zoom;
  let nearest,best=Infinity;
  for(const o of props){
    const cage=o.id==='cage';
    const dx=(x-o.x)/Math.min(.5*o.pitch,cage?8:7);
    const dy=(y-o.y+(cage?6:3)*o.scale)/(cage?8:5);
    const d=dx*dx+dy*dy;
    if(d<=1 && d<=best){nearest=o;best=d;}
  }
  if(nearest)return 'bench-take-'+nearest.id;
  if(view.paper){
    if(x>=290&&x<=312&&y>=71&&y<=78)return 'paper-edge';
    return;
  }
  if(y>=82&&y<=99&&x>=277&&x<=322)return 'bench-under';
  if(wireCurls.some(([u,v])=>Math.hypot((x-u)/4,(y-v)/2.4)<=1))return 'bench-debris';
  if(x>=274&&x<=326&&y>=62&&y<=76.5)return 'bench-paper';
}
