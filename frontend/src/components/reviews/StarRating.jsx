import React, { useId, useState } from 'react';

export default function StarRating({
  value = 0,
  onChange,
  readOnly = false,
  size = 20,
  label = 'Avaliação por estrelas',
  className = '',
}) {
  const uid = useId();
  const [hover, setHover] = useState(0);
  const displayValue = !readOnly && hover > 0 ? hover : Number(value || 0);

  const handleKeyDown = (e, star) => {
    if (readOnly || !onChange) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(5, star + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(1, star - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onChange(star);
    }
  };

  const renderStarSvg = (star) => {
    const fillRatio = Math.min(1, Math.max(0, displayValue - (star - 1)));
    const isFull = fillRatio >= 0.85;
    const isHalf = !isFull && fillRatio >= 0.25;
    const gradId = `${uid}-half-${star}`;

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="mc-star__svg"
      >
        {isHalf && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="50%" stopColor="#d98a1f" />
              <stop offset="50%" stopColor="#e4d8c5" />
            </linearGradient>
          </defs>
        )}
        <path
          d="M12 2.2l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.1l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.2z"
          fill={isFull ? '#d98a1f' : isHalf ? `url(#${gradId})` : '#e4d8c5'}
          stroke={isFull || isHalf ? '#b86f12' : '#cbbca6'}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  if (readOnly) {
    return (
      <span
        className={`mc-stars mc-stars--readonly ${className}`.trim()}
        role="img"
        aria-label={`${Number(value || 0).toFixed(1).replace('.', ',')} de 5 estrelas`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className="mc-star">
            {renderStarSvg(star)}
          </span>
        ))}
      </span>
    );
  }

  return (
    <div
      className={`mc-stars mc-stars--interactive ${className}`.trim()}
      role="radiogroup"
      aria-label={label}
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const checked = Math.round(Number(value || 0)) === star;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
            tabIndex={checked || (!value && star === 1) ? 0 : -1}
            className={`mc-star mc-star--btn ${star <= displayValue ? 'is-active' : ''}`}
            onMouseEnter={() => setHover(star)}
            onFocus={() => setHover(star)}
            onBlur={() => setHover(0)}
            onClick={() => onChange?.(star)}
            onKeyDown={(e) => handleKeyDown(e, star)}
          >
            {renderStarSvg(star)}
          </button>
        );
      })}
    </div>
  );
}
