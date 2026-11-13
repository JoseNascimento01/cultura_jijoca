import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import McIcon from '../components/McIcon';
import EntityCard from '../components/EntityCard';
import InteractiveMap from '../components/InteractiveMap';
import CreateEntityModal from '../components/CreateEntityModal';
import { ENTITY_META, INITIAL_CONFIG, findEntities } from '../services/api';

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

          <section>
            {loading ? (
              <div className="entity-section-card">
                Carregando {meta.pluralLabel.toLowerCase()}...
              </div>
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
