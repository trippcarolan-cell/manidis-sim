export type TerrainCategory = 'grass' | 'water' | 'coast';
export type CoastTag =
  | 'special'
  | 'pond-top-corner'
  | 'pond-right-corner'
  | 'pond-bottom-corner'
  | 'pond-left-corner'
  | 'pond-top-left-edge'
  | 'pond-top-right-edge'
  | 'pond-bottom-left-edge'
  | 'pond-bottom-right-edge'
  | 'pond-top-left-edge-curve'
  | 'pond-bottom-right-edge-curve'
  | 'pond-bottom-cove'
  | 'pond-bottom-cove-sand'
  | 'pond-top-left-edge-marsh'
  | 'water-peninsula-center'
  | 'water-channel-vertical'
  | 'water-island-center';

export type TerrainDefinition = {
  key: TerrainKey;
  category: TerrainCategory;
  coastTag?: CoastTag;
  ringCompatible: boolean;
  normalizedPixelWidth: number;
};

export const NORMALIZED_TILE_PIXEL_WIDTH = 272;
export const NORMALIZED_TILE_PIXEL_HEIGHT = 288;
const normalizedPixelWidths: Partial<Record<TerrainKey, number>> = {
  new1_tile_00: 252,
  new1_tile_01: 252,
};

export const allTerrainKeys = [
  'new1_tile_00',
  'new1_tile_01',
  'new2_tile_00',
  'new2_tile_01',
  'new2_tile_02',
  'new2_tile_03',
  'new2_tile_04',
  'new2_tile_05',
  'new2_tile_06',
  'new2_tile_07',
  'new3_tile_00',
  'new3_tile_01',
  'new3_tile_02',
  'new3_tile_03',
  'new3_tile_04',
  'new3_tile_05',
  'new3_tile_06',
  'new3_tile_07',
  'new4_tile_00',
  'new4_tile_01',
  'new4_tile_02',
  'new4_tile_03',
  'new4_tile_04',
  'new4_tile_05',
  'new4_tile_06',
  'new4_tile_07',
  'new5_tile_00',
  'new5_tile_01',
  'new5_tile_02',
  'new5_tile_03',
  'new5_tile_04',
  'new5_tile_05',
  'new5_tile_06',
  'new5_tile_07',
] as const;

export type TerrainKey = (typeof allTerrainKeys)[number];

const grassKeys = new Set<TerrainKey>(['new1_tile_00', 'new1_tile_01', 'new4_tile_06', 'new4_tile_07', 'new5_tile_00']);
const waterKeys = new Set<TerrainKey>(['new4_tile_00', 'new5_tile_01']);
const ringCompatibleKeys = new Set<TerrainKey>([
  'new1_tile_00',
  'new1_tile_01',
  'new5_tile_00',
  'new5_tile_01',
  'new2_tile_01',
  'new2_tile_02',
  'new2_tile_03',
  'new2_tile_04',
  'new2_tile_05',
  'new2_tile_06',
  'new2_tile_07',
  'new5_tile_02',
  'new5_tile_03',
  'new5_tile_04',
  'new5_tile_05',
  'new5_tile_06',
  'new5_tile_07',
]);

const coastTags: Partial<Record<TerrainKey, CoastTag>> = {
  new2_tile_00: 'special',
  new2_tile_01: 'pond-bottom-left-edge',
  new2_tile_02: 'pond-bottom-right-edge',
  new2_tile_03: 'pond-bottom-right-edge',
  new2_tile_04: 'pond-top-left-edge',
  new2_tile_05: 'pond-top-left-edge',
  new2_tile_06: 'pond-top-right-edge',
  new2_tile_07: 'pond-top-right-edge',
  new3_tile_00: 'pond-top-left-edge-curve',
  new3_tile_01: 'pond-bottom-right-edge-curve',
  new3_tile_02: 'pond-bottom-cove',
  new3_tile_03: 'pond-bottom-right-edge-curve',
  new3_tile_04: 'pond-top-left-edge-curve',
  new3_tile_05: 'pond-bottom-right-edge-curve',
  new3_tile_06: 'pond-bottom-cove',
  new3_tile_07: 'pond-bottom-cove-sand',
  new4_tile_01: 'water-peninsula-center',
  new4_tile_02: 'water-channel-vertical',
  new4_tile_03: 'water-island-center',
  new4_tile_04: 'pond-bottom-cove-sand',
  new4_tile_05: 'pond-top-left-edge-marsh',
  new5_tile_02: 'pond-top-corner',
  new5_tile_03: 'pond-top-corner',
  new5_tile_04: 'pond-left-corner',
  new5_tile_05: 'pond-top-left-edge',
  new5_tile_06: 'pond-top-left-edge',
  new5_tile_07: 'pond-bottom-right-edge',
};

export const terrainCatalog: Record<TerrainKey, TerrainDefinition> = Object.fromEntries(
  allTerrainKeys.map((key) => {
    const category: TerrainCategory = grassKeys.has(key) ? 'grass' : waterKeys.has(key) ? 'water' : 'coast';

    return [
      key,
      {
        key,
        category,
        coastTag: category === 'coast' ? coastTags[key] ?? 'special' : undefined,
        ringCompatible: ringCompatibleKeys.has(key),
        normalizedPixelWidth: normalizedPixelWidths[key] ?? NORMALIZED_TILE_PIXEL_WIDTH,
      },
    ];
  }),
) as Record<TerrainKey, TerrainDefinition>;

export function getTerrainDefinition(key: string): TerrainDefinition {
  const definition = terrainCatalog[key as TerrainKey];
  if (!definition) {
    throw new Error(`Unknown terrain tile: ${key}`);
  }

  return definition;
}

export const missingCanonicalTerrainRequirements = [
  {
    category: 'coast' as const,
    coastTag: 'pond-right-corner' as const,
    description:
      "Missing a right-corner pond tile: water should sit on the tile's left/front side so the pond can form its screen-right point.",
  },
  {
    category: 'coast' as const,
    coastTag: 'pond-bottom-corner' as const,
    description:
      "Missing a bottom-corner pond tile: water should sit on the tile's back/top side so the pond can form its screen-bottom point.",
  },
];


