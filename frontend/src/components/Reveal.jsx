import React, { useEffect, useRef, useState } from 'react';

export function useScrollReveal({ threshold = 0.12, rootMargin = '0px 0px -24px 0px' } = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    if (typeof IntersectionObserver === 'undefined') return true;
    return false;
  });

  useEffect(() => {
    if (visible) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, threshold, rootMargin]);

  return [ref, visible];
}

const Reveal = React.forwardRef(function Reveal(
  { as: Tag = 'div', delay = 0, className = '', style, children, ...rest },
  forwardedRef
) {
  const [revealRef, visible] = useScrollReveal();
  const cappedDelay = Math.min(Math.max(0, Number(delay) || 0), 320);

  const setRefs = (node) => {
    revealRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  return (
    <Tag
      ref={setRefs}
      className={`mc-reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={{
        ...style,
        transitionDelay: visible && cappedDelay > 0 ? `${cappedDelay}ms` : undefined,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
});

export default Reveal;
