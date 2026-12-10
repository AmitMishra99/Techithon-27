import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { StudentAuthControl, useAuth } from '../auth';
import { TechithonLogo } from './InstitutionLogos';

const NAV_LINKS = [
  { href: '#hero', label: 'Overview' },
  { href: '#about', label: 'About ACE' },
  { href: '#events', label: 'Events' },
  { href: '#schedule', label: 'Schedule' },
  { href: '#sponsors', label: 'Sponsors' },
];

interface NavbarProps {
  isLoaded?: boolean;
}

export function Navbar({ isLoaded = true }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, authReady, openAuthModal } = useAuth();
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!isLoaded) return;
    const header = headerRef.current;
    if (!header) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      header.classList.remove('opacity-0');
      gsap.set(header, { opacity: 1, y: 0, clearProps: 'all' });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          header.classList.remove('opacity-0');
        },
      });

      // 1. Header slides down smoothly from top
      tl.fromTo(
        header,
        { opacity: 0, y: -30 },
        { opacity: 1, y: 0, duration: 1.0, clearProps: 'transform' }
      );

      // 2. Brand logo and title slide in slightly from left
      tl.fromTo(
        '.nav-brand',
        { opacity: 0, x: -18 },
        { opacity: 1, x: 0, duration: 0.8, clearProps: 'transform' },
        '-=0.7'
      );

      // 3. Navigation links cascade down
      tl.fromTo(
        '.nav-link-item',
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, clearProps: 'transform' },
        '-=0.65'
      );

      // 4. Action controls slide in slightly from right
      tl.fromTo(
        '.nav-actions',
        { opacity: 0, x: 18 },
        { opacity: 1, x: 0, duration: 0.8, clearProps: 'transform' },
        '-=0.65'
      );
    }, header);

    return () => ctx.revert();
  }, [isLoaded]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 bg-surface-dim/85 backdrop-blur-md border-b border-outline-variant opacity-0"
    >
      <div className="max-w-7xl mx-auto px-3.5 min-[380px]:px-4 sm:px-gutter-lg md:px-page-margin py-2.5 sm:py-3 flex items-center justify-between gap-2 min-[380px]:gap-3 sm:gap-gutter-md">
        <a
          href="#hero"
          className="nav-brand flex items-center gap-2 min-[380px]:gap-2.5 sm:gap-3.5 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm shrink-0"
        >
          <TechithonLogo className="w-9 h-9 min-[380px]:w-10 min-[380px]:h-10 sm:w-11 sm:h-11" />
          <span className="font-display font-extrabold uppercase tracking-[-0.025em] text-base min-[380px]:text-lg sm:text-2xl text-on-surface whitespace-nowrap">
            TECHITHON <span className="text-primary">&apos;27</span>
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-gutter-xl"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link-item font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-200 whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions flex items-center gap-2 sm:gap-3 shrink-0">
          <StudentAuthControl />

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-container border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile and tablet navigation"
          className="lg:hidden border-t border-outline-variant bg-surface-dim/95 px-4 sm:px-gutter-lg py-gutter-md flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center px-2 rounded-sm font-label text-label-lg text-on-surface-variant hover:text-primary hover:bg-surface-container/60 transition-colors"
            >
              {link.label}
            </a>
          ))}

          {authReady && !user && (
            <div className="mt-2 pt-3 border-t border-outline-variant/60 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('login');
                }}
                className="flex-1 min-h-[44px] px-4 rounded-md bg-surface-container border border-primary/60 text-primary font-label text-sm font-semibold cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('signup');
                }}
                className="flex-1 min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-sm font-semibold cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}