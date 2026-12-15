import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { annotate } from 'rough-notation'
import { ArrowRight, Crosshair, MapPin } from 'lucide-react'
import type { Campaign, CampaignStatus } from '../../shared/types/campaign'
import { galapaCampaigns } from '../../shared/mocks/galapa'
import { FarolLogo } from './FarolLogo'
import {
  BASEMAPS,
  MUNICIPIOS_GEOJSON_URL,
  type BasemapId,
} from './tileProviders'

export interface AtlanticoMapProps {
  campaigns?: Campaign[]
  selectedCampaignId?: string
  onSelectCampaign?: (campaign: Campaign) => void
  onOpenCampaign?: (campaign: Campaign) => void
  /**
   * Modo fundación: toca el mapa para marcar una labor nueva
   * (no mueve los círculos existentes).
   */
  placeLaborMode?: boolean
  draftCoords?: { lat: number; lng: number } | null
  onPickLaborLocation?: (coords: { lat: number; lng: number }) => void
  /** Atlas: mapa a sangre sin masthead ni panel lateral. */
  layout?: 'split' | 'atlas'
  className?: string
}

const STATUS_META: Record<
  CampaignStatus,
  { label: string; color: string; tagColor: string }
> = {
  recaudando: {
    label: 'RECAUDANDO',
    color: '#E69F00',
    tagColor: '#996600',
  },
  resguardo: {
    label: 'EN CAJA SEGURA',
    color: '#0D6E7A',
    tagColor: '#0D6E7A',
  },
  verificado: {
    label: 'VERIFICADO',
    color: '#1A7F4B',
    tagColor: '#1A7F4B',
  },
}

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')} COP`

function buildPinHtml(campaign: Campaign, isSelected: boolean): string {
  const isLabor = campaign.kind === 'labor'
  const meta = STATUS_META[campaign.status]
  const color = isLabor ? '#D94E28' : meta.color
  const pct = Math.min(
    100,
    Math.round((campaign.raisedCop / Math.max(1, campaign.goalCop)) * 100),
  )
  const radius = 19
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - pct / 100)
  const size = isSelected ? 60 : 48

  const centerContent = isLabor
    ? `<text x="24" y="28" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="700" fill="#D94E28">+</text>`
    : campaign.status === 'verificado'
      ? `<path d="M18.5 24.5l3.5 3.5 7-7" stroke="${meta.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
      : campaign.status === 'resguardo'
        ? `<path d="M24 16.5l-6 2.5v4.3c0 3.8 2.6 7.3 6 8.4 3.4-1.1 6-4.6 6-8.4V19l-6-2.5z" stroke="${meta.color}" stroke-width="1.9" fill="none"/><path d="M21.8 24l1.6 1.6 3.2-3.3" stroke="${meta.color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
        : `<text x="24" y="28" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="700" fill="#1C1917">${pct}%</text>`

  const pillBg = isSelected ? '#1C1917' : '#FFFDF9'
  const pillText = isSelected ? '#FFFDF9' : '#1C1917'
  const pillBorder = isSelected ? '#1C1917' : '#E6DDD0'
  const pillLabel = isLabor
    ? `Nueva labor · ${campaign.municipality}`
    : campaign.status === 'verificado'
      ? `${campaign.municipality} · Verificado`
      : campaign.status === 'resguardo'
        ? `${campaign.municipality} · Caja segura`
        : `${campaign.municipality} · ${pct}%`

  const progressRing = isLabor
    ? `<circle cx="24" cy="24" r="${radius}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="4 3" transform="rotate(-90 24 24)"/>`
    : `<circle cx="24" cy="24" r="${radius}" fill="none" stroke="#ECE5D8" stroke-width="4"/>
          <circle cx="24" cy="24" r="${radius}" fill="none" stroke="${color}" stroke-width="4"
            stroke-linecap="round"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${dashOffset.toFixed(2)}"
            transform="rotate(-90 24 24)"/>`

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:5px;transform:translate(-50%,-50%);cursor:pointer;">
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;transition:transform 200ms ease;">
        ${
          isSelected
            ? `<div style="position:absolute;inset:0;border-radius:9999px;background:${color}26;"></div>`
            : ''
        }
        <svg width="48" height="48" viewBox="0 0 48 48" style="position:relative;">
          <circle cx="24" cy="24" r="23" fill="#FFFDF9" stroke="#E6DDD0" stroke-width="1"/>
          ${progressRing}
          ${centerContent}
        </svg>
      </div>
      <div style="padding:3px 8px;border-radius:6px;background:${pillBg};color:${pillText};border:1px solid ${pillBorder};font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;">
        ${pillLabel}
      </div>
    </div>
  `
}

function buildDraftPinHtml(): string {
  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:5px;transform:translate(-50%,-50%);">
      <div style="width:52px;height:52px;border-radius:9999px;background:#D94E2826;display:flex;align-items:center;justify-content:center;">
        <div style="width:36px;height:36px;border-radius:9999px;background:#D94E28;color:#FFFDF9;display:flex;align-items:center;justify-content:center;font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:18px;">+</div>
      </div>
      <div style="padding:3px 8px;border-radius:6px;background:#1C1917;color:#FFFDF9;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;">
        Aquí va la labor
      </div>
    </div>
  `
}

export const AtlanticoMap: React.FC<AtlanticoMapProps> = ({
  campaigns = galapaCampaigns,
  selectedCampaignId,
  onSelectCampaign,
  onOpenCampaign,
  placeLaborMode = false,
  draftCoords = null,
  onPickLaborLocation,
  layout = 'split',
  className = '',
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markersLayerRef = useRef<L.LayerGroup | null>(null)
  const draftMarkerRef = useRef<L.Marker | null>(null)
  const baseLayerRef = useRef<L.TileLayer | null>(null)
  const municipiosLayerRef = useRef<L.GeoJSON | null>(null)
  const titleHighlightRef = useRef<HTMLSpanElement | null>(null)
  const pickLocationRef = useRef(onPickLaborLocation)
  const placeModeRef = useRef(placeLaborMode)
  pickLocationRef.current = onPickLaborLocation
  placeModeRef.current = placeLaborMode

  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all')
  const [basemapId, setBasemapId] = useState<BasemapId>('mapa')
  const [locateState, setLocateState] = useState<
    'idle' | 'loading' | 'ok' | 'error'
  >('idle')
  const [locateMessage, setLocateMessage] = useState<string | null>(null)
  const [internalSelectedId, setInternalSelectedId] = useState<string>(
    selectedCampaignId ?? campaigns[0]?.id ?? '',
  )

  const activeSelectedId = selectedCampaignId ?? internalSelectedId

  const filteredCampaigns = useMemo(() => {
    if (statusFilter === 'all') return campaigns
    return campaigns.filter((c) => c.status === statusFilter)
  }, [campaigns, statusFilter])

  const selectedCampaign = useMemo(
    () =>
      filteredCampaigns.find((c) => c.id === activeSelectedId) ??
      filteredCampaigns[0] ??
      campaigns[0],
    [filteredCampaigns, activeSelectedId, campaigns],
  )

  const selectedMunicipality = selectedCampaign?.municipality ?? ''

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [10.925, -74.815],
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
    })

    map.attributionControl.setPrefix(false)

    const initial = BASEMAPS.mapa
    const base = L.tileLayer(initial.url, initial.options).addTo(map)
    baseLayerRef.current = base

    const layerGroup = L.layerGroup().addTo(map)
    mapInstanceRef.current = map
    markersLayerRef.current = layerGroup

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (!placeModeRef.current || !pickLocationRef.current) return
      pickLocationRef.current({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      })
    })

    // Split layout needs a tick so Leaflet measures the pane correctly.
    requestAnimationFrame(() => {
      map.invalidateSize()
    })

    void fetch(MUNICIPIOS_GEOJSON_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((geojson) => {
        if (!geojson || !mapInstanceRef.current) return
        const municipios = L.geoJSON(geojson, {
          style: (feature) => {
            const name = String(feature?.properties?.municipality ?? '')
            const fill = String(feature?.properties?.fill ?? '#E69F00')
            const active = name === selectedMunicipality
            return {
              color: fill,
              weight: active ? 2.5 : 1.25,
              opacity: active ? 0.95 : 0.55,
              fillColor: fill,
              fillOpacity: active ? 0.18 : 0.06,
            }
          },
          interactive: false,
        })
        municipios.addTo(map)
        municipios.bringToBack()
        municipiosLayerRef.current = municipios
      })
      .catch(() => {
        /* offline / missing asset — pins still work */
      })

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markersLayerRef.current = null
      baseLayerRef.current = null
      municipiosLayerRef.current = null
    }
    // Mount once; municipality highlight updates in a separate effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    const next = BASEMAPS[basemapId]
    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current)
    }
    const layer = L.tileLayer(next.url, next.options).addTo(map)
    layer.bringToBack()
    baseLayerRef.current = layer
    municipiosLayerRef.current?.bringToBack()
  }, [basemapId])

  useEffect(() => {
    const layer = municipiosLayerRef.current
    if (!layer) return
    layer.eachLayer((part) => {
      const feature = (part as L.Layer & { feature?: GeoJSON.Feature }).feature
      const name = String(feature?.properties?.municipality ?? '')
      const fill = String(feature?.properties?.fill ?? '#E69F00')
      const active = name === selectedMunicipality
      if (part instanceof L.Path) {
        part.setStyle({
          color: fill,
          weight: active ? 2.5 : 1.25,
          opacity: active ? 0.95 : 0.55,
          fillColor: fill,
          fillOpacity: active ? 0.18 : 0.06,
        })
      }
    })
  }, [selectedMunicipality])

  useEffect(() => {
    const layer = markersLayerRef.current
    if (!layer) return

    layer.clearLayers()

    for (const campaign of filteredCampaigns) {
      const isSelected = selectedCampaign?.id === campaign.id
      const icon = L.divIcon({
        className: 'farol-map-pin',
        html: buildPinHtml(campaign, isSelected),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })

      const marker = L.marker(
        [campaign.coordinates.lat, campaign.coordinates.lng],
        { icon },
      )
      marker.on('click', () => {
        setInternalSelectedId(campaign.id)
        onSelectCampaign?.(campaign)
      })
      marker.addTo(layer)
    }
  }, [filteredCampaigns, selectedCampaign?.id, onSelectCampaign])

  useEffect(() => {
    if (!titleHighlightRef.current) return
    const annotation = annotate(titleHighlightRef.current, {
      type: 'underline',
      color: '#D94E28',
      strokeWidth: 2.5,
      padding: 2,
      animationDuration: 550,
    })
    annotation.show()
    return () => annotation.remove()
  }, [selectedCampaign?.id])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !selectedCampaign || placeLaborMode) return
    map.flyTo(
      [selectedCampaign.coordinates.lat, selectedCampaign.coordinates.lng],
      Math.max(map.getZoom(), 14),
      { duration: 0.75 },
    )
  }, [
    placeLaborMode,
    selectedCampaign?.id,
    selectedCampaign?.coordinates.lat,
    selectedCampaign?.coordinates.lng,
  ])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (draftMarkerRef.current) {
      map.removeLayer(draftMarkerRef.current)
      draftMarkerRef.current = null
    }

    if (!draftCoords) return

    const marker = L.marker([draftCoords.lat, draftCoords.lng], {
      icon: L.divIcon({
        className: 'farol-map-pin',
        html: buildDraftPinHtml(),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
      interactive: false,
      zIndexOffset: 1000,
    })
    marker.addTo(map)
    draftMarkerRef.current = marker
    map.flyTo([draftCoords.lat, draftCoords.lng], Math.max(map.getZoom(), 15), {
      duration: 0.6,
    })
  }, [draftCoords])

  useEffect(() => {
    const el = mapContainerRef.current
    if (!el) return
    el.style.cursor = placeLaborMode ? 'crosshair' : ''
  }, [placeLaborMode])

  function handleUseMyLocationForLabor() {
    if (!onPickLaborLocation) return
    if (!navigator.geolocation) {
      setLocateState('error')
      setLocateMessage('Este navegador no permite ubicación.')
      return
    }

    setLocateState('loading')
    setLocateMessage('Buscando tu posición…')

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }
        onPickLaborLocation(coords)
        setLocateState('ok')
        setLocateMessage('Punto listo. Confirma la labor en el formulario.')
      },
      () => {
        setLocateState('error')
        setLocateMessage('No se pudo leer el GPS. Toca el mapa o revisa permisos.')
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 },
    )
  }

  const selectedPct = selectedCampaign
    ? Math.min(
        100,
        Math.round(
          (selectedCampaign.raisedCop / Math.max(1, selectedCampaign.goalCop)) *
            100,
        ),
      )
    : 0
  const selectedMeta = selectedCampaign
    ? STATUS_META[selectedCampaign.status]
    : STATUS_META.recaudando

  const paperFilter = BASEMAPS[basemapId].paperFilter
  const isAtlas = layout === 'atlas'

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return
    const t = window.setTimeout(() => map.invalidateSize(), 80)
    return () => window.clearTimeout(t)
  }, [layout])

  const mapPane = (
    <div
      className={
        isAtlas
          ? `absolute inset-0 ${className}`
          : 'relative h-[48svh] min-h-[300px] w-full border-b border-[var(--border-piedra,#e6ddd0)] lg:h-[calc(100svh-12rem)] lg:min-h-[540px] lg:border-b-0 lg:border-r'
      }
    >
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-0"
        style={
          paperFilter
            ? { filter: 'sepia(0.14) saturate(0.9) brightness(1.01)' }
            : undefined
        }
      />

      <div className="pointer-events-none absolute right-3 top-3 z-20 flex flex-col items-end gap-2">
        <div
          className="civic-map-tool pointer-events-auto"
          role="group"
          aria-label="Tipo de mapa"
        >
          {(Object.keys(BASEMAPS) as BasemapId[]).map((id) => {
            const active = basemapId === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                className={active ? 'is-active' : undefined}
                onClick={() => setBasemapId(id)}
              >
                {BASEMAPS[id].label}
              </button>
            )
          })}
        </div>

        {placeLaborMode ? (
          <div className="pointer-events-auto flex max-w-[240px] flex-col items-end gap-1">
            <button
              type="button"
              onClick={handleUseMyLocationForLabor}
              disabled={locateState === 'loading'}
              className="civic-btn civic-btn--secondary disabled:opacity-60"
              style={{
                minHeight: 40,
                fontSize: 12,
                padding: '0.35rem 0.75rem',
              }}
            >
              <Crosshair className="h-3.5 w-3.5 text-[var(--brand-cayena,#d94e28)]" />
              <span>
                {locateState === 'loading' ? 'Ubicando…' : 'Usar mi ubicación'}
              </span>
            </button>
            <p className="bg-[var(--surface-cal,#fffdf9)] px-2 py-1 text-[10px] font-semibold text-[var(--ink-barro,#61584f)]">
              {locateMessage ?? 'Toca el mapa para marcar la zona.'}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )

  if (isAtlas) {
    return mapPane
  }

  return (
    <div
      className={`flex w-full flex-col bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)] ${className}`}
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="border-b-2 border-[var(--ink-cafe,#1c1917)] bg-[var(--surface-cal,#fffdf9)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <FarolLogo />
            <div className="hidden sm:block">
              <p className="text-[10px] font-extrabold tracking-[0.1em] text-[var(--ink-barro,#61584f)]">
                MAPA DEL ATLÁNTICO
              </p>
              <p className="text-xs font-semibold text-[var(--ink-cafe,#1c1917)]">
                {filteredCampaigns.length} zonas · toca un pin
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink-barro,#61584f)]">
            <MapPin className="h-3.5 w-3.5 text-[var(--brand-cayena,#d94e28)]" />
            <span className="sm:hidden">
              ATLÁNTICO · {filteredCampaigns.length}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 lg:grid-cols-[1fr_420px] xl:grid-cols-[1fr_460px]">
        {mapPane}

        <aside className="flex flex-col justify-between bg-[var(--surface-cal,#fffdf9)] p-5 sm:p-6">
          {selectedCampaign && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-piedra,#e6ddd0)] pb-3">
                <span
                  className="text-[11px] font-extrabold tracking-[0.06em]"
                  style={{
                    color:
                      selectedCampaign.kind === 'labor'
                        ? '#D94E28'
                        : selectedMeta.tagColor,
                  }}
                >
                  {selectedCampaign.kind === 'labor'
                    ? 'NUEVA LABOR · EN EL MAPA'
                    : `${selectedMeta.label} · ${selectedPct}%`}
                </span>
                <span className="text-xs font-semibold text-[var(--ink-barro,#61584f)]">
                  {selectedCampaign.municipality},{' '}
                  {selectedCampaign.neighborhood}
                </span>
              </div>

              <div>
                <h2
                  className="text-[26px] font-bold leading-[1.08] tracking-[-0.025em] text-[var(--ink-cafe,#1c1917)] sm:text-[30px]"
                  style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
                >
                  <span ref={titleHighlightRef}>{selectedCampaign.title}</span>
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-barro,#61584f)]">
                  {selectedCampaign.kind === 'labor'
                    ? 'La fundación marcó esta zona para una labor.'
                    : 'Caja segura por etapas · foto y factura públicas.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenCampaign?.(selectedCampaign)}
                className="civic-btn civic-btn--block"
              >
                <span>
                  {selectedCampaign.kind === 'labor'
                    ? 'Ver labor y aportar'
                    : 'Ver campaña y aportar'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-[var(--border-piedra,#e6ddd0)] pt-4">
            <p className="text-[10px] font-bold tracking-[0.1em] text-[var(--ink-barro,#61584f)]">
              ZONAS
            </p>
            <ul className="mt-2 divide-y divide-[var(--border-piedra,#e6ddd0)]">
              {filteredCampaigns.map((c) => {
                const active = selectedCampaign?.id === c.id
                const meta = STATUS_META[c.status]
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setInternalSelectedId(c.id)
                        onSelectCampaign?.(c)
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left ${
                        active
                          ? 'font-bold text-[var(--ink-cafe,#1c1917)]'
                          : 'text-[var(--ink-barro,#61584f)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 text-xs">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>
                          {c.municipality} · {c.title}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold">
                        {c.itemCurrent}/{c.itemTarget}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
