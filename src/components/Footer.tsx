import { Mail, Shield } from 'lucide-react';
import type { ActivePage } from './Header.tsx';

interface FooterProps {
  onNavigate: (page: ActivePage, scrollTarget?: 'submit') => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#060608]">
      <div className="mx-auto max-w-[1220px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-500/40 bg-red-600/15 text-amber-400">
                <Shield className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold tracking-wide text-white uppercase">
                Booyah Shield
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
              Dedicated Free Fire ID Unban Request intake and portal tracking system designed for
              transparent appeal management.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              Disclaimer: Booyah Shield is an independent request-management portal and is not
              affiliated with, endorsed by, or connected to Garena International.
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase">
              Portal Navigation
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="transition-colors hover:text-amber-300"
                >
                  Home Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'submit')}
                  className="transition-colors hover:text-amber-300"
                >
                  Submit Unban Request
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="transition-colors hover:text-amber-300"
                >
                  Track Request Status
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="transition-colors hover:text-amber-300"
                >
                  Administrator Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase">
              Contact & Support Desk
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-zinc-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <a
                  href="mailto:support@booyahshield-portal.example"
                  className="transition-colors hover:text-white"
                >
                  support@booyahshield-portal.example
                </a>
              </li>
              <li>Support Hours: Monday – Sunday, 09:00 – 21:00 UTC</li>
              <li>Average Initial Ticket Triage: Within 24–48 Hours</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/[0.07] pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Booyah Shield Portal. All rights reserved.</p>
          <p>Protected Intake · Server-Side Validation · Audit-Logged Administration</p>
        </div>
      </div>
    </footer>
  );
}
