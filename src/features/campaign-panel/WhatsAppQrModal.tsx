import React from 'react'
import { MessageCircle, X } from 'lucide-react'
import type { Campaign } from '../../shared/types/campaign'

export interface WhatsAppQrModalProps {
  campaign: Campaign
  shareUrl: string
  onClose: () => void
}

export const WhatsAppQrModal: React.FC<WhatsAppQrModalProps> = ({
  campaign,
  shareUrl,
  onClose,
}) => {
  const message = encodeURIComponent(
    `Mira esta entrega en ${campaign.municipality} (${campaign.neighborhood}): "${campaign.title}". Sigue cada paso en tiempo real: ${shareUrl}`,
  )
  const whatsappHref = `https://wa.me/?text=${message}`

  const modules = Array.from({ length: 49 }, (_, i) => {
    const r = Math.floor(i / 7)
    const c = i % 7
    const isCorner =
      (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2)
    return isCorner || (i * 7 + campaign.title.length) % 3 !== 0
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/40 p-4">
      <div className="w-full max-w-sm rounded-3xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-5 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4
              className="text-lg font-bold text-[var(--ink-cafe,#1c1917)]"
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            >
              Compartir con vecinos
            </h4>
            <p className="text-xs text-[var(--ink-barro,#61584f)]">
              Escanea el código QR o envía el enlace por WhatsApp
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-4 flex flex-col items-center rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] p-4">
          <div className="grid grid-cols-7 gap-1 rounded-xl bg-[var(--surface-cal,#fffdf9)] p-3">
            {modules.map((on, i) => (
              <span
                key={i}
                className={`h-4 w-4 rounded-[2px] ${
                  on ? 'bg-[var(--ink-cafe,#1c1917)]' : 'bg-transparent'
                }`}
              />
            ))}
          </div>
          <span className="mt-2 text-[11px] font-semibold text-[var(--ink-barro,#61584f)]">
            {campaign.municipality} · {campaign.neighborhood}
          </span>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--state-verificado,#1a7f4b)] px-4 py-3 text-sm font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Enviar por WhatsApp</span>
        </a>
      </div>
    </div>
  )
}
