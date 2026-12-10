import React, { useCallback, useEffect, useState } from 'react';
import TechnicalEvaluationForm from './TechnicalEvaluationForm';
import { getAssignedEvaluations, submitTechnicalEvaluation } from '../../services/api';

export default function EvaluatorQueueSection() {
  const [statusFilter, setStatusFilter] = useState('todas');
  const [oppFilter, setOppFilter] = useState('');
  const [data, setData] = useState({ items: [], opportunities: [], totals: { pendentes: 0, concluidas: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeEval, setActiveEval] = useState(null);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAssignedEvaluations({
        status: statusFilter,
        opportunityId: oppFilter,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Não foi possível carregar sua fila de pareceres.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, oppFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (payload) => {
    await submitTechnicalEvaluation(activeEval.inscricaoId, payload);
    setFeedback(
      payload.concluir ? 'Parecer técnico concluído com sucesso!' : 'Rascunho de parecer salvo.'
    );
    setActiveEval(null);
    await load();
  };

  if (activeEval) {
    return (
      <div className="agent-panel__card-box">
        <TechnicalEvaluationForm
          evaluation={activeEval}
          onSubmit={handleSubmit}
          onCancel={() => setActiveEval(null)}
        />
      </div>
    );
  }

  return (
    <section className="agent-panel__subview">
      <div className="agent-panel__subview-head">
        <h2 className="agent-panel__section-title">Minhas Avaliações / Pareceres</h2>
        <span className="mc-reviews__total-pill">
          {data.totals?.pendentes || 0} pendentes • {data.totals?.concluidas || 0} concluídas
        </span>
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

      <div className="agent-panel__card-box" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <select
            className="search-filter__select"
            style={{ maxWidth: 220 }}
            aria-label="Filtrar por status do parecer"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="todas">Todos os status</option>
            <option value="pendente">Pendentes</option>
            <option value="concluida">Concluídas</option>
          </select>

          <select
            className="search-filter__select"
            style={{ maxWidth: 320 }}
            aria-label="Filtrar por edital"
            value={oppFilter}
            onChange={(e) => setOppFilter(e.target.value)}
          >
            <option value="">Todos os editais</option>
            {(data.opportunities || []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="agent-panel__card-box">Carregando fila de avaliações...</div>
      ) : data.items.length === 0 ? (
        <div className="agent-panel__card-box">
          Nenhuma inscrição atribuída a você para avaliação com os filtros selecionados.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {data.items.map((item) => (
            <div key={item.evaluationId} className="agent-panel__card-box">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <strong style={{ display: 'block', fontSize: '1rem' }}>
                    {item.opportunityTitle}
                  </strong>
                  <span style={{ fontSize: '0.84rem', color: '#6b5a45' }}>
                    Inscrição {item.code} • Proponente: {item.proponente}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span
                    className={`adm-badge ${
                      item.concluida ? 'adm-badge--approved' : 'adm-badge--pending'
                    }`}
                  >
                    {item.concluida ? `Concluída (${item.notaFinal})` : 'Pendente'}
                  </span>
                  <button
                    type="button"
                    className="button button--sm button--primary"
                    onClick={() => setActiveEval(item)}
                  >
                    {item.concluida ? 'Ver / Editar Parecer' : 'Avaliar Inscrição'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
