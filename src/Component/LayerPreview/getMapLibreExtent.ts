import type { Map as MapLibreMap } from 'maplibre-gl';
import { createEmpty, extend, isEmpty } from 'ol/extent';
import { ProjectionLike, transformExtent } from 'ol/proj';

/** Read the bounds already loaded by MapLibre, including referenced TileJSON. */
export const getMapLibreExtent = (
  map: Pick<MapLibreMap, 'getStyle' | 'getSource'>,
  projection: ProjectionLike
) => {
  const extent = createEmpty();
  const sources = map.getStyle()?.sources ?? {};
  for (const [id, specification] of Object.entries(sources)) {
    const source = map.getSource(id);
    const bounds = source && 'bounds' in source && source.bounds
      ? source.bounds
      : 'bounds' in specification ? specification.bounds : undefined;
    if (Array.isArray(bounds) && bounds.length === 4 && bounds.every(Number.isFinite) && !isEmpty(bounds)) {
      extend(extent, bounds);
    }
  }

  return isEmpty(extent) ? undefined : transformExtent(extent, 'EPSG:4326', projection);
};
