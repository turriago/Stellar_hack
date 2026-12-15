import type { TileLayerOptions } from 'leaflet'

export type BasemapId = 'mapa' | 'satelite'

export interface BasemapConfig {
  id: BasemapId
  label: string
  url: string
  options: TileLayerOptions
  /** Soft editorial filter for paper-like maps; off for imagery. */
  paperFilter: boolean
}

const cartoKey = import.meta.env.VITE_CARTO_API_KEY as string | undefined

const cartoLightUrl = cartoKey
  ? `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=${cartoKey}`
  : null

/** Paper-like civic basemap: Carto if keyed, else Esri Light Gray (no watermark). */
export const MAPA_BASEMAP: BasemapConfig = cartoLightUrl
  ? {
      id: 'mapa',
      label: 'Mapa',
      url: cartoLightUrl,
      options: {
        maxZoom: 20,
        subdomains: 'abcd',
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
      },
      paperFilter: true,
    }
  : {
      id: 'mapa',
      label: 'Mapa',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      options: {
        maxZoom: 16,
        attribution:
          'Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors',
      },
      paperFilter: true,
    }

export const SATELITE_BASEMAP: BasemapConfig = {
  id: 'satelite',
  label: 'Satélite',
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  options: {
    maxZoom: 19,
    attribution:
      'Tiles © Esri — Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  },
  paperFilter: false,
}

export const BASEMAPS: Record<BasemapId, BasemapConfig> = {
  mapa: MAPA_BASEMAP,
  satelite: SATELITE_BASEMAP,
}

export const MUNICIPIOS_GEOJSON_URL = '/geo/atlantico-municipios.geojson'
