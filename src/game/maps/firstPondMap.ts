import { missingCanonicalTerrainRequirements, type TerrainKey } from '../assets/terrainCatalog';
import { resolveFirstPondMapOffset } from './firstPondMapAdjustments';
import { pondBuildRules, validatePondMap } from './pondRules';

export type PondMapPlacement = {
  key: TerrainKey;
  tileX: number;
  tileY: number;
  offsetX: number;
  offsetY: number;
};

const G: TerrainKey = 'new5_tile_00';
const W: TerrainKey = 'new5_tile_01';

export const firstPondMapName = 'Pond Ring 03';
export const firstPondMapDescription =
  'Rule-driven 10 x 10 grass ring with a 6 x 6 water core. The right and bottom pond corners are still provisional because the source folder does not include dedicated corner pieces for those positions.';

export const firstPondMapLayout = [
  [G, G, G, G, G, G, G, G, G, G],
  [G, 'new5_tile_03', 'new2_tile_06', 'new2_tile_07', 'new2_tile_06', 'new2_tile_07', 'new2_tile_06', 'new2_tile_07', 'new1_tile_00', G],
  [G, 'new5_tile_06', W, W, W, W, W, W, 'new5_tile_07', G],
  [G, 'new2_tile_05', W, W, W, W, W, W, 'new2_tile_03', G],
  [G, 'new2_tile_04', W, W, W, W, W, W, 'new2_tile_02', G],
  [G, 'new5_tile_06', W, W, W, W, W, W, 'new5_tile_07', G],
  [G, 'new2_tile_05', W, W, W, W, W, W, 'new2_tile_03', G],
  [G, 'new2_tile_04', W, W, W, W, W, W, 'new2_tile_02', G],
  [G, 'new5_tile_04', 'new2_tile_01', 'new2_tile_01', 'new2_tile_01', 'new2_tile_01', 'new2_tile_01', 'new2_tile_01', 'new1_tile_01', G],
  [G, G, G, G, G, G, G, G, G, G],
] as const satisfies readonly (readonly TerrainKey[])[];

export const firstPondMapWidth = firstPondMapLayout[0].length;
export const firstPondMapHeight = firstPondMapLayout.length;
export const firstPondMapWaterCoreWidth = Math.max(firstPondMapWidth - 4, 0);
export const firstPondMapWaterCoreHeight = Math.max(firstPondMapHeight - 4, 0);

export const firstPondMapPlacements: PondMapPlacement[] = firstPondMapLayout.flatMap((row, tileY) =>
  row.map((key, tileX) => {
    const offset = resolveFirstPondMapOffset(key, tileX, tileY);

    return {
      key,
      tileX,
      tileY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
  }),
);

export const firstPondMapTileCount = firstPondMapPlacements.length;
export const firstPondMapUniqueTileCount = new Set(firstPondMapPlacements.map((placement) => placement.key)).size;
export const firstPondMapRules = [...pondBuildRules];
export const firstPondMapMissingRequirements = [...missingCanonicalTerrainRequirements];
export const firstPondMapValidationIssues = validatePondMap(firstPondMapLayout);


