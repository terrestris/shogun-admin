import { renderHook } from '@testing-library/react';

import Layer from '@terrestris/shogun-util/dist/model/Layer';

import useExecuteWfsDescribeFeatureType from './useExecuteWfsDescribeFeatureType';

describe('useExecuteWfsDescribeFeatureType', () => {
  const fetchMock = jest.mocked(global.fetch);
  const createLayer = (type: Layer['type'], url = 'https://example.com/ows'): Layer => ({
    name: 'Test layer',
    type,
    sourceConfig: {
      url,
      layerNames: 'test:features'
    }
  });

  beforeEach(() => {
    fetchMock.mockReset();
  });

  it.each<Layer['type']>([
    'MAPBOXSTYLE', 'MVT', 'WMS', 'TILEWMS', 'WMTS', 'XYZ', 'WMSTIME', 'OGC_FEATURES'
  ])('does not request WFS metadata for a %s layer', async type => {
    const { result } = renderHook(() => useExecuteWfsDescribeFeatureType());

    await expect(result.current(createLayer(type))).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not request metadata when a WFS layer has no URL', async () => {
    const { result } = renderHook(() => useExecuteWfsDescribeFeatureType());

    await expect(result.current(createLayer('WFS', ''))).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requests and returns feature metadata for a WFS layer', async () => {
    const metadata = {
      elementFormDefault: 'qualified',
      featureTypes: [{ typeName: 'test:features', properties: [] }],
      targetNamespace: 'https://example.com/test',
      targetPrefix: 'test'
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(metadata)));
    const { result } = renderHook(() => useExecuteWfsDescribeFeatureType());

    await expect(result.current(createLayer('WFS', 'https://example.com/ows?'))).resolves.toEqual(metadata);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe('https://example.com/ows');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      SERVICE: 'WFS',
      REQUEST: 'DescribeFeatureType',
      VERSION: '2.0.0',
      OUTPUTFORMAT: 'application/json',
      TYPENAMES: 'test:features'
    });
  });

  it('rejects unsuccessful WFS responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
    const { result } = renderHook(() => useExecuteWfsDescribeFeatureType());

    await expect(result.current(createLayer('WFS'))).rejects.toThrow();
  });
});