import Phaser from 'phaser';

export const ISO_TILE_WIDTH = 220;
export const ISO_TILE_HEIGHT = 114;

export function isoToScreen(
  tileX: number,
  tileY: number,
  originX: number,
  originY: number,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT,
): { x: number; y: number } {
  return {
    x: originX + (tileX - tileY) * (tileWidth / 2),
    y: originY + (tileX + tileY) * (tileHeight / 2),
  };
}

function getDiamondPoints(
  centerX: number,
  centerY: number,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT,
): Phaser.Math.Vector2[] {
  return [
    new Phaser.Math.Vector2(centerX, centerY - tileHeight / 2),
    new Phaser.Math.Vector2(centerX + tileWidth / 2, centerY),
    new Phaser.Math.Vector2(centerX, centerY + tileHeight / 2),
    new Phaser.Math.Vector2(centerX - tileWidth / 2, centerY),
  ];
}

export function drawIsoGuide(
  graphics: Phaser.GameObjects.Graphics,
  cols: number,
  rows: number,
  originX: number,
  originY: number,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT,
): void {
  graphics.clear();
  graphics.lineStyle(1, 0x27414d, 0.85);

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const screen = isoToScreen(col, row, originX, originY, tileWidth, tileHeight);
      graphics.strokePoints(getDiamondPoints(screen.x, screen.y, tileWidth, tileHeight), true);
    }
  }
}

export function fillIsoCell(
  graphics: Phaser.GameObjects.Graphics,
  tileX: number,
  tileY: number,
  originX: number,
  originY: number,
  color: number,
  alpha: number,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT,
): void {
  const screen = isoToScreen(tileX, tileY, originX, originY, tileWidth, tileHeight);
  graphics.fillStyle(color, alpha);
  graphics.fillPoints(getDiamondPoints(screen.x, screen.y, tileWidth, tileHeight), true);
  graphics.lineStyle(2, 0x9be8ff, 0.9);
  graphics.strokePoints(getDiamondPoints(screen.x, screen.y, tileWidth, tileHeight), true);
}
