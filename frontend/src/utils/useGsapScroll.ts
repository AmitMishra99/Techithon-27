import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useGsapScroll() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // 1. Reveal headers and section titles smoothly
      gsap.utils.toArray<HTMLElement>('.gsap-reveal-header').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              toggleActions: 'play none none none',
            },
          }
        );
      });

      // 2. Animate cards and grid items entering from left, right, and bottom with staggered effect
      gsap.utils.toArray<HTMLElement>('.gsap-card-container').forEach((container) => {
        const cards = container.querySelectorAll(
          '.event-card, .sponsor-card, .feature-card, .schedule-item, .about-pair, article, figure'
        );

        cards.forEach((card, index) => {
          // Determine direction: left, right, or bottom
          const mod = index % 3;
          let xStart = 0;
          let yStart = 50;

          if (mod === 0) {
            // From Left
            xStart = -50;
            yStart = 20;
          } else if (mod === 1) {
            // From Bottom
            xStart = 0;
            yStart = 60;
          } else {
            // From Right
            xStart = 50;
            yStart = 20;
          }

          gsap.fromTo(
            card,
            {
              opacity: 0,
              x: xStart,
              y: yStart,
              scale: 0.97,
            },
            {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.8,
              delay: (index % 3) * 0.08,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 88%',
                toggleActions: 'play none none none',
              },
            }
          );
        });
      });
    });

    return () => ctx.revert();
  }, []);
}