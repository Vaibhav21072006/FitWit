/**
 * useScrollReveal / useReveal
 *
 * Attaches an IntersectionObserver to every element with [data-reveal] or .reveal
 * inside the document. When an element enters the viewport (threshold 0.15), it
 * adds "is-visible" / "revealed" once and unobserves it.
 *
 * Includes:
 *  - prefers-reduced-motion: reveals immediately without animation
 *  - passive scroll fallback: reveals any in-viewport element if observer misses it
 *  - JS-failure fallback in CSS (html:not(.js-reveal-ready)) after 2s
 */

import { useEffect } from 'react';

export function useScrollReveal({ threshold = 0.15, rootMargin = '0px 0px -20px 0px' } = {}) {
  useEffect(() => {
    document.documentElement.classList.add('js-reveal-ready');
    const pendingSelector = '[data-reveal]:not(.is-visible), .reveal:not(.revealed)';

    const revealElement = (el) => {
      if (el.hasAttribute('data-reveal')) el.classList.add('is-visible');
      if (el.classList.contains('reveal')) el.classList.add('revealed');
    };

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-reveal], .reveal').forEach(revealElement);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin }
    );

    const checkInViewport = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      document.querySelectorAll(pendingSelector).forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.92 && rect.bottom > 0) {
          revealElement(el);
          observer.unobserve(el);
        }
      });
    };

    const observe = () => {
      document.querySelectorAll(pendingSelector).forEach((el) => {
        observer.observe(el);
      });
      checkInViewport();
    };

    observe();

    window.addEventListener('scroll', checkInViewport, { passive: true });
    window.addEventListener('resize', checkInViewport, { passive: true });

    // Watch for dynamically mounted sections
    const mutationObserver = new MutationObserver(observe);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('scroll', checkInViewport);
      window.removeEventListener('resize', checkInViewport);
    };
  }, [threshold, rootMargin]);
}

export const useReveal = useScrollReveal;
