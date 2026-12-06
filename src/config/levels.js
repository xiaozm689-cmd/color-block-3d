export const PALETTE = {
  green: 0x16a34a,
  yellow: 0xffb629,
  blue: 0x1767ed,
  red: 0xe53945,
  orange: 0xff7926,
  purple: 0x8b5cf6,
  cyan: 0x35d7f4
};

const row = (z, colors, startX=0) => colors.map((color,i)=>({
  id: `b-${z}-${i}`, x:startX+i, z, w:1, h:2, color
}));

export const LEVELS = [
  {
    name: '入门',
    seconds: 75,
    cols: 6,
    rows: 8,
    gates: [
      {id:'top', side:'top', x:2, span:2, color:'cyan', count:8},
      {id:'left', side:'left', z:2, span:2, color:'orange', count:4},
      {id:'right', side:'right', z:2, span:2, color:'cyan', count:9},
      {id:'middle-a', side:'middle', x:2, span:1, color:'cyan', count:5},
      {id:'middle-b', side:'middle', x:3, span:1, color:'cyan', count:5},
      {id:'bottom', side:'bottom', x:2, span:2, color:'cyan', count:8}
    ],
    blocks: [
      ...row(0,['green','yellow','green','yellow','green'],1),
      ...row(2,['yellow','blue','red','blue','yellow','green'],0),
      ...row(6,['orange','blue','orange','blue','orange'],1)
    ]
  },
  {
    name: '进阶',
    seconds: 70,
    cols: 6,
    rows: 8,
    gates: [
      {id:'top', side:'top', x:2, span:2, color:'cyan', count:7},
      {id:'left', side:'left', z:2, span:2, color:'blue', count:4},
      {id:'right', side:'right', z:2, span:2, color:'cyan', count:8},
      {id:'middle-a', side:'middle', x:2, span:1, color:'cyan', count:4},
      {id:'middle-b', side:'middle', x:3, span:1, color:'cyan', count:4},
      {id:'bottom', side:'bottom', x:2, span:2, color:'cyan', count:7}
    ],
    blocks: [
      ...row(0,['blue','green','yellow','green','red'],1),
      ...row(2,['orange','blue','red','green','yellow','blue'],0),
      ...row(6,['yellow','orange','blue','orange','green'],1)
    ]
  }
];

export function cloneLevel(index) {
  const src = LEVELS[Math.min(index, LEVELS.length-1)];
  return {
    ...src,
    blocks: src.blocks.map(b=>({...b})),
    gates: src.gates.map(g=>({...g}))
  };
}