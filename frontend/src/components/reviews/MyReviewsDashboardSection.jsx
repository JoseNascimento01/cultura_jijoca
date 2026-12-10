import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StarRating from './StarRating';
import RatingBadge from './RatingBadge';
import Pagination from '../Pagination';
import { formatRatingValue, getMyReviews } from '../../services/api';

function formatPtDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

export default function MyReviewsDashboardSection() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (targetPage) => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyReviews(targetPage);
      setData(res);
    } catch (err) {
      setError(err.message || 'Não foi possível carregar suas avaliações.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [load, page]);

  const profileSummary = data?.profile?.summary || { average: 0, total: 0, distribution: {} };
  const profileItems = data?.profile?.items || [];
  const linkedEvents = data?.events || [];
  const linkedSpaces = data?.spaces || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.25rem' }}>
      {/* Meus Eventos / Eventos Vinculados */}
      <section className="agent-panel__card-box" aria-labelledby="my-linked-events-heading">
        <div className="mc-reviews__head">
          <h3 id="my-linked-events-heading">Meus Eventos / Eventos Vinculados</h3>
          <span className="mc-reviews__total-pill">
            {linkedEvents.length} {linkedEvents.length === 1 ? 'evento' : 'eventos'}
          </span>
        </div>

        {loading && !data ? (
          <div className="mc-skeleton" style={{ height: 68, borderRadius: 10 }} />
        ) : linkedEvents.length === 0 ? (
          <p className="mc-reviews__empty">Nenhum evento vinculado ao seu perfil no momento.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {linkedEvents.map((ev) => (
              <div
                key={ev.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.9rem 1rem',
                  borderRadius: 12,
                  border: '1px solid #e5d8c0',
                  background: '#faf6ee',
                }}
              >
                <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <strong
                    style={{
                      display: 'block',
                      fontSize: '0.98rem',
                      lineHeight: 1.38,
                      color: '#16462b',
                      overflowWrap: 'break-word',
                    }}
                  >
                    {ev.name}
                  </strong>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '0.45rem 0.75rem',
                      marginTop: '0.4rem',
                      fontSize: '0.82rem',
                      color: '#5f5040',
                    }}
                  >
                    <span className="adm-badge adm-badge--approved">{ev.status}</span>
                    <span>{ev.locality}</span>
                    {ev.summary.total > 0 ? (
                      <RatingBadge compact average={ev.summary.average} total={ev.summary.total} />
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: '#7c6f5c' }}>Sem avaliações</span>
                    )}
                  </div>
                </div>
                <Link to={ev.singleUrl} className="button button--sm button--primary">
                  Visualizar Evento
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Meus Espaços (quando houver) */}
      {linkedSpaces.length > 0 && (
        <section className="agent-panel__card-box" aria-labelledby="my-linked-spaces-heading">
          <h3 id="my-linked-spaces-heading" style={{ marginBottom: '0.75rem' }}>
            Notas nos Meus Espaços
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {linkedSpaces.map((sp) => (
              <div
                key={sp.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                  padding: '0.75rem 0.9rem',
                  borderRadius: 10,
                  border: '1px solid #e5d8c0',
                  background: '#faf6ee',
                }}
              >
                <div>
                  <strong>{sp.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: '#5f5040' }}>{sp.locality}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {sp.summary.total > 0 ? (
                    <RatingBadge compact average={sp.summary.average} total={sp.summary.total} />
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: '#7c6f5c' }}>Sem avaliações</span>
                  )}
                  <Link to={sp.singleUrl} className="button button--sm button--primary-outline">
                    Ver Espaço
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Minhas Avaliações e Notas no Perfil */}
      <section className="agent-panel__card-box" aria-labelledby="my-reviews-heading">
        <div className="mc-reviews__head">
          <h3 id="my-reviews-heading">Minhas Avaliações e Notas</h3>
          {profileSummary.total > 0 && (
            <span className="mc-reviews__total-pill">
              {formatRatingValue(profileSummary.average)} ★ ({profileSummary.total})
            </span>
          )}
        </div>

        {error && (
          <div className="mc-reviews__alert mc-reviews__alert--err" role="alert">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="mc-skeleton" style={{ height: 84, borderRadius: 12 }} />
        ) : (
          <>
            <div className="mc-reviews__summary">
              <div className="mc-reviews__score-box">
                <strong className="mc-reviews__avg">
                  {profileSummary.total > 0 ? formatRatingValue(profileSummary.average) : '—'}
                </strong>
                <StarRating value={profileSummary.average} readOnly size={18} />
                <span className="mc-reviews__count">
                  {profileSummary.total}{' '}
                  {profileSummary.total === 1 ? 'avaliação recebida' : 'avaliações recebidas'}
                </span>
              </div>
              <div className="mc-reviews__bars">
                {[5, 4, 3, 2, 1].map((star) => {
                  const row = profileSummary.distribution?.[star] || { count: 0, percent: 0 };
                  return (
                    <div key={star} className="mc-reviews__bar-row">
                      <span className="mc-reviews__bar-label">{star} ★</span>
                      <div className="mc-reviews__bar-track" aria-hidden="true">
                        <div className="mc-reviews__bar-fill" style={{ width: `${row.percent}%` }} />
                      </div>
                      <span className="mc-reviews__bar-pct">{Math.round(row.percent)}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {profileItems.length === 0 ? (
              <p className="mc-reviews__empty">
                Você ainda não recebeu avaliações públicas no seu perfil de agente.
              </p>
            ) : (
              <>
                <ul className="mc-reviews__list">
                  {profileItems.map((item) => (
                    <li key={item.id} className="mc-reviews__item">
                      <div className="mc-reviews__item-head">
                        <div>
                          <strong>{item.autor}</strong>
                          <span className="mc-reviews__item-date">{formatPtDate(item.criadoEm)}</span>
                        </div>
                        <StarRating value={item.nota} readOnly size={15} />
                      </div>
                      {item.comentario && <p className="mc-reviews__comment">{item.comentario}</p>}
                    </li>
                  ))}
                </ul>
                <Pagination
                  currentPage={data?.profile?.page || 1}
                  totalItems={profileSummary.total}
                  pageSize={10}
                  onPageChange={setPage}
                  disabled={loading}
                />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
