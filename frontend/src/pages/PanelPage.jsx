import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import McIcon from '../components/McIcon';
import EvaluatorQueueSection from '../components/reviews/EvaluatorQueueSection';
import MyReviewsDashboardSection from '../components/reviews/MyReviewsDashboardSection';
import EntityCard from '../components/EntityCard';
import CreateEntityModal from '../components/CreateEntityModal';
import { Skeleton, SkeletonCardGrid } from '../components/Skeleton';
import { ExpandableGallery } from '../components/ExpandableGallery';
import {
  ENTITY_META,
  INITIAL_CONFIG,
  findEntities,
  getAuthUser,
  getOwnedEntities,
  getPanelCounts,
  getUserRegistrations,
  logoutUser,
  updateAuthProfile,
} from '../services/api';

const DEFAULT_COVER = '/jericoacoara-hero.jpg';

const SUMMARY_CARDS = [
  { type: 'event', label: 'Eventos', route: '/painel/eventos', icon: 'event' },
  { type: 'agent', label: 'Agentes', route: '/painel/agentes', icon: 'agent-1' },
  { type: 'space', label: 'Espaços', route: '/painel/espacos', icon: 'space' },
  { type: 'project', label: 'Projetos', route: '/painel/projetos', icon: 'document' },
  { type: 'opportunity', label: 'Oportunidades', route: '/painel/oportunidades', icon: 'lightbulb' },
];

const SIDEBAR_ITEMS = [
  { to: '/painel', label: 'Painel', icon: 'dashboard', end: true, accent: 'panel' },
  { to: '/painel/meu-perfil', label: 'Meu Perfil', icon: 'agent-1', accent: 'profile' },
  { to: '/painel/agentes', label: 'Meus Agentes', icon: 'agent-2' },
  { to: '/painel/eventos', label: 'Meus Eventos', icon: 'event' },
  { to: '/painel/espacos', label: 'Meus Espaços', icon: 'space' },
  { to: '/painel/projetos', label: 'Meus Projetos', icon: 'project' },
  { to: '/painel/oportunidades', label: 'Minhas Oportunidades', icon: 'opportunity' },
  { to: '/painel/inscricoes', label: 'Minhas inscrições', icon: 'edit' },
  { to: '/painel/recursos', label: 'Meus Recursos', icon: 'document' },
  { to: '/painel/contrarrazoes', label: 'Minhas Contrarrazões', icon: 'chat' },
  { to: '/painel/prestacoes', label: 'Prestações de Contas', icon: 'coin' },
];

function resizeImageFile(file, maxW, maxH) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function PanelPage({ section: propSection }) {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeSection = params.section || propSection || 'index';

  const [user, setUser] = useState(() => getAuthUser());
  const [panelCounts, setPanelCounts] = useState(() => getPanelCounts(getAuthUser()?.id));
  const [registrations, setRegistrations] = useState(() => getUserRegistrations(getAuthUser()));
  const [items, setItems] = useState([]);
  const [ownedItems, setOwnedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalType, setModalType] = useState(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [coverMenuOpen, setCoverMenuOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const [panelTheme, setPanelTheme] = useState(() => {
    try {
      return localStorage.getItem('mapadacultura_panel_theme') || 'light';
    } catch (_) {
      return 'light';
    }
  });

  const togglePanelTheme = () => {
    const next = panelTheme === 'dark' ? 'light' : 'dark';
    setPanelTheme(next);
    try {
      localStorage.setItem('mapadacultura_panel_theme', next);
    } catch (_) {
      // ignore
    }
  };

  const areas = INITIAL_CONFIG.taxonomies?.area?.terms || ['Cultura Popular', 'Música', 'Artesanato'];

  const buildProfileState = (u) => ({
    name: u?.profile?.name || '',
    email: u?.profile?.email || '',
    agentKind: u?.profile?.agentKind || 'individual',
    area: u?.profile?.area || areas[0] || 'Cultura Popular',
    bio: u?.profile?.bio || 'Agente cultural atuante em Jijoca de Jericoacoara - CE.',
    longDescription: u?.profile?.longDescription || '',
    website: u?.profile?.website || '',
    instagram: u?.profile?.instagram || '',
    facebook: u?.profile?.facebook || '',
    youtube: u?.profile?.youtube || '',
    portfolioUrl: u?.profile?.portfolioUrl || '',
    extraLinks: u?.profile?.extraLinks || '',
    attachments: u?.profile?.attachments || [],
  });

  const [profileForm, setProfileForm] = useState(() => buildProfileState(user));

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const filesInputRef = useRef(null);

  const sectionEntityType = {
    oportunidades: 'opportunity',
    eventos: 'event',
    agentes: 'agent',
    espacos: 'space',
    projetos: 'project',
  }[activeSection];

  useEffect(() => {
    const syncAuth = () => {
      const current = getAuthUser();
      setUser(current);
      setProfileForm(buildProfileState(current));
    };
    window.addEventListener('mc-auth-change', syncAuth);
    return () => window.removeEventListener('mc-auth-change', syncAuth);
  }, []);

  useEffect(() => {
    const quickCreate = searchParams.get('create');
    if (quickCreate && ENTITY_META[quickCreate]) {
      setModalType(quickCreate);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadPanel = async () => {
    setLoading(true);
    try {
      const current = getAuthUser();
      setPanelCounts(getPanelCounts(current?.id));
      setRegistrations(getUserRegistrations(current));

      if (sectionEntityType) {
        setOwnedItems(getOwnedEntities(sectionEntityType, current?.id));
        const list = await findEntities(sectionEntityType);
        setItems(list.slice(0, 12));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPanel();
  }, [activeSection]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 260, 260);
      const updated = updateAuthProfile({ avatarUrl: dataUrl });
      setUser(updated);
    } catch (_) {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 1400, 420);
      const updated = updateAuthProfile({ coverUrl: dataUrl });
      setUser(updated);
    } catch (_) {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const handleResetCover = () => {
    const updated = updateAuthProfile({ coverUrl: '' });
    setUser(updated);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const updated = updateAuthProfile({
      name: profileForm.name.trim() || user?.profile?.name,
      email: profileForm.email.trim() || user?.profile?.email,
      agentKind: profileForm.agentKind,
      area: profileForm.area,
      bio: profileForm.bio,
      longDescription: profileForm.longDescription,
      website: profileForm.website.trim(),
      instagram: profileForm.instagram.trim(),
      facebook: profileForm.facebook.trim(),
      youtube: profileForm.youtube.trim(),
      portfolioUrl: profileForm.portfolioUrl.trim(),
      extraLinks: profileForm.extraLinks.trim(),
      attachments: profileForm.attachments,
    });
    setUser(updated);
    setRegistrations(getUserRegistrations(updated));
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleAttachmentUpload = (e) => {
    const picked = Array.from(e.target.files || []).map((f) => ({
      id: `${Date.now()}-${f.name}`,
      name: f.name,
      size: f.size,
    }));
    if (picked.length > 0) {
      setProfileForm((prev) => ({
        ...prev,
        attachments: [...(prev.attachments || []), ...picked],
      }));
    }
    e.target.value = '';
  };

  const userName = user?.profile?.name || 'Agente Cultural';
  const coverUrl = user?.profile?.coverUrl || DEFAULT_COVER;
  const avatarUrl = user?.profile?.avatarUrl || '';
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const renderRegistrationsList = () => (
    <section className="agent-panel__registrations" aria-label="Inscrições enviadas">
      <div className="agent-panel__section-head">
        <h2 className="agent-panel__section-title">Inscrições enviadas</h2>
        <Link to="/oportunidades" className="agent-panel__subtle-link">
          Ver editais abertos →
        </Link>
      </div>

      <div className="agent-panel__reg-list">
        {registrations.map((reg) => (
          <article key={reg.id} className="agent-reg-card">
            <div className="agent-reg-card__thumb">
              <img src={reg.thumbUrl || '/quadrilha_azul.svg'} alt="" />
            </div>
            <h3 className="agent-reg-card__title">
              <Link to={`/oportunidade/${reg.opportunityId || 101}`}>
                {reg.code} - {reg.title}
              </Link>
            </h3>
            <dl className="agent-reg-card__meta">
              <div>
                <dt>RESPONSÁVEL:</dt>
                <dd>{reg.responsible || userName}</dd>
              </div>
              <div>
                <dt>INSTITUIÇÃO RESPONSÁVEL:</dt>
                <dd>{reg.institution}</dd>
              </div>
              <div>
                <dt>CATEGORIA:</dt>
                <dd>{reg.category}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );

  const renderMainContent = () => {
    if (activeSection === 'index') {
      return (
        <>
          <section className="agent-panel__counts" aria-label="Resumo das entidades">
            {SUMMARY_CARDS.map((card) => {
              const stat = panelCounts[card.type] || { published: 0, draft: 0 };
              return (
                <div key={card.type} className="agent-count-card">
                  <div className="agent-count-card__top">
                    <Link to={card.route} className="agent-count-card__label">
                      {card.label}
                    </Link>
                    <span className="agent-count-card__icon" aria-hidden="true">
                      <McIcon name={card.icon} size={20} />
                    </span>
                  </div>
                  <div className="agent-count-card__bottom">
                    <Link
                      to={card.route}
                      className="agent-count-card__numbers"
                      title={`${stat.published} publicado(s) e ${stat.draft} em rascunho`}
                    >
                      <span>{stat.published}</span>
                      <span className="agent-count-card__sep">|</span>
                      <span>{stat.draft}</span>
                    </Link>
                    <button
                      type="button"
                      className="agent-count-card__add"
                      title={`Criar ${ENTITY_META[card.type].label}`}
                      aria-label={`Criar ${ENTITY_META[card.type].label}`}
                      onClick={() => setModalType(card.type)}
                    >
                      <McIcon name="add" size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          {renderRegistrationsList()}
          <MyReviewsDashboardSection />
        </>
      );
    }

    if (sectionEntityType) {
      const meta = ENTITY_META[sectionEntityType];
      const stat = panelCounts[sectionEntityType] || { published: 0, draft: 0 };
      return (
        <section className="agent-panel__subview">
          <div className="agent-panel__subview-head">
            <div>
              <h2 className="agent-panel__section-title">Meus {meta.pluralLabel}</h2>
              <p className="agent-panel__muted">
                {stat.published} publicado(s) • {stat.draft} em rascunho
              </p>
            </div>
            <button
              type="button"
              className="agent-panel__primary-btn"
              onClick={() => setModalType(sectionEntityType)}
            >
              <McIcon name="add" size={17} /> Criar {meta.label}
            </button>
          </div>

          {ownedItems.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <h3 className="agent-panel__subheading">Cadastrados por você</h3>
              <div className="cards-grid">
                {ownedItems.map((entity) => (
                  <EntityCard
                    key={`owned-${entity['@entityType']}-${entity.id}`}
                    entity={entity}
                  />
                ))}
              </div>
            </div>
          )}

          <h3 className="agent-panel__subheading">
            Registros em Jijoca de Jericoacoara ({meta.pluralLabel})
          </h3>
          {loading ? (
            <div aria-busy="true">
              <SkeletonCardGrid count={6} dark={panelTheme === 'dark'} />
            </div>
          ) : (
            <div className="cards-grid mc-fade-in">
              {items.map((entity) => (
                <EntityCard key={`${entity['@entityType']}-${entity.id}`} entity={entity} />
              ))}
            </div>
          )}
        </section>
      );
    }

    if (activeSection === 'configuracoes-privacidade') {
      const isAdminAccount =
        ['admin', 'gestor', 'avaliador'].includes(user?.role) ||
        user?.profile?.email?.toLowerCase() === 'admin@gmail.com';

      return (
        <section className="agent-panel__subview">
          <div className="agent-panel__subview-head">
            <h2 className="agent-panel__section-title">Configurações e Privacidade</h2>
            <Link
              to={isAdminAccount ? '/painel/admin' : '/painel'}
              className="agent-panel__subtle-link"
            >
              {isAdminAccount ? 'Ir ao Painel Administrativo →' : 'Voltar ao Painel →'}
            </Link>
          </div>

          <form className="agent-panel__card-box" onSubmit={handleSaveProfile} style={{ marginBottom: '1.25rem' }}>
            <h3 className="agent-panel__subheading">Informações Pessoais</h3>
            <div className="agent-panel__form-grid">
              <div className="agent-panel__field">
                <label htmlFor="cfg-name">Nome Artístico / Completo</label>
                <input
                  id="cfg-name"
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-email">E-mail de Contato</label>
                <input
                  id="cfg-email"
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-kind">Tipo de Agente</label>
                <select
                  id="cfg-kind"
                  value={profileForm.agentKind}
                  onChange={(e) => setProfileForm({ ...profileForm, agentKind: e.target.value })}
                >
                  <option value="individual">Individual</option>
                  <option value="collective">Coletivo / Grupo</option>
                </select>
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-area">Área de Atuação</label>
                <select
                  id="cfg-area"
                  value={profileForm.area}
                  onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })}
                >
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="agent-panel__field agent-panel__field--full">
                <label htmlFor="cfg-bio">Descrição Curta / Apresentação</label>
                <textarea
                  id="cfg-bio"
                  rows={2}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </div>
              <div className="agent-panel__field agent-panel__field--full">
                <label htmlFor="cfg-long-desc">Descrição Longa / Trajetória Cultural</label>
                <textarea
                  id="cfg-long-desc"
                  rows={4}
                  placeholder="Detalhe sua trajetória, projetos realizados, premiações e atuação cultural..."
                  value={profileForm.longDescription}
                  onChange={(e) => setProfileForm({ ...profileForm, longDescription: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-site">Site Oficial</label>
                <input
                  id="cfg-site"
                  type="url"
                  placeholder="https://seusite.com.br"
                  value={profileForm.website}
                  onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-portfolio">Link do Portfólio</label>
                <input
                  id="cfg-portfolio"
                  type="url"
                  placeholder="https://drive.google.com/... ou Behance"
                  value={profileForm.portfolioUrl}
                  onChange={(e) => setProfileForm({ ...profileForm, portfolioUrl: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-ig">Instagram</label>
                <input
                  id="cfg-ig"
                  type="text"
                  placeholder="@seuusuario"
                  value={profileForm.instagram}
                  onChange={(e) => setProfileForm({ ...profileForm, instagram: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="cfg-fb">Facebook / YouTube</label>
                <input
                  id="cfg-fb"
                  type="text"
                  placeholder="Link ou @perfil"
                  value={profileForm.facebook}
                  onChange={(e) => setProfileForm({ ...profileForm, facebook: e.target.value })}
                />
              </div>
              <div className="agent-panel__field agent-panel__field--full">
                <label htmlFor="cfg-links">Outros Links (separados por vírgula)</label>
                <input
                  id="cfg-links"
                  type="text"
                  placeholder="https://..., https://..."
                  value={profileForm.extraLinks}
                  onChange={(e) => setProfileForm({ ...profileForm, extraLinks: e.target.value })}
                />
              </div>
              <div className="agent-panel__field agent-panel__field--full">
                <label>Arquivos e Anexos do Portfólio</label>
                <input
                  ref={filesInputRef}
                  type="file"
                  multiple
                  hidden
                  onChange={handleAttachmentUpload}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="agent-panel__secondary-btn"
                    onClick={() => filesInputRef.current?.click()}
                  >
                    <McIcon name="add" size={15} /> Adicionar arquivos
                  </button>
                  {(profileForm.attachments || [])
                    .filter((att) => !att.dataUrl && !att.url && !String(att.type || '').startsWith('image/'))
                    .map((att) => (
                      <span key={att.id} className="mc-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        {att.name}
                        <button
                          type="button"
                          aria-label={`Remover ${att.name}`}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 700 }}
                          onClick={() =>
                            setProfileForm((prev) => ({
                              ...prev,
                              attachments: prev.attachments.filter((a) => a.id !== att.id),
                            }))
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                </div>
                {(() => {
                  const imageAttachments = (profileForm.attachments || []).filter(
                    (att) => att.dataUrl || att.url || String(att.type || '').startsWith('image/')
                  );
                  if (imageAttachments.length === 0) return null;
                  return (
                    <ExpandableGallery
                      className="agent-panel__portfolio-gallery"
                      items={imageAttachments}
                      entityName="Portfólio"
                      mobileLimit={4}
                      desktopLimit={8}
                      onSelect={(_, item) => {
                        const src = item.url || item.dataUrl;
                        if (src) window.open(src, '_blank', 'noopener,noreferrer');
                      }}
                      onRemove={(item) =>
                        setProfileForm((prev) => ({
                          ...prev,
                          attachments: prev.attachments.filter((a) => a.id !== item.id),
                        }))
                      }
                    />
                  );
                })()}
              </div>
            </div>

            <div className="agent-panel__photo-actions">
              <button
                type="button"
                className="agent-panel__secondary-btn"
                onClick={() => avatarInputRef.current?.click()}
              >
                <McIcon name="camera" size={16} /> Alterar foto de perfil
              </button>
              <button
                type="button"
                className="agent-panel__secondary-btn"
                onClick={() => coverInputRef.current?.click()}
              >
                <McIcon name="camera" size={16} /> Alterar banner de capa
              </button>
              <button type="submit" className="agent-panel__primary-btn">
                Salvar Informações
              </button>
            </div>
            {profileSaved && (
              <p className="agent-panel__saved-msg">✔ Informações pessoais atualizadas com sucesso!</p>
            )}
          </form>

          <div className="agent-panel__card-box" style={{ marginBottom: '1.25rem' }}>
            <h3 className="agent-panel__subheading">Segurança da Conta</h3>
            <p className="agent-panel__muted" style={{ marginBottom: '0.6rem' }}>
              <strong>Conta conectada:</strong> {userName} ({user?.profile?.email || 'sem e-mail'})
            </p>
            <p className="agent-panel__muted" style={{ marginBottom: '1rem' }}>
              <strong>Município vinculado:</strong> Jijoca de Jericoacoara - CE (IBGE 2307254)
            </p>
            <button
              type="button"
              className="agent-panel__danger-btn"
              onClick={() => {
                logoutUser();
                navigate('/login');
              }}
            >
              <McIcon name="logout" size={16} /> Encerrar sessão (Sair)
            </button>
          </div>

          <div className="agent-panel__card-box">
            <h3 className="agent-panel__subheading">Termos, Condições de Uso e Privacidade</h3>
            <p className="agent-panel__muted" style={{ marginBottom: '1rem', lineHeight: 1.6 }}>
              Consulte os termos de uso, política de privacidade e diretrizes de proteção de dados
              (LGPD) da plataforma.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/painel/termos" className="agent-panel__secondary-btn">
                <McIcon name="document" size={16} /> Termos de Uso
              </Link>
              <Link to="/painel/termos" className="agent-panel__secondary-btn">
                <McIcon name="seal" size={16} /> Condições de Uso e LGPD
              </Link>
            </div>
          </div>
        </section>
      );
    }

    if (activeSection === 'meu-perfil') {
      return (
        <section className="agent-panel__subview">
          <div className="agent-panel__subview-head">
            <h2 className="agent-panel__section-title">Meu Perfil de Agente</h2>
            <Link to="/agentes" className="agent-panel__subtle-link">
              Ver mapa de agentes →
            </Link>
          </div>

          <form className="agent-panel__card-box" onSubmit={handleSaveProfile}>
            <div className="agent-panel__form-grid">
              <div className="agent-panel__field">
                <label htmlFor="prof-name">Nome Artístico / Completo</label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                />
              </div>
              <div className="agent-panel__field">
                <label htmlFor="prof-email">E-mail de Contato</label>
                <input
                  id="prof-email"
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                />
              </div>
              <div className="agent-panel__field agent-panel__field--full">
                <label htmlFor="prof-bio">Apresentação / Atuação Cultural</label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </div>
            </div>

            <div className="agent-panel__photo-actions">
              <button
                type="button"
                className="agent-panel__secondary-btn"
                onClick={() => avatarInputRef.current?.click()}
              >
                <McIcon name="camera" size={16} /> Alterar foto de perfil
              </button>
              <button
                type="button"
                className="agent-panel__secondary-btn"
                onClick={() => coverInputRef.current?.click()}
              >
                <McIcon name="camera" size={16} /> Alterar banner de capa
              </button>
              <button type="submit" className="agent-panel__primary-btn">
                Salvar Perfil
              </button>
            </div>
            {profileSaved && (
              <p className="agent-panel__saved-msg">✔ Dados do perfil atualizados com sucesso!</p>
            )}
          </form>
        </section>
      );
    }

    if (activeSection === 'avaliacoes') {
      return <EvaluatorQueueSection />;
    }

    if (activeSection === 'minhas-avaliacoes') {
      return <MyReviewsDashboardSection />;
    }

    if (activeSection === 'inscricoes') {
      return renderRegistrationsList();
    }

    if (activeSection === 'minha-conta') {
      return (
        <section className="agent-panel__subview">
          <h2 className="agent-panel__section-title">Minha Conta</h2>
          <div className="agent-panel__card-box" style={{ marginTop: '1rem' }}>
            <p className="agent-panel__muted" style={{ marginBottom: '0.75rem' }}>
              <strong>Agente conectado:</strong> {userName} ({user?.profile?.email || 'sem e-mail'})
            </p>
            <p className="agent-panel__muted" style={{ marginBottom: '1.25rem' }}>
              <strong>Município vinculado:</strong> Jijoca de Jericoacoara - CE (IBGE 2307254)
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/painel/termos" className="agent-panel__secondary-btn">
                Visualizar termos de uso
              </Link>
              <button
                type="button"
                className="agent-panel__danger-btn"
                onClick={() => {
                  logoutUser();
                  navigate('/login');
                }}
              >
                <McIcon name="logout" size={16} /> Sair da conta
              </button>
            </div>
          </div>
        </section>
      );
    }

    if (activeSection === 'termos') {
      return (
        <section className="agent-panel__subview">
          <h2 className="agent-panel__section-title">Termos de Uso e Privacidade (LGPD)</h2>
          <div className="agent-panel__card-box" style={{ marginTop: '1rem' }}>
            <p className="agent-panel__muted" style={{ lineHeight: 1.7 }}>
              Ao utilizar o Painel Cultural do Mapa da Cultura de Jijoca de Jericoacoara - CE, seus
              dados públicos de agente, espaços, eventos, projetos e inscrições em editais seguem as
              diretrizes da Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e do Sistema
              Nacional de Informações e Indicadores Culturais.
            </p>
          </div>
        </section>
      );
    }

    const sectionTitles = {
      recursos: 'Meus Recursos',
      contrarrazoes: 'Minhas Contrarrazões',
      prestacoes: 'Prestações de Contas',
    };

    return (
      <section className="agent-panel__subview">
        <div className="agent-panel__subview-head">
          <h2 className="agent-panel__section-title">
            {sectionTitles[activeSection] || 'Painel de Controle'}
          </h2>
          <Link to="/painel/inscricoes" className="agent-panel__subtle-link">
            Ver minhas inscrições →
          </Link>
        </div>
        <div className="agent-panel__card-box">
          <p className="agent-panel__muted">
            Nenhum registro pendente em <strong>{sectionTitles[activeSection] || activeSection}</strong>{' '}
            para as inscrições enviadas até o momento.
          </p>
        </div>
      </section>
    );
  };

  return (
    <div className={`agent-panel ${panelTheme === 'dark' ? 'agent-panel--dark' : ''}`}>
      {/* Inputs ocultos para personalização de foto de perfil e capa */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleAvatarUpload}
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleCoverUpload}
      />

      {/* Menu flutuante no canto inferior direito (balões com as funções do painel) */}
      <nav className={`agent-fab ${fabOpen ? 'is-open' : ''}`} aria-label="Menu do Painel do Agente">
        {fabOpen && (
          <div className="agent-fab__bubbles" role="menu">
            {SIDEBAR_ITEMS.filter((item) => item.to !== '/painel/meu-perfil').map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                role="menuitem"
                onClick={() => setFabOpen(false)}
                className={({ isActive }) =>
                  `agent-fab__bubble ${isActive ? 'is-active' : ''}`
                }
              >
                <span className="agent-fab__bubble-label">{item.label}</span>
                <span className="agent-fab__bubble-icon" aria-hidden="true">
                  <McIcon name={item.icon} size={18} />
                </span>
              </NavLink>
            ))}
          </div>
        )}

        <button
          type="button"
          className="agent-fab__trigger"
          onClick={() => setFabOpen((v) => !v)}
          aria-expanded={fabOpen}
          aria-label={fabOpen ? 'Fechar menu do painel' : 'Abrir menu do painel'}
          title="Menu do Painel do Agente"
        >
          <McIcon name={fabOpen ? 'close' : 'dashboard'} size={22} />
        </button>
      </nav>

      {/* Área principal do Painel */}
      <div className="agent-panel__main">
        {/* Cabeçalho com banner de capa personalizável + foto de perfil sobreposta */}
        <header className="agent-hero">
          <div
            className="agent-hero__cover"
            style={{ backgroundImage: `url("${coverUrl}")` }}
          >
            <div className="agent-hero__cover-actions">
              <button
                type="button"
                className={`agent-theme-toggle ${panelTheme === 'dark' ? 'is-dark' : ''}`}
                onClick={togglePanelTheme}
                title={panelTheme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                aria-label={panelTheme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              >
                <svg className="agent-theme-toggle__icon agent-theme-toggle__icon--sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
                <svg className="agent-theme-toggle__icon agent-theme-toggle__icon--moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </button>
              <div className="agent-hero__cover-wrap">
                <button
                  type="button"
                  className="agent-hero__cover-btn"
                  onClick={() => setCoverMenuOpen((v) => !v)}
                  aria-expanded={coverMenuOpen}
                  title="Opções da imagem de capa"
                >
                  <McIcon name="camera" size={14} />
                  <span>Alterar capa</span>
                </button>

                {coverMenuOpen && (
                  <div className="agent-hero__cover-menu" role="menu" aria-label="Opções de capa">
                    <button
                      type="button"
                      className="agent-hero__cover-menu-item"
                      role="menuitem"
                      onClick={() => {
                        setCoverMenuOpen(false);
                        coverInputRef.current?.click();
                      }}
                    >
                      <McIcon name="add" size={14} />
                      <span>Adicionar capa</span>
                    </button>
                    <button
                      type="button"
                      className="agent-hero__cover-menu-item"
                      role="menuitem"
                      onClick={() => {
                        handleResetCover();
                        setCoverMenuOpen(false);
                      }}
                    >
                      <McIcon name="sliders" size={14} />
                      <span>Capa padrão</span>
                    </button>
                    <button
                      type="button"
                      className="agent-hero__cover-menu-item agent-hero__cover-menu-item--danger"
                      role="menuitem"
                      disabled={!user?.profile?.coverUrl}
                      onClick={() => {
                        handleResetCover();
                        setCoverMenuOpen(false);
                      }}
                    >
                      <McIcon name="trash" size={14} />
                      <span>Excluir capa</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="agent-hero__bar-wrap">
            <button
              type="button"
              className="agent-hero__avatar"
              onClick={() => avatarInputRef.current?.click()}
              title="Clique para alterar sua foto de perfil"
              aria-label="Alterar foto de perfil"
            >
              <span className="agent-hero__avatar-inner">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={userName} />
                ) : (
                  <span className="agent-hero__avatar-placeholder">{initials}</span>
                )}
                <span className="agent-hero__avatar-edit" aria-hidden="true">
                  <McIcon name="camera" size={14} />
                </span>
              </span>
            </button>

            <div className="agent-hero__welcome">
              <p>
                Olá, <strong>{userName}</strong>, bem-vindo ao painel do Mapa da Cultura de Jijoca de
                Jericoacoara!
              </p>
            </div>
          </div>
        </header>

        <div className="agent-panel__body">{renderMainContent()}</div>
      </div>

      <CreateEntityModal
        entityType={modalType || 'agent'}
        isOpen={Boolean(modalType)}
        onClose={() => setModalType(null)}
        onCreated={() => loadPanel()}
      />
    </div>
  );
}
