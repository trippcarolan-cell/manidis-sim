import { terrainTiles, type TerrainTile } from './assets/terrainTiles';

type TerrainSelectionListener = (tile: TerrainTile) => void;

const listeners = new Set<TerrainSelectionListener>();
let selectedKey = terrainTiles[0]?.key ?? '';

export function getSelectedTile(): TerrainTile | undefined {
  return terrainTiles.find((tile) => tile.key === selectedKey) ?? terrainTiles[0];
}

export function setSelectedTile(key: string): void {
  const nextTile = terrainTiles.find((tile) => tile.key === key);
  if (!nextTile || nextTile.key === selectedKey) {
    return;
  }

  selectedKey = nextTile.key;
  listeners.forEach((listener) => listener(nextTile));
}

export function subscribeToSelectedTile(listener: TerrainSelectionListener): () => void {
  listeners.add(listener);
  const currentTile = getSelectedTile();
  if (currentTile) {
    listener(currentTile);
  }

  return () => {
    listeners.delete(listener);
  };
}
