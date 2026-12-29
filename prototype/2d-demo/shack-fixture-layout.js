// Only the bases occupy floor space. A traveller behind a fixture can
// still walk below its painted outline, and step over the loose cables.
export const fixtureFootprints=[
  {x:192,y:198,w:52,h:12},
  {x:278,y:197,w:38,h:10},
];

export function fixtureHotspots(){
  return [
    {id:'shack:sphere',kind:'shack_fixture',baked:true,label:'球体',
      x:177,y:205,radius:13,faceAt:[218,174],focusPoint:[218,174],
      pointerShape:{kind:'ellipse',x:218,y:174,rx:26,ry:26,priority:1,touchBottom:202},
      actions:[{label:'查看球体',command:'examine sphere'}]},
    {id:'shack:enclosure',kind:'shack_fixture',baked:true,label:'接线箱',
      x:335,y:211,radius:13,faceAt:[298,185],focusPoint:[298,185],
      pointerShape:{kind:'polygon',points:[[278,169],[285,165],[316,166],[316,201],[312,207],[278,207]],
        priority:1,touchPadding:2},
      actions:[{label:'查看接线箱',command:'examine box'}]},
    {id:'shack:cables',kind:'shack_fixture',baked:true,label:'电缆',
      x:260,y:179,radius:12,faceAt:[261,201],focusPoint:[261,201],
      pointerShape:{kind:'polygon',points:[[243,191],[253,192],[264,190],[277,187],[277,201],
        [265,205],[253,205],[243,201]],priority:1,touchPadding:2},
      actions:[{label:'查看电缆',command:'examine cables'}]},
  ];
}
