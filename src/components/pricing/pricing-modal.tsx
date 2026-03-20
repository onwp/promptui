'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, Unlock, Play, Bookmark, EyeOff, Download, Clock, Check, Sparkles, Zap } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PricingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type BillingInterval = 'yearly' | 'quarterly'

const proFeatures = [
  { icon: Unlock, label: 'Browse all apps & sites' },
  { icon: Play, label: 'See animations' },
  { icon: Bookmark, label: 'Unlimited collections' },
  { icon: EyeOff, label: 'Hide screen footers' },
  { icon: Download, label: 'Download multiple screens' },
  { icon: Clock, label: 'App history' },
]

const maxFeatures = [
  { icon: Check, label: 'All Pro features' },
  { icon: Sparkles, label: 'AI-powered search' },
  { icon: Zap, label: 'Priority support' },
  { icon: Download, label: 'Unlimited downloads' },
]

const pricing = {
  yearly: {
    pro: { price: 10, period: 'per month', billing: 'billed yearly' },
    max: { price: 20, period: 'per month', billing: 'billed yearly' },
  },
  quarterly: {
    pro: { price: 15, period: 'per month', billing: 'billed quarterly' },
    max: { price: 30, period: 'per month', billing: 'billed quarterly' },
  },
}

export function PricingModal({ open, onOpenChange }: PricingModalProps) {
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('yearly')
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const currentPricing = pricing[billingInterval]

  const handleUpgrade = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/checkout', { method: 'POST' })
      const data = await res.json()

      if (!res.ok) {
        if (res.status === 401) {
          router.push('/auth/login?callbackUrl=/pricing')
          return
        }
        throw new Error(data.error || 'Failed to create checkout')
      }

      if (data.url && typeof data.url === 'string' && data.url.startsWith('https://')) {
        window.location.href = data.url
      }
    } catch {
      // Checkout creation failed — LemonSqueezy may not be configured
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[900px] p-0 gap-0 bg-background border-border overflow-hidden">
        <DialogTitle className="sr-only">Pricing Plans</DialogTitle>

        {/* Close Button */}
        <button
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 z-10 p-2 rounded-full bg-secondary hover:bg-secondary/80 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="px-6 py-8 md:px-12 md:py-12 overflow-y-auto max-h-[90vh]">
          {/* Header */}
          <div className="flex flex-col items-center gap-6 mb-10">
            {/* PRO Badge */}
            <div className="px-6 py-2 rounded-full border-2 border-foreground">
              <span className="text-lg font-bold tracking-wider">PRO</span>
            </div>

            <div className="flex flex-col items-center gap-3 text-center">
              <h1 className="text-3xl md:text-4xl font-bold">Unlock all apps & features.</h1>
              <p className="text-muted-foreground">
                Starting from only $10 per month — <span className="whitespace-nowrap">Cancel anytime.</span>
              </p>
            </div>

            {/* Billing Toggle */}
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-1 p-1 rounded-full bg-secondary">
                <button
                  onClick={() => setBillingInterval('yearly')}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm font-semibold transition-all',
                    billingInterval === 'yearly'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Yearly
                </button>
                <button
                  onClick={() => setBillingInterval('quarterly')}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm font-semibold transition-all',
                    billingInterval === 'quarterly'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Quarterly
                </button>
              </div>
              {billingInterval === 'yearly' && (
                <p className="text-muted-foreground text-sm">
                  <strong className="text-blue-500 font-semibold">Save 33%</strong> on a yearly subscription
                </p>
              )}
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {/* Pro Plan */}
            <div className="flex flex-col gap-4 p-6 rounded-3xl bg-secondary">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">Pro</h2>
                  <span className="px-2 py-1 text-xs font-bold rounded-lg bg-blue-500 text-white">
                    Popular
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">For individuals</p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold">${currentPricing.pro.price}</span>
                <div className="flex flex-col text-xs text-muted-foreground">
                  <span>{currentPricing.pro.period}</span>
                  <span>{currentPricing.pro.billing}</span>
                </div>
              </div>

              <Button
                className="w-full rounded-full h-11 bg-foreground text-background hover:bg-foreground/90"
                onClick={handleUpgrade}
                disabled={isLoading}
              >
                {isLoading ? 'Redirecting...' : 'Upgrade'}
              </Button>

              <ul className="flex flex-col gap-1">
                {proFeatures.map((feature) => (
                  <li key={feature.label} className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
                    <feature.icon className="h-5 w-5 shrink-0" />
                    {feature.label}
                  </li>
                ))}
                <li className="py-1">
                  <span className="text-sm text-muted-foreground underline cursor-pointer">
                    ...and more
                  </span>
                </li>
              </ul>
            </div>

            {/* Max Plan - Coming Soon */}
            <div className="flex flex-col gap-4 p-6 rounded-3xl border border-border opacity-60">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">Max</h2>
                  <span className="px-2 py-1 text-xs font-bold rounded-lg bg-muted text-muted-foreground">
                    Coming Soon
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">For power users</p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold">${currentPricing.max.price}</span>
                <div className="flex flex-col text-xs text-muted-foreground">
                  <span>{currentPricing.max.period}</span>
                  <span>{currentPricing.max.billing}</span>
                </div>
              </div>

              <Button
                variant="secondary"
                className="w-full rounded-full h-11"
                disabled
              >
                Coming Soon
              </Button>

              <ul className="flex flex-col gap-1">
                {maxFeatures.map((feature) => (
                  <li key={feature.label} className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
                    <feature.icon className="h-5 w-5 shrink-0" />
                    {feature.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Testimonial */}
          <div className="flex flex-col items-center gap-6 text-center">
            <blockquote className="text-lg md:text-xl font-semibold max-w-2xl">
              &ldquo;PromptUI has quickly become our favourite inspiration resource for designing apps, their advanced filtering is unmatched in the inspiration space.&rdquo;
            </blockquote>
            <div className="flex flex-col items-center gap-2">
              <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center">
                <span className="text-sm font-medium">DG</span>
              </div>
              <div>
                <p className="font-semibold">Design Lead</p>
                <p className="text-sm text-muted-foreground">Design Studio</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
