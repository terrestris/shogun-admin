import { transformExtent } from 'ol/proj';
import OlSourceVectorTile from 'ol/source/VectorTile';
import TileGrid from 'ol/tilegrid/TileGrid';

import { getVectorTileExtent } from './getVectorTileExtent';

describe('getVectorTileExtent', () => {
  const bounds = [6, 47, 15, 55];

  it('uses the projected tile-grid bounds resolved from Mapbox source metadata', () => {
    const extent = transformExtent(bounds, 'EPSG:4326', 'EPSG:3857');
    const source = new OlSourceVectorTile({
      tileGrid: new TileGrid({ extent, resolutions: [1000] })
    });

    expect(getVectorTileExtent(source, 'EPSG:3857')).toEqual(extent);
  });

  it('transforms tile-grid bounds to the preview projection', () => {
    const source = new OlSourceVectorTile({
      projection: 'EPSG:4326',
      tileGrid: new TileGrid({ extent: bounds, resolutions: [1] })
    });

    expect(getVectorTileExtent(source, 'EPSG:3857'))
      .toEqual(transformExtent(bounds, 'EPSG:4326', 'EPSG:3857'));
  });

  it('does not fit a tile grid without an extent', () => {
    const source = new OlSourceVectorTile({
      tileGrid: new TileGrid({ origin: [0, 0], resolutions: [1000] })
    });

    expect(getVectorTileExtent(source, 'EPSG:3857')).toBeUndefined();
  });

  it.each([
    [0, 0, Infinity, Infinity],
    [15, 55, 6, 47],
    [NaN, 47, 15, 55]
  ])('does not fit invalid bounds (%s, %s, %s, %s)', (...extent) => {
    const source = new OlSourceVectorTile({
      tileGrid: new TileGrid({ extent, resolutions: [1000] })
    });

    expect(getVectorTileExtent(source, 'EPSG:3857')).toBeUndefined();
  });
});
