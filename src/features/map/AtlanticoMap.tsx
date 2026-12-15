import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { annotate } from 'rough-notation'
import { ArrowRight, MapPin } from 'lucide-react'
import type { Campaign, CampaignStatus } from '../../shared/types/campaign'
import { galapaCampaigns } from '../../shared/mocks/galapa'

export interface AtlanticoMapProps {
  campaigns?: Campaign[]
  selectedCampaignId?: string
  onSelectCampaign?: (campaign: Campaign) => void
  onOpenCampaign?: (campaign: Campaign) => void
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
  const meta = STATUS_META[campaign.status]
  const pct = Math.min(
    100,
    Math.round((campaign.raisedCop / Math.max(1, campaign.goalCop)) * 100),
  )
  const radius = 19
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - pct / 100)
  const size = isSelected ? 60 : 48

  const centerContent =
    campaign.status === 'verificado'
      ? `<path d="M18.5 24.5l3.5 3.5 7-7" stroke="${meta.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
      : campaign.status === 'resguardo'
        ? `<path d="M24 16.5l-6 2.5v4.3c0 3.8 2.6 7.3 6 8.4 3.4-1.1 6-4.6 6-8.4V19l-6-2.5z" stroke="${meta.color}" stroke-width="1.9" fill="none"/><path d="M21.8 24l1.6 1.6 3.2-3.3" stroke="${meta.color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
        : `<text x="24" y="28" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="700" fill="#1C1917">${pct}%</text>`

  const pillBg = isSelected ? '#1C1917' : '#FFFDF9'
  const pillText = isSelected ? '#FFFDF9' : '#1C1917'
  const pillBorder = isSelected ? '#1C1917' : '#E6DDD0'
  const pillLabel =
    campaign.status === 'verificado'
      ? `${campaign.municipality} · Verificado`
      : campaign.status === 'resguardo'
        ? `${campaign.municipality} · Caja segura`
        : `${campaign.municipality} · ${pct}%`

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:5px;transform:translate(-50%,-50%);cursor:pointer;">
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;transition:transform 200ms ease;">
        ${
          isSelected
            ? `<div style="position:absolute;inset:0;border-radius:9999px;background:${meta.color}26;"></div>`
            : ''
        }
        <svg width="48" height="48" viewBox="0 0 48 48" style="position:relative;">
          <circle cx="24" cy="24" r="23" fill="#FFFDF9" stroke="#E6DDD0" stroke-width="1"/>
          <circle cx="24" cy="24" r="${radius}" fill="none" stroke="#ECE5D8" stroke-width="4"/>
          <circle cx="24" cy="24" r="${radius}" fill="none" stroke="${meta.color}" stroke-width="4"
            stroke-linecap="round"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${dashOffset.toFixed(2)}"
            transform="rotate(-90 24 24)"/>
          ${centerContent}
        </svg>
      </div>
      <div style="padding:3px 8px;border-radius:6px;background:${pillBg};color:${pillText};border:1px solid ${pillBorder};font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;">
        ${pillLabel}
      </div>
    </div>
  `
}

export const AtlanticoMap: React.FC<AtlanticoMapProps> = ({
  campaigns = galapaCampaigns,
  selectedCampaignId,
  onSelectCampaign,
  onOpenCampaign,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markersLayerRef = useRef<L.LayerGroup | null>(null)
  const titleHighlightRef = useRef<HTMLSpanElement | null>(null)

  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all')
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

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [10.925, -74.815],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    })

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
      },
    ).addTo(map)

    const layerGroup = L.layerGroup().addTo(map)
    mapInstanceRef.current = map
    markersLayerRef.current = layerGroup

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markersLayerRef.current = null
    }
  }, [])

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

    const map = mapInstanceRef.current
    if (map && filteredCampaigns.length > 0) {
      const bounds = L.latLngBounds(
        filteredCampaigns.map((c) => [c.coordinates.lat, c.coordinates.lng]),
      )
      map.fitBounds(bounds, { padding: [52, 92], maxZoom: 12 })
    }
  }, [filteredCampaigns, selectedCampaign?.id, onSelectCampaign])

  useEffect(() => {
    const el = titleHighlightRef.current
    if (!el) return
    let annotation = annotate(el, {
      type: 'underline',
      color: '#D94E28',
      strokeWidth: 2.5,
      padding: 2,
      animationDuration: 450,
    })
    annotation.show()

    const onResize = () => {
      annotation.remove()
      annotation = annotate(el, {
        type: 'underline',
        color: '#D94E28',
        strokeWidth: 2.5,
        padding: 2,
        animationDuration: 0,
      })
      annotation.show()
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      annotation.remove()
    }
  }, [selectedCampaign?.id])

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

  return (
    <div
      className="flex w-full flex-col bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="border-b border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)]">
        <nav
          aria-label="Filtrar campañas por estado"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1 sm:px-6"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {(
              [
                { id: 'all', label: 'Todas', dot: null },
                { id: 'recaudando', label: 'Recaudando', dot: '#E69F00' },
                { id: 'resguardo', label: 'Caja segura', dot: '#0D6E7A' },
                { id: 'verificado', label: 'Verificado', dot: '#1A7F4B' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 border-b-2 px-1 text-xs transition ${
                    active
                      ? 'border-[var(--ink-cafe,#1c1917)] font-bold text-[var(--ink-cafe,#1c1917)]'
                      : 'border-transparent font-medium text-[var(--ink-barro,#61584f)] hover:text-[var(--ink-cafe,#1c1917)]'
                  }`}
                >
                  {tab.dot && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: tab.dot }}
                    />
                  )}
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
          <div className="hidden items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[var(--ink-barro,#61584f)] sm:flex">
            <MapPin className="h-3.5 w-3.5 text-[var(--brand-cayena,#d94e28)]" />
            <span>ATLÁNTICO · {filteredCampaigns.length} ZONAS</span>
          </div>
        </nav>
      </header>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 lg:grid-cols-[1fr_420px] xl:grid-cols-[1fr_460px]">
        <div className="relative h-[48svh] min-h-[300px] w-full border-b border-[var(--border-piedra,#e6ddd0)] lg:h-[calc(100svh-12rem)] lg:min-h-[540px] lg:border-b-0 lg:border-r">
          <div
            ref={mapContainerRef}
            className="absolute inset-0 z-0"
            style={{ filter: 'sepia(0.14) saturate(0.9) brightness(1.01)' }}
          />
        </div>

        <aside className="flex flex-col justify-between bg-[var(--surface-cal,#fffdf9)] p-5 sm:p-6">
          {selectedCampaign && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-piedra,#e6ddd0)] pb-3">
                <span
                  className="text-[11px] font-extrabold tracking-[0.06em]"
                  style={{ color: selectedMeta.tagColor }}
                >
                  {selectedMeta.label} · {selectedPct}%
                </span>
                <span className="text-xs font-semibold text-[var(--ink-barro,#61584f)]">
                  {selectedCampaign.municipality}, {selectedCampaign.neighborhood}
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
                  Caja segura por etapas · Entrega verificada en territorio con
                  foto y factura pública.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDE6DA]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${selectedPct}%`,
                      backgroundColor: selectedMeta.color,
                    }}
                  />
                </div>
                <div
                  className="flex flex-wrap items-center justify-between gap-2 text-[13px]"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  <span className="font-bold text-[var(--ink-cafe,#1c1917)]">
                    {selectedCampaign.itemCurrent} de{' '}
                    {selectedCampaign.itemTarget} {selectedCampaign.itemLabel}
                  </span>
                  <span className="font-semibold text-[var(--ink-barro,#61584f)]">
                    {formatCop(selectedCampaign.raisedCop)} /{' '}
                    {formatCop(selectedCampaign.goalCop)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenCampaign?.(selectedCampaign)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3 text-[15px] font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 active:scale-[0.99]"
              >
                <span>Ver campaña y aportar</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-[var(--border-piedra,#e6ddd0)] pt-4">
            <p className="text-[10px] font-bold tracking-[0.1em] text-[var(--ink-barro,#61584f)]">
              ÍNDICE DE ZONAS EN ATLÁNTICO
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
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left transition ${
                        active
                          ? 'font-bold text-[var(--ink-cafe,#1c1917)]'
                          : 'text-[var(--ink-barro,#61584f)] hover:text-[var(--ink-cafe,#1c1917)]'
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
