import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import StarRating from './StarRating';
import Pagination from '../Pagination';
import {
  deleteEntityReview,
  formatRatingValue,
  getEntityReviews,
  submitEntityReview,
  updateEntityReview,
} from '../../services/api';

function formatReviewDate(iso) {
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

export default function EntityReviewsSection({ tipo, entityId, onSummaryChange }) {
  const location = useLocation();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(
    async (targetPage = page) => {
      if (!tipo || !entityId) return;
      setLoading(true);
      setError('');
      try {
        const res = await getEntityReviews(tipo, entityId, targetPage);
        setData(res);
        onSummaryChange?.(res.summary);
        if (res.mine) {
          setNota(res.mine.nota);
          setComentario(res.mine.comentario || '');
        }
      } catch (err) {
        setError(err.message || 'Não foi possível carregar as avaliações.');
      } finally {
        setLoading(false);
      }
    },
    [tipo, entityId, page, onSummaryChange]
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nota || nota < 1 || nota > 5) {
      setError('Selecione uma nota de 1 a 5 estrelas.');
      return;
    }
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      if (data?.mine?.id) {
        await updateEntityReview(data.mine.id, { nota, comentario });
        setFeedback('Sua avaliação foi atualizada com sucesso.');
      } else {
        await submitEntityReview(tipo, entityId, { nota, comentario });
        setFeedback('Avaliação registrada com sucesso!');
      }
      setEditing(false);
      setPage(1);
      await load(1);
    } catch (err) {
      setError(err.message || 'Erro ao salvar avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!data?.mine?.id) return;
    if (!window.confirm('Deseja excluir sua avaliação?')) return;
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await deleteEntityReview(data.mine.id);
      setNota(5);
      setComentario('');
      setEditing(false);
      setFeedback('Sua avaliação foi excluída.');
      setPage(1);
      await load(1);
    } catch (err) {
      setError(err.message || 'Erro ao excluir avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const summary = data?.summary || { average: 0, total: 0, distribution: {} };
  const eligibility = data?.eligibility || { allowed: false, code: 'login_required' };
  const mine = data?.mine || null;

  return (
    <section className="entity-section-card mc-reviews" aria-labelledby="mc-reviews-heading">
      <div className="mc-reviews__head">
        <h3 id="mc-reviews-heading">Avaliações da Comunidade</h3>
        {summary.total > 0 && (
          <span className="mc-reviews__total-pill" role="status" aria-live="polite">
            {formatRatingValue(summary.average)} ★ ({summary.total}{' '}
            {summary.total === 1 ? 'avaliação' : 'avaliações'})
          </span>
        )}
      </div>

      {loading && !data ? (
        <div className="mc-reviews__skeleton" aria-busy="true" aria-label="Carregando avaliações">
          <div className="mc-skeleton" style={{ height: 76, borderRadius: 12, marginBottom: 12 }} />
          <div className="mc-skeleton" style={{ height: 56, borderRadius: 10 }} />
        </div>
      ) : (
        <>
          {/* Resumo estatístico + distribuição 5★ a 1★ */}
          <div className="mc-reviews__summary">
            <div className="mc-reviews__score-box">
              <strong className="mc-reviews__avg">
                {summary.total > 0 ? formatRatingValue(summary.average) : '—'}
              </strong>
              <StarRating value={summary.average} readOnly size={18} />
              <span className="mc-reviews__count">
                {summary.total}{' '}
                {summary.total === 1 ? 'avaliação pública' : 'avaliações públicas'}
              </span>
            </div>

            <div className="mc-reviews__bars" aria-label="Distribuição de notas">
              {[5, 4, 3, 2, 1].map((star) => {
                const row = summary.distribution?.[star] || { count: 0, percent: 0 };
                return (
                  <div key={star} className="mc-reviews__bar-row">
                    <span className="mc-reviews__bar-label">{star} ★</span>
                    <div className="mc-reviews__bar-track" aria-hidden="true">
                      <div
                        className="mc-reviews__bar-fill"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                    <span className="mc-reviews__bar-pct">{Math.round(row.percent)}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Feedback / Erros */}
          {feedback && (
            <div className="mc-reviews__alert mc-reviews__alert--ok" role="status" aria-live="polite">
              {feedback}
            </div>
          )}
          {error && (
            <div className="mc-reviews__alert mc-reviews__alert--err" role="alert">
              {error}
            </div>
          )}

          {/* Bloco de envio / edição / aviso */}
          <div className="mc-reviews__composer">
            {eligibility.code === 'login_required' ? (
              <div className="mc-reviews__notice">
                <span>Faça login para registrar sua avaliação e comentário.</span>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="button button--sm button--primary"
                >
                  Entrar para avaliar
                </Link>
              </div>
            ) : !eligibility.allowed ? (
              <div className="mc-reviews__notice" role="note">
                <span>{eligibility.reason}</span>
              </div>
            ) : mine && !editing ? (
              <div className="mc-reviews__mine">
                <div className="mc-reviews__mine-top">
                  <div>
                    <strong>Sua avaliação</strong>
                    <StarRating value={mine.nota} readOnly size={16} />
                  </div>
                  <div className="mc-reviews__mine-actions">
                    <button
                      type="button"
                      className="button button--sm button--primary-outline"
                      onClick={() => setEditing(true)}
                      disabled={submitting}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="button button--sm entity-action-btn--danger"
                      onClick={handleDelete}
                      disabled={submitting}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
                {mine.comentario && <p className="mc-reviews__comment">{mine.comentario}</p>}
              </div>
            ) : (
              <form className="mc-reviews__form" onSubmit={handleSubmit}>
                <div className="mc-reviews__form-row">
                  <label className="mc-reviews__label">Sua nota *</label>
                  <StarRating value={nota} onChange={setNota} size={26} />
                </div>
                <div className="mc-reviews__form-row">
                  <label htmlFor="mc-review-comment" className="mc-reviews__label">
                    Comentário (opcional, até 500 caracteres)
                  </label>
                  <textarea
                    id="mc-review-comment"
                    className="search-filter__input"
                    rows={3}
                    maxLength={500}
                    placeholder="Compartilhe sua experiência cultural..."
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                  />
                  <span className="mc-reviews__char-count">{comentario.length}/500</span>
                </div>
                <div className="mc-reviews__form-actions">
                  {editing && (
                    <button
                      type="button"
                      className="button button--sm"
                      onClick={() => setEditing(false)}
                      disabled={submitting}
                    >
                      Cancelar
                    </button>
                  )}
                  <button
                    type="submit"
                    className="button button--sm button--primary"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Salvando...'
                      : mine
                        ? 'Salvar alterações'
                        : 'Publicar avaliação'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Lista paginada de comentários */}
          {data?.items?.length > 0 ? (
            <>
              <ul className="mc-reviews__list">
                {data.items.map((item) => (
                  <li key={item.id} className="mc-reviews__item">
                    <div className="mc-reviews__item-head">
                      <div>
                        <strong>{item.autor}</strong>
                        <span className="mc-reviews__item-date">
                          {formatReviewDate(item.criadoEm)}
                          {item.editada ? ' (editada)' : ''}
                        </span>
                      </div>
                      <StarRating value={item.nota} readOnly size={15} />
                    </div>
                    {item.comentario && <p className="mc-reviews__comment">{item.comentario}</p>}
                  </li>
                ))}
              </ul>
              <Pagination
                currentPage={data.page}
                totalItems={summary.total}
                pageSize={data.pageSize || 10}
                onPageChange={(next) => setPage(next)}
                disabled={loading}
              />
            </>
          ) : (
            <p className="mc-reviews__empty">
              Ainda não há avaliações públicas para este registro. Seja o primeiro a avaliar!
            </p>
          )}
        </>
      )}
    </section>
  );
}
