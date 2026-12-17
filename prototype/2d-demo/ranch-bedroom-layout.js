// Coordinates refer to the room paintings at their 480 × 288 game size.
const views = {
  bedroom: [
    {
      id: 'floor', label: '木地板', command: 'examine floor', feet: [104, 241],
      polygons: [[[73, 252], [135, 250], [137, 257], [72, 260]]],
    },
  ],
  spare_room: [
    {
      id: 'floor', label: '木地板', command: 'examine floor', feet: [311, 225],
      polygons: [[[289, 239], [331, 238], [334, 245], [289, 247]]],
    },
    {
      id: 'bathroom-frame', label: '北侧门框', command: 'examine bathroom', feet: [257, 77],
      polygons: [[[249, 9], [256, 9], [256, 54], [249, 57]]],
    },
    {
      id: 'bedroom-frame', label: '东侧门框', command: 'examine bedroom', feet: [390, 126],
      polygons: [[[412, 102], [417, 97], [417, 134], [412, 146]]],
    },
  ],
  bathroom: [
    {
      id: 'floor', label: '木地板', command: 'examine floor', feet: [314, 201],
      polygons: [[[291, 216], [334, 215], [338, 223], [290, 225]]],
    },
  ],
  nw_room: [
    {
      id: 'kitchen-frame', label: '南侧门框', command: 'examine kitchen', feet: [186, 229],
      polygons: [[[194, 246], [203, 246], [204, 261], [198, 260]]],
    },
  ],
  se_room: [
    {
      id:'kitchen-frame',label:'厨房门框',command:'examine kitchen',feet:[65,142],
      polygons:[[[39,104],[45,96],[45,149],[40,160]]],
    },
  ],
};

export function bedroomViewHotspots(state,heldItem) {
  const glasses=heldItem==='binoculars'&&state.has('binoculars');
  return (views[state.room] || []).map(view => {
    const focus=glasses&&view.id==='floor'&&state.room!=='bathroom';
    const label=focus?'举镜观察':'观察';
    return {
      id: state.room + ':' + view.id, kind: 'ranch_yard_view', label: view.label,
      baked: true, x: view.feet[0], y: view.feet[1], radius: 17,
      physicalHint: label, pointerShape: {kind: 'polygons', polygons: view.polygons, priority: 0},
      actions: [{label, command: focus?'look at floor through binoculars':view.command}],
    };
  });
}

export function drawBedroomMarkDetail(ctx, loadImage, portrait = false) {
  return drawRoomDetail(ctx,loadImage('./assets/ranch-bedroom-v1.png'),[46,43,162,84],portrait?288:270,portrait,false);
}

export function drawRanchMapDetail(ctx,loadImage,portrait=false){
  return drawRoomDetail(ctx,loadImage('./assets/ranch-spare_room-v1.png'),[290,12,64,41],portrait?222:204,portrait,true);
}

function drawRoomDetail(ctx,plate,[sx,sy,sw,sh],width,portrait,left){
  if (!plate || !plate.naturalWidth || !plate.naturalHeight) return false;

  // Keep the painting and traveller visible on the opposite side of the detail.
  const scaleX = plate.naturalWidth / 480, scaleY = plate.naturalHeight / 288;
  const height=width*sh/sw;
  const x = left?12:468 - width, y = portrait ? 16 : 9;
  ctx.save();
  ctx.fillStyle = '#25251c';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.strokeStyle = '#b79b71';
  ctx.lineWidth = .7;
  ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);
  ctx.drawImage(plate, sx * scaleX, sy * scaleY, sw * scaleX, sh * scaleY, x, y, width, height);
  ctx.restore();
  return true;
}
