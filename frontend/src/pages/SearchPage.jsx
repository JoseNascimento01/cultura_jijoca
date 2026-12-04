import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import McIcon from '../components/McIcon';
import EntityCard from '../components/EntityCard';
import InteractiveMap from '../components/InteractiveMap';
import CreateEntityModal from '../components/CreateEntityModal';
import { SkeletonCardGrid } from '../components/Skeleton';
import {
  CardCornerPetals,
  OpportunitiesBottomWave,
  AgentsTitleRays,
  AgentsSideBotanicals,
  AgentsBottomWave,
  AgentsBannerBottomMask,
  EventsTitleOrnament,
  EventsBottomWave,
} from '../components/DuneDecor';
import quadrilhaAzulUrl from '../assets/quadrilha_azul.svg';
import capoeiraLaranjaUrl from '../assets/capoeira_laranja.svg';
import eventosSvgUrl from '../assets/eventos.svg';
import pescadoresSvgUrl from '../assets/pescadores.svg';
import cajuSvgUrl from '../assets/caju.svg';
import { ENTITY_META, INITIAL_CONFIG, findEntities } from '../services/api';

const OPP_FALLBACK_THUMBS = [
  '/artesanato-flores.jpg',
  '/artesanato-bolsa.jpg',
  '/jericoacoara-hero.jpg',
];

function getEntityInitials(name, fallback = 'A') {
  if (!name || typeof name !== 'string') return fallback;
  const stopWords = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'em', 'na', 'no']);
  const words = name
    .replace(/[#()0-9-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !stopWords.has(w.toLowerCase()));
  if (words.length === 0) return name.trim().charAt(0).toUpperCase() || fallback;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
}

export default function SearchPage({ entityType = 'opportunity' }) {
  const [searchParams] = useSearchParams();
  const initialKeyword = searchParams.get('keyword') || '';

  const meta = ENTITY_META[entityType] || ENTITY_META.opportunity;
  const areas = INITIAL_CONFIG.taxonomies?.area?.terms || [];

  const [keyword, setKeyword] = useState(initialKeyword);
  const [selectedType, setSelectedType] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [cropBounds, setCropBounds] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [showMapFilterDrawer, setShowMapFilterDrawer] = useState(false);
  const [showOppFilters, setShowOppFilters] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const results = await findEntities(entityType, {
        keyword,
        type: selectedType,
        area: selectedArea,
        bounds: cropBounds,
      });
      setEntities(results);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCropBounds(null);
    setShowOppFilters(false);
    if (entityType === 'opportunity' && viewMode === 'map') {
      setViewMode('list');
    }
  }, [entityType]);

  useEffect(() => {
    loadData();
  }, [entityType, keyword, selectedType, selectedArea, cropBounds]);

  const handleClearFilters = () => {
    setKeyword('');
    setSelectedType('');
    setSelectedArea('');
    setCropBounds(null);
  };

  const renderFilterFields = () => (
    <>
      <div className="foundResults" style={{ fontWeight: 700, fontSize: '0.9rem' }}>
        {entities.length} {entities.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
        {cropBounds ? ' (na área recortada)' : ''}
      </div>

      <div className="search-filter__group">
        <label htmlFor="filter-keyword">Palavra-chave</label>
        <input
          id="filter-keyword"
          type="search"
          className="search-filter__input"
          placeholder={`Buscar em ${meta.pluralLabel.toLowerCase()}...`}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="search-filter__group">
        <label htmlFor="filter-type">Tipo de {meta.label}</label>
        <select
          id="filter-type"
          className="search-filter__select"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
        >
          <option value="">Todos os tipos</option>
          {meta.types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="search-filter__group">
        <label htmlFor="filter-area">Área de Atuação</label>
        <select
          id="filter-area"
          className="search-filter__select"
          value={selectedArea}
          onChange={(e) => setSelectedArea(e.target.value)}
        >
          <option value="">Todas as áreas</option>
          {areas.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <button type="button" className="button button--sm" onClick={handleClearFilters}>
        Limpar todos os filtros
      </button>
    </>
  );

  /* =========================================================
     LAYOUT CORDEL EXCLUSIVO PARA A PÁGINA DE OPORTUNIDADES
     ========================================================= */
  if (
    entityType === 'opportunity' ||
    entityType === 'agent' ||
    entityType === 'event' ||
    entityType === 'space' ||
    entityType === 'project'
  ) {
    const hasMapView = entityType !== 'opportunity';
    const themeSlug =
      entityType === 'project'
        ? 'projects'
        : entityType === 'space'
          ? 'spaces'
          : entityType === 'event'
            ? 'events'
            : entityType === 'agent'
              ? 'agents'
              : 'opportunities';
    const activeFilterCount = (selectedType ? 1 : 0) + (selectedArea ? 1 : 0);
    const hasFilterApplied = Boolean(keyword.trim() || selectedType || selectedArea);
    const resultsCountLabel = `${entities.length} ${
      entities.length === 1 ? 'resultado encontrado' : 'resultados encontrados'
    }`;
    const lowerPlural = meta.pluralLabel.toLowerCase();

    return (
      <div
        className={`search-page search-page--opportunities search-page--${themeSlug}`}
      >
        {/* Banner Superior */}
        <header
          className={`opp-cordel-banner ${
            entityType === 'agent'
              ? 'opp-cordel-banner--agents opp-cordel-banner--capoeira'
              : hasMapView
                ? `opp-cordel-banner--${themeSlug}`
                : 'opp-cordel-banner--quadrilha'
          }`}
          aria-label={`Banner de ${meta.pluralLabel}`}
        >
          {entityType === 'agent' ? (
            <div className="opp-quadrilha-banner opp-agents-banner">
              <img
                src={capoeiraLaranjaUrl}
                alt="Ilustração de Roda de Capoeira de Jijoca de Jericoacoara"
                className="opp-quadrilha-banner__svg opp-agents-banner__svg"
                fetchpriority="high"
              />
              <AgentsBannerBottomMask />
              <div className="opp-agents-banner__overlay">
                <div className="opp-agents-banner__title-row">
                  <AgentsTitleRays side="left" />
                  <h1 className="opp-agents-banner__title">Agentes</h1>
                  <AgentsTitleRays side="right" />
                </div>
                <p className="opp-agents-banner__subtitle">
                  Conheça os agentes que fazem a cultura acontecer
                  <br />
                  em Jijoca de Jericoacoara.
                </p>
              </div>
              <div className="opp-cordel-banner__inner opp-agents-banner__actions">
                <button
                  type="button"
                  className="opp-cordel-create-btn opp-agents-create-btn"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <span className="opp-cordel-create-btn__plus" aria-hidden="true">+</span>
                  <span>Criar Agente</span>
                </button>
              </div>
            </div>
          ) : entityType === 'event' ? (
            <div className="opp-quadrilha-banner opp-events-banner">
              <img
                src={eventosSvgUrl}
                alt="Ilustração de Eventos e Tradições Culturais de Jijoca de Jericoacoara"
                className="opp-quadrilha-banner__svg opp-events-banner__svg"
                fetchpriority="high"
              />
              <div className="opp-events-banner__overlay">
                <div className="opp-events-banner__title-row">
                  <h1 className="opp-events-banner__title">Eventos</h1>
                </div>
                <p className="opp-events-banner__subtitle">
                  Descubra os eventos que celebram a cultura e as
                  <br />
                  tradições de Jijoca de Jericoacoara.
                </p>
              </div>
              <div className="opp-cordel-banner__inner opp-agents-banner__actions opp-events-banner__actions">
                <button
                  type="button"
                  className="opp-cordel-create-btn opp-agents-create-btn opp-events-create-btn"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <span className="opp-cordel-create-btn__plus" aria-hidden="true">+</span>
                  <span>Criar Evento</span>
                </button>
              </div>
            </div>
          ) : entityType === 'space' ? (
            <div className="opp-quadrilha-banner opp-events-banner opp-spaces-banner">
              <img
                src={pescadoresSvgUrl}
                alt="Ilustração de Pescadores e Espaços Culturais de Jijoca de Jericoacoara"
                className="opp-quadrilha-banner__svg opp-events-banner__svg opp-spaces-banner__svg"
                fetchpriority="high"
              />
              <div className="opp-events-banner__overlay">
                <div className="opp-events-banner__title-row">
                  <h1 className="opp-events-banner__title opp-spaces-banner__title">Espaços</h1>
                </div>
                <p className="opp-events-banner__subtitle opp-spaces-banner__subtitle">
                  Conheça os espaços culturais que preservam a memória e a
                  <br />
                  arte de Jijoca de Jericoacoara.
                </p>
              </div>
              <div className="opp-cordel-banner__inner opp-agents-banner__actions opp-events-banner__actions">
                <button
                  type="button"
                  className="opp-cordel-create-btn opp-agents-create-btn opp-spaces-create-btn"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <span className="opp-cordel-create-btn__plus" aria-hidden="true">+</span>
                  <span>Criar Espaço</span>
                </button>
              </div>
            </div>
          ) : entityType === 'project' ? (
            <div className="opp-quadrilha-banner opp-events-banner opp-projects-banner">
              <img
                src={cajuSvgUrl}
                alt="Ilustração de Caju e Projetos Culturais de Jijoca de Jericoacoara"
                className="opp-quadrilha-banner__svg opp-events-banner__svg opp-projects-banner__svg"
                fetchpriority="high"
              />
              <div className="opp-events-banner__overlay">
                <div className="opp-events-banner__title-row">
                  <h1 className="opp-events-banner__title opp-projects-banner__title">Projetos</h1>
                </div>
                <p className="opp-events-banner__subtitle opp-projects-banner__subtitle">
                  Explore os projetos e iniciativas culturais que fortalecem
                  <br />
                  Jijoca de Jericoacoara.
                </p>
              </div>
              <div className="opp-cordel-banner__inner opp-agents-banner__actions opp-events-banner__actions">
                <button
                  type="button"
                  className="opp-cordel-create-btn opp-agents-create-btn opp-projects-create-btn"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <span className="opp-cordel-create-btn__plus" aria-hidden="true">+</span>
                  <span>Criar Projeto</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="opp-quadrilha-banner">
              <img
                src={quadrilhaAzulUrl}
                alt="Ilustração do Festival de Quadrilhas de Jijoca de Jericoacoara"
                className="opp-quadrilha-banner__svg"
                fetchpriority="high"
              />
              <div className="opp-quadrilha-banner__overlay">
                <h1 className="opp-quadrilha-banner__title">Oportunidades</h1>
                <p className="opp-quadrilha-banner__subtitle">
                  para a cultura de Jijoca de Jericoacoara
                </p>
                <p className="opp-quadrilha-banner__lead">
                  Explore editais, prêmios, eventos e muito mais.
                </p>
              </div>
              <div className="opp-cordel-banner__inner opp-agents-banner__actions opp-quadrilha-banner__actions">
                <button
                  type="button"
                  className="opp-cordel-create-btn opp-agents-create-btn opp-quadrilha-create-btn"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <span className="opp-cordel-create-btn__plus" aria-hidden="true">+</span>
                  <span>Criar Oportunidade</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {(entityType === 'agent' ||
          entityType === 'event' ||
          entityType === 'space' ||
          entityType === 'project') && <AgentsSideBotanicals />}

        {/* Corpo monocromático bege claro */}
        <div className="opp-page-body">
          {/* Barra de Busca, Filtros, alternância Tabela/Mapa e Contador à direita */}
          <div className="opp-toolbar">
            <div className="opp-toolbar__left">
              <div className="opp-search-box">
                <McIcon name="search" size={19} className="opp-search-box__icon" />
                <input
                  type="search"
                  className="opp-search-box__input"
                  placeholder={`Buscar em ${lowerPlural}...`}
                  aria-label={`Buscar em ${lowerPlural}`}
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              <button
                type="button"
                className={`opp-filter-btn ${showOppFilters || activeFilterCount > 0 ? 'is-active' : ''}`}
                aria-expanded={showOppFilters}
                onClick={() => setShowOppFilters((v) => !v)}
              >
                <McIcon name="sliders" size={18} />
                <span>Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              </button>

              {hasMapView && (
                <div className="opp-view-toggle" role="tablist" aria-label="Modo de visualização">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode !== 'map'}
                    className={`opp-view-toggle__btn ${viewMode !== 'map' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('list')}
                  >
                    <McIcon name="table-view" size={18} />
                    <span>Tabela</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'map'}
                    className={`opp-view-toggle__btn ${viewMode === 'map' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('map')}
                  >
                    <McIcon name="map" size={18} />
                    <span>Mapa</span>
                  </button>
                </div>
              )}
            </div>

            <div className="opp-toolbar__count">
              <McIcon name="chart-bars" size={18} className="opp-toolbar__count-icon" />
              <span>{resultsCountLabel}</span>
            </div>
          </div>

          {/* Painel expansível de filtros (Tipo e Área de Atuação) */}
          {showOppFilters && (
            <div className="opp-filter-drawer" role="region" aria-label={`Filtros de ${meta.pluralLabel}`}>
              <div className="opp-filter-drawer__field">
                <label htmlFor="opp-filter-type">Tipo de {meta.label}</label>
                <select
                  id="opp-filter-type"
                  className="search-filter__select"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <option value="">Todos os tipos</option>
                  {meta.types.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="opp-filter-drawer__field">
                <label htmlFor="opp-filter-area">Área de Atuação</label>
                <select
                  id="opp-filter-area"
                  className="search-filter__select"
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                >
                  <option value="">Todas as áreas</option>
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="button button--sm opp-filter-drawer__clear"
                onClick={handleClearFilters}
              >
                Limpar filtros
              </button>
            </div>
          )}

          {/* Card branco principal */}
          <section className="opp-panel-card" aria-labelledby="opp-panel-heading">
            {!hasMapView && <CardCornerPetals />}
            <h2 id="opp-panel-heading" className="opp-panel-card__title">
              <span className="opp-panel-card__title-bar" aria-hidden="true" />
              <span>
                {hasMapView
                  ? viewMode === 'map'
                    ? `Todos os ${meta.pluralLabel} no Mapa`
                    : `Todos os ${meta.pluralLabel}`
                  : 'Todas as Oportunidades'}
              </span>
            </h2>

            {hasMapView && viewMode === 'map' ? (
              <div className="opp-map-wrap">
                <InteractiveMap
                  entities={entities}
                  height={560}
                  activeBounds={cropBounds}
                  onBoundsChange={(newBounds) => setCropBounds(newBounds)}
                />
              </div>
            ) : loading ? (
              <div aria-busy="true" aria-label={`Carregando ${lowerPlural}`}>
                <SkeletonCardGrid count={6} />
              </div>
            ) : entities.length === 0 ? (
              <div className="opp-panel-card__empty">
                <p>Nenhum registro encontrado para os filtros selecionados.</p>
                <button type="button" className="opp-view-btn" onClick={handleClearFilters}>
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="opp-table-wrap">
                <table className="opp-table">
                  <thead>
                    <tr>
                      <th className="opp-table__col-project">{hasMapView ? meta.label : 'Projeto'}</th>
                      <th className="opp-table__col-type">Tipo</th>
                      <th className="opp-table__col-areas">Áreas de Atuação</th>
                      <th className="opp-table__col-actions">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entities.map((entity, idx) => {
                      const thumb =
                        entity.thumbUrl ||
                        entity.files?.avatar?.url ||
                        (hasMapView ? null : OPP_FALLBACK_THUMBS[idx % OPP_FALLBACK_THUMBS.length]);
                      const singleUrl = `/${meta.singlePath}/${entity.id}`;

                      return (
                        <tr key={entity.id}>
                          <td className="opp-table__project-cell">
                            <div className="opp-project-item">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt=""
                                  className={`opp-project-item__thumb ${hasMapView ? 'opp-project-item__thumb--circle' : ''}`}
                                  loading="lazy"
                                />
                              ) : (
                                <span className="opp-project-item__avatar" aria-hidden="true">
                                  {getEntityInitials(entity.name, meta.label.charAt(0))}
                                </span>
                              )}
                              <Link to={singleUrl} className="opp-project-item__title">
                                {entity.name}
                              </Link>
                            </div>
                          </td>
                          <td className="opp-table__type-cell">
                            <span className="opp-type-pill">
                              {entity.type?.name || meta.label}
                            </span>
                          </td>
                          <td className="opp-table__areas-cell">
                            {(entity.terms?.area || []).join(', ') || '-'}
                          </td>
                          <td className="opp-table__actions-cell">
                            <Link to={singleUrl} className="opp-view-btn">
                              <McIcon name="eye" size={16} />
                              <span>Visualizar</span>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {!hasMapView && <OpportunitiesBottomWave />}
        {entityType === 'agent' && <AgentsBottomWave />}
        {(entityType === 'event' || entityType === 'space' || entityType === 'project') && (
          <EventsBottomWave />
        )}

        <CreateEntityModal
          entityType={entityType}
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onCreated={() => loadData()}
        />
      </div>
    );
  }

  return (
    <div className="search-page">
      {/* Breadcrumb */}
      <nav className="mc-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Início</Link>
        <span>/</span>
        <strong>{meta.pluralLabel}</strong>
      </nav>

      {/* Banner superior com Abas integradas igual ao original */}
      <header className="search-page__banner">
        <div className="search-page__banner-inner">
          <h1 className="search-page__title">
            <span
              className={`${meta.colorClass}__background`}
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <McIcon name={entityType} size={22} />
            </span>
            <span>{meta.pluralLabel}</span>
          </h1>

          <button
            type="button"
            className={`button ${meta.colorClass}__background`}
            onClick={() => setIsCreateOpen(true)}
          >
            <McIcon name="add" size={18} />
            <span>Criar {meta.label}</span>
          </button>
        </div>

        <div className="mc-container" style={{ marginTop: '1.5rem' }}>
          <div className="mc-tabs__header" role="tablist" style={{ marginBottom: 0 }}>
            <span className="mc-tabs__before">Visualizar como:</span>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              className={`mc-tab-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <McIcon name="list" size={18} /> Lista
            </button>

            {entityType !== 'opportunity' && (
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'map'}
                className={`mc-tab-btn ${viewMode === 'map' ? 'active' : ''}`}
                onClick={() => setViewMode('map')}
              >
                <McIcon name="map" size={18} /> Mapa
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'table'}
              className={`mc-tab-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <McIcon name="table-view" size={18} /> Tabela
            </button>
          </div>
        </div>
      </header>

      {/* ABA MAPA: Layout em tela cheia igual ao search-map original do Mapas Culturais */}
      {viewMode === 'map' ? (
        <div className="search__tabs--map">
          <div className="search-map">
            <div className="search-map__filter">
              <div className="search-map__filter--filter">
                <div className="search-map__floating-bar">
                  <input
                    type="search"
                    className="search-map__floating-input"
                    placeholder={`Buscar ${meta.pluralLabel.toLowerCase()} no mapa...`}
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => setShowMapFilterDrawer((v) => !v)}
                  >
                    Filtrar ({entities.length})
                  </button>
                </div>

                {showMapFilterDrawer && (
                  <aside className="search-filter" style={{ marginTop: '0.5rem', width: '320px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>Filtros do Mapa</strong>
                      <button
                        type="button"
                        className="button button--sm"
                        onClick={() => setShowMapFilterDrawer(false)}
                      >
                        Fechar ✕
                      </button>
                    </div>
                    {renderFilterFields()}
                  </aside>
                )}
              </div>
            </div>

            <InteractiveMap
              entities={entities}
              height={800}
              activeBounds={cropBounds}
              onBoundsChange={(newBounds) => setCropBounds(newBounds)}
            />
          </div>
        </div>
      ) : (
        /* ABA LISTA E TABELA */
        <div className="search-page__layout">
          <aside className="search-filter" aria-label={`Filtros de ${meta.pluralLabel}`}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Filtros de Busca</h2>
            {renderFilterFields()}
          </aside>

          <section aria-busy={loading}>
            {loading ? (
              <SkeletonCardGrid count={6} />
            ) : entities.length === 0 ? (
              <div className="entity-section-card">
                <h3>Nenhum resultado encontrado</h3>
                <p style={{ color: 'var(--mc-gray-700)', marginBottom: '1rem' }}>
                  Tente ajustar os filtros de pesquisa ou cadastre um novo registro.
                </p>
                <button
                  type="button"
                  className={`button ${meta.colorClass}__background`}
                  onClick={handleClearFilters}
                >
                  Limpar filtros
                </button>
              </div>
            ) : viewMode === 'list' ? (
              <div className="cards-grid">
                {entities.map((entity) => (
                  <EntityCard key={entity.id} entity={entity} />
                ))}
              </div>
            ) : (
              <div className="mc-table-wrapper">
                <table className="mc-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nome</th>
                      <th>Tipo</th>
                      <th>Áreas de Atuação</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entities.map((entity) => (
                      <tr key={entity.id}>
                        <td>#{entity.id}</td>
                        <td>
                          <strong>{entity.name}</strong>
                        </td>
                        <td>{entity.type?.name || '-'}</td>
                        <td>{(entity.terms?.area || []).join(', ') || '-'}</td>
                        <td>
                          <Link
                            to={`/${meta.singlePath}/${entity.id}`}
                            className="button button--sm button--primary"
                          >
                            Visualizar
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <CreateEntityModal
        entityType={entityType}
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => loadData()}
      />
    </div>
  );
}
