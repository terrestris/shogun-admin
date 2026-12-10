import { isEmpty } from 'ol/extent';
import { ProjectionLike, transformExtent } from 'ol/proj';
import OlSourceVectorTile from 'ol/source/VectorTile';

/** Use the bounds already resolved from the style source or its TileJSON document. */
export const getVectorTileExtent = (source: OlSourceVectorTile, projection: ProjectionLike) => {
  const extent = source.getTileGrid()?.getExtent();
  const sourceProjection = source.getProjection();
  if (!extent || !sourceProjection || !extent.every(Number.isFinite) || isEmpty(extent)) {
    return undefined;
  }

  return transformExtent(extent, sourceProjection, projection);
};
