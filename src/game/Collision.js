export function isCellOccupied(level, gx, gy, ignoreBlock, activeBlocks) {
  if (gx < 0 || gy < 0 || gx >= level.cols || gy >= level.rows) return true;
  if (level.blocked.some(cell => cell.x === gx && cell.y === gy)) return true;
  for (const block of activeBlocks) {
    if (block === ignoreBlock) continue;
    if (
      gx >= block.x && gx < block.x + block.w &&
      gy >= block.y && gy < block.y + block.h
    ) return true;
  }
  return false;
}

export function canPlaceAt(level, block, nx, ny, activeBlocks) {
  for (let dx = 0; dx < block.w; dx++) {
    for (let dy = 0; dy < block.h; dy++) {
      if (isCellOccupied(level, nx + dx, ny + dy, block, activeBlocks)) return false;
    }
  }
  return true;
}

export function moveBlockToward(level, block, targetGX, targetGY, activeBlocks) {
  while (block.x !== targetGX) {
    const stepX = block.x + Math.sign(targetGX - block.x);
    if (canPlaceAt(level, block, stepX, block.y, activeBlocks)) block.x = stepX;
    else break;
  }
  while (block.y !== targetGY) {
    const stepY = block.y + Math.sign(targetGY - block.y);
    if (canPlaceAt(level, block, block.x, stepY, activeBlocks)) block.y = stepY;
    else break;
  }
}