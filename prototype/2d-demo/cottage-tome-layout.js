// The physical page, corner and support share one painted prop. The floor
// points are reachable even when the pedestal blocks the player's feet.
export const TOME_ART = './assets/cottage-tome-v1.webp';
export const TOME_FOOTPRINT = {x:350,y:207,w:29,h:10};

export function cottageTomeHotspots(){
  const ellipse=(x,y,rx,ry,priority)=>({kind:'ellipse',x,y,rx,ry,priority});
  return [
    {id:'cottage:tome',kind:'cottage_tome',label:'摊开的大书',x:333,y:211,depthY:217,radius:27,
      pointerShape:ellipse(364,191,24,9,2),
      actions:[{label:'端详书册',command:'examine tome'},{label:'阅读书页',command:'read tome'}]},
    {id:'cottage:tome-leaf',kind:'cottage_tome_leaf',label:'书页一角',x:333,y:211,radius:27,baked:true,pointerOnly:true,
      pointerShape:ellipse(385,191,6,6,3),actions:[{label:'翻一页',command:'turn page'}]},
    {id:'cottage:pedestal',kind:'cottage_pedestal',label:'木基座',x:362,y:229,radius:21,baked:true,
      pointerShape:ellipse(365,205,19,5,2),actions:[{label:'观察基座',command:'examine pedestal'}]},
  ];
}

export function drawCottageTome(ctx,loadImage){
  const image=loadImage(TOME_ART);
  if(!image)return;
  const width=56,height=width*image.naturalHeight/image.naturalWidth;
  ctx.drawImage(image,365-width/2,217-height,width,height);
}
