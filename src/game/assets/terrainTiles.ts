import {
  getTerrainDefinition,
  type CoastTag,
  type TerrainCategory,
} from './terrainCatalog';

export type TerrainTile = {
  key: string;
  label: string;
  url: string;
  category: TerrainCategory;
  coastTag?: CoastTag;
  ringCompatible: boolean;
};

const terrainModules = import.meta.glob('../../assets/terrain/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

function formatTerrainLabel(key: string): string {
  return key.replace(/_/g, ' ');
}

export const terrainTiles: TerrainTile[] = Object.entries(terrainModules)
  .map(([path, url]) => {
    const fileName = path.split('/').pop() ?? path;
    const key = fileName.replace(/\.png$/i, '');
    const definition = getTerrainDefinition(key);

    return {
      key,
      label: formatTerrainLabel(key),
      url,
      category: definition.category,
      coastTag: definition.coastTag,
      ringCompatible: definition.ringCompatible,
    };
  })
  .sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
