'use client'

import { useState } from 'react'
import { PricingModal } from './pricing-modal'

interface GetProLinkProps {
  className?: string
  children?: React.ReactNode
}

export function GetProLink({ className, children }: GetProLinkProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={className}
      >
        {children || 'Get Pro'}
      </button>
      <PricingModal open={open} onOpenChange={setOpen} />
    </>
  )
}
