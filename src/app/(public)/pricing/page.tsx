import { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/layout'
import { GetProLink } from '@/components/pricing'
import { getHeaderUser } from '@/lib/auth/server'
import { Check } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Get unlimited access to AI prompts for recreating mobile app UIs.',
}

const features = {
  free: [
    'Browse all apps and screens',
    'View screen patterns and elements',
    'Save up to 50 screens',
    'Basic search and filters',
  ],
  pro: [
    'Everything in Free',
    'Unlimited AI prompts access',
    'All 5 prompt formats (v0, Claude, Cursor, React Native, Swift)',
    'Unlimited saved screens',
    'Flow-level prompts',
    'Priority support',
  ],
}

export default async function PricingPage() {
  const headerUser = await getHeaderUser()

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} />
      <div className="container px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold mb-4">Simple, Transparent Pricing</h1>
          <p className="text-muted-foreground text-lg">
            Get AI prompts to recreate any mobile UI design
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Tier */}
          <div className="rounded-xl border bg-card p-8">
            <h2 className="text-xl font-semibold mb-2">Free</h2>
            <p className="text-muted-foreground mb-4">Browse and discover</p>
            <div className="text-3xl font-bold mb-6">
              $0<span className="text-lg text-muted-foreground font-normal">/mo</span>
            </div>
            <ul className="space-y-3 mb-8">
              {features.free.map((feature) => (
                <li key={feature} className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-success flex-shrink-0" />
                  <span className="text-sm">{feature}</span>
                </li>
              ))}
            </ul>
            <Link href="/auth/signup" className="block w-full py-2 px-4 rounded-lg border text-sm font-medium hover:bg-secondary transition-colors text-center">
              Get Started
            </Link>
          </div>

          {/* Pro Tier */}
          <div className="rounded-xl border-2 border-primary bg-card p-8 relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
              Most Popular
            </div>
            <h2 className="text-xl font-semibold mb-2">Pro</h2>
            <p className="text-muted-foreground mb-4">Full prompt access</p>
            <div className="text-3xl font-bold mb-6">
              $10<span className="text-lg text-muted-foreground font-normal">/mo</span>
              <p className="text-sm text-muted-foreground font-normal mt-1">billed yearly</p>
            </div>
            <ul className="space-y-3 mb-8">
              {features.pro.map((feature) => (
                <li key={feature} className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-success flex-shrink-0" />
                  <span className="text-sm">{feature}</span>
                </li>
              ))}
            </ul>
            <GetProLink className="block w-full py-2 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-accent-hover transition-colors text-center">
              Get Pro
            </GetProLink>
          </div>
        </div>
      </div>
    </div>
  )
}
