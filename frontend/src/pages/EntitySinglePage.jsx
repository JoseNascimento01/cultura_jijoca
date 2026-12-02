import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import McIcon from '../components/McIcon';
import {
  ENTITY_META,
  findOneEntity,
  updateEntity,
  deleteEntity,
  submitRegistration,
} from '../services/api';

export default function EntitySinglePage({ entityType = 'agent' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;

  const [entity, setEntity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  // Estado do formulário de edição
  const [editForm, setEditForm] = useState({
    name: '',
    shortDescription: '',
    longDescription: '',
    endereco: '',
    telefonePublico: '',
    emailPublico: '',
  });

  useEffect(() => {
    setLoading(true);
    findOneEntity(entityType, id).then((found) => {
      setEntity(found);
      if (found) {
        setEditForm({
          name: found.name || '',
          shortDescription: found.shortDescription || '',
          longDescription: (found.longDescription || '').replace(/<\/?p>/g, ''),
          endereco: found.endereco || '',
          telefonePublico: found.telefonePublico || '',
          emailPublico: found.emailPublico || '',
        });
      }
      setLoading(false);
    });
  }, [entityType, id]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const updated = await updateEntity(entityType, id, {
      ...editForm,
      longDescription: `<p>${editForm.longDescription}</p>`,
    });
    if (updated) {
      setEntity(updated);
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    await deleteEntity(entityType, id);
    navigate(`/${meta.routePath}`);
  };

  if (loading) {
    return (
      <div className="mc-container" style={{ padding: '3rem 1.25rem' }}>
        <div className="entity-section-card">Carregando dados de {meta.label}...</div>
      </div>
    );
  }

  if (!entity) {
    return (
      <div className="mc-container" style={{ padding: '3rem 1.25rem' }}>
        <div className="entity-section-card">
          <h2>{meta.label} não encontrado(a)</h2>
          <p style={{ margin: '0.75rem 0 1.25rem', color: 'var(--mc-gray-700)' }}>
            O registro solicitado não foi localizado.
          </p>
          <Link to={`/${meta.routePath}`} className="button button--primary">
            Voltar para {meta.pluralLabel}
          </Link>
        </div>
      </div>
    );
  }

  const areas = entity.terms?.area || [];
  const tags = entity.terms?.tag || [];

  return (
    <div className={`main-app single single-${entityType}`}>
      {/* mc-breadcrumb */}
      <nav className="mc-breadcrumb" aria-label="Breadcrumb">
        <Link to="/painel">Início</Link>
        <span>/</span>
        <Link to={`/${meta.routePath}`}>{meta.pluralLabel}</Link>
        <span>/</span>
        <strong>{entity.name}</strong>
      </nav>

      {/* entity-header */}
      <header className="entity-header">
        <div className={`entity-header__cover ${meta.colorClass}__background`} />
        <div className="entity-header__body">
          <div className="entity-header__main">
            <div className={`entity-header__avatar ${meta.colorClass}__background`}>
              {entity.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <span className={`entity-card__badge ${meta.colorClass}__background`}>
                <McIcon name={entityType} size={13} /> {meta.label}
              </span>
              <h1 style={{ fontSize: '1.85rem', fontWeight: 800, lineHeight: 1.2 }}>
                {entity.name}
              </h1>
              {entity.subTitle && (
                <p style={{ fontWeight: 600, color: 'var(--mc-gray-700)', marginTop: '0.25rem' }}>
                  {entity.subTitle}
                </p>
              )}

              <div className="entity-header__metadata">
                <dl>
                  <dt>ID:</dt>
                  <dd>#{entity.id}</dd>
                </dl>
                {entity.type && (
                  <dl>
                    <dt>Tipo:</dt>
                    <dd className={`${meta.colorClass}__color`}>{entity.type.name}</dd>
                  </dl>
                )}
                {entity.ownerEntity && (
                  <dl>
                    <dt>Vinculado com:</dt>
                    <dd>{entity.ownerEntity.name}</dd>
                  </dl>
                )}
              </div>
            </div>
          </div>

          {/* entity-actions */}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="button button--primary-outline"
              onClick={() => setIsEditing((v) => !v)}
            >
              <McIcon name="edit" size={16} />
              {isEditing ? 'Cancelar Edição' : `Editar ${meta.label}`}
            </button>
            <button
              type="button"
              className="button"
              style={{ color: 'var(--mc-danger-500)' }}
              onClick={handleDelete}
            >
              <McIcon name="trash" size={16} /> Excluir
            </button>
          </div>
        </div>
      </header>

      {/* Abas (mc-tabs) */}
      <div className="mc-container">
        <div className="mc-tabs__header" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'info'}
            className={`mc-tab-btn ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            Informações
          </button>
          {entityType === 'opportunity' && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'phases'}
              className={`mc-tab-btn ${activeTab === 'phases' ? 'active' : ''}`}
              onClick={() => setActiveTab('phases')}
            >
              Cronograma e Fases
            </button>
          )}
        </div>
      </div>

      {/* Formulário de Edição */}
      {isEditing && (
        <div className="mc-container" style={{ marginBottom: '2rem' }}>
          <form className="entity-section-card" onSubmit={handleSaveEdit}>
            <h3>Editar {meta.label}</h3>
            <div className="grid-12">
              <div className="col-6 search-filter__group">
                <label>Nome *</label>
                <input
                  className="search-filter__input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="col-6 search-filter__group">
                <label>Endereço / Cidade - UF</label>
                <input
                  className="search-filter__input"
                  value={editForm.endereco}
                  onChange={(e) => setEditForm({ ...editForm, endereco: e.target.value })}
                />
              </div>
              <div className="col-12 search-filter__group">
                <label>Descrição Curta</label>
                <textarea
                  className="search-filter__input"
                  rows={2}
                  value={editForm.shortDescription}
                  onChange={(e) =>
                    setEditForm({ ...editForm, shortDescription: e.target.value })
                  }
                />
              </div>
              <div className="col-12 search-filter__group">
                <label>Descrição Detalhada</label>
                <textarea
                  className="search-filter__input"
                  rows={4}
                  value={editForm.longDescription}
                  onChange={(e) =>
                    setEditForm({ ...editForm, longDescription: e.target.value })
                  }
                />
              </div>
            </div>
            <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="button button--primary">
                Salvar Alterações
              </button>
              <button
                type="button"
                className="button"
                onClick={() => setIsEditing(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid Principal + Aside (mc-container) */}
      <div className="entity-single-grid">
        <main>
          {/* Inscrição em Oportunidade (opportunity-subscription) */}
          {entityType === 'opportunity' && (
            <div className="entity-section-card">
              <h3>Inscrições na Oportunidade</h3>
              <p style={{ color: 'var(--mc-gray-700)', marginBottom: '1rem' }}>
                Período de inscrição:{' '}
                <strong>
                  {entity.registrationFrom || '01/10/2026'} até{' '}
                  {entity.registrationTo || '20/12/2026'}
                </strong>
              </p>
              {subscribed ? (
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--mc-radius-sm)',
                    background: '#eef5e6',
                    color: 'var(--mc-spaces-500)',
                    fontWeight: 700,
                  }}
                >
                  ✔ Inscrição iniciada com sucesso! Acompanhe no seu Painel de Controle.
                </div>
              ) : (
                <button
                  type="button"
                  className="button opportunity__background"
                  onClick={() => {
                    submitRegistration(entity);
                    setSubscribed(true);
                  }}
                >
                  Fazer Inscrição neste Edital
                </button>
              )}
            </div>
          )}

          {/* Resumo e Descrição Detalhada */}
          <div className="entity-section-card">
            <h3>Apresentação / Descrição</h3>
            <p style={{ fontWeight: 600, marginBottom: '1rem' }}>{entity.shortDescription}</p>
            {entity.longDescription && (
              <div
                className="description"
                style={{ color: 'var(--mc-gray-700)', lineHeight: 1.7 }}
                dangerouslySetInnerHTML={{ __html: entity.longDescription }}
              />
            )}
          </div>

          {/* Informações específicas de Espaço (space-info) */}
          {entityType === 'space' && (
            <div className="entity-section-card">
              <h3>Informações do Espaço Cultural</h3>
              <div className="grid-12">
                <div className="col-6">
                  <strong>Endereço:</strong>
                  <p>{entity.endereco || 'Não informado'}</p>
                </div>
                <div className="col-6">
                  <strong>Horário de Funcionamento:</strong>
                  <p>{entity.horario || 'Terça a Domingo, 09h às 18h'}</p>
                </div>
                <div className="col-6">
                  <strong>Capacidade:</strong>
                  <p>{entity.capacidade ? `${entity.capacidade} pessoas` : 'Livre'}</p>
                </div>
                <div className="col-6">
                  <strong>Acessibilidade:</strong>
                  <p>{entity.acessibilidade || 'Sim'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Ocorrências de Evento (entity-occurrence-list / event-age-rating) */}
          {entityType === 'event' && (
            <div className="entity-section-card">
              <h3>Programação e Classificação Indicativa</h3>
              <p style={{ marginBottom: '0.75rem' }}>
                <strong>Classificação Etária:</strong> {entity.classificacaoEtaria || 'Livre'}
              </p>
              {(entity.occurrences || []).map((occ, i) => (
                <div
                  key={i}
                  style={{
                    padding: '0.85rem',
                    background: 'var(--mc-gray-100)',
                    borderRadius: 'var(--mc-radius-sm)',
                    marginBottom: '0.5rem',
                  }}
                >
                  <div>
                    <strong>Local:</strong> {occ.spaceName}
                  </div>
                  <div>
                    <strong>Horário:</strong> {occ.rule} • <strong>Entrada:</strong> {occ.price}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Dados de Contato Público (agent-data-1 / project additional-info) */}
          {(entity.endereco || entity.telefonePublico || entity.emailPublico) && (
            <div className="entity-section-card">
              <h3>Dados e Contato Público</h3>
              {entity.endereco && (
                <p style={{ marginBottom: '0.4rem' }}>
                  <strong>Endereço:</strong> {entity.endereco}
                </p>
              )}
              {entity.telefonePublico && (
                <p style={{ marginBottom: '0.4rem' }}>
                  <strong>Telefone:</strong> {entity.telefonePublico}
                </p>
              )}
              {entity.emailPublico && (
                <p>
                  <strong>E-mail:</strong> {entity.emailPublico}
                </p>
              )}
            </div>
          )}
        </main>

        {/* Coluna Lateral (aside: taxonomias, selos, fases, compartilhamento) */}
        <aside>
          {entityType === 'opportunity' && entity.phases && (
            <div className="entity-section-card">
              <h3>Fases da Oportunidade</h3>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {entity.phases.map((phase, i) => (
                  <li
                    key={i}
                    style={{
                      borderLeft: '3px solid var(--mc-opportunities-500)',
                      paddingLeft: '0.75rem',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{phase.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--mc-gray-700)' }}>
                      {phase.period}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="entity-section-card">
            <h3>Áreas de Atuação</h3>
            <div className="entity-card__terms">
              {areas.length > 0 ? (
                areas.map((a) => (
                  <span key={a} className="mc-tag">
                    {a}
                  </span>
                ))
              ) : (
                <span style={{ color: 'var(--mc-gray-500)', fontSize: '0.85rem' }}>
                  Nenhuma área informada
                </span>
              )}
            </div>
          </div>

          {tags.length > 0 && (
            <div className="entity-section-card">
              <h3>Tags</h3>
              <div className="entity-card__terms">
                {tags.map((t) => (
                  <span key={t} className="mc-tag">
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="entity-section-card">
            <h3>Verificações e Selos</h3>
            {(entity.seals || []).length > 0 ? (
              entity.seals.map((seal) => (
                <div
                  key={seal.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontWeight: 700,
                    color: 'var(--mc-primary-500)',
                  }}
                >
                  <McIcon name="seal" size={18} /> {seal.name}
                </div>
              ))
            ) : (
              <span style={{ color: 'var(--mc-gray-500)', fontSize: '0.85rem' }}>
                Sem selos aplicados
              </span>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

