import React from 'react';

export function Skeleton({
  className = '',
  variant = 'block',
  dark = false,
  width,
  height,
  style = {},
}) {
  const variantClass = variant !== 'block' ? `mc-skeleton--${variant}` : '';
  const darkClass = dark ? 'mc-skeleton--dark' : '';

  return (
    <span
      className={`mc-skeleton ${variantClass} ${darkClass} ${className}`.trim()}
      style={{
        ...(width !== undefined ? { width } : {}),
        ...(height !== undefined ? { height } : {}),
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCardGrid({ count = 6, dark = false, columnsClass = 'cards-grid' }) {
  return (
    <div className={columnsClass} aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className={`mc-skeleton-card ${dark ? 'mc-skeleton-card--dark' : ''}`}>
          <div className="mc-skeleton-card__head">
            <Skeleton variant="circle" dark={dark} width="48px" height="48px" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <Skeleton variant="title" dark={dark} width="72%" height="18px" />
              <Skeleton variant="text" dark={dark} width="42%" height="13px" />
            </div>
          </div>
          <Skeleton variant="text" dark={dark} width="100%" height="13px" />
          <Skeleton variant="text" dark={dark} width="88%" height="13px" />
          <div className="mc-skeleton-card__foot">
            <Skeleton variant="pill" dark={dark} width="84px" height="26px" />
            <Skeleton variant="pill" dark={dark} width="96px" height="30px" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonEntityDetail() {
  return (
    <div className="mc-skeleton-detail" aria-busy="true" aria-label="Carregando detalhes">
      <div className="mc-skeleton-detail__banner">
        <Skeleton width="100%" height="100%" style={{ borderRadius: 0 }} />
      </div>
      <div className="mc-container" style={{ marginTop: '-48px', position: 'relative', zIndex: 2 }}>
        <div className="mc-skeleton-card" style={{ padding: '1.5rem' }}>
          <div className="mc-skeleton-card__head" style={{ gap: '1.15rem' }}>
            <Skeleton variant="circle" width="92px" height="92px" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <Skeleton variant="pill" width="110px" height="24px" />
              <Skeleton variant="title" width="58%" height="28px" />
              <Skeleton variant="text" width="38%" height="15px" />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '1.25rem' }}>
            <Skeleton variant="text" width="100%" height="15px" />
            <Skeleton variant="text" width="94%" height="15px" />
            <Skeleton variant="text" width="76%" height="15px" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SkeletonMapPlaceholder({ height = '420px' }) {
  return (
    <div
      className="mc-skeleton-map"
      style={{ height }}
      aria-busy="true"
      aria-label="Carregando mapa interativo"
    >
      <Skeleton width="100%" height="100%" style={{ borderRadius: 'inherit' }} />
    </div>
  );
}
