import * as topojson from 'topojson-client';
import type { Topology } from 'topojson-specification';
import type { BulletinPage, GeoMapFeature } from '@/types/bulletin';

interface GeoFeatureLike {
  type: 'Feature';
  id?: string | number;
  properties?: Record<string, unknown> | null;
  geometry?: {
    type: string;
    coordinates: unknown;
  } | null;
}

export interface GeoInspection {
  format: 'topojson' | 'geojson';
  objectKeys: string[];
  selectedObjectKey: string;
  propertyKeys: string[];
  suggestedPropertyKey: string;
}

function toFeatureCollection(
  raw: unknown,
  objectKey?: string
): { features: GeoFeatureLike[]; format: 'topojson' | 'geojson'; objectKeys: string[]; selectedObjectKey: string } {
  const obj = raw as Record<string, unknown>;
  if (!obj || typeof obj !== 'object') {
    throw new Error('Arquivo JSON inválido.');
  }

  if (obj.type === 'Topology' && obj.objects && typeof obj.objects === 'object') {
    const topology = obj as unknown as Topology;
    const objectKeys = Object.keys(topology.objects);
    if (objectKeys.length === 0) {
      throw new Error('TopoJSON não possui objetos em "objects".');
    }
    const chosenKey =
      objectKey && topology.objects[objectKey] ? objectKey : objectKeys[0];
    const fc = topojson.feature(topology, topology.objects[chosenKey]) as unknown as {
      type: string;
      features?: GeoFeatureLike[];
    };
    return {
      features: Array.isArray(fc.features) ? fc.features : [],
      format: 'topojson',
      objectKeys,
      selectedObjectKey: chosenKey,
    };
  }

  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    return {
      features: obj.features as GeoFeatureLike[],
      format: 'geojson',
      objectKeys: ['features'],
      selectedObjectKey: 'features',
    };
  }

  if (obj.type === 'Feature') {
    return {
      features: [obj as unknown as GeoFeatureLike],
      format: 'geojson',
      objectKeys: ['features'],
      selectedObjectKey: 'features',
    };
  }

  throw new Error('Formato não reconhecido. Envie um GeoJSON (FeatureCollection) ou TopoJSON (Topology).');
}

export function inspectGeoFile(raw: unknown, objectKey?: string): GeoInspection {
  const { features, format, objectKeys, selectedObjectKey } = toFeatureCollection(
    raw,
    objectKey
  );

  const propSet = new Set<string>();
  for (const feat of features.slice(0, 25)) {
    if (feat.properties && typeof feat.properties === 'object') {
      for (const k of Object.keys(feat.properties)) {
        propSet.add(k);
      }
    }
  }

  const propertyKeys = Array.from(propSet);
  const preferred = ['nome', 'name', 'NM_BAIRRO', 'bairro', 'NM_MUN', 'municipio', 'regiao', 'RA', 'id'];
  const suggestedPropertyKey =
    propertyKeys.find((k) =>
      preferred.some((p) => p.toLowerCase() === k.toLowerCase())
    ) ??
    propertyKeys[0] ??
    '';

  return {
    format,
    objectKeys,
    selectedObjectKey,
    propertyKeys,
    suggestedPropertyKey,
  };
}

function collectRings(geometry: GeoFeatureLike['geometry']): number[][][] {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') {
    return (geometry.coordinates as number[][][]) ?? [];
  }
  if (geometry.type === 'MultiPolygon') {
    const polys = (geometry.coordinates as number[][][][]) ?? [];
    const rings: number[][][] = [];
    for (const poly of polys) {
      for (const ring of poly) {
        rings.push(ring);
      }
    }
    return rings;
  }
  return [];
}

export function getGeoPropertyValues(
  raw: unknown,
  objectKey?: string,
  propertyKey?: string
): string[] {
  if (!propertyKey) return [];
  const { features } = toFeatureCollection(raw, objectKey);
  const values = new Set<string>();
  for (const feat of features) {
    const val = feat.properties?.[propertyKey];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      values.add(String(val).trim());
    }
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function buildGeoMapFeatures(
  raw: unknown,
  objectKey?: string,
  propertyKey?: string,
  filter?: { property?: string; value?: string }
): {
  features: GeoMapFeature[];
  regions: string[];
  viewBox: string;
} {
  const { features: allFeatures } = toFeatureCollection(raw, objectKey);
  const rawFeatures =
    filter?.property && filter?.value
      ? allFeatures.filter(
          (feat) =>
            String(feat.properties?.[filter.property!] ?? '').trim() ===
            filter.value
        )
      : allFeatures;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const parsedRingsList = rawFeatures.map((feat, idx) => {
    const rings = collectRings(feat.geometry);
    for (const ring of rings) {
      for (const pt of ring) {
        const x = Number(pt[0]);
        const y = Number(pt[1]);
        if (Number.isFinite(x) && Number.isFinite(y)) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const propVal =
      propertyKey && feat.properties && feat.properties[propertyKey] !== undefined
        ? String(feat.properties[propertyKey]).trim()
        : '';
    const label = propVal || (feat.id !== undefined ? String(feat.id) : `Região ${idx + 1}`);
    return { label, rings };
  });

  if (!Number.isFinite(minX) || !Number.isFinite(maxX) || maxX === minX || maxY === minY) {
    return { features: [], regions: [], viewBox: '0 0 1000 600' };
  }

  const targetW = 1000;
  const targetH = 600;
  const pad = 20;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const scale = Math.min((targetW - pad * 2) / spanX, (targetH - pad * 2) / spanY);
  const offsetX = (targetW - spanX * scale) / 2;
  const offsetY = (targetH - spanY * scale) / 2;

  const projectX = (lon: number) => Number((offsetX + (lon - minX) * scale).toFixed(2));
  const projectY = (lat: number) => Number((offsetY + (maxY - lat) * scale).toFixed(2));

  const features: GeoMapFeature[] = [];
  const regionSet = new Set<string>();

  for (const item of parsedRingsList) {
    if (item.rings.length === 0) continue;
    const dParts: string[] = [];
    for (const ring of item.rings) {
      if (ring.length < 2) continue;
      const cmds = ring.map((pt, i) => {
        const px = projectX(Number(pt[0]));
        const py = projectY(Number(pt[1]));
        return `${i === 0 ? 'M' : 'L'}${px} ${py}`;
      });
      dParts.push(`${cmds.join(' ')} Z`);
    }
    if (dParts.length > 0) {
      features.push({ label: item.label, d: dParts.join(' ') });
      regionSet.add(item.label);
    }
  }

  return {
    features,
    regions: Array.from(regionSet).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    viewBox: `0 0 ${targetW} ${targetH}`,
  };
}

/**
 * Remove campos pesados usados apenas no Editor (como geoRawJson) antes de salvar snapshots de boletins.
 */
export function stripEditorOnlyFieldsFromPages(pages: BulletinPage[]): BulletinPage[] {
  return pages.map((page) => ({
    ...page,
    widgets: page.widgets.map((widget) => {
      if (
        widget.config.geoRawJson === undefined &&
        widget.config.geoAvailableObjects === undefined &&
        widget.config.geoAvailableProperties === undefined
      ) {
        return widget;
      }
      const {
        geoRawJson: _raw,
        geoAvailableObjects: _objs,
        geoAvailableProperties: _props,
        ...cleanConfig
      } = widget.config;
      return {
        ...widget,
        config: cleanConfig,
      };
    }),
  }));
}
