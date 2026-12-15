import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { QRCodeSVG } from 'qrcode.react'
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compartir con vecinos"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-[#1C1917]/45 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-sm rounded-t-3xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-5 shadow-xl sm:rounded-3xl">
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
            aria-label="Cerrar código QR"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-4 flex flex-col items-center rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] p-5">
          <div className="rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-3">
            <QRCodeSVG
              value={shareUrl}
              size={168}
              bgColor="#FFFDF9"
              fgColor="#1C1917"
              level="M"
            />
          </div>
          <span className="mt-2.5 text-xs font-semibold text-[var(--ink-barro,#61584f)]">
            {campaign.municipality} · {campaign.neighborhood}
          </span>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--state-verificado,#1a7f4b)] px-4 py-3 text-sm font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Enviar por WhatsApp</span>
        </a>
      </div>
    </div>
  )

  return typeof document !== 'undefined'
    ? createPortal(modal, document.body)
    : modal
}
