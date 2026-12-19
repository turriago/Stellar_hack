import type { LastProof } from './proof'

export function ProofCard({ proof }: { proof: LastProof }) {
  return (
    <aside className="farol-proof" role="status">
      <p className="farol-proof__k">
        {proof.live ? 'Comprobante en red' : 'Comprobante demo'}
      </p>
      <p className="farol-proof__v">
        <strong>{proof.title}</strong>
        <br />
        {proof.detail}
      </p>
      <a
        className="farol-proof__link"
        href={proof.explorerUrl}
        target="_blank"
        rel="noreferrer"
      >
        Comprobar movimiento ↗
      </a>
    </aside>
  )
}
