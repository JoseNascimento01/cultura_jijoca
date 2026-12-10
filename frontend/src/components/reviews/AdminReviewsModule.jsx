import React, { useCallback, useEffect, useState } from 'react';
import StarRating from './StarRating';
import Pagination from '../Pagination';
import {
  findEntities,
  getOpportunityRanking,
  saveOpportunityCriteria,
} from '../../services/api';
import {
  assignOpportunityEvaluator,
  deleteAdminReview,
  exportRowsToCsv,
  exportRowsToPdfPrint,
  fetchAdminReviews,
  fetchAdminReviewsSummary,
  fetchOpportunityEvaluationOverview,
  moderateAdminReview,
  publishOpportunityResult,
  removeOpportunityAssignment,
} from '../../services/adminApi';

export default function AdminReviewsModule({ onNotify }) {
  const [tab, setTab] = useState('moderacao');

  // --- Moderação ---
  const [modFilters, setModFilters] = useState({ tipo: '', status: '', nota: '', q: '', page: 1 });
  const [modData, setModData] = useState({ items: [], total: 0, page: 1, counts: {} });
  const [modSummary, setModSummary] = useState(null);
  const [modLoading, setModLoading] = useState(true);

  // --- Bancas e Editais ---
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOppId, setSelectedOppId] = useState('');
  const [oppOverview, setOppOverview] = useState(null);
  const [rankingData, setRankingData] = useState(null);
  const [criteriaDraft, setCriteriaDraft] = useState([]);
  const [selectedEvaluatorId, setSelectedEvaluatorId] = useState('');
  const [selectedInscricaoId, setSelectedInscricaoId] = useState('');
  const [vagas, setVagas] = useState('5');
  const [suplentes, setSuplentes] = useState('5');
  const [oppLoading, setOppLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadModeration = useCallback(async () => {
    setModLoading(true);
    try {
      const [res, sum] = await Promise.all([
        fetchAdminReviews(modFilters),
        fetchAdminReviewsSummary(),
      ]);
      setModData(res);
      setModSummary(sum);
    } catch (err) {
      onNotify?.(err.message || 'Erro ao carregar avaliações.');
    } finally {
      setModLoading(false);
    }
  }, [modFilters, onNotify]);

  useEffect(() => {
    if (tab === 'moderacao') loadModeration();
  }, [tab, loadModeration]);

  useEffect(() => {
    findEntities('opportunity')
      .then((list) => {
        setOpportunities(list || []);
        if (list?.length && !selectedOppId) setSelectedOppId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  const loadOppDetails = useCallback(async (oppId) => {
    if (!oppId) return;
    setOppLoading(true);
    try {
      const [ov, rk] = await Promise.all([
        fetchOpportunityEvaluationOverview(oppId),
        getOpportunityRanking(oppId),
      ]);
      setOppOverview(ov);
      setRankingData(rk);
      setCriteriaDraft(
        ov.criterios?.length
          ? ov.criterios
          : [
              { nome: 'Relevância Cultural', descricao: '', peso: 3, notaMaxima: 10 },
              { nome: 'Viabilidade Técnica', descricao: '', peso: 2, notaMaxima: 10 },
            ]
      );
      if (ov.avaliadores?.length) setSelectedEvaluatorId(String(ov.avaliadores[0].id));
      if (ov.inscricoes?.length) setSelectedInscricaoId(String(ov.inscricoes[0].id));
    } catch (err) {
      onNotify?.(err.message || 'Erro ao carregar dados do edital.');
    } finally {
      setOppLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (tab === 'bancas' && selectedOppId) loadOppDetails(selectedOppId);
  }, [tab, selectedOppId, loadOppDetails]);

  const handleModerate = async (reviewId, status) => {
    setBusy(true);
    try {
      await moderateAdminReview(reviewId, status);
      onNotify?.(`Avaliação marcada como "${status}".`);
      await loadModeration();
    } catch (err) {
      onNotify?.(err.message || 'Erro ao moderar avaliação.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Excluir esta avaliação permanentemente?')) return;
    setBusy(true);
    try {
      await deleteAdminReview(reviewId);
      onNotify?.('Avaliação excluída.');
      await loadModeration();
    } catch (err) {
      onNotify?.(err.message || 'Erro ao excluir avaliação.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCriteria = async () => {
    if (!selectedOppId) return;
    setBusy(true);
    try {
      await saveOpportunityCriteria(selectedOppId, criteriaDraft);
      onNotify?.('Critérios de avaliação salvos com sucesso.');
      await loadOppDetails(selectedOppId);
    } catch (err) {
      onNotify?.(err.message || 'Erro ao salvar critérios.');
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedOppId || !selectedEvaluatorId || !selectedInscricaoId) return;
    setBusy(true);
    try {
      await assignOpportunityEvaluator(selectedOppId, {
        avaliadorId: selectedEvaluatorId,
        inscricaoIds: [selectedInscricaoId],
      });
      onNotify?.('Parecerista atribuído à inscrição.');
      await loadOppDetails(selectedOppId);
    } catch (err) {
      onNotify?.(err.message || 'Não foi possível atribuir parecerista.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnassign = async (evaluationId) => {
    setBusy(true);
    try {
      await removeOpportunityAssignment(selectedOppId, evaluationId);
      onNotify?.('Atribuição removida.');
      await loadOppDetails(selectedOppId);
    } catch (err) {
      onNotify?.(err.message || 'Não foi possível remover atribuição.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm('Publicar o resultado final deste edital para os agentes inscritos?')) return;
    setBusy(true);
    try {
      await publishOpportunityResult(selectedOppId, {
        vagas: Number(vagas) || 0,
        suplentes: Number(suplentes) || 0,
      });
      onNotify?.('Resultado publicado com sucesso!');
      await loadOppDetails(selectedOppId);
    } catch (err) {
      onNotify?.(err.message || 'Não foi possível publicar o resultado.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportRanking = (fmt) => {
    const rows = rankingData?.ranking || [];
    const cols = [
      { key: 'posicao', label: 'Posição' },
      { key: 'code', label: 'Código' },
      { key: 'proponente', label: 'Proponente' },
      { key: 'notaFinal', label: 'Nota Final' },
      { key: 'statusPareceres', label: 'Parecer' },
      { key: 'statusFinal', label: 'Resultado Final' },
    ];
    const title = `Ranking — ${rankingData?.opportunity?.name || 'Edital'}`;
    if (fmt === 'csv') {
      exportRowsToCsv(`ranking-edital-${selectedOppId}.csv`, cols, rows);
    } else {
      exportRowsToPdfPrint(title, [{ label: 'Inscrições', value: rows.length }], cols, rows);
    }
  };

  return (
    <div className="adm-reviews-module">
      <div className="adm-module-toolbar" style={{ marginBottom: 16 }}>
        <div className="adm-module-filters" role="tablist" aria-label="Módulo de Avaliações">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'moderacao'}
            className={tab === 'moderacao' ? 'adm-btn-approve' : 'adm-btn-ghost'}
            onClick={() => setTab('moderacao')}
          >
            Moderação de Avaliações Públicas ({modData.total || 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'bancas'}
            className={tab === 'bancas' ? 'adm-btn-approve' : 'adm-btn-ghost'}
            onClick={() => setTab('bancas')}
          >
            Bancas, Critérios e Ranking de Editais
          </button>
        </div>
      </div>

      {tab === 'moderacao' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {modSummary?.overall && (
            <div className="adm-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              <div className="adm-kpi-card">
                <div className="adm-kpi-card__label">Média Geral do Município</div>
                <div className="adm-kpi-card__value">
                  {modSummary.overall.approvedTotal > 0
                    ? `${Number(modSummary.overall.average).toFixed(1).replace('.', ',')} ★`
                    : '—'}
                </div>
              </div>
              <div className="adm-kpi-card">
                <div className="adm-kpi-card__label">Total de Avaliações</div>
                <div className="adm-kpi-card__value">{modSummary.overall.total}</div>
              </div>
              <div className="adm-kpi-card">
                <div className="adm-kpi-card__label">Recentes (30 dias)</div>
                <div className="adm-kpi-card__value">{modSummary.overall.recentCount}</div>
              </div>
              <div className="adm-kpi-card">
                <div className="adm-kpi-card__label">Ocultas / Pendentes</div>
                <div className="adm-kpi-card__value">
                  {(modSummary.overall.hiddenCount || 0) + (modSummary.overall.pendingCount || 0)}
                </div>
              </div>
            </div>
          )}

          {modSummary?.byEntity?.length > 0 && (
            <div className="adm-panel-card">
              <h2 className="adm-panel-card__title" style={{ marginBottom: 12 }}>
                Visão Consolidada por Entidade (Ranking)
              </h2>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Entidade</th>
                      <th>Categoria</th>
                      <th>Avaliações</th>
                      <th>Nota Média</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modSummary.byEntity.slice(0, 15).map((row) => (
                      <tr key={`${row.entidadeTipo}-${row.entidadeId}`}>
                        <td><strong>{row.entidadeNome}</strong></td>
                        <td>{row.tipoLabel}</td>
                        <td className="adm-num-cell">{row.total}</td>
                        <td className="adm-num-cell">
                          <strong>{Number(row.average).toFixed(1).replace('.', ',')} ★</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="adm-panel-card">
          <div className="adm-module-toolbar">
            <h2 className="adm-panel-card__title">Moderação de Comentários Públicos</h2>
            <div className="adm-module-filters">
              <select
                className="adm-select"
                aria-label="Filtrar por tipo de entidade"
                value={modFilters.tipo}
                onChange={(e) => setModFilters((f) => ({ ...f, tipo: e.target.value, page: 1 }))}
              >
                <option value="">Todos os tipos</option>
                <option value="agente">Agentes</option>
                <option value="evento">Eventos</option>
                <option value="espaco">Espaços</option>
                <option value="projeto">Projetos</option>
              </select>
              <select
                className="adm-select"
                aria-label="Filtrar por nota"
                value={modFilters.nota}
                onChange={(e) => setModFilters((f) => ({ ...f, nota: e.target.value, page: 1 }))}
              >
                <option value="">Todas as notas</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
              <select
                className="adm-select"
                aria-label="Filtrar por status"
                value={modFilters.status}
                onChange={(e) => setModFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
              >
                <option value="">Todos os status</option>
                <option value="aprovada">Aprovada</option>
                <option value="pendente">Pendente</option>
                <option value="oculta">Oculta</option>
              </select>
            </div>
          </div>

          {modLoading ? (
            <div className="adm-empty">Carregando avaliações...</div>
          ) : modData.items.length === 0 ? (
            <div className="adm-empty">Nenhuma avaliação pública encontrada com estes filtros.</div>
          ) : (
            <>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Entidade</th>
                      <th>Autor</th>
                      <th>Nota</th>
                      <th>Comentário</th>
                      <th>Status</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modData.items.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.entidadeNome}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#756754' }}>{r.tipoLabel}</div>
                        </td>
                        <td>{r.autor}</td>
                        <td>
                          <StarRating value={r.nota} readOnly size={14} />
                        </td>
                        <td style={{ maxWidth: 280 }}>{r.comentario || '—'}</td>
                        <td>
                          <span
                            className={`adm-badge ${
                              r.status === 'aprovada'
                                ? 'adm-badge--approved'
                                : r.status === 'oculta'
                                  ? 'adm-badge--rejected'
                                  : 'adm-badge--pending'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td>
                          <div className="adm-row-actions">
                            {r.status !== 'aprovada' && (
                              <button
                                type="button"
                                className="adm-btn-approve"
                                disabled={busy}
                                onClick={() => handleModerate(r.id, 'aprovada')}
                              >
                                Aprovar
                              </button>
                            )}
                            {r.status !== 'oculta' && (
                              <button
                                type="button"
                                className="adm-btn-ghost"
                                disabled={busy}
                                onClick={() => handleModerate(r.id, 'oculta')}
                              >
                                Ocultar
                              </button>
                            )}
                            <button
                              type="button"
                              className="adm-btn-danger"
                              disabled={busy}
                              onClick={() => handleDeleteReview(r.id)}
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={modData.page}
                totalItems={modData.total}
                pageSize={10}
                onPageChange={(p) => setModFilters((f) => ({ ...f, page: p }))}
                disabled={modLoading}
              />
            </>
          )}
        </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="adm-panel-card">
            <div className="adm-module-toolbar" style={{ marginBottom: 0 }}>
              <h2 className="adm-panel-card__title">Gestão de Bancas e Critérios por Edital</h2>
              <select
                className="adm-select"
                style={{ maxWidth: 420 }}
                aria-label="Selecionar edital"
                value={selectedOppId}
                onChange={(e) => setSelectedOppId(e.target.value)}
              >
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {oppLoading ? (
            <div className="adm-panel-card">
              <div className="adm-empty">Carregando estrutura do edital...</div>
            </div>
          ) : (
            oppOverview && (
              <>
                {/* 1. Matriz de Critérios */}
                <div className="adm-panel-card">
                  <div className="adm-module-toolbar">
                    <h3 className="adm-panel-card__title">1. Critérios de Avaliação</h3>
                    <div className="adm-module-filters">
                      <button
                        type="button"
                        className="adm-btn-ghost"
                        disabled={busy || Boolean(oppOverview.resultPublished)}
                        onClick={() =>
                          setCriteriaDraft((prev) => [
                            ...prev,
                            { nome: '', descricao: '', peso: 1, notaMaxima: 10 },
                          ])
                        }
                      >
                        + Adicionar Critério
                      </button>
                      <button
                        type="button"
                        className="adm-btn-approve"
                        disabled={busy || Boolean(oppOverview.resultPublished)}
                        onClick={handleSaveCriteria}
                      >
                        Salvar Critérios
                      </button>
                    </div>
                  </div>
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Critério</th>
                          <th>Peso</th>
                          <th>Nota Máx.</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {criteriaDraft.map((c, idx) => (
                          <tr key={c.id || idx}>
                            <td>
                              <input
                                type="text"
                                className="adm-input"
                                style={{ width: '100%' }}
                                placeholder="Ex: Relevância Cultural"
                                value={c.nome}
                                onChange={(e) =>
                                  setCriteriaDraft((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, nome: e.target.value } : row
                                    )
                                  )
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                className="adm-input"
                                style={{ width: 80 }}
                                value={c.peso}
                                onChange={(e) =>
                                  setCriteriaDraft((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, peso: e.target.value } : row
                                    )
                                  )
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                className="adm-input"
                                style={{ width: 80 }}
                                value={c.notaMaxima}
                                onChange={(e) =>
                                  setCriteriaDraft((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, notaMaxima: e.target.value } : row
                                    )
                                  )
                                }
                              />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="adm-btn-danger"
                                disabled={busy || Boolean(oppOverview.resultPublished)}
                                onClick={() =>
                                  setCriteriaDraft((prev) => prev.filter((_, i) => i !== idx))
                                }
                              >
                                Remover
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Atribuição de Pareceristas */}
                <div className="adm-panel-card">
                  <div className="adm-module-toolbar">
                    <h3 className="adm-panel-card__title">2. Atribuição de Pareceristas</h3>
                    <div className="adm-module-filters">
                      <select
                        className="adm-select"
                        aria-label="Selecionar inscrição"
                        value={selectedInscricaoId}
                        onChange={(e) => setSelectedInscricaoId(e.target.value)}
                      >
                        {oppOverview.inscricoes.length === 0 ? (
                          <option value="">Sem inscrições</option>
                        ) : (
                          oppOverview.inscricoes.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.code} — {i.responsible}
                            </option>
                          ))
                        )}
                      </select>
                      <select
                        className="adm-select"
                        aria-label="Selecionar parecerista"
                        value={selectedEvaluatorId}
                        onChange={(e) => setSelectedEvaluatorId(e.target.value)}
                      >
                        {oppOverview.avaliadores.length === 0 ? (
                          <option value="">Sem pareceristas cadastrados</option>
                        ) : (
                          oppOverview.avaliadores.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.email})
                            </option>
                          ))
                        )}
                      </select>
                      <button
                        type="button"
                        className="adm-btn-approve"
                        disabled={
                          busy ||
                          !selectedInscricaoId ||
                          !selectedEvaluatorId ||
                          Boolean(oppOverview.resultPublished)
                        }
                        onClick={handleAssign}
                      >
                        Vincular Parecerista
                      </button>
                    </div>
                  </div>
                  {oppOverview.inscricoes.length === 0 ? (
                    <div className="adm-empty">
                      Nenhuma inscrição formal registrada neste edital ainda.
                    </div>
                  ) : (
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>Inscrição</th>
                            <th>Proponente</th>
                            <th>Pareceristas Atribuídos</th>
                            <th>Média</th>
                          </tr>
                        </thead>
                        <tbody>
                          {oppOverview.inscricoes.map((insc) => (
                            <tr key={insc.id}>
                              <td>
                                <strong>{insc.code}</strong>
                              </td>
                              <td>{insc.responsible}</td>
                              <td>
                                {insc.avaliadores.length === 0 ? (
                                  <span style={{ color: '#756754' }}>Aguardando atribuição</span>
                                ) : (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {insc.avaliadores.map((ev) => (
                                      <span key={ev.evaluationId} className="adm-badge adm-badge--role">
                                        {ev.avaliadorNome} ({ev.concluida ? `${ev.notaFinal}` : 'Pendente'})
                                        {!ev.concluida && !oppOverview.resultPublished && (
                                          <button
                                            type="button"
                                            style={{
                                              marginLeft: 6,
                                              border: 'none',
                                              background: 'transparent',
                                              cursor: 'pointer',
                                              fontWeight: 700,
                                            }}
                                            aria-label="Remover parecerista"
                                            onClick={() => handleUnassign(ev.evaluationId)}
                                          >
                                            ×
                                          </button>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="adm-num-cell">
                                <strong>{insc.mediaFinal !== null ? insc.mediaFinal : '—'}</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 3. Ranking Consolidado & Publicação */}
                <div className="adm-panel-card">
                  <div className="adm-module-toolbar">
                    <h3 className="adm-panel-card__title">3. Ranking Consolidado</h3>
                    <div className="adm-module-filters">
                      <button
                        type="button"
                        className="adm-btn-ghost"
                        onClick={() => handleExportRanking('csv')}
                      >
                        Exportar CSV
                      </button>
                      <button
                        type="button"
                        className="adm-btn-ghost"
                        onClick={() => handleExportRanking('pdf')}
                      >
                        Exportar PDF
                      </button>
                      {!oppOverview.resultPublished && (
                        <>
                          <input
                            type="number"
                            min="0"
                            className="adm-input"
                            style={{ width: 88 }}
                            aria-label="Vagas"
                            placeholder="Vagas"
                            value={vagas}
                            onChange={(e) => setVagas(e.target.value)}
                          />
                          <input
                            type="number"
                            min="0"
                            className="adm-input"
                            style={{ width: 96 }}
                            aria-label="Suplentes"
                            placeholder="Suplentes"
                            value={suplentes}
                            onChange={(e) => setSuplentes(e.target.value)}
                          />
                          <button
                            type="button"
                            className="adm-btn-approve"
                            disabled={busy}
                            onClick={handlePublish}
                          >
                            Publicar Resultado
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {(rankingData?.ranking || []).length === 0 ? (
                    <div className="adm-empty">Nenhuma inscrição no ranking deste edital.</div>
                  ) : (
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Código</th>
                            <th>Proponente</th>
                            <th>Pareceres</th>
                            <th>Nota Final</th>
                            <th>Status Final</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rankingData.ranking.map((row) => (
                            <tr key={row.inscricaoId}>
                              <td className="adm-num-cell">
                                <strong>{row.posicao}º</strong>
                              </td>
                              <td>{row.code}</td>
                              <td>{row.proponente}</td>
                              <td className="adm-num-cell">
                                {row.concluidos}/{row.pareceristas}
                              </td>
                              <td className="adm-num-cell">
                                <strong>{row.notaFinal !== null ? row.notaFinal : '—'}</strong>
                              </td>
                              <td>
                                <span
                                  className={`adm-badge ${
                                    row.statusFinal === 'Selecionado'
                                      ? 'adm-badge--approved'
                                      : row.statusFinal === 'Inabilitado'
                                        ? 'adm-badge--rejected'
                                        : 'adm-badge--pending'
                                  }`}
                                >
                                  {row.statusFinal || row.statusPareceres || 'Em avaliação'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}
