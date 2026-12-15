import React from 'react'

export interface FarolLogoProps {
  className?: string
  showWordmark?: boolean
}

export const FarolLogo: React.FC<FarolLogoProps> = ({
  className = '',
  showWordmark = true,
}) => {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        width="28"
        height="32"
        viewBox="0 0 24 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M12 0C5.373 0 0 5.373 0 12c0 8.25 12 18 12 18s12-9.75 12-18C24 5.373 18.627 0 12 0z"
          fill="var(--brand-cayena, #d94e28)"
        />
        <path
          d="M12 6L13.6 10.4L18 12L13.6 13.6L12 18L10.4 13.6L6 12L10.4 10.4Z"
          fill="var(--surface-cal, #fffdf9)"
        />
      </svg>
      {showWordmark && (
        <span
          className="text-[21px] font-bold tracking-[-0.03em] text-[var(--ink-cafe,#1c1917)]"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
        >
          Farol
        </span>
      )}
    </div>
  )
}
