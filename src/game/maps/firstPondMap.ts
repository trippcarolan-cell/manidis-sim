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

export const savedFirstPondMapName = 'Pond Ring 03 (Saved 10 x 10)';
export const savedFirstPondMapDescription =
  'Saved reference for the current 10 x 10 ring map before the default layout was expanded to 14 x 14.';
export const savedFirstPondMapLayout = [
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

const firstPondMapSize = 14;
const topEdgePattern: readonly TerrainKey[] = ['new2_tile_06', 'new2_tile_07'];
const leftEdgePattern: readonly TerrainKey[] = ['new5_tile_06', 'new2_tile_05', 'new2_tile_04'];
const rightEdgePattern: readonly TerrainKey[] = ['new5_tile_07', 'new2_tile_03', 'new2_tile_02'];
const bottomEdgePattern: readonly TerrainKey[] = ['new2_tile_01'];
const cornerPieces = {
  topLeft: 'new5_tile_03',
  topRight: 'new1_tile_00',
  bottomLeft: 'new5_tile_04',
  bottomRight: 'new1_tile_01',
} as const satisfies Record<'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight', TerrainKey>;

function repeatPattern(pattern: readonly TerrainKey[], length: number): TerrainKey[] {
  return Array.from({ length }, (_value, index) => pattern[index % pattern.length]);
}

function buildExpandedFirstPondMapLayout(): TerrainKey[][] {
  const layout: TerrainKey[][] = [];
  const innerSpan = firstPondMapSize - 4;
  const topEdge = repeatPattern(topEdgePattern, innerSpan);
  const leftEdge = repeatPattern(leftEdgePattern, innerSpan);
  const rightEdge = repeatPattern(rightEdgePattern, innerSpan);
  const bottomEdge = repeatPattern(bottomEdgePattern, innerSpan);

  layout.push(Array.from({ length: firstPondMapSize }, () => G));
  layout.push([G, cornerPieces.topLeft, ...topEdge, cornerPieces.topRight, G]);

  for (let innerRow = 0; innerRow < innerSpan; innerRow += 1) {
    layout.push([G, leftEdge[innerRow], ...Array.from({ length: innerSpan }, () => W), rightEdge[innerRow], G]);
  }

  layout.push([G, cornerPieces.bottomLeft, ...bottomEdge, cornerPieces.bottomRight, G]);
  layout.push(Array.from({ length: firstPondMapSize }, () => G));

  if (layout.length !== firstPondMapSize || layout.some((row) => row.length !== firstPondMapSize)) {
    throw new Error('Expanded first pond map did not build to the expected 14 x 14 footprint.');
  }

  return layout;
}

export const firstPondMapName = 'Pond Ring 04';
export const firstPondMapDescription =
  'Rule-driven 14 x 14 grass ring with a 10 x 10 water core. It preserves the same provisional screen-right and screen-bottom corner pieces used in the saved 10 x 10 map.';

export const firstPondMapLayout: readonly (readonly TerrainKey[])[] = buildExpandedFirstPondMapLayout();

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

