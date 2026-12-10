import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import McIcon from '../components/McIcon';
import InteractiveMap from '../components/InteractiveMap';
import CreateEntityModal from '../components/CreateEntityModal';
import Pagination from '../components/Pagination';
import Reveal from '../components/Reveal';
import RatingBadge from '../components/reviews/RatingBadge';
import { ExpandableDescription } from '../components/ExpandableDescription';
import { SkeletonCardGrid } from '../components/Skeleton';
import {
  CardCornerPetals,
  OpportunitiesBottomWave,
  AgentsTitleRays,
  AgentsSideBotanicals,
  AgentsBottomWave,
  AgentsBannerBottomMask,
  EventsBottomWave,
} from '../components/DuneDecor';
import quadrilhaAzulUrl from '../assets/quadrilha_azul.svg';
import capoeiraLaranjaUrl from '../assets/capoeira_laranja.svg';
import eventosSvgUrl from '../assets/eventos.svg';
import pescadoresSvgUrl from '../assets/pescadores.svg';
import cajuSvgUrl from '../assets/caju.svg';
import {
  ENTITY_META,
  INITIAL_CONFIG,
  findEntities,
  getCachedEntitiesSnapshot,
  getReviewSummaries,
  matchesEntityFilters,
  reviewTipoFromEntityType,
  sortEntities,
} from '../services/api';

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

function formatBrDate(raw) {
  if (!raw) return '';
  const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return String(raw);
}

function sanitizeAddress(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .split(',')
    .map((part) =>
      part
        .replace(/\b(undefined|null|nan)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((part) => part.length > 0 && part !== '-' && part !== '—')
    .join(', ');
}

function sanitizeText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\b(undefined|null|nan)\b/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;\-—]+|[\s,;\-—]+$/g, '')
    .trim();
}

const PAGE_SIZE = 10;

const SORT_OPTIONS_BY_ENTITY = {
  opportunity: [
    { value: 'closing_soon', label: 'Encerramento mais próximo' },
    { value: 'recent', label: 'Mais recentes' },
    { value: 'alphabetical', label: 'Ordem alfabética (A-Z)' },
    { value: 'alphabetical_desc', label: 'Ordem alfabética (Z-A)' },
  ],
  event: [
    { value: 'upcoming', label: 'Próximos eventos' },
    { value: 'recent', label: 'Mais recentes' },
    { value: 'alphabetical', label: 'Ordem alfabética (A-Z)' },
    { value: 'alphabetical_desc', label: 'Ordem alfabética (Z-A)' },
  ],
  agent: [
    { value: 'alphabetical', label: 'Ordem alfabética (A-Z)' },
    { value: 'nota_desc', label: 'Maior nota' },
    { value: 'alphabetical_desc', label: 'Ordem alfabética (Z-A)' },
    { value: 'recent', label: 'Mais recentes' },
  ],
  space: [
    { value: 'alphabetical', label: 'Ordem alfabética (A-Z)' },
    { value: 'alphabetical_desc', label: 'Ordem alfabética (Z-A)' },
    { value: 'recent', label: 'Mais recentes' },
  ],
  project: [
    { value: 'recent', label: 'Mais recentes' },
    { value: 'alphabetical', label: 'Ordem alfabética (A-Z)' },
    { value: 'alphabetical_desc', label: 'Ordem alfabética (Z-A)' },
  ],
};

function getDefaultSortForEntity(entityType) {
  const options = SORT_OPTIONS_BY_ENTITY[entityType] || SORT_OPTIONS_BY_ENTITY.opportunity;
  return options[0].value;
}

function parseTimestamp(raw) {
  if (!raw) return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'object' && raw.date) {
    const parsed = Date.parse(String(raw.date).replace(' ', 'T'));
    return Number.isNaN(parsed) ? null : parsed;
  }
  const parsed = Date.parse(String(raw));
  return Number.isNaN(parsed) ? null : parsed;
}

function getRecentTimestamp(entity) {
  const candidates = [
    entity.updateTimestamp,
    entity.updatedAt,
    entity.createTimestamp,
    entity.createdAt,
    entity.registrationFrom,
  ];
  for (const c of candidates) {
    const ts = parseTimestamp(c);
    if (ts !== null) return ts;
  }
  const numId = Number(entity.id);
  return Number.isFinite(numId) ? numId : 0;
}

function getEventTimestamp(entity) {
  const occ = Array.isArray(entity.occurrences) ? entity.occurrences[0] : null;
  const candidates = [
    occ?.startsAt,
    occ?.rule?.startsOn,
    entity.startsAt,
    entity.startDate,
    entity.registrationFrom,
  ];
  for (const c of candidates) {
    const ts = parseTimestamp(c);
    if (ts !== null) return ts;
  }
  return null;
}

function sortEntitiesByMode(list, sortBy, reviewSummaries = {}) {
  if (sortBy === 'nota_desc') {
    return [...list].sort((a, b) => {
      const ra = reviewSummaries[String(a.id)];
      const rb = reviewSummaries[String(b.id)];
      const avgA = ra && ra.total > 0 ? Number(ra.average || 0) : -1;
      const avgB = rb && rb.total > 0 ? Number(rb.average || 0) : -1;
      if (avgB !== avgA) return avgB - avgA;
      const totA = ra ? Number(ra.total || 0) : 0;
      const totB = rb ? Number(rb.total || 0) : 0;
      if (totB !== totA) return totB - totA;
      return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', {
        sensitivity: 'base',
      });
    });
  }
  if (sortBy === 'alphabetical' || sortBy === 'alphabetical_desc') {
    return sortEntities(list, sortBy);
  }

  const now = Date.now();
  const copy = [...list];

  if (sortBy === 'closing_soon') {
    return copy.sort((a, b) => {
      const aTo = parseTimestamp(a.registrationTo);
      const bTo = parseTimestamp(b.registrationTo);
      const aOpen = aTo !== null && aTo >= now;
      const bOpen = bTo !== null && bTo >= now;
      if (aOpen && !bOpen) return -1;
      if (!aOpen && bOpen) return 1;
      if (aOpen && bOpen) return aTo - bTo;
      if (aTo !== null && bTo === null) return -1;
      if (aTo === null && bTo !== null) return 1;
      if (aTo !== null && bTo !== null) return bTo - aTo;
      return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', {
        sensitivity: 'base',
      });
    });
  }

  if (sortBy === 'upcoming') {
    return copy.sort((a, b) => {
      const aTs = getEventTimestamp(a);
      const bTs = getEventTimestamp(b);
      const aUpcoming = aTs !== null && aTs >= now;
      const bUpcoming = bTs !== null && bTs >= now;
      if (aUpcoming && !bUpcoming) return -1;
      if (!aUpcoming && bUpcoming) return 1;
      if (aUpcoming && bUpcoming) return aTs - bTs;
      if (aTs !== null && bTs === null) return -1;
      if (aTs === null && bTs !== null) return 1;
      if (aTs !== null && bTs !== null) return bTs - aTs;
      return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', {
        sensitivity: 'base',
      });
    });
  }

  if (sortBy === 'recent') {
    return copy.sort((a, b) => {
      const diff = getRecentTimestamp(b) - getRecentTimestamp(a);
      if (diff !== 0) return diff;
      return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', {
        sensitivity: 'base',
      });
    });
  }

  return sortEntities(copy, sortBy);
}

export default function SearchPage({ entityType = 'opportunity' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialKeyword = searchParams.get('keyword') || '';
  const initialPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const listCardRef = useRef(null);
  const prevFiltersRef = useRef(null);

  const meta = ENTITY_META[entityType] || ENTITY_META.opportunity;
  const sortOptions =
    SORT_OPTIONS_BY_ENTITY[entityType] || SORT_OPTIONS_BY_ENTITY.opportunity;
  const baseAreas = useMemo(
    () => INITIAL_CONFIG.taxonomies?.area?.terms || [],
    []
  );

  const [keyword, setKeyword] = useState(initialKeyword);
  const [selectedType, setSelectedType] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [sortBy, setSortBy] = useState(() => getDefaultSortForEntity(entityType));
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [isPageLoading, setIsPageLoading] = useState(false);
  const [cropBounds, setCropBounds] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [allEntities, setAllEntities] = useState(
    () => getCachedEntitiesSnapshot(entityType) || []
  );
  const [loading, setLoading] = useState(
    () => !getCachedEntitiesSnapshot(entityType)
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [showOppFilters, setShowOppFilters] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState({});
  const [reviewSummaries, setReviewSummaries] = useState({});
  const reviewTipo = reviewTipoFromEntityType(entityType);

  useEffect(() => {
    if (!reviewTipo) {
      setReviewSummaries({});
      return undefined;
    }
    let active = true;
    getReviewSummaries(reviewTipo)
      .then((map) => {
        if (active) setReviewSummaries(map || {});
      })
      .catch(() => {
        if (active) setReviewSummaries({});
      });
    return () => {
      active = false;
    };
  }, [reviewTipo]);

  const loadAllJijocaEntities = useCallback(
    async (refreshFromServer = true) => {
      const snap = getCachedEntitiesSnapshot(entityType);
      if (snap) {
        setAllEntities(snap);
        setLoading(false);
      } else {
        setLoading(true);
      }
      try {
        const results = await findEntities(entityType, {
          refresh: refreshFromServer,
        });
        setAllEntities(results);
      } finally {
        setLoading(false);
      }
    },
    [entityType]
  );

  const updatePageInUrl = useCallback(
    (nextPage) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextPage <= 1) {
            next.delete('page');
          } else {
            next.set('page', String(nextPage));
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    setCropBounds(null);
    setShowOppFilters(false);
    setSelectedType('');
    setSelectedArea('');
    setSortBy(getDefaultSortForEntity(entityType));
    setKeyword(searchParams.get('keyword') || '');
    const urlPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    setCurrentPage(urlPage);
    if (entityType === 'opportunity' && viewMode === 'map') {
      setViewMode('list');
    }
    loadAllJijocaEntities(true);
  }, [entityType]);

  useEffect(() => {
    const paramKw = searchParams.get('keyword');
    if (paramKw !== null) {
      setKeyword(paramKw);
    }
    const urlPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    setCurrentPage(urlPage);
  }, [searchParams]);

  useEffect(() => {
    const prev = prevFiltersRef.current;
    prevFiltersRef.current = { keyword, selectedType, selectedArea, sortBy, cropBounds };
    if (!prev) return;
    const changed =
      prev.keyword !== keyword ||
      prev.selectedType !== selectedType ||
      prev.selectedArea !== selectedArea ||
      prev.sortBy !== sortBy ||
      prev.cropBounds !== cropBounds;
    if (!changed) return;
    setCurrentPage(1);
    updatePageInUrl(1);
  }, [keyword, selectedType, selectedArea, sortBy, cropBounds]);

  useEffect(() => {
    const handleSync = () => loadAllJijocaEntities(true);
    window.addEventListener('mc-data-synced', handleSync);
    return () => window.removeEventListener('mc-data-synced', handleSync);
  }, [loadAllJijocaEntities]);

  const entities = useMemo(() => {
    const filtered = allEntities.filter((item) =>
      matchesEntityFilters(item, {
        keyword,
        type: selectedType,
        area: selectedArea,
        bounds: cropBounds,
      })
    );
    return sortEntitiesByMode(filtered, sortBy, reviewSummaries);
  }, [allEntities, keyword, selectedType, selectedArea, cropBounds, sortBy, reviewSummaries]);

  const totalPages = Math.max(1, Math.ceil(entities.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedEntities = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return entities.slice(start, start + PAGE_SIZE);
  }, [entities, safePage]);

  const handlePageChange = useCallback(
    (nextPage) => {
      const clamped = Math.min(Math.max(1, nextPage), totalPages);
      if (clamped === safePage) return;
      setIsPageLoading(true);
      setCurrentPage(clamped);
      updatePageInUrl(clamped);
      if (listCardRef.current) {
        listCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.setTimeout(() => {
        setIsPageLoading(false);
      }, 160);
    },
    [safePage, totalPages, updatePageInUrl]
  );

  const areas = useMemo(() => {
    const set = new Set(baseAreas);
    for (const ent of allEntities) {
      for (const a of ent.terms?.area || []) {
        if (a) set.add(a);
      }
      for (const l of ent.terms?.linguagens || []) {
        if (l) set.add(l);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [baseAreas, allEntities]);

  const dynamicTypes = useMemo(() => {
    const map = new Map();
    for (const t of meta.types) {
      map.set(String(t.name).toLowerCase(), t);
    }
    for (const ent of allEntities) {
      const tName =
        typeof ent.type === 'object' && ent.type ? ent.type.name : String(ent.type || '');
      if (tName && !map.has(tName.toLowerCase())) {
        map.set(tName.toLowerCase(), { id: tName, name: tName });
      }
    }
    return Array.from(map.values());
  }, [meta.types, allEntities]);

  const handleClearFilters = () => {
    setKeyword('');
    setSelectedType('');
    setSelectedArea('');
    setCropBounds(null);
  };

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
  const resultsCountLabel = `${entities.length} ${entities.length === 1 ? 'resultado encontrado' : 'resultados encontrados'
    }`;
  const lowerPlural = meta.pluralLabel.toLowerCase();

  return (
    <div
      className={`search-page search-page--opportunities search-page--${themeSlug}`}
    >
      {/* Banner Superior */}
      <header
        className={`opp-cordel-banner ${entityType === 'agent'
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
                <h1 className="opp-events-banner__title opp-spaces-banner__title">
                  Espaços
                </h1>
              </div>
              <p className="opp-events-banner__subtitle opp-spaces-banner__subtitle">
                Conheça os espaços culturais que preservam a memória e a
                <br />
                arte de Jijoca de Jericoacoara.
              </p>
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
                <h1 className="opp-events-banner__title opp-projects-banner__title">
                  Projetos
                </h1>
              </div>
              <p className="opp-events-banner__subtitle opp-projects-banner__subtitle">
                Explore os projetos e iniciativas culturais que fortalecem
                <br />
                Jijoca de Jericoacoara.
              </p>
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
            <h1 className="a11y-bar__status">Oportunidades</h1>
          </div>
        )}
      </header>

      {(entityType === 'agent' ||
        entityType === 'event' ||
        entityType === 'space' ||
        entityType === 'project') && <AgentsSideBotanicals />}

      <div className="opp-page-body">
        <div className="opp-toolbar">
          <div className="opp-toolbar__left">
            <div className="opp-search-box">
              <McIcon name="search" size={19} className="opp-search-box__icon" />
              <input
                type="search"
                aria-label={`Buscar em ${lowerPlural}`}
                className="opp-search-box__input"
                placeholder={`Buscar em ${lowerPlural}...`}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>

            <button
              type="button"
              className={`opp-filter-btn ${showOppFilters || activeFilterCount > 0 ? 'is-active' : ''
                }`}
              aria-expanded={showOppFilters}
              aria-controls="opp-filter-drawer"
              onClick={() => setShowOppFilters((v) => !v)}
            >
              <McIcon name="sliders" size={18} />
              <span>
                Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>

            {hasMapView && (
              <div
                className="opp-view-switch"
                role="tablist"
                aria-label={`Alternar visualização de ${lowerPlural}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode !== 'map'}
                  className={`opp-view-switch__btn ${viewMode !== 'map' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  <McIcon name="list" size={18} />
                  <span>Lista</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'map'}
                  className={`opp-view-switch__btn ${viewMode === 'map' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('map')}
                >
                  <McIcon name="map" size={18} />
                  <span>Mapa</span>
                </button>
              </div>
            )}

            <div className="opp-sort-box">
              <label htmlFor="opp-sort-select" className="opp-sort-box__label">
                Ordenar:
              </label>
              <select
                id="opp-sort-select"
                aria-label={`Ordenar ${lowerPlural}`}
                className="opp-sort-box__select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="opp-toolbar__count" role="status" aria-live="polite" aria-atomic="true">
            <McIcon name="chart-bars" size={18} className="opp-toolbar__count-icon" />
            <span>{resultsCountLabel}</span>
          </div>
        </div>

        {showOppFilters && (
          <div
            id="opp-filter-drawer"
            className="opp-filter-drawer"
            role="region"
            aria-label={`Filtros de ${meta.pluralLabel}`}
          >
            <div className="opp-filter-drawer__field">
              <label htmlFor="opp-filter-type">Tipo de {meta.label}</label>
              <select
                id="opp-filter-type"
                className="search-filter__select"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="">Todos os tipos</option>
                {dynamicTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="opp-filter-drawer__field">
              <label htmlFor="opp-filter-area">Área de Atuação / Linguagem</label>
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

        <Reveal
          as="section"
          ref={listCardRef}
          className="opp-panel-card"
          aria-labelledby="opp-panel-heading"
        >
          {!hasMapView && <CardCornerPetals />}
          <h2 id="opp-panel-heading" className="opp-panel-card__title">
            <span className="opp-panel-card__title-bar" aria-hidden="true" />
            <span>
              {hasMapView
                ? viewMode === 'map'
                  ? `Todos os ${meta.pluralLabel} no Mapa`
                  : `Todos os ${meta.pluralLabel}`
                : 'Editais e Oportunidades'}
            </span>
          </h2>

          {hasMapView && viewMode === 'map' ? (
            <div className="opp-map-wrap">
              <InteractiveMap entities={entities} height={560} />
            </div>
          ) : loading || isPageLoading ? (
            <div aria-busy="true" aria-label={`Carregando ${lowerPlural}`}>
              <SkeletonCardGrid count={6} />
            </div>
          ) : entities.length === 0 ? (
            <div className="opp-panel-card__empty">
              <p>Nenhum registro encontrado para os filtros selecionados.</p>
              {hasFilterApplied && (
                <button
                  type="button"
                  className="opp-view-btn"
                  onClick={handleClearFilters}
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="opp-table-wrap">
                <table className="opp-table">
                  <thead>
                    <tr>
                      <th className="opp-table__col-project">
                        {hasMapView ? meta.label : 'Edital / Oportunidade'}
                      </th>
                      <th className="opp-table__col-type">Tipo</th>
                      <th className="opp-table__col-areas">
                        {entityType === 'opportunity'
                          ? 'Período / Áreas'
                          : 'Áreas de Atuação'}
                      </th>
                      <th className="opp-table__col-actions">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedEntities.map((entity, idx) => {
                      const thumbKey = `${entityType}-${entity.id}`;
                      const rawThumb =
                        entity.thumbUrl ||
                        entity.files?.avatar?.url ||
                        (hasMapView
                          ? null
                          : OPP_FALLBACK_THUMBS[idx % OPP_FALLBACK_THUMBS.length]);
                      const thumb =
                        rawThumb && !failedThumbs[thumbKey] ? rawThumb : null;
                      const singleUrl = `/${meta.singlePath}/${entity.id}`;
                      const rawTypeName =
                        typeof entity.type === 'object' && entity.type
                          ? entity.type.name
                          : String(entity.type || meta.label);
                      const typeName = sanitizeText(rawTypeName) || meta.label;
                      const rawAreas =
                        entity.terms?.area?.length > 0
                          ? entity.terms.area
                          : entity.terms?.linguagens || [];
                      const entityAreas = rawAreas
                        .map((a) => sanitizeText(String(a || '')))
                        .filter(Boolean);
                      const regPeriod =
                        entity.registrationFrom || entity.registrationTo
                          ? `${formatBrDate(entity.registrationFrom) || 'Abertas'} até ${formatBrDate(entity.registrationTo) || 'Consultar edital'
                          }`
                          : '';
                      const cleanDesc = sanitizeText(entity.shortDescription || '');
                      const cleanOwner = sanitizeText(entity.ownerEntity?.name || '');
                      const subLine =
                        entityType === 'opportunity'
                          ? cleanDesc
                            ? `${cleanDesc.slice(0, 115)}${cleanDesc.length > 115 ? '…' : ''
                            }`
                            : cleanOwner
                          : sanitizeAddress(entity.endereco || entity.subTitle || '');

                      return (
                        <tr key={entity.id}>
                          <td className="opp-table__project-cell">
                            <div className="opp-project-item">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedThumbs((prev) => ({
                                      ...prev,
                                      [thumbKey]: true,
                                    }))
                                  }
                                  className={`opp-project-item__thumb ${hasMapView
                                    ? 'opp-project-item__thumb--circle'
                                    : ''
                                    }`}
                                  loading="lazy"
                                />
                              ) : (
                                <span
                                  className="opp-project-item__avatar"
                                  aria-hidden="true"
                                >
                                  {getEntityInitials(
                                    entity.name,
                                    meta.label.charAt(0)
                                  )}
                                </span>
                              )}
                              <div className="opp-project-item__info">
                                <Link to={singleUrl} className="opp-project-item__title">
                                  {entity.name}
                                </Link>
                                {reviewTipo && reviewSummaries[String(entity.id)] ? (
                                  <RatingBadge
                                    compact
                                    average={reviewSummaries[String(entity.id)].average}
                                    total={reviewSummaries[String(entity.id)].total}
                                  />
                                ) : entityType === 'agent' ? (
                                  <span className="mc-rating-badge mc-rating-badge--compact mc-rating-badge--empty">
                                    Sem avaliações
                                  </span>
                                ) : null}
                                {subLine && (
                                  <span className="opp-project-item__subline">
                                    {subLine}
                                  </span>
                                )}
                                {entityType === 'agent' && cleanDesc && (
                                  <ExpandableDescription
                                    text={cleanDesc}
                                    mobileMaxWords={48}
                                    desktopMaxWords={80}
                                    compact
                                  />
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="opp-table__type-cell">
                            <span className="opp-type-pill" title={typeName}>
                              {typeName}
                            </span>
                          </td>
                          <td className="opp-table__areas-cell">
                            {entityType === 'opportunity' && regPeriod ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>
                                  {regPeriod}
                                </span>
                                {entityAreas.length > 0 && (
                                  <span style={{ fontSize: '0.77rem', color: '#6b5d4d' }}>
                                    {entityAreas.join(', ')}
                                  </span>
                                )}
                              </div>
                            ) : (
                              entityAreas.join(', ') || '—'
                            )}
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
              <Pagination
                currentPage={safePage}
                totalItems={entities.length}
                pageSize={PAGE_SIZE}
                onPageChange={handlePageChange}
                disabled={loading || isPageLoading}
              />
            </>
          )}
        </Reveal>
      </div>

      {!hasMapView && <OpportunitiesBottomWave />}
      {entityType === 'agent' && <AgentsBottomWave />}
      {(entityType === 'event' ||
        entityType === 'space' ||
        entityType === 'project') && <EventsBottomWave />}

      <CreateEntityModal
        entityType={entityType}
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => loadAllJijocaEntities(true)}
      />
    </div>
  );
}
