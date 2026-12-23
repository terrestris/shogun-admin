import type { Map as MapLibreMap } from 'maplibre-gl';
import { transformExtent } from 'ol/proj';

import { getMapLibreExtent } from './getMapLibreExtent';

describe('getMapLibreExtent', () => {
  const createMap = (sources: Record<string, object>, resolvedSources: Record<string, object> = {}) => ({
    getStyle: () => ({ sources }),
    getSource: (id: string) => resolvedSources[id]
  }) as Pick<MapLibreMap, 'getStyle' | 'getSource'>;

  it('uses bounds resolved from a referenced TileJSON document', () => {
    const bounds = [6, 47, 15, 55];
    const map = createMap({ germany: { type: 'vector', url: 'https://example.com/tiles.json' } }, {
      germany: { bounds }
    });

    expect(getMapLibreExtent(map, 'EPSG:3857'))
      .toEqual(transformExtent(bounds, 'EPSG:4326', 'EPSG:3857'));
  });

  it('combines inline bounds across multiple sources', () => {
    const map = createMap({
      west: { type: 'vector', bounds: [6, 47, 10, 52] },
      east: { type: 'vector', bounds: [10, 49, 15, 55] }
    });

    expect(getMapLibreExtent(map, 'EPSG:4326')).toEqual([6, 47, 15, 55]);
  });

  it('prefers resolved bounds over the style specification', () => {
    const map = createMap({ germany: { bounds: [-180, -85, 180, 85] } }, {
      germany: { bounds: [6, 47, 15, 55] }
    });

    expect(getMapLibreExtent(map, 'EPSG:4326')).toEqual([6, 47, 15, 55]);
  });

  it('returns no extent when bounds are absent or invalid', () => {
    const map = createMap({
      missing: { type: 'vector' },
      nonFinite: { bounds: [0, 0, Infinity, 55] },
      reversed: { bounds: [15, 55, 6, 47] },
      incomplete: { bounds: [6, 47] }
    });

    expect(getMapLibreExtent(map, 'EPSG:3857')).toBeUndefined();
  });
});
