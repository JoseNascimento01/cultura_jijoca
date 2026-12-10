import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StarRating from '../components/reviews/StarRating';
import Pagination from '../components/Pagination';
import {
  deleteEntityReview,
  formatRatingValue,
  getAuthUser,
  getMySubmittedReviews,
  updateEntityReview,
} from '../services/api';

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

const CATEGORY_TABS = [
  { key: '', label: 'Todas' },
  { key: 'agente', label: 'Agentes' },
  { key: 'evento', label: 'Eventos' },
  { key: 'espaco', label: 'Espaços' },
  { key: 'projeto', label: 'Projetos' },
];

export default function VisitorPanelPage() {
  const user = getAuthUser();
  const displayName = user?.profile?.name || 'Visitante';
  const avatarUrl = user?.profile?.avatarUrl || '';
  const coverUrl = user?.profile?.coverUrl || '/jericoacoara-hero.jpg';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  const [tipo, setTipo] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({
    summary: { total: 0, average: 0, byCategory: { agente: 0, evento: 0, espaco: 0, projeto: 0 } },
    items: [],
    totalFiltered: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Edição inline
  const [editingId, setEditingId] = useState(null);
  const [editNota, setEditNota] = useState(5);
  const [editComentario, setEditComentario] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMySubmittedReviews({ tipo, q: query.trim(), page });
      setData(res);
    } catch (err) {
      setError(err.message || 'Não foi possível carregar suas avaliações.');
    } finally {
      setLoading(false);
    }
  }, [tipo, query, page]);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditNota(item.nota);
    setEditComentario(item.comentario || '');
    setFeedback('');
    setError('');
  };

  const handleSaveEdit = async (reviewId) => {
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await updateEntityReview(reviewId, { nota: editNota, comentario: editComentario });
      setEditingId(null);
      setFeedback('Avaliação atualizada com sucesso!');
      await load();
    } catch (err) {
      setError(err.message || 'Erro ao atualizar avaliação.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Tem certeza que deseja excluir esta avaliação?')) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await deleteEntityReview(reviewId);
      if (editingId === reviewId) setEditingId(null);
      setFeedback('Avaliação excluída com sucesso.');
      await load();
    } catch (err) {
      setError(err.message || 'Erro ao excluir avaliação.');
    } finally {
      setSaving(false);
    }
  };

  const { summary, items, totalFiltered } = data;

  return (
    <div className="agent-panel visitor-panel">
      <div className="agent-panel__main" style={{ width: '100%' }}>
        {/* Cabeçalho de Boas-Vindas */}
        <header className="agent-hero">
          <div
            className="agent-hero__cover"
            style={{ backgroundImage: `url("${coverUrl}")` }}
          />
          <div className="agent-hero__bar-wrap">
            <div className="agent-hero__avatar">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                />
              ) : (
                <span>{initials || 'V'}</span>
              )}
            </div>
            <div className="agent-hero__welcome">
              <h1 style={{ fontSize: 'clamp(1.25rem, 2.4vw, 1.65rem)', margin: 0 }}>
                Olá, {displayName}, bem-vindo ao seu painel no Mapa da Cultura de Jijoca de Jericoacoara!
              </h1>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.9rem', opacity: 0.85 }}>
                Acompanhe, edite ou gerencie as avaliações que você enviou para agentes, eventos,
                espaços e projetos culturais do município.
              </p>
            </div>
          </div>
        </header>

        <div className="agent-panel__body" style={{ maxWidth: 1160, margin: '1.5rem auto 0', width: '100%' }}>
          {/* Cards de Resumo das Avaliações Feitas */}
          <section
            aria-label="Resumo das avaliações realizadas"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '0.9rem',
              marginBottom: '1.5rem',
            }}
          >
            <div className="agent-panel__card-box" style={{ textAlign: 'center', padding: '1rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#5f5040', fontWeight: 600 }}>
                Total de avaliações
              </span>
              <strong
                style={{
                  display: 'block',
                  fontSize: '1.85rem',
                  color: '#16462b',
                  marginTop: 4,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {summary.total}
              </strong>
            </div>

            <div className="agent-panel__card-box" style={{ textAlign: 'center', padding: '1rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#5f5040', fontWeight: 600 }}>
                Média das notas dadas
              </span>
              <strong
                style={{
                  display: 'block',
                  fontSize: '1.85rem',
                  color: '#b86f12',
                  marginTop: 4,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {summary.total > 0 ? `${formatRatingValue(summary.average)} ★` : '—'}
              </strong>
            </div>

            <div className="agent-panel__card-box" style={{ padding: '1rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#5f5040', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Por categoria avaliada
              </span>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '4px 10px',
                  fontSize: '0.82rem',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <span>Agentes: <strong>{summary.byCategory?.agente || 0}</strong></span>
                <span>Eventos: <strong>{summary.byCategory?.evento || 0}</strong></span>
                <span>Espaços: <strong>{summary.byCategory?.espaco || 0}</strong></span>
                <span>Projetos: <strong>{summary.byCategory?.projeto || 0}</strong></span>
              </div>
            </div>
          </section>

          {/* Seção Principal — Minhas Avaliações Realizadas */}
          <section className="agent-panel__card-box" aria-labelledby="visitor-reviews-heading">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <h2 id="visitor-reviews-heading" style={{ margin: 0, fontSize: '1.3rem' }}>
                Minhas Avaliações Realizadas
              </h2>
              <Link to="/painel/configuracoes-privacidade" className="agent-panel__subtle-link">
                Perfil e Privacidade →
              </Link>
            </div>

            {/* Filtros e Busca */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                marginBottom: '1.15rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }} role="tablist" aria-label="Filtrar por categoria">
                {CATEGORY_TABS.map((t) => (
                  <button
                    key={t.key || 'all'}
                    type="button"
                    role="tab"
                    aria-selected={tipo === t.key}
                    className={`button button--sm ${tipo === t.key ? 'button--primary' : 'button--primary-outline'}`}
                    onClick={() => {
                      setTipo(t.key);
                      setPage(1);
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                className="search-filter__input"
                style={{ maxWidth: 290, minHeight: 40 }}
                placeholder="Buscar entidade avaliada..."
                aria-label="Buscar pelo nome da entidade avaliada"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>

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

            {loading ? (
              <div aria-busy="true" aria-label="Carregando suas avaliações">
                <div className="mc-skeleton" style={{ height: 88, borderRadius: 12, marginBottom: 10 }} />
                <div className="mc-skeleton" style={{ height: 88, borderRadius: 12 }} />
              </div>
            ) : items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <p style={{ color: '#5f5040', marginBottom: '1.15rem', fontSize: '0.96rem' }}>
                  {summary.total === 0
                    ? 'Você ainda não avaliou nenhum agente, evento, espaço ou projeto cultural.'
                    : 'Nenhuma avaliação encontrada para os filtros selecionados.'}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem' }}>
                  <Link to="/agentes" className="button button--sm button--primary">
                    Explorar Agentes
                  </Link>
                  <Link to="/eventos" className="button button--sm button--primary-outline">
                    Explorar Eventos
                  </Link>
                  <Link to="/espacos" className="button button--sm button--primary-outline">
                    Explorar Espaços
                  </Link>
                  <Link to="/projetos" className="button button--sm button--primary-outline">
                    Explorar Projetos
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <ul className="mc-reviews__list">
                  {items.map((item) => {
                    const isEditing = editingId === item.id;
                    const isHidden = item.status === 'oculta';
                    return (
                      <li key={item.id} className="mc-reviews__item">
                        <div className="mc-reviews__item-head">
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                            <span className="opp-type-pill">{item.tipoLabel}</span>
                            <Link
                              to={item.singleUrl}
                              style={{ fontWeight: 700, color: '#16462b', textDecoration: 'none' }}
                            >
                              {item.entidade_nome}
                            </Link>
                          </div>
                          <span
                            className={`adm-badge ${
                              isHidden ? 'adm-badge--rejected' : 'adm-badge--approved'
                            }`}
                          >
                            {isHidden ? 'Oculta pela moderação' : 'Publicada'}
                          </span>
                        </div>

                        {isEditing ? (
                          <div className="mc-reviews__form" style={{ marginTop: '0.75rem' }}>
                            <div className="mc-reviews__form-row">
                              <label className="mc-reviews__label">Alterar nota *</label>
                              <StarRating value={editNota} onChange={setEditNota} size={24} />
                            </div>
                            <div className="mc-reviews__form-row">
                              <label className="mc-reviews__label" htmlFor={`edit-rev-${item.id}`}>
                                Comentário (até 500 caracteres)
                              </label>
                              <textarea
                                id={`edit-rev-${item.id}`}
                                className="search-filter__input"
                                rows={3}
                                maxLength={500}
                                value={editComentario}
                                onChange={(e) => setEditComentario(e.target.value)}
                              />
                            </div>
                            <div className="mc-reviews__form-actions">
                              <button
                                type="button"
                                className="button button--sm"
                                disabled={saving}
                                onClick={() => setEditingId(null)}
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                className="button button--sm button--primary"
                                disabled={saving}
                                onClick={() => handleSaveEdit(item.id)}
                              >
                                {saving ? 'Salvando...' : 'Salvar alterações'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '0.5rem',
                                marginTop: '0.4rem',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <StarRating value={item.nota} readOnly size={16} />
                                <span style={{ fontSize: '0.78rem', color: '#6b5a45' }}>
                                  Enviada em {formatPtDate(item.criado_em)}
                                  {item.editada ? ` • Editada em ${formatPtDate(item.atualizado_em)}` : ''}
                                </span>
                              </div>
                              <div style={{ display: 'flex', gap: '0.45rem' }}>
                                <button
                                  type="button"
                                  className="button button--sm button--primary-outline"
                                  disabled={saving}
                                  onClick={() => startEdit(item)}
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  className="button button--sm entity-action-btn--danger"
                                  disabled={saving}
                                  onClick={() => handleDelete(item.id)}
                                >
                                  Excluir
                                </button>
                              </div>
                            </div>
                            {item.comentario && (
                              <p className="mc-reviews__comment">{item.comentario}</p>
                            )}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <Pagination
                  currentPage={data.page}
                  totalItems={totalFiltered}
                  pageSize={10}
                  onPageChange={setPage}
                  disabled={loading}
                />
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
