import React, { useEffect, useState } from 'react';

export function ExpandableGallery({
  items = [],
  entityName = '',
  mobileLimit = 4,
  desktopLimit = 8,
  onSelect,
  onRemove,
  className = '',
}) {
  const [expanded, setExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const handleChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  if (!Array.isArray(items) || items.length === 0) return null;

  const limit = isMobile ? mobileLimit : desktopLimit;
  const hasOverflow = items.length > limit;
  const visibleItems = expanded || !hasOverflow ? items : items.slice(0, limit);
  const remainingCount = items.length - limit;

  return (
    <div className={`mc-expandable-gallery ${className}`.trim()}>
      <div className="entity-gallery-grid mc-expandable-gallery__grid">
        {visibleItems.map((item, idx) => {
          const label = item.titulo || item.name || `${entityName || 'Galeria'} - imagem ${idx + 1}`;
          const src = item.url || item.dataUrl || '';
          const key = item.id || `${src}-${idx}`;
          return (
            <div key={key} className="mc-expandable-gallery__cell">
              <button
                type="button"
                className="entity-gallery-item"
                onClick={() => onSelect && onSelect(idx, item)}
                aria-label={label}
              >
                <img
                  src={src}
                  alt={label}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                {item.titulo && (
                  <span className="entity-gallery-item__caption">{item.titulo}</span>
                )}
              </button>
              {onRemove && (
                <button
                  type="button"
                  className="mc-expandable-gallery__remove"
                  aria-label={`Remover ${label}`}
                  onClick={() => onRemove(item)}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>

      {hasOverflow && (
        <div className="mc-expandable-gallery__actions">
          <button
            type="button"
            className="mc-gallery-toggle-btn"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? 'Ver menos' : `Ver mais (+${remainingCount})`}
          </button>
        </div>
      )}
    </div>
  );
}
