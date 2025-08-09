'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, FileText, Plus, QrCode, Database, Settings, Boxes } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger, SheetClose } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { href: '/factures', label: 'Factures', icon: FileText },
  { href: '/nouvelle', label: 'Nouvelle', icon: Plus },
  { href: '/scanner', label: 'Scanner', icon: QrCode },
  { href: '/database', label: 'Manage DB', icon: Database },
  { href: '/config', label: 'Configuration', icon: Settings },
  { href: '/lots', label: 'Lots', icon: Boxes },
]

export function SiteNav() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        {/* Left: Brand */}
        <div className="flex items-center gap-2">
          <Link href="/" className="font-semibold text-gray-900">
            CNAM
          </Link>
          <span className="hidden text-sm text-gray-500 md:inline-block">{'Gestion des factures'}</span>
        </div>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href
            return (
              <Link key={href} href={href} aria-current={isActive ? 'page' : undefined}>
                <Button
                  variant="ghost"
                  className={cn(
                    'gap-2',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-gray-700 hover:text-gray-900'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="whitespace-nowrap">{label}</span>
                </Button>
              </Link>
            )
          })}
        </nav>

        {/* Mobile: Hamburger */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Ouvrir le menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <div className="border-b p-4">
                <div className="font-semibold">CNAM</div>
                <div className="text-xs text-muted-foreground">{'Gestion des factures'}</div>
              </div>
              <nav className="flex flex-col p-2">
                {navItems.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href
                  return (
                    <SheetClose asChild key={href}>
                      <Link
                        href={href}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded px-3 py-2 text-sm',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-gray-700 hover:bg-gray-50'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{label}</span>
                      </Link>
                    </SheetClose>
                  )
                })}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
