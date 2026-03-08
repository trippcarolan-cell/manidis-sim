import type { TerrainKey } from '../assets/terrainCatalog';
import { ISO_TILE_HEIGHT, ISO_TILE_WIDTH } from '../iso';

export type TileOffset = {
  x: number;
  y: number;
};

// Base spacing for the whole map grid.
// Make these larger to push every tile farther apart.
// Example double-spacing values: 440 and 228.
export const firstPondMapGlobalSpacingX = ISO_TILE_WIDTH+30;
export const firstPondMapGlobalSpacingY = ISO_TILE_HEIGHT+40;

// Debug labels to help identify cells while adjusting.
// In map-only mode, each tile will show its tileX,tileY coordinates.
export const firstPondMapShowCellLabels = true;
export const firstPondMapShowTileKeys = true;
export const firstPondMapLabelsMapOnlyOnly = true;

export const firstPondMapTileOffsets: Partial<Record<TerrainKey, Partial<TileOffset>>> = {
  // Move every instance of a tile key.
  // Example:
  new2_tile_03: { x: -0, y: -8 },
  new5_tile_06: { x: -8, y: 8 },
  new2_tile_07: { x: -8, y: -0 },
  new5_tile_07: { x: -8, y: 0 },
  new1_tile_01: { x: -0, y: -50 },
  new1_tile_00: { x: 0, y: -50 },


};

export const firstPondMapCellOffsets: Record<string, Partial<TileOffset>> = {
  // Move one specific cell after the tile-level offset.
  // Key format: 'tileX,tileY'
  // Example:
  // '3,5': { x: 1, y: -2 },
};

export function resolveFirstPondMapOffset(tileKey: TerrainKey, tileX: number, tileY: number): TileOffset {
  const tileOffset = firstPondMapTileOffsets[tileKey];
  const cellOffset = firstPondMapCellOffsets[`${tileX},${tileY}`];

  return {
    x: (tileOffset?.x ?? 0) + (cellOffset?.x ?? 0),
    y: (tileOffset?.y ?? 0) + (cellOffset?.y ?? 0),
  };
}

