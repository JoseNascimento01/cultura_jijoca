import React, { useMemo, useState } from 'react';
import { computeWeightedScore } from '../../services/api';

const PARECER_STATUS_OPTIONS = [
  'Habilitado',
  'Inabilitado',
  'Recomendado',
  'Não Recomendado',
];

export default function TechnicalEvaluationForm({ evaluation, onSubmit, onCancel }) {
  const criterios = evaluation?.criterios || [];
  const [notas, setNotas] = useState(() => ({ ...(evaluation?.notas || {}) }));
  const [parecerTecnico, setParecerTecnico] = useState(evaluation?.parecerTecnico || '');
  const [statusParecer, setStatusParecer] = useState(evaluation?.statusParecer || 'Habilitado');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const notaFinal = useMemo(() => computeWeightedScore(criterios, notas), [criterios, notas]);
  const locked = Boolean(evaluation?.resultPublished);

  const handleSave = async (concluir) => {
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        notas,
        parecerTecnico,
        statusParecer,
        concluir,
      });
    } catch (err) {
      setError(err.message || 'Não foi possível salvar o parecer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mc-tech-eval">
      <div className="mc-tech-eval__header">
        <div>
          <h4>{evaluation.opportunityTitle}</h4>
          <p className="mc-tech-eval__meta">
            Inscrição <strong>{evaluation.code}</strong> • Proponente:{' '}
            <strong>{evaluation.proponente}</strong>
          </p>
        </div>
        <div className="mc-tech-eval__score-pill" role="status" aria-live="polite">
          <span>Nota Final Ponderada</span>
          <strong>{notaFinal.toFixed(2).replace('.', ',')} / 10</strong>
        </div>
      </div>

      {error && (
        <div className="mc-reviews__alert mc-reviews__alert--err" role="alert">
          {error}
        </div>
      )}

      {criterios.length === 0 ? (
        <p className="mc-reviews__empty">
          Este edital ainda não possui critérios configurados pelo gestor.
        </p>
      ) : (
        <div className="mc-tech-eval__criteria">
          {criterios.map((c) => (
            <div key={c.id} className="mc-tech-eval__criterion">
              <div className="mc-tech-eval__criterion-info">
                <label htmlFor={`crit-input-${c.id}`}>
                  <strong>{c.nome}</strong>
                  <span className="mc-tech-eval__weight">
                    Peso {c.peso} • Máx. {c.notaMaxima}
                  </span>
                </label>
                {c.descricao && <small>{c.descricao}</small>}
              </div>
              <input
                id={`crit-input-${c.id}`}
                type="number"
                min="0"
                max={c.notaMaxima}
                step="0.5"
                disabled={locked || saving}
                className="search-filter__input mc-tech-eval__num"
                value={notas[c.id] ?? ''}
                onChange={(e) => setNotas((prev) => ({ ...prev, [c.id]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      )}

      <div className="mc-tech-eval__field">
        <label htmlFor="tech-status-select">Status Preliminar *</label>
        <select
          id="tech-status-select"
          className="search-filter__select"
          disabled={locked || saving}
          value={statusParecer}
          onChange={(e) => setStatusParecer(e.target.value)}
        >
          {PARECER_STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="mc-tech-eval__field">
        <label htmlFor="tech-parecer-text">Parecer Técnico Descritivo *</label>
        <textarea
          id="tech-parecer-text"
          className="search-filter__input"
          rows={4}
          maxLength={4000}
          disabled={locked || saving}
          placeholder="Justifique tecnicamente as notas atribuídas em cada critério..."
          value={parecerTecnico}
          onChange={(e) => setParecerTecnico(e.target.value)}
        />
      </div>

      <div className="mc-tech-eval__actions">
        {onCancel && (
          <button type="button" className="button button--sm" onClick={onCancel} disabled={saving}>
            Voltar
          </button>
        )}
        {!locked && (
          <>
            <button
              type="button"
              className="button button--sm button--primary-outline"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              Salvar rascunho
            </button>
            <button
              type="button"
              className="button button--sm button--primary"
              disabled={saving}
              onClick={() => handleSave(true)}
            >
              {saving ? 'Enviando...' : 'Concluir parecer'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
