// A marker is a travel button. Keep the ground just inside neighbouring
// entrances available for walking, including alternate paths from one room.
export function approachBoxes(scene, routes, dir) {
  const other = new Set(routes.filter(r => !r.interactionOnly && r.dir !== dir).map(r => r.dir));
  // Some narrow walkways still bend between the arrival and the exit.
  // Keep the label off the remaining footsteps, including its own approach.
  const boxes = [...(scene.exitLabelClearance ?? [])];
  for (const source of Object.values(scene.sourceArrivals ?? {})) {
    for (const {x, y, entrance} of [source, ...Object.values(source.byDirection ?? {})]) {
      if (other.has(entrance) && Number.isFinite(x) && Number.isFinite(y)) {
        boxes.push({left:x - 14, right:x + 14, top:y - 14, bottom:y + 14});
      }
    }
  }
  return boxes;
}

// Keep a narrow sign on the unused ground beside the road. Retain each
// duration as one unit, and attach the arrow to its direction.
export function narrowMarkerLines(text,measure,limit){
  const lines=[];
  const parts=text.replace(/([东西南北]+) · (\S+) ([→↓])/,'$1 $3 · $2').split(' · ');
  for(const part of parts){
    const last=lines.at(-1);
    if(last && measure(last+' · '+part)<=limit){
      lines[lines.length-1]+=' · '+part;
      continue;
    }
    if(measure(part)<=limit){lines.push(part);continue;}
    for(const word of part.split(' ')){
      let line='';
      for(const ch of word){
        if(line && measure(line+ch)>limit){lines.push(line);line='';}
        line+=ch;
      }
      if(line)lines.push(line);
    }
  }
  return lines;
}

export function placeRouteMarker({left, top, width, height, minEdge, maxLeft, maxTop}, obstacles, approaches) {
  let best, distance = Infinity;
  function consider(x, y, boxes) {
    if (x < minEdge || x > maxLeft || y < minEdge || y > maxTop) return;
    const d = (x - left) ** 2 + (y - top) ** 2;
    if (d >= distance || boxes.some(b => x < b.right && x + width > b.left
      && y < b.bottom && y + height > b.top)) return;
    best = [x, y];
    distance = d;
  }
  function search(boxes) {
    consider(left, top, boxes);
    if (distance === 0) return;
    for (const b of boxes) {
      consider(b.left - width, top, boxes);
      consider(b.right, top, boxes);
      consider(left, b.top - height, boxes);
      consider(left, b.bottom, boxes);
    }
    // A wide time notice can be boxed in on both axes. Before sending it
    // across the whole view, try a sideways step into the next free row.
    if(height<24 || distance<=height*height)return;
    for(const b of boxes){
      for(const x of [b.left-width,b.right]){
        if(x<minEdge || x>maxLeft || (x-left)**2>=distance)continue;
        for(const row of boxes){
          consider(x,row.top-height,boxes);
          consider(x,row.bottom,boxes);
        }
      }
    }
  }
  search(approaches.length ? obstacles.concat(approaches) : obstacles);
  // A crowded painting may lack a free strip. Never sacrifice a marker
  // that was reachable, or draw over the player or an actual exit.
  if (!best && approaches.length) search(obstacles);
  return best;
}
