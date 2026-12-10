import './LayerPreview.less';

import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { GlobalOutlined } from '@ant-design/icons';
import { MapLibreLayer } from '@geoblocks/ol-maplibre-layer';

import { Alert, Modal, ModalProps, Spin, Tooltip } from 'antd';
import Logger from 'js-logger';
import _get from 'lodash/get';
import _isNil from 'lodash/isNil';
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs';
import OlLayerImage from 'ol/layer/Image';
import OlLayer from 'ol/layer/Layer';
import OlLayerTile from 'ol/layer/Tile';
import OlMap from 'ol/Map';
import { transformExtent } from 'ol/proj';
import OlSourceImage from 'ol/source/Image';
import OlSourceImageWMS from 'ol/source/ImageWMS';
import OlSourceOSM from 'ol/source/OSM';
import OlSourceTileImage from 'ol/source/TileImage';
import OlSourceTileWMS from 'ol/source/TileWMS';
import OlSourceVector from 'ol/source/Vector';
import OlSourceVectorTile from 'ol/source/VectorTile';
import OlView from 'ol/View';
import { useTranslation } from 'react-i18next';

import LayerUtil from '@terrestris/ol-util/dist/LayerUtil/LayerUtil';
import Layer from '@terrestris/shogun-util/dist/model/Layer';
import SHOGunApplicationUtil from '@terrestris/shogun-util/dist/parser/SHOGunApplicationUtil';
import { getBearerTokenHeader } from '@terrestris/shogun-util/dist/security/getBearerTokenHeader';

import useSHOGunAPIClient from '../../Hooks/useSHOGunAPIClient';

import { getMapLibreExtent } from './getMapLibreExtent';
import { getVectorTileExtent } from './getVectorTileExtent';
import MapComponent from './MapComponent/MapComponent';

import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

function isWmsLayer(layer?: OlLayer): layer is OlLayerImage<OlSourceImageWMS> | OlLayerTile<OlSourceTileWMS> {
  if (_isNil(layer)) {
    return false;
  }
  const source = layer.getSource();
  return source instanceof OlSourceImageWMS || source instanceof OlSourceTileWMS;
}

export interface LayerPreviewProps extends ModalProps {
  layer: Layer;
}

export const LayerPreview: React.FC<LayerPreviewProps> = ({
  layer,
  ...passThroughProps
}) => {
  const [loading, setLoading] = useState(false);
  const [addLayerError, setAddLayerError] = useState<string>();
  const [extentError, setExtentError] = useState<string>();
  const [loadLayerError, setLoadLayerError] = useState<string>();
  const [visible, setVisible] = useState(false);
  const [previewLayer, setPreviewLayer] = useState<OlLayer>();

  const { t } = useTranslation();

  const client = useSHOGunAPIClient();

  const parser = useMemo(() => {
    return new SHOGunApplicationUtil({
      client: client
    });
  }, [client]);

  const map = useMemo(() => {
    return new OlMap({
      layers: [
        new OlLayerTile({
          source: new OlSourceOSM()
        })
      ],
      target: '',
      view: new OlView({
        center: [0, 0],
        zoom: 0
      })
    });
  }, []);

  const addLayer = useCallback(async () => {
    if (!layer || !map) {
      return;
    }

    try {
      const projection = map.getView().getProjection();
      let useCapabilites = true;
      // for preconfigured WMTS layers we need not fetch the capabilities document,
      // as we already have all the information we need in the sourceConfig
      if (layer.type === 'WMTS'
        && !_isNil(_get(layer.sourceConfig, 'wmtsLayerName'))
        && !_isNil(_get(layer.sourceConfig, 'tileGrid'))
        && !_isNil(_get(layer.sourceConfig, 'urls'))
      ) {
        useCapabilites = false;
      }

      const olLayer = await parser.parseLayer(layer, projection, useCapabilites);
      const layers = map.getAllLayers();
      layers
        .filter(l => l.get('shogunId') === layer.id)
        .forEach(l => map.removeLayer(l));

      if (_isNil(olLayer) || !(olLayer instanceof OlLayer)) {
        throw new Error('The parser did not return a supported preview layer');
      }

      const source = olLayer.getSource();

      if (_isNil(source)) {
        throw new Error('The parsed preview layer has no source');
      }

      if (source instanceof OlSourceImage) {
        const imageSource = source as OlSourceImage;
        imageSource.on('imageloaderror', () => {
          setLoadLayerError(t('LayerPreview.loadLayerErrorMsg'));
        });

        imageSource.on('imageloadend', () => setLoadLayerError(undefined));
      }

      if (source instanceof OlSourceTileImage || source instanceof OlSourceVectorTile) {
        const tileImageSource = source;
        tileImageSource.on('tileloaderror', () => {
          setLoadLayerError(t('LayerPreview.loadLayerErrorMsg'));
        });

        tileImageSource.on('tileloadend', () => setLoadLayerError(undefined));
      }

      if (source instanceof OlSourceVector) {
        const vectorSource = source as OlSourceVector<any>;
        vectorSource.on('featuresloaderror', () => {
          setLoadLayerError(t('LayerPreview.loadLayerErrorMsg'));
        });

        vectorSource.on('featuresloadend', () => setLoadLayerError(undefined));
      }
      map.addLayer(olLayer);
      setPreviewLayer(olLayer);
    } catch (e) {
      Logger.error(e);
      setAddLayerError(t('LayerPreview.addLayerErrorMsg'));
    }
  }, [map, layer, parser, t]);

  const zoomToLayer = useCallback(async () => {
    // The modal mounts its map lazily. Wait for both parsing and target attachment.
    if (!previewLayer || !map.getTargetElement()) {
      return;
    }

    try {
      // Refresh the viewport before fitting; the modal may have just become visible.
      map.updateSize();
      setLoading(true);
      setExtentError(undefined);

      const olLayer = previewLayer;
      const tileSource = olLayer.getSource();

      if (olLayer instanceof MapLibreLayer) {
        // MapLibre resolves style/TileJSON metadata asynchronously after target attachment.
        if (!olLayer.loaded || !olLayer.mapLibreMap) {
          return;
        }
        const extent = getMapLibreExtent(olLayer.mapLibreMap, map.getView().getProjection());
        if (extent) {
          map.getView().fit(extent, { padding: [20, 20, 20, 20], maxZoom: 18 });
        } else {
          setExtentError(t('LayerPreview.extentErrorMsg'));
        }
      } else if (tileSource instanceof OlSourceVectorTile) {
        const extent = getVectorTileExtent(tileSource, map.getView().getProjection());
        if (extent) {
          map.getView().fit(extent, { padding: [20, 20, 20, 20], maxZoom: 18 });
        } else {
          setExtentError(t('LayerPreview.extentErrorMsg'));
        }
      } else if (isWmsLayer(olLayer)) {
        let extent = await LayerUtil.getExtentForLayer(olLayer, {
          headers: olLayer.get('useBearerToken') ? {
            ...getBearerTokenHeader(client?.getKeycloak())
          } : {}
        });
        extent = transformExtent(extent, 'EPSG:4326', map.getView().getProjection());
        map.getView().fit(extent);
      } else if (olLayer?.getSource() instanceof OlSourceVector) {
        const source = olLayer.getSource() as OlSourceVector;
        source.on('addfeature', () => {
          const sourceExtent = source.getExtent();
          if (_isNil(sourceExtent)) {
            return;
          }
          map.getView().fit(sourceExtent);
        });
      } else {
        setExtentError(t('LayerPreview.extentNotSupportedErrorMsg'));
      }
    } catch (e) {
      Logger.error(e);
      setExtentError(t('LayerPreview.extentErrorMsg'));
    } finally {
      setLoading(false);
    }
  }, [map, previewLayer, client, t]);

  useEffect(() => {
    if (!(previewLayer instanceof MapLibreLayer)) {
      return;
    }
    const onLoad = () => {
      zoomToLayer();
    };
    previewLayer.addEventListener('load', onLoad);
    return () => previewLayer.removeEventListener('load', onLoad);
  }, [previewLayer, zoomToLayer]);

  useEffect(() => {
    setAddLayerError(undefined);
    setExtentError(undefined);
  }, [layer]);

  useEffect(() => {
    addLayer();
  }, [addLayer]);

  const onClick = () => {
    setVisible(true);
  };

  const onCancel = () => {
    setVisible(false);
  };

  return (
    <>
      <Tooltip
        title={t('LayerPreview.tooltipTitle')}
      >
        <GlobalOutlined
          className="layer-preview-button"
          onClick={onClick}
        />
      </Tooltip>
      <Modal
        className="layer-preview-modal"
        title={t('LayerPreview.title', {
          layerName: layer.name
        })}
        open={visible}
        onCancel={onCancel}
        footer={false}
        {...passThroughProps}
        afterOpenChange={open => {
          if (open) {
            zoomToLayer();
          }
          passThroughProps.afterOpenChange?.(open);
        }}
      >
        {
          (addLayerError || extentError || loadLayerError) && (
            <Alert
              message={
                <ul>
                  {
                    [
                      addLayerError,
                      extentError,
                      loadLayerError
                    ]
                      .filter(error => !!error)
                      .map(error => <li key={error}>{error}</li>)
                  }
                </ul>
              }
              type="warning"
              showIcon
            />
          )
        }
        <Spin
          spinning={loading}
        >
          <MapComponent
            id="preview-map"
            map={map}
            onRender={zoomToLayer}
          />
        </Spin>
      </Modal>
    </>
  );
};

export default LayerPreview;
