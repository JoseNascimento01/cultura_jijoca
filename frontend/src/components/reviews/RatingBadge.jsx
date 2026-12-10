import React from 'react';
import { formatRatingValue } from '../../services/api';

export default function RatingBadge({ average = 0, total = 0, compact = false, className = '' }) {
  if (!total || total <= 0) return null;

  return (
    <span
      className={`mc-rating-badge ${compact ? 'mc-rating-badge--compact' : ''} ${className}`.trim()}
      title={`Média ${formatRatingValue(average)} de 5 em ${total} ${
        total === 1 ? 'avaliação' : 'avaliações'
      }`}
      aria-label={`Avaliação média ${formatRatingValue(average)} de 5 com ${total} ${
        total === 1 ? 'avaliação' : 'avaliações'
      }`}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="#d98a1f" aria-hidden="true">
        <path d="M12 2.2l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.1l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.2z" />
      </svg>
      <strong>{formatRatingValue(average)}</strong>
      <span className="mc-rating-badge__count">({total})</span>
    </span>
  );
}
