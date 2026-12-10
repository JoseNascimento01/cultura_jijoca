import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import McIcon from '../components/McIcon';
import { SkeletonEntityDetail } from '../components/Skeleton';
import RatingBadge from '../components/reviews/RatingBadge';
import EntityReviewsSection from '../components/reviews/EntityReviewsSection';
import { ExpandableDescription } from '../components/ExpandableDescription';
import { ExpandableGallery } from '../components/ExpandableGallery';
import {
  ENTITY_META,
  findOneEntity,
  updateEntity,
  deleteEntity,
  submitRegistration,
  submitServerRegistration,
  getAuthUser,
  reviewTipoFromEntityType,
} from '../services/api';

function formatAgendaDate(raw) {
  if (!raw) return '';
  const match = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return String(raw);
}

export default function EntitySinglePage({ entityType = 'agent' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const [registrationPrompt, setRegistrationPrompt] = useState(null);
  const [reviewSummary, setReviewSummary] = useState({ average: 0, total: 0 });
  const reviewTipo = reviewTipoFromEntityType(entityType);

  const [entity, setEntity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [coverIsLogoOrPortrait, setCoverIsLogoOrPortrait] = useState(false);
  const isAgent = entityType === 'agent';

  const [shareOpen, setShareOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const [editForm, setEditForm] = useState({
    name: '',
    shortDescription: '',
    longDescription: '',
    endereco: '',
    telefonePublico: '',
    emailPublico: '',
  });

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    setLoading(true);
    setAvatarFailed(false);
    setCoverFailed(false);
    setCoverIsLogoOrPortrait(false);
    setActiveTab('info');
    setActiveVideoIndex(0);
    setLightboxIndex(null);
    setShareOpen(false);
    setCopiedLink(false);

    findOneEntity(entityType, id).then((found) => {
      if (cancelled) return;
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

    return () => {
      cancelled = true;
    };
  }, [entityType, id]);

  const galleryItems = useMemo(() => {
    if (!entity) return [];
    if (Array.isArray(entity.gallery) && entity.gallery.length > 0) {
      return entity.gallery;
    }
    const ext = entity._extractedRecord;
    if (ext?.imagens?.galeriaDetalhes?.length) {
      return ext.imagens.galeriaDetalhes;
    }
    if (ext?.imagens?.galeria?.length) {
      return ext.imagens.galeria.map((url) => ({ url, titulo: null }));
    }
    return [];
  }, [entity]);

  const videoItems = useMemo(() => {
    if (!entity) return [];
    if (Array.isArray(entity.videos) && entity.videos.length > 0) {
      return entity.videos;
    }
    return entity._extractedRecord?.videos || [];
  }, [entity]);

  const downloadItems = useMemo(() => {
    if (!entity) return [];
    if (Array.isArray(entity.downloads) && entity.downloads.length > 0) {
      return entity.downloads;
    }
    const ext = entity._extractedRecord;
    if (ext?.anexosDetalhes?.length) return ext.anexosDetalhes;
    if (ext?.anexos?.length) {
      return ext.anexos.map((url) => ({
        titulo: decodeURIComponent(url.split('/').pop() || 'Anexo'),
        url,
        tipo: 'Download',
        cadastradoEm: null,
      }));
    }
    return [];
  }, [entity]);

  const responsaveisList = useMemo(() => {
    if (!entity) return [];
    if (Array.isArray(entity.responsaveis) && entity.responsaveis.length > 0) {
      return entity.responsaveis;
    }
    if (entity._extractedRecord?.responsaveis?.length) {
      return entity._extractedRecord.responsaveis;
    }
    if (entity.ownerEntity?.name) {
      return [
        {
          id: entity.ownerEntity.id,
          nome: entity.ownerEntity.name,
          papel: 'Responsável principal',
        },
      ];
    }
    return [];
  }, [entity]);

  const agendaList = useMemo(() => {
    if (!entity) return [];
    if (Array.isArray(entity.agenda) && entity.agenda.length > 0) {
      return entity.agenda;
    }
    if (entity._extractedRecord?.agenda?.length) {
      return entity._extractedRecord.agenda;
    }
    const items = [];
    for (const occ of entity.occurrences || []) {
      items.push({
        titulo: occ.spaceName || 'Programação cultural',
        espacoNome: occ.spaceName,
        descricao: occ.rule,
        preco: occ.price,
      });
    }
    for (const phase of entity.phases || []) {
      items.push({
        titulo: phase.name,
        descricao: phase.period,
      });
    }
    return items;
  }, [entity]);

  useEffect(() => {
    if (lightboxIndex === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight' && galleryItems.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryItems.length
        );
      }
      if (e.key === 'ArrowLeft' && galleryItems.length > 1) {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryItems.length) % galleryItems.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, galleryItems.length]);

  const handleShareClick = async () => {
    if (!entity) return;
    const shareUrl = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${entity.name} | Mapa Cultural de Jijoca de Jericoacoara`,
          text: entity.shortDescription || `Confira ${entity.name} no Mapa Cultural`,
          url: shareUrl,
        });
        return;
      } catch (_) {
        // Fallback para popover
      }
    }
    setShareOpen((prev) => !prev);
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (_) {
      setCopiedLink(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!id) return;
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
    if (!id) return;
    await deleteEntity(entityType, id);
    navigate(`/${meta.routePath}`);
  };

  if (loading) {
    return <SkeletonEntityDetail />;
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
  const linguagens = entity.terms?.linguagens || [];
  const avatarSrc =
    entity.files?.avatar?.url || entity.thumbUrl || galleryItems[0]?.url || null;
  const coverSrc =
    entity.files?.cover?.url || entity._extractedRecord?.imagens?.capa || null;
  const hasCoverImage = Boolean(coverSrc && !coverFailed);
  const typeObjName =
    typeof entity.type === 'object' && entity.type
      ? entity.type.name
      : String(entity.type || meta.label);
  const extracted = entity._extractedRecord;
  const vinculos = entity.vinculos || extracted?.vinculos || null;

  const latNum = Number(entity.location?.lat ?? entity.location?.latitude);
  const lngNum = Number(entity.location?.lng ?? entity.location?.longitude);
  const hasGps =
    Boolean(entity.location) &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    !(latNum === 0 && lngNum === 0);

  const mediaTotalCount =
    galleryItems.length + videoItems.length + downloadItems.length;
  const linkedEntitiesCount =
    (vinculos?.espacos?.length || 0) +
    (vinculos?.eventos?.length || 0) +
    (vinculos?.projetos?.length || 0) +
    (vinculos?.oportunidades?.length || 0);
  const responsaveisTabCount = responsaveisList.length + linkedEntitiesCount;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = encodeURIComponent(
    `${entity.name} — Mapa Cultural de Jijoca de Jericoacoara`
  );
  const encodedShareUrl = encodeURIComponent(currentUrl);
  const activeVideo = videoItems[activeVideoIndex] || videoItems[0] || null;

  const showInfoSections = activeTab === 'info';
  const showMediaSections = activeTab === 'info' || activeTab === 'media';
  const showResponsaveisSections =
    activeTab === 'info' || activeTab === 'responsaveis';
  const showAgendaSections = activeTab === 'info' || activeTab === 'agenda';

  const redes = extracted?.redesSociais;
  const socialLinks = [
    { label: 'Site oficial', url: redes?.site },
    { label: 'Instagram', url: redes?.instagram },
    { label: 'Facebook', url: redes?.facebook },
    { label: 'YouTube', url: redes?.youtube },
    { label: 'X / Twitter', url: redes?.twitter },
    { label: 'LinkedIn', url: redes?.linkedin },
    { label: 'Spotify', url: redes?.spotify },
  ].filter((s) => Boolean(s.url));

  return (
    <div className={`main-app single single-${entityType}`}>
      <nav className="mc-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Início</Link>
        <span>/</span>
        <Link to={`/${meta.routePath}`}>{meta.pluralLabel}</Link>
        <span>/</span>
        <strong>{entity.name}</strong>
      </nav>

      {/* Cabeçalho unificado com banner de capa e 3 faixas verticais */}
      <header className="entity-header entity-header--unified">
        <div className="mc-container">
          <div className="entity-header__card">
            <div className="entity-header__banner-wrap">
              <div
                className={`entity-header__cover ${
                  hasCoverImage
                    ? `entity-header__cover--has-image ${
                        isAgent && coverIsLogoOrPortrait ? 'entity-header__cover--contain' : ''
                      }`
                    : `entity-header__cover--no-image ${meta.colorClass}__background`
                }`}
                style={
                  isAgent && hasCoverImage && coverIsLogoOrPortrait && coverSrc
                    ? { '--agent-cover-bg': `url("${coverSrc}")` }
                    : undefined
                }
              >
                {hasCoverImage && coverSrc && (
                  <img
                    src={coverSrc}
                    alt={`Capa de ${entity.name}`}
                    referrerPolicy="no-referrer"
                    onLoad={(e) => {
                      if (!isAgent) return;
                      const { naturalWidth, naturalHeight } = e.currentTarget;
                      if (naturalWidth > 0 && naturalHeight > 0) {
                        setCoverIsLogoOrPortrait(naturalWidth / naturalHeight < 1.35);
                      }
                    }}
                    onError={() => setCoverFailed(true)}
                    className="entity-header__cover-img"
                  />
                )}
              </div>
            </div>

            <div className="entity-header__body">
              {/* Faixa 1: Avatar + Badges à esquerda | Ações à direita */}
              <div className="entity-header__top-row">
                <div className="entity-header__identity">
                  <div className={`entity-header__avatar ${meta.colorClass}__background`}>
                    {avatarSrc && !avatarFailed ? (
                      <img
                        src={avatarSrc}
                        alt={entity.name}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: 'inherit',
                        }}
                      />
                    ) : (
                      entity.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="entity-header__badges">
                    <span className={`entity-card__badge ${meta.colorClass}__background`}>
                      <McIcon name={entityType} size={13} /> {meta.label}
                    </span>
                    {Boolean(typeObjName) && typeObjName !== meta.label && (
                      <span className="entity-header__type-pill">{typeObjName}</span>
                    )}
                    {reviewTipo && (
                      <RatingBadge
                        average={reviewSummary.average}
                        total={reviewSummary.total}
                      />
                    )}
                  </div>
                </div>

                <div className="entity-header__actions">
                  {(hasGps || isAgent) && (
                    <Link
                      to={
                        hasGps
                          ? `/?tab=map&lat=${latNum.toFixed(6)}&lng=${lngNum.toFixed(6)}&zoom=16#home-map`
                          : '/?tab=map#home-map'
                      }
                      className="button button--primary entity-action-btn"
                    >
                      <McIcon name="map" size={16} /> <span>Ver no Mapa</span>
                    </Link>
                  )}

                  <div className="entity-share-wrap">
                    <button
                      type="button"
                      className="button button--primary-outline entity-action-btn"
                      aria-expanded={shareOpen}
                      onClick={handleShareClick}
                    >
                      <span>Compartilhar</span>
                    </button>
                    {shareOpen && (
                      <div
                        className="entity-share-popover"
                        role="dialog"
                        aria-label="Opções de compartilhamento"
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <span className="entity-share-popover__title">
                            Compartilhar página
                          </span>
                          <button
                            type="button"
                            aria-label="Fechar compartilhamento"
                          onClick={() => setShareOpen(false)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--mc-gray-700)',
                          }}
                        >
                          ✕
                        </button>
                      </div>
                      <div className="entity-share-popover__links">
                        <button
                          type="button"
                          className="entity-share-popover__btn"
                          onClick={handleCopyShareLink}
                        >
                          <span>{copiedLink ? '✔ Link copiado!' : 'Copiar link da página'}</span>
                        </button>
                        <a
                          href={`https://wa.me/?text=${shareText}%20${encodedShareUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="entity-share-popover__btn"
                        >
                          <span>Enviar no WhatsApp</span>
                        </a>
                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="entity-share-popover__btn"
                        >
                          <span>Compartilhar no Facebook</span>
                        </a>
                        <a
                          href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodedShareUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="entity-share-popover__btn"
                        >
                          <span>Compartilhar no X</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="button button--primary-outline entity-action-btn"
                  onClick={() => setIsEditing((v) => !v)}
                >
                  <McIcon name="edit" size={16} />
                  <span>{isEditing ? 'Cancelar' : isAgent ? 'Editar' : `Editar ${meta.label}`}</span>
                </button>

                <button
                  type="button"
                  className="button entity-action-btn entity-action-btn--danger"
                  style={{ color: 'var(--mc-danger-500)' }}
                  onClick={handleDelete}
                >
                  <McIcon name="trash" size={16} /> <span>Excluir</span>
                </button>
              </div>
            </div>

            {/* Faixa 2: Título em 100% da largura */}
            <div className="entity-header__title-band">
              <h1 className="entity-header__title">{entity.name}</h1>
              {Boolean(
                entity.subTitle &&
                  String(entity.subTitle).trim() &&
                  String(entity.subTitle).trim() !== '0'
              ) && <p className="entity-header__subtitle">{entity.subTitle}</p>}
            </div>

            {/* Faixa 3: Barra de metadados com ícones discretos */}
            <div className="entity-header__metadata">
              {Boolean(entity.ownerEntity?.name) && (
                <dl className="entity-header__meta-item">
                  <dt>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>Responsável:</span>
                  </dt>
                  <dd>
                    {entity.ownerEntity.id ? (
                      <Link
                        to={`/agente/${entity.ownerEntity.id}`}
                        className="entity-header__owner-link"
                      >
                        {entity.ownerEntity.name}
                      </Link>
                    ) : (
                      entity.ownerEntity.name
                    )}
                  </dd>
                </dl>
              )}
              <dl className="entity-header__meta-item">
                <dt>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="4" y1="9" x2="20" y2="9" />
                    <line x1="4" y1="15" x2="20" y2="15" />
                    <line x1="10" y1="3" x2="8" y2="21" />
                    <line x1="16" y1="3" x2="14" y2="21" />
                  </svg>
                  <span>ID:</span>
                </dt>
                <dd>#{entity.id}</dd>
              </dl>
              {Boolean(entity.type && typeObjName) && (
                <dl className="entity-header__meta-item">
                  <dt>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                      <line x1="7" y1="7" x2="7.01" y2="7" />
                    </svg>
                    <span>Tipo:</span>
                  </dt>
                  <dd className={`${meta.colorClass}__color`}>{typeObjName}</dd>
                </dl>
              )}
            </div>
          </div>
          </div>
        </div>
      </header>

      {/* Abas */}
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
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'media'}
            className={`mc-tab-btn ${activeTab === 'media' ? 'active' : ''}`}
            onClick={() => setActiveTab('media')}
          >
            Mídias e Galeria ({mediaTotalCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'responsaveis'}
            className={`mc-tab-btn ${activeTab === 'responsaveis' ? 'active' : ''}`}
            onClick={() => setActiveTab('responsaveis')}
          >
            Responsáveis ({responsaveisTabCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'agenda'}
            className={`mc-tab-btn ${activeTab === 'agenda' ? 'active' : ''}`}
            onClick={() => setActiveTab('agenda')}
          >
            Agenda ({agendaList.length})
          </button>
        </div>
      </div>

      {isEditing && (
        <div className="mc-container" style={{ marginBottom: '2rem' }}>
          <form className="entity-section-card" onSubmit={handleSaveEdit}>
            <h3>Editar {meta.label}</h3>
            <div className={isAgent ? 'agent-edit-form-grid' : 'grid-12'}>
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
              {isAgent && (
                <>
                  <div className="search-filter__group">
                    <label>Telefone Público</label>
                    <input
                      className="search-filter__input"
                      value={editForm.telefonePublico}
                      onChange={(e) =>
                        setEditForm({ ...editForm, telefonePublico: e.target.value })
                      }
                      placeholder="(88) 99999-0000"
                    />
                  </div>
                  <div className="search-filter__group">
                    <label>E-mail Público</label>
                    <input
                      type="email"
                      className="search-filter__input"
                      value={editForm.emailPublico}
                      onChange={(e) =>
                        setEditForm({ ...editForm, emailPublico: e.target.value })
                      }
                      placeholder="contato@exemplo.com"
                    />
                  </div>
                </>
              )}
              <div className="col-12 search-filter__group agent-edit-form-grid__full">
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
              <div className="col-12 search-filter__group agent-edit-form-grid__full">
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
            <div className="agent-edit-form-actions" style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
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

      {/* Grid Principal + Aside */}
      <div className="entity-single-grid">
        <div className="entity-main">
          {showInfoSections && entityType === 'opportunity' && (
            <div className="entity-section-card">
              <h3>Inscrições no Edital / Oportunidade</h3>
              <p style={{ color: 'var(--mc-gray-700)', marginBottom: '1rem' }}>
                Período de inscrição:{' '}
                <strong>
                  {formatAgendaDate(entity.registrationFrom) || 'Abertas'} até{' '}
                  {formatAgendaDate(entity.registrationTo) || 'Consultar edital'}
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
                  ✔ Inscrição registrada com sucesso! Acompanhe no seu Painel de Controle.
                </div>
              ) : (() => {
                const authUser = getAuthUser();
                const isAdminAccount = Boolean(
                  authUser?.isLoggedIn &&
                    (['admin', 'gestor', 'avaliador'].includes(authUser.role) ||
                      authUser.profile?.email?.toLowerCase() === 'admin@gmail.com')
                );
                const isVisitorAccount = Boolean(
                  authUser?.isLoggedIn &&
                    !isAdminAccount &&
                    (authUser.role === 'visitor' ||
                      authUser.role === 'visitante' ||
                      authUser.profile?.accountType === 'visitor' ||
                      authUser.profile?.accountType === 'visitante' ||
                      (!authUser.profile?.area && !authUser.profile?.bio))
                );

                if (isAdminAccount) {
                  return (
                    <div
                      role="note"
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '10px',
                        background: '#f5f0e4',
                        border: '1px solid #dfd3bc',
                        color: '#5a4a38',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                      }}
                    >
                      Contas administrativas da Secretaria de Cultura não realizam inscrições em
                      editais. Para participar, acesse com uma conta de Agente Cultural.
                    </div>
                  );
                }

                return (
                  <button
                    type="button"
                    className="button opportunity__background"
                    onClick={() => {
                      if (!authUser?.isLoggedIn) {
                        setRegistrationPrompt('login');
                        return;
                      }
                      if (isVisitorAccount) {
                        setRegistrationPrompt('visitor');
                        return;
                      }
                      submitRegistration(entity);
                      submitServerRegistration(entity).catch(() => {});
                      setSubscribed(true);
                    }}
                  >
                    Fazer Inscrição neste Edital
                  </button>
                );
              })()}
            </div>
          )}

          {registrationPrompt && (
            <div
              className="mc-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reg-prompt-title"
              onClick={() => setRegistrationPrompt(null)}
            >
              <div
                className="mc-modal"
                style={{ maxWidth: '460px' }}
                onClick={(e) => e.stopPropagation()}
              >
                <header className="mc-modal__header">
                  <h2 id="reg-prompt-title" className="mc-modal__title">
                    {registrationPrompt === 'login'
                      ? 'Login necessário'
                      : 'Complete seu cadastro de Agente'}
                  </h2>
                  <button
                    type="button"
                    className="button button--sm"
                    onClick={() => setRegistrationPrompt(null)}
                    aria-label="Fechar aviso"
                  >
                    ✕
                  </button>
                </header>
                <div className="mc-modal__body">
                  <p style={{ margin: 0, lineHeight: 1.6, color: '#3a2d20' }}>
                    {registrationPrompt === 'login'
                      ? 'Para fazer inscrição neste edital, é necessário entrar na sua conta de Agente Cultural. Deseja ser direcionado para a tela de login?'
                      : 'Sua conta está como visitante. Para realizar inscrições em editais, é necessário complementar seus dados cadastrais (como área de atuação e biografia) no seu perfil. Deseja completar seus dados agora?'}
                  </p>
                </div>
                <footer className="mc-modal__footer">
                  <button
                    type="button"
                    className="button"
                    onClick={() => setRegistrationPrompt(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="button mc-modal__draft-btn"
                    onClick={() => {
                      const target =
                        registrationPrompt === 'login'
                          ? '/login'
                          : '/painel/configuracoes-privacidade';
                      setRegistrationPrompt(null);
                      navigate(target, { state: { from: location } });
                    }}
                  >
                    {registrationPrompt === 'login' ? 'Ir para Login' : 'Completar Cadastro'}
                  </button>
                </footer>
              </div>
            </div>
          )}

          {showInfoSections && reviewTipo && (
            <EntityReviewsSection
              tipo={reviewTipo}
              entityId={entity.id}
              onSummaryChange={setReviewSummary}
            />
          )}

          {showInfoSections && (
            <div className="entity-section-card">
              <h3>Apresentação / Descrição</h3>
              {entityType === 'agent' ? (
                entity.shortDescription || entity.longDescription ? (
                  <ExpandableDescription
                    shortDescription={entity.shortDescription}
                    longDescription={entity.longDescription}
                    mobileMaxWords={48}
                    desktopMaxWords={80}
                  />
                ) : (
                  <p style={{ color: 'var(--mc-gray-500)' }}>
                    Nenhuma descrição informada no cadastro original.
                  </p>
                )
              ) : (
                <>
                  {entity.shortDescription && (
                    <p style={{ fontWeight: 600, marginBottom: '1rem' }}>
                      {entity.shortDescription}
                    </p>
                  )}
                  {entity.longDescription &&
                    entity.longDescription !== entity.shortDescription && (
                      <div
                        className="description"
                        style={{ color: 'var(--mc-gray-700)', lineHeight: 1.7 }}
                        dangerouslySetInnerHTML={{ __html: entity.longDescription }}
                      />
                    )}
                  {!entity.shortDescription && !entity.longDescription && (
                    <p style={{ color: 'var(--mc-gray-500)' }}>
                      Nenhuma descrição informada no cadastro original.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {showInfoSections && entityType === 'space' && (
            <div className="entity-section-card">
              <h3>Informações do Espaço Cultural</h3>
              <div className="grid-12">
                <div className="col-6">
                  <strong>Endereço:</strong>
                  <p>{entity.endereco || 'Não informado'}</p>
                </div>
                <div className="col-6">
                  <strong>Horário de Funcionamento:</strong>
                  <p>{extracted?.detalhes?.horario || entity.horario || 'Não informado'}</p>
                </div>
                <div className="col-6">
                  <strong>Capacidade:</strong>
                  <p>{extracted?.detalhes?.capacidade || entity.capacidade || 'Consultar espaço'}</p>
                </div>
                <div className="col-6">
                  <strong>Acessibilidade:</strong>
                  <p>
                    {extracted?.detalhes?.acessibilidade ||
                      entity.acessibilidade ||
                      'Consultar local'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {showInfoSections && entityType === 'event' && (
            <div className="entity-section-card">
              <h3>Classificação e Informações do Evento</h3>
              <p style={{ marginBottom: '0.5rem' }}>
                <strong>Classificação Etária:</strong>{' '}
                {extracted?.detalhes?.classificacaoEtaria ||
                  entity.classificacaoEtaria ||
                  'Livre'}
              </p>
              {extracted?.detalhes?.organizador && (
                <p>
                  <strong>Organização:</strong> {extracted.detalhes.organizador}
                </p>
              )}
            </div>
          )}

          {/* Mídias, Galeria, Vídeos e Downloads */}
          {showMediaSections && (
            <div className="entity-section-card" id="section-midias">
              <h3>Mídias, Galeria, Vídeos e Anexos</h3>

              {mediaTotalCount === 0 ? (
                <p style={{ color: 'var(--mc-gray-500)' }}>
                  Nenhuma foto de galeria, vídeo ou documento anexo publicado no registro original.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {videoItems.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.65rem' }}>
                        Vídeos ({videoItems.length})
                      </h4>

                      {activeVideo?.embedUrl ? (
                        <div className="entity-video-stage">
                          <iframe
                            src={activeVideo.embedUrl}
                            title={activeVideo.titulo || `Vídeo de ${entity.name}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : activeVideo ? (
                        <div
                          style={{
                            padding: '1rem',
                            borderRadius: '8px',
                            background: '#faf8f4',
                            border: '1px solid var(--mc-gray-200)',
                            marginBottom: '0.75rem',
                          }}
                        >
                          <a
                            href={activeVideo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="button button--sm button--primary"
                          >
                            Abrir vídeo: {activeVideo.titulo}
                          </a>
                        </div>
                      ) : null}

                      <div className="entity-video-list">
                        {videoItems.map((vid, idx) => (
                          <button
                            key={vid.url + idx}
                            type="button"
                            className={`entity-video-card ${
                              idx === activeVideoIndex ? 'is-active' : ''
                            }`}
                            onClick={() => setActiveVideoIndex(idx)}
                          >
                            {vid.thumbnailUrl && (
                              <img
                                src={vid.thumbnailUrl}
                                alt={vid.titulo}
                                className="entity-video-card__thumb"
                                loading="lazy"
                              />
                            )}
                            <span
                              style={{
                                fontSize: '0.84rem',
                                fontWeight: 700,
                                color: 'var(--mc-black)',
                              }}
                            >
                              {vid.titulo}
                            </span>
                            {vid.cadastradoEm && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--mc-gray-700)' }}>
                                {formatAgendaDate(vid.cadastradoEm)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {galleryItems.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.65rem' }}>
                        Galeria de Fotos ({galleryItems.length})
                      </h4>
                      <ExpandableGallery
                        items={galleryItems.slice(0, 48)}
                        entityName={entity.name}
                        mobileLimit={4}
                        desktopLimit={8}
                        onSelect={(idx) => setLightboxIndex(idx)}
                      />
                    </div>
                  )}

                  {downloadItems.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.65rem' }}>
                        Documentos, Editais e Downloads ({downloadItems.length})
                      </h4>
                      <div className="entity-downloads-list">
                        {downloadItems.map((dl, idx) => (
                          <div key={dl.url + idx} className="entity-download-item">
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 700,
                                  fontSize: '0.9rem',
                                  color: 'var(--mc-black)',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {dl.titulo}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--mc-gray-700)' }}>
                                {dl.tipo || 'Arquivo'}
                                {dl.cadastradoEm ? ` • ${formatAgendaDate(dl.cadastradoEm)}` : ''}
                              </div>
                            </div>
                            <a
                              href={dl.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="button button--sm button--primary-outline"
                            >
                              Abrir / Baixar
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Responsáveis e Vínculos */}
          {showResponsaveisSections && (
            <div className="entity-section-card" id="section-responsaveis">
              <h3>Responsáveis</h3>

              {responsaveisList.length > 0 ? (
                <div className="entity-responsibles-grid">
                  {responsaveisList.map((resp, idx) => (
                    <div
                      key={`${resp.id || resp.nome}-${idx}`}
                      className="entity-responsible-card"
                    >
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          color: 'var(--mc-primary-500)',
                        }}
                      >
                        {resp.papel || 'Responsável'}
                      </span>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--mc-black)' }}>
                        {resp.id ? (
                          <Link
                            to={`/agente/${resp.id}`}
                            style={{
                              color: 'var(--mc-primary-500)',
                              textDecoration: 'underline',
                            }}
                          >
                            {resp.nome}
                          </Link>
                        ) : (
                          resp.nome
                        )}
                      </div>
                      {(resp.municipio || resp.estado) && (
                        <div style={{ fontSize: '0.82rem', color: 'var(--mc-gray-700)' }}>
                          {[resp.municipio, resp.estado].filter(Boolean).join(' - ')}
                        </div>
                      )}
                      {resp.url && (
                        <a
                          href={resp.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            marginTop: '0.25rem',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: 'var(--mc-gray-700)',
                          }}
                        >
                          ↗ Perfil no Mapa Cultural
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : entityType === 'agent' ? (
                <div className="entity-responsible-card">
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: 'var(--mc-primary-500)',
                    }}
                  >
                    Perfil Autônomo / Mantenedor Direto
                  </span>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>{entity.name}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--mc-gray-700)' }}>
                    Este agente cultural gerencia diretamente o próprio cadastro.
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--mc-gray-500)' }}>
                  Nenhum responsável adicional informado no registro original.
                </p>
              )}

              {linkedEntitiesCount > 0 && (
                <div style={{ marginTop: '1.25rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.6rem' }}>
                    Vínculos Culturais Relacionados
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {(vinculos?.espacos || []).map((sp) => (
                      <Link
                        key={`sp-${sp.id}`}
                        to={`/espaco/${sp.id}`}
                        className="button button--sm button--primary-outline"
                      >
                        Espaço: {sp.name}
                      </Link>
                    ))}
                    {(vinculos?.eventos || []).map((ev) => (
                      <Link
                        key={`ev-${ev.id}`}
                        to={`/evento/${ev.id}`}
                        className="button button--sm button--primary-outline"
                      >
                        Evento: {ev.name}
                      </Link>
                    ))}
                    {(vinculos?.projetos || []).map((pr) => (
                      <Link
                        key={`pr-${pr.id}`}
                        to={`/projeto/${pr.id}`}
                        className="button button--sm button--primary-outline"
                      >
                        Projeto: {pr.name}
                      </Link>
                    ))}
                    {(vinculos?.oportunidades || []).map((op) => (
                      <Link
                        key={`op-${op.id}`}
                        to={`/oportunidade/${op.id}`}
                        className="button button--sm button--primary-outline"
                      >
                        Oportunidade: {op.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Agenda e Programação */}
          {showAgendaSections && (
            <div className="entity-section-card" id="section-agenda">
              <h3>Agenda e Programação</h3>

              {agendaList.length === 0 ? (
                <p style={{ color: 'var(--mc-gray-500)' }}>
                  Nenhum horário, ocorrência ou período agendado no cadastro original.
                </p>
              ) : (
                <div className="entity-agenda-list">
                  {agendaList.map((item, idx) => {
                    const startD = formatAgendaDate(item.dataInicio);
                    const endD = formatAgendaDate(item.dataFim);
                    const timeStr = [item.horarioInicio, item.horarioFim]
                      .filter(Boolean)
                      .join(' às ');
                    return (
                      <div key={`${item.titulo}-${idx}`} className="entity-agenda-item">
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                          }}
                        >
                          <strong style={{ fontSize: '1rem', color: 'var(--mc-black)' }}>
                            {item.eventoId ? (
                              <Link
                                to={`/evento/${item.eventoId}`}
                                style={{
                                  color: 'var(--mc-primary-500)',
                                  textDecoration: 'underline',
                                }}
                              >
                                {item.titulo}
                              </Link>
                            ) : (
                              item.titulo
                            )}
                          </strong>
                          {item.preco && <span className="mc-tag">{item.preco}</span>}
                        </div>

                        {(startD || endD || timeStr || item.frequencia) && (
                          <div
                            style={{
                              fontSize: '0.88rem',
                              color: 'var(--mc-gray-700)',
                              fontWeight: 600,
                            }}
                          >
                            {startD && (
                              <span>
                                Data: {startD}
                                {endD && endD !== startD ? ` até ${endD}` : ''}
                              </span>
                            )}
                            {timeStr && (
                              <span>
                                {startD ? ' • ' : ''}Horário: {timeStr}
                              </span>
                            )}
                            {item.frequencia && (
                              <span>
                                {startD || timeStr ? ' • ' : ''}Frequência: {item.frequencia}
                              </span>
                            )}
                          </div>
                        )}

                        {item.espacoNome && (
                          <div style={{ fontSize: '0.86rem', color: 'var(--mc-gray-700)' }}>
                            <strong>Local:</strong>{' '}
                            {item.espacoId ? (
                              <Link
                                to={`/espaco/${item.espacoId}`}
                                style={{
                                  color: 'var(--mc-primary-500)',
                                  textDecoration: 'underline',
                                }}
                              >
                                {item.espacoNome}
                              </Link>
                            ) : (
                              item.espacoNome
                            )}
                            {item.endereco ? ` (${item.endereco})` : ''}
                          </div>
                        )}

                        {item.descricao && (
                          <p style={{ fontSize: '0.86rem', color: 'var(--mc-gray-700)' }}>
                            {item.descricao}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Dados e Contato Público */}
          {showInfoSections &&
            (entity.endereco ||
              entity.telefonePublico ||
              entity.emailPublico ||
              socialLinks.length > 0 ||
              entity.linkOriginal ||
              extracted?.linkOriginal) && (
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
                  <p style={{ marginBottom: '0.4rem' }}>
                    <strong>E-mail:</strong> {entity.emailPublico}
                  </p>
                )}
                {socialLinks.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.45rem',
                      marginTop: '0.55rem',
                    }}
                  >
                    {socialLinks.map((s) => (
                      <a
                        key={s.label + s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button button--sm"
                        style={{
                          background: '#f5f2eb',
                          border: '1px solid var(--mc-gray-200)',
                        }}
                      >
                        ↗ {s.label}
                      </a>
                    ))}
                  </div>
                )}
                {hasGps && (
                  <p
                    style={{
                      marginTop: '0.6rem',
                      marginBottom: '0.4rem',
                      fontFamily: 'monospace',
                      fontSize: '0.85rem',
                    }}
                  >
                    <strong>GPS:</strong> {latNum.toFixed(6)}, {lngNum.toFixed(6)}
                  </p>
                )}
                {(entity.linkOriginal || extracted?.linkOriginal) && (
                  <p style={{ marginTop: '0.75rem' }}>
                    <a
                      href={entity.linkOriginal || extracted?.linkOriginal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="button button--sm button--primary-outline"
                    >
                      ↗ Abrir registro original no Mapa Cultural do Ceará
                    </a>
                  </p>
                )}
              </div>
            )}
        </div>

        {/* Coluna Lateral */}
        <aside>
          {vinculos?.projeto && (
            <div className="entity-section-card">
              <h3>Projeto Vinculado</h3>
              <Link
                to={`/projeto/${vinculos.projeto.id}`}
                style={{
                  fontWeight: 700,
                  color: 'var(--mc-primary-500)',
                  textDecoration: 'underline',
                }}
              >
                {vinculos.projeto.name}
              </Link>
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

          {linguagens.length > 0 && (
            <div className="entity-section-card">
              <h3>Linguagens Artísticas</h3>
              <div className="entity-card__terms">
                {linguagens.map((l) => (
                  <span key={l} className="mc-tag">
                    {l}
                  </span>
                ))}
              </div>
            </div>
          )}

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

      {/* Lightbox da Galeria */}
      {lightboxIndex !== null && galleryItems[lightboxIndex] && (
        <div
          className="entity-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da imagem"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="entity-lightbox__inner"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Fechar imagem"
              onClick={() => setLightboxIndex(null)}
              style={{
                alignSelf: 'flex-end',
                background: 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '999px',
                padding: '0.35rem 0.7rem',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
            <img
              src={galleryItems[lightboxIndex].url}
              alt={
                galleryItems[lightboxIndex].titulo ||
                `${entity.name} - foto ${lightboxIndex + 1}`
              }
              referrerPolicy="no-referrer"
              className="entity-lightbox__img"
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                color: '#f5efe6',
                fontSize: '0.88rem',
                gap: '1rem',
              }}
            >
              <span>
                {galleryItems[lightboxIndex].titulo ||
                  `Foto ${lightboxIndex + 1} de ${galleryItems.length}`}
              </span>
              {galleryItems.length > 1 && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="button button--sm"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + galleryItems.length) % galleryItems.length
                      )
                    }
                  >
                    ← Anterior
                  </button>
                  <button
                    type="button"
                    className="button button--sm"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % galleryItems.length)
                    }
                  >
                    Próxima →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
