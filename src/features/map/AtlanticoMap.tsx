import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ArrowRight, MapPin } from 'lucide-react'
import type { Campaign, CampaignStatus } from '../../shared/types/campaign'
import { galapaCampaigns } from '../../shared/mocks/galapa'
import { FarolLogo } from './FarolLogo'

export interface AtlanticoMapProps {
  campaigns?: Campaign[]
  selectedCampaignId?: string
  onSelectCampaign?: (campaign: Campaign) => void
  onOpenCampaign?: (campaign: Campaign) => void
}

const STATUS_META: Record<
  CampaignStatus,
  { label: string; color: string; pillBg: string; pillText: string }
> = {
  recaudando: {
    label: 'Recaudando',
    color: '#E69F00',
    pillBg: '#FDF4DE',
    pillText: '#996600',
  },
  resguardo: {
    label: 'En caja segura',
    color: '#0D6E7A',
    pillBg: '#E3F2F4',
    pillText: '#0D6E7A',
  },
  verificado: {
    label: 'Verificado',
    color: '#1A7F4B',
    pillBg: '#E5F4EC',
    pillText: '#1A7F4B',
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
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - pct / 100)
  const size = isSelected ? 64 : 52

  const centerContent =
    campaign.status === 'verificado'
      ? `<path d="M19 26.5l4 4 8-8" stroke="${meta.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
      : campaign.status === 'resguardo'
        ? `<path d="M26 18l-6.5 2.8v4.7c0 4.2 2.8 8 6.5 9.2 3.7-1.2 6.5-5 6.5-9.2v-4.7L26 18z" stroke="${meta.color}" stroke-width="2" fill="none"/><path d="M23.5 26l1.8 1.8 3.5-3.6" stroke="${meta.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
        : `<text x="26" y="30" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="700" fill="#1C1917">${pct}%</text>`

  const pillBg = isSelected ? '#1C1917' : '#FFFDF9'
  const pillText = isSelected ? '#FFFDF9' : '#1C1917'
  const pillBorder = isSelected ? '#1C1917' : '#E6DDD0'
  const pillLabel =
    campaign.status === 'verificado'
      ? `${campaign.municipality} · Verificado`
      : `${campaign.municipality} · ${pct}%`

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;transform:translate(-50%,-50%);cursor:pointer;">
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
        ${
          isSelected
            ? `<div style="position:absolute;inset:0;border-radius:9999px;background:${meta.color}28;"></div>`
            : ''
        }
        <svg width="52" height="52" viewBox="0 0 52 52" style="position:relative;filter:drop-shadow(0 4px 10px rgba(28,25,23,0.14));">
          <circle cx="26" cy="26" r="24" fill="#FFFDF9" stroke="#E6DDD0" stroke-width="1"/>
          <circle cx="26" cy="26" r="${radius}" fill="none" stroke="#ECE5D8" stroke-width="4"/>
          <circle cx="26" cy="26" r="${radius}" fill="none" stroke="${meta.color}" stroke-width="4"
            stroke-linecap="round"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${dashOffset.toFixed(2)}"
            transform="rotate(-90 26 26)"/>
          ${centerContent}
        </svg>
      </div>
      <div style="padding:4px 10px;border-radius:9999px;background:${pillBg};color:${pillText};border:1px solid ${pillBorder};font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(28,25,23,0.10);">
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
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 18,
        subdomains: 'abcd',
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
  }, [filteredCampaigns, selectedCampaign?.id, onSelectCampaign])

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
      className="relative h-full min-h-[640px] w-full overflow-hidden bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-0"
        style={{ filter: 'sepia(0.14) saturate(0.92) brightness(1.01)' }}
      />

      <header className="pointer-events-none absolute inset-x-3 top-3 z-10 mx-auto flex max-w-6xl flex-col gap-2 sm:inset-x-4 sm:top-4">
        <div className="pointer-events-auto flex w-full flex-col gap-2 rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-3 py-2.5 shadow-[0_8px_20px_rgba(28,25,23,0.08)] sm:px-4">
          <div className="flex items-center justify-between gap-2">
            <FarolLogo />
            <div className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] px-3 text-xs font-semibold text-[var(--ink-barro,#61584f)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--brand-cayena,#d94e28)]" />
              <span>Atlántico · {filteredCampaigns.length}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Todas (${campaigns.length})`, short: 'Todas', dot: null },
                { id: 'recaudando', label: 'Recaudando', short: 'Recaudando', dot: '#E69F00' },
                { id: 'resguardo', label: 'En caja segura', short: 'Caja segura', dot: '#0D6E7A' },
                { id: 'verificado', label: 'Verificadas', short: 'Verificadas', dot: '#1A7F4B' },
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.id
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FFFDF9]'
                      : 'border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-barro,#61584f)] hover:border-[#CBBFA9]'
                  }`}
                >
                  {chip.dot && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: chip.dot }}
                    />
                  )}
                  <span className="sm:hidden">{chip.short}</span>
                  <span className="hidden sm:inline">{chip.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {selectedCampaign && (
        <aside className="pointer-events-none absolute inset-x-4 bottom-4 z-10 md:inset-x-auto md:bottom-6 md:left-6 md:w-[390px]">
          <div className="pointer-events-auto flex flex-col gap-3 rounded-[20px] border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-5 shadow-[0_12px_28px_rgba(28,25,23,0.12)]">
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor: selectedMeta.pillBg,
                  color: selectedMeta.pillText,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: selectedMeta.color }}
                />
                {selectedMeta.label} · {selectedPct}%
              </span>
              <span className="text-xs font-medium text-[var(--ink-barro,#61584f)]">
                {selectedCampaign.municipality}, Atlántico
              </span>
            </div>

            <div>
              <h2
                className="text-[22px] font-bold leading-tight text-[var(--ink-cafe,#1c1917)]"
                style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
              >
                {selectedCampaign.title}
              </h2>
              <p className="mt-1 text-[13px] text-[var(--ink-barro,#61584f)]">
                Entrega comunitaria · Barrio {selectedCampaign.neighborhood}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDE6DA]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${selectedPct}%`,
                    backgroundColor: selectedMeta.color,
                  }}
                />
              </div>
              <div
                className="flex items-center justify-between text-xs"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                <span className="font-bold text-[var(--ink-cafe,#1c1917)]">
                  {selectedCampaign.itemCurrent} de {selectedCampaign.itemTarget}{' '}
                  {selectedCampaign.itemLabel}
                </span>
                <span className="font-medium text-[var(--ink-barro,#61584f)]">
                  {formatCop(selectedCampaign.raisedCop)} /{' '}
                  {formatCop(selectedCampaign.goalCop)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenCampaign?.(selectedCampaign)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3.5 text-[15px] font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 active:scale-[0.99]"
            >
              <span>Ver campaña y aportar</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}
    </div>
  )
}
