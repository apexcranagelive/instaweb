import { Menu, Shield, X } from 'lucide-react';
import { useState } from 'react';

export type ActivePage = 'home' | 'track' | 'admin';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage, scrollTarget?: 'submit') => void;
}

export function Header({ activePage, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (page: ActivePage, scrollTarget?: 'submit') => {
    setMobileMenuOpen(false);
    onNavigate(page, scrollTarget);
  };

  const navItems: { label: string; page: ActivePage; scrollTarget?: 'submit' }[] = [
    { label: 'Home', page: 'home' },
    { label: 'Submit Request', page: 'home', scrollTarget: 'submit' },
    { label: 'Track Request', page: 'track' },
    { label: 'Admin', page: 'admin' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070709]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1220px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-500/40 bg-gradient-to-br from-red-600/30 via-[#14141a] to-amber-500/20 text-amber-400">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold tracking-wide text-white uppercase">
            Booyah Shield
          </span>
        </button>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {navItems.map((item) => {
            const isActive =
              item.scrollTarget === undefined && activePage === item.page;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.page, item.scrollTarget)}
                className={`relative whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
                  isActive
                    ? 'text-amber-300'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-red-600 via-amber-400 to-red-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA Action + Mobile Menu Trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => handleLinkClick('home', 'submit')}
            className="hidden whitespace-nowrap shrink-0 rounded-md bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:inline-flex"
          >
            Start Request
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-zinc-200 transition-colors hover:bg-white/[0.08] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-white/[0.08] bg-[#0b0c10] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.page, item.scrollTarget)}
                className="flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.05] hover:text-amber-300"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'submit')}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-md bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-4 text-sm font-semibold text-white"
            >
              Start Request
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
