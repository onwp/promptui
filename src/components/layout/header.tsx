'use client'

import { useSyncExternalStore, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Search, Bookmark, Settings, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { signOut } from '@/lib/auth/client'
import { PricingModal } from '@/components/pricing'

const navItems = [
  { href: '/discover/apps/ios/latest', label: 'Apps' },
  { href: '/discover/apps/web/latest', label: 'Sites' },
  { href: '/community/mobile/featured', label: 'Collections' },
]

// Hydration-safe mounted check using useSyncExternalStore
const emptySubscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

function useHydrated() {
  return useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot)
}

interface HeaderProps {
  user?: {
    email?: string
    avatarUrl?: string
    displayName?: string
    isPro?: boolean
  } | null
  platform?: 'ios' | 'web'
}

export function Header({ user, platform = 'ios' }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const mounted = useHydrated()
  const [searchQuery, setSearchQuery] = useState('')
  const [pricingOpen, setPricingOpen] = useState(false)

  const isActive = (href: string) => {
    if (href.includes('/apps/ios')) return pathname.includes('/apps/ios') || (pathname.includes('/apps/') && !pathname.includes('/apps/web'))
    if (href.includes('/apps/web')) return pathname.includes('/apps/web')
    if (href.includes('/community/')) return pathname.includes('/community/')
    return pathname === href
  }

  const searchPlaceholder = platform === 'web' ? 'Search on Web...' : 'Search on iOS...'

  const [showMobileSearch, setShowMobileSearch] = useState(false)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search/apps/${platform}?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
      setShowMobileSearch(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background">
      <div className="app-container flex h-[72px] items-center justify-between">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-6">
          {/* Mobile Menu */}
          {mounted ? (
            <Sheet>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="size-9">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader className="text-left">
                  <SheetTitle className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-foreground flex items-center justify-center">
                      <span className="text-background font-bold text-sm">P</span>
                    </div>
                    <span className="font-semibold text-lg">PromptUI</span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-2 mt-6">
                  {navItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'px-3 py-2 text-base font-medium rounded-md transition-colors',
                        isActive(item.href)
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          ) : (
            <Button variant="ghost" size="icon" className="md:hidden size-9">
              <Menu className="size-5" />
            </Button>
          )}

          {/* Logo */}
          <Link href="/discover/apps/ios/latest" className="flex items-center gap-1.5">
            <div className="h-8 w-8 rounded-lg bg-foreground flex items-center justify-center">
              <span className="text-background font-bold text-sm">P</span>
            </div>
          </Link>

          {/* Desktop Nav - typography: 16px/24px/600 */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'px-3 py-1.5 text-body-bold transition-colors',
                  isActive(item.href)
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Center: Search style */}
        <form onSubmit={handleSearch} className="flex-1 max-w-lg mx-6 hidden sm:block">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-11 pr-4 rounded-full bg-secondary/80 text-compact placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </form>

        {/* Right: Actions */}
        <div className="flex items-center gap-1">
          {/* Mobile Search */}
          <Button variant="ghost" size="icon" className="sm:hidden h-8 w-8" onClick={() => setShowMobileSearch(!showMobileSearch)} aria-label="Toggle search" aria-expanded={showMobileSearch}>
            <Search className="h-4 w-4" />
          </Button>

          {/* Saved */}
          <Link href="/saved/mobile/screens" aria-label="Saved screens">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Bookmark className="h-4 w-4" />
            </Button>
          </Link>

          {/* Settings */}
          <Link href="/account" aria-label="Account settings">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
          </Link>

          {user ? (
            <>
              {!user.isPro && (
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-2 h-8 rounded-full px-4 text-caption-bold"
                  onClick={() => setPricingOpen(true)}
                >
                  Get Pro
                </Button>
              )}
              {mounted ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full ml-1 h-8 w-8">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={user.avatarUrl} />
                        <AvatarFallback className="text-xs">
                          {user.displayName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-2 py-1.5">
                      <p className="text-sm font-medium">{user.displayName || user.email || 'User'}</p>
                      {user.email && <p className="text-xs text-muted-foreground">{user.email}</p>}
                      {user.isPro && (
                        <span className="inline-flex items-center mt-1 px-1.5 py-0.5 rounded text-xs font-medium bg-primary text-primary-foreground">
                          PRO
                        </span>
                      )}
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/account">Account Settings</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/saved/mobile/screens">Saved Screens</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={async () => {
                        await signOut()
                        router.refresh()
                        router.push('/auth/login')
                      }}
                    >
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button variant="ghost" size="icon" className="rounded-full ml-1 h-8 w-8">
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user.avatarUrl} />
                    <AvatarFallback className="text-xs">
                      {user.displayName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 ml-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-full px-4 text-caption-bold"
                onClick={() => setPricingOpen(true)}
              >
                Get Pro
              </Button>
              <Link href="/auth/login">
                <Avatar className="h-7 w-7 cursor-pointer">
                  <AvatarFallback className="text-caption bg-muted">
                    ?
                  </AvatarFallback>
                </Avatar>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Drawer */}
      {showMobileSearch && (
        <div className="sm:hidden border-t border-border/40 px-4 py-3">
          <form onSubmit={handleSearch}>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full h-10 pl-11 pr-4 rounded-full bg-secondary/80 text-compact placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </form>
        </div>
      )}

      {/* Pricing Modal */}
      <PricingModal open={pricingOpen} onOpenChange={setPricingOpen} />
    </header>
  )
}
