export function isCellOccupied(level,blocks,x,y,ignore){
 if(x<0||y<0||x>=level.cols||y>=level.rows)return true;
 if(level.blocked.some(c=>c.x===x&&c.y===y))return true;
 return blocks.some(b=>b!==ignore&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
}
export function canPlaceAt(level,blocks,block,x,y){
 for(let dx=0;dx<block.w;dx++)for(let dy=0;dy<block.h;dy++)if(isCellOccupied(level,blocks,x+dx,y+dy,block))return false;
 return true;
}
export function moveToward(level,blocks,block,targetX,targetY){
 while(block.x!==targetX){const nx=block.x+Math.sign(targetX-block.x);if(!canPlaceAt(level,blocks,block,nx,block.y))break;block.x=nx;}
 while(block.y!==targetY){const ny=block.y+Math.sign(targetY-block.y);if(!canPlaceAt(level,blocks,block,block.x,ny))break;block.y=ny;}
}