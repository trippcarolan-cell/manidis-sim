import { getTerrainDefinition, type CoastTag } from '../assets/terrainCatalog';

export type PondRuleIssue = {
  tileX?: number;
  tileY?: number;
  key?: string;
  message: string;
};

export const pondBuildRules = [
  'The ring pond template must be a square at least 5 x 5.',
  'The outer ring must always be grass.',
  'The inner ring must always be coast.',
  'The full interior core must always be water.',
  'Each coast tile in the inner ring must match its screen-relative pond position tag.',
  'Straight half-water coast tiles must never be used in pond corner slots.',
  'All tile rendering must normalize to the shared 272px footprint width.',
] as const;

function getExpectedCoastTag(
  tileX: number,
  tileY: number,
  lastIndex: number,
): Exclude<CoastTag, 'special'> | null {
  const innerMin = 1;
  const innerMax = lastIndex - 1;

  if (tileX === innerMin && tileY === innerMin) {
    return 'pond-top-corner';
  }
  if (tileX === innerMax && tileY === innerMin) {
    return 'pond-right-corner';
  }
  if (tileX === innerMax && tileY === innerMax) {
    return 'pond-bottom-corner';
  }
  if (tileX === innerMin && tileY === innerMax) {
    return 'pond-left-corner';
  }
  if (tileY === innerMin && tileX > innerMin && tileX < innerMax) {
    return 'pond-top-right-edge';
  }
  if (tileX === innerMin && tileY > innerMin && tileY < innerMax) {
    return 'pond-top-left-edge';
  }
  if (tileX === innerMax && tileY > innerMin && tileY < innerMax) {
    return 'pond-bottom-right-edge';
  }
  if (tileY === innerMax && tileX > innerMin && tileX < innerMax) {
    return 'pond-bottom-left-edge';
  }

  return null;
}

export function validatePondMap(layout: readonly (readonly string[])[]): PondRuleIssue[] {
  const issues: PondRuleIssue[] = [];
  const height = layout.length;
  const width = layout[0]?.length ?? 0;

  if (width !== height || width < 5) {
    issues.push({ message: 'The ring pond validator expects a square layout that is at least 5 x 5.' });
    return issues;
  }

  for (const row of layout) {
    if (row.length !== width) {
      issues.push({ message: 'Map rows must all be the same width.' });
      return issues;
    }
  }

  const lastIndex = width - 1;
  const innerMin = 1;
  const innerMax = lastIndex - 1;

  for (let tileY = 0; tileY < height; tileY += 1) {
    for (let tileX = 0; tileX < width; tileX += 1) {
      const key = layout[tileY][tileX];
      const definition = getTerrainDefinition(key);
      const isOuterRing = tileX === 0 || tileY === 0 || tileX === lastIndex || tileY === lastIndex;
      const expectedCoastTag = getExpectedCoastTag(tileX, tileY, lastIndex);
      const isWaterCore = tileX > innerMin && tileX < innerMax && tileY > innerMin && tileY < innerMax;

      if (isOuterRing && definition.category !== 'grass') {
        issues.push({ tileX, tileY, key, message: 'Outer ring tile is not grass.' });
      }

      if (expectedCoastTag) {
        if (definition.category !== 'coast') {
          issues.push({ tileX, tileY, key, message: 'Inner-ring tile is not coast.' });
          continue;
        }

        if (!definition.ringCompatible) {
          issues.push({ tileX, tileY, key, message: 'Coast tile is not tagged for the deterministic ring-map rules.' });
          continue;
        }

        if (definition.coastTag !== expectedCoastTag) {
          issues.push({
            tileX,
            tileY,
            key,
            message: `Expected coast tag ${expectedCoastTag} but found ${definition.coastTag ?? 'none'}.`,
          });
        }
      }

      if (isWaterCore && definition.category !== 'water') {
        issues.push({ tileX, tileY, key, message: 'Water-core tile is not all water.' });
      }
    }
  }

  return issues;
}
