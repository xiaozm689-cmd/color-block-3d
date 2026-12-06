export const CELL_SIZE = 1.1;

export const COLORS = {
  red: 0xef4444,
  blue: 0x2563eb,
  green: 0x15803d,
  yellow: 0xeab308,
  orange: 0xf97316,
  cyan: 0x7dd3fc
};

export const LEVELS = [
  {
    time: 75,
    cols: 6,
    rows: 7,
    blocked: [
      {x:0,y:3},{x:5,y:3},
      {x:0,y:4},{x:5,y:4}
    ],
    gates: [
      {side:'top',pos:2,len:2,color:'cyan',count:5},
      {side:'bottom',pos:2,len:2,color:'cyan',count:5},
      {side:'left',pos:1,len:2,color:'cyan',count:4},
      {side:'right',pos:1,len:2,color:'cyan',count:6}
    ],
    blocks: [
      {x:0,y:0,w:1,h:2,color:'blue'},
      {x:1,y:0,w:1,h:2,color:'green'},
      {x:2,y:0,w:2,h:1,color:'yellow'},
      {x:4,y:0,w:1,h:2,color:'green'},
      {x:5,y:0,w:1,h:2,color:'green'},
      {x:2,y:1,w:1,h:2,color:'red'},
      {x:3,y:1,w:1,h:2,color:'red'},
      {x:0,y:2,w:1,h:1,color:'yellow'},
      {x:1,y:2,w:1,h:1,color:'blue'},
      {x:4,y:2,w:1,h:1,color:'yellow'},
      {x:5,y:2,w:1,h:1,color:'orange'},
      {x:2,y:3,w:2,h:1,color:'cyan'},
      {x:2,y:4,w:2,h:1,color:'cyan'},
      {x:0,y:5,w:1,h:2,color:'blue'},
      {x:1,y:5,w:1,h:2,color:'blue'},
      {x:2,y:5,w:1,h:2,color:'orange'},
      {x:3,y:5,w:1,h:2,color:'orange'},
      {x:4,y:5,w:1,h:2,color:'blue'},
      {x:5,y:5,w:1,h:2,color:'orange'}
    ]
  },
  {
    time: 60,
    cols: 5,
    rows: 6,
    blocked: [],
    gates: [
      {side:'top',pos:1,len:3,color:'red',count:3},
      {side:'bottom',pos:1,len:3,color:'blue',count:3},
      {side:'left',pos:2,len:2,color:'yellow',count:2},
      {side:'right',pos:2,len:2,color:'green',count:2}
    ],
    blocks: [
      {x:0,y:0,w:2,h:1,color:'blue'},
      {x:2,y:0,w:1,h:2,color:'yellow'},
      {x:3,y:0,w:2,h:1,color:'green'},
      {x:0,y:1,w:1,h:2,color:'red'},
      {x:1,y:1,w:1,h:2,color:'green'},
      {x:3,y:1,w:2,h:1,color:'red'},
      {x:2,y:2,w:2,h:1,color:'blue'},
      {x:0,y:3,w:2,h:1,color:'yellow'},
      {x:2,y:3,w:1,h:2,color:'red'},
      {x:3,y:3,w:2,h:2,color:'blue'}
    ]
  }
];