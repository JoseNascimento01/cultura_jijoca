import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import McIcon from './McIcon';
import ThemeLogo from './ThemeLogo';
import { INITIAL_CONFIG, getAuthUser, logoutUser } from '../services/api';
import { subscribeGlobalLoading, triggerRouteLoading } from '../services/loadingTracker';

export default function MainHeader() {
  const { enabledEntities } = INITIAL_CONFIG;
  const [authUser, setAuthUser] = useState(() => getAuthUser());
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const isFirstRouteRef = useRef(true);
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const lastScrollY = useRef(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const syncAuth = () => setAuthUser(getAuthUser());
    window.addEventListener('mc-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('mc-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  useEffect(() => subscribeGlobalLoading(setIsGlobalLoading), []);

  useEffect(() => {
    setMenuOpen(false);
    setMobileMenuOpen(false);
    setHeaderHidden(false);
    lastScrollY.current = window.scrollY || 0;
    if (isFirstRouteRef.current) {
      isFirstRouteRef.current = false;
    } else {
      triggerRouteLoading(320);
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY || 0;
      if (mobileMenuOpen || currentY <= 60) {
        setHeaderHidden(false);
      } else if (currentY > lastScrollY.current + 6) {
        setHeaderHidden(true);
      } else if (currentY < lastScrollY.current - 4) {
        setHeaderHidden(false);
      }
      lastScrollY.current = currentY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const isOpportunitiesTheme =
    location.pathname.startsWith('/oportunidade') ||
    location.pathname.startsWith('/search/opportunities');
  const isAgentsTheme =
    location.pathname.startsWith('/agente') ||
    location.pathname.startsWith('/agent/single') ||
    location.pathname.startsWith('/search/agents');
  const isAgentPanelRoute =
    location.pathname.startsWith('/painel') ||
    location.pathname.startsWith('/panel');
  const isEventsTheme =
    location.pathname.startsWith('/evento') ||
    location.pathname.startsWith('/search/events');
  const isSpacesTheme =
    location.pathname.startsWith('/espaco') ||
    location.pathname.startsWith('/search/spaces');
  const isProjectsTheme =
    location.pathname.startsWith('/projeto') ||
    location.pathname.startsWith('/search/projects');

  const userInitials = (authUser?.profile?.name || 'A')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleQuickCreate = (type) => {
    setMenuOpen(false);
    setMobileMenuOpen(false);
    navigate(`/painel?create=${type}`);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    setMobileMenuOpen(false);
    logoutUser();
    navigate('/login');
  };

  const isAdminAccount =
    ['admin', 'gestor', 'avaliador'].includes(authUser?.role) ||
    authUser?.profile?.email?.toLowerCase() === 'admin@gmail.com';

  const renderUserDropdown = () => {
    if (!menuOpen || !authUser?.isLoggedIn) return null;
    return (
      <div className="mc-user-dropdown" role="menu" aria-label="Menu do usuário">
        <Link to="/painel/configuracoes-privacidade" className="mc-user-dropdown__item" role="menuitem">
          <span>Perfil e Privacidade</span>
        </Link>
        <Link
          to={isAdminAccount ? '/painel/admin' : '/painel'}
          className="mc-user-dropdown__item"
          role="menuitem"
        >
          <span>{isAdminAccount ? 'Painel Administrativo' : 'Painel do Agente'}</span>
        </Link>

        <div className="mc-user-dropdown__divider" role="separator" />

        <button
          type="button"
          className="mc-user-dropdown__item mc-user-dropdown__logout"
          role="menuitem"
          onClick={handleLogout}
        >
          <span>Sair</span>
        </button>
      </div>
    );
  };

  return (
    <header
      ref={mobileMenuRef}
      className={`main-header ${headerHidden ? 'main-header--hidden-mobile' : ''} ${isOpportunitiesTheme ? 'main-header--opportunities' : ''} ${isAgentsTheme ? 'main-header--agents' : ''} ${isAgentPanelRoute ? 'main-header--agent-panel' : ''} ${isEventsTheme ? 'main-header--events' : ''} ${isSpacesTheme ? 'main-header--spaces' : ''} ${isProjectsTheme ? 'main-header--projects' : ''}`}
      id="main-header"
    >
      <div className="main-header__content">
        <div className="main-header__brand">
          <ThemeLogo to="/" />
          <img
            src="/logo_prefeitura.png"
            alt="Prefeitura de Jijoca de Jericoacoara"
            className="main-header__prefeitura-logo"
          />
        </div>

        <nav aria-label="Navegação principal">
          <ul className="mc-header-menu">
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `mc-header-menu--item home ${isActive ? 'active' : ''}`
                }
              >
                <span className="icon">
                  <McIcon name="home" size={18} />
                </span>
                <span className="label">Home</span>
              </NavLink>
            </li>

            {enabledEntities.opportunities && (
              <li>
                <NavLink
                  to="/oportunidades"
                  className={({ isActive }) =>
                    `mc-header-menu--item opportunity ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="icon">
                    <McIcon name="opportunity" size={18} />
                  </span>
                  <span className="label">Oportunidades</span>
                </NavLink>
              </li>
            )}

            {enabledEntities.agents && (
              <li>
                <NavLink
                  to="/agentes"
                  className={({ isActive }) =>
                    `mc-header-menu--item agent ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="icon">
                    <McIcon name="agent-2" size={18} />
                  </span>
                  <span className="label">Agentes</span>
                </NavLink>
              </li>
            )}

            {enabledEntities.events && (
              <li>
                <NavLink
                  to="/eventos"
                  className={({ isActive }) =>
                    `mc-header-menu--item event ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="icon">
                    <McIcon name="event" size={18} />
                  </span>
                  <span className="label">Eventos</span>
                </NavLink>
              </li>
            )}

            {enabledEntities.spaces && (
              <li>
                <NavLink
                  to="/espacos"
                  className={({ isActive }) =>
                    `mc-header-menu--item space ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="icon">
                    <McIcon name="space" size={18} />
                  </span>
                  <span className="label">Espaços</span>
                </NavLink>
              </li>
            )}

            {enabledEntities.projects && (
              <li>
                <NavLink
                  to="/projetos"
                  className={({ isActive }) =>
                    `mc-header-menu--item project ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="icon">
                    <McIcon name="project" size={18} />
                  </span>
                  <span className="label">Projetos</span>
                </NavLink>
              </li>
            )}
          </ul>
        </nav>

        <div className="mc-header-menu-user" ref={menuRef}>
          {authUser?.isLoggedIn ? (
            <>
              <button
                type="button"
                className="user-pill"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                title="Menu do Agente Cultural"
                onClick={() => setMenuOpen((v) => !v)}
              >
                <span className="user-pill__avatar" aria-hidden="true">
                  {authUser.profile?.avatarUrl ? (
                    <img
                      src={authUser.profile.avatarUrl}
                      alt=""
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    userInitials
                  )}
                </span>
                <span>{authUser.profile?.name?.split(' ')[0] || 'Painel'}</span>
              </button>
              {renderUserDropdown()}
            </>
          ) : (
            <Link to="/login" className="user-pill" title="Entrar na conta">
              <span className="user-pill__avatar" aria-hidden="true">
                <McIcon name="accessibility" size={16} />
              </span>
              <span>Entrar</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          className="mc-mobile-menu-btn"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
          onClick={() => setMobileMenuOpen((v) => !v)}
        >
          <McIcon name={mobileMenuOpen ? 'close' : 'menu'} size={24} />
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="mc-mobile-drawer" role="dialog" aria-label="Menu mobile">
          <nav className="mc-mobile-drawer__nav" aria-label="Navegação mobile">
            <NavLink to="/" end className={({ isActive }) => `mc-mobile-drawer__link ${isActive ? 'active' : ''}`}>
              <McIcon name="home" size={18} />
              <span>Home</span>
            </NavLink>
            {enabledEntities.opportunities && (
              <NavLink to="/oportunidades" className={({ isActive }) => `mc-mobile-drawer__link ${isActive ? 'active' : ''}`}>
                <McIcon name="opportunity" size={18} />
                <span>Oportunidades</span>
              </NavLink>
            )}
            {enabledEntities.agents && (
              <NavLink to="/agentes" className={({ isActive }) => `mc-mobile-drawer__link ${isActive ? 'active' : ''}`}>
                <McIcon name="agent-2" size={18} />
                <span>Agentes</span>
              </NavLink>
            )}
            {enabledEntities.events && (
              <NavLink to="/eventos" className={({ isActive }) => `mc-mobile-drawer__link ${isActive ? 'active' : ''}`}>
                <McIcon name="event" size={18} />
                <span>Eventos</span>
              </NavLink>
            )}
            {enabledEntities.spaces && (
              <NavLink to="/espacos" className={({ isActive }) => `mc-mobile-drawer__link ${isActive ? 'active' : ''}`}>
                <McIcon name="space" size={18} />
                <span>Espaços</span>
              </NavLink>
            )}
            {enabledEntities.projects && (
              <NavLink to="/projetos" className={({ isActive }) => `mc-mobile-drawer__link ${isActive ? 'active' : ''}`}>
                <McIcon name="project" size={18} />
                <span>Projetos</span>
              </NavLink>
            )}
          </nav>

          <div className="mc-mobile-drawer__divider" />

          {authUser?.isLoggedIn ? (
            <div className="mc-mobile-drawer__account">
              <div className="mc-mobile-drawer__user">
                <span className="user-pill__avatar" aria-hidden="true">
                  {authUser.profile?.avatarUrl ? (
                    <img
                      src={authUser.profile.avatarUrl}
                      alt=""
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    userInitials
                  )}
                </span>
                <span>{authUser.profile?.name || 'Agente Cultural'}</span>
              </div>

              <Link to="/painel/configuracoes-privacidade" className="mc-mobile-drawer__link">
                <McIcon name="agent-1" size={18} />
                <span>Perfil e Privacidade</span>
              </Link>
              <Link to={isAdminAccount ? '/painel/admin' : '/painel'} className="mc-mobile-drawer__link">
                <McIcon name="dashboard" size={18} />
                <span>{isAdminAccount ? 'Painel Administrativo' : 'Painel do Agente'}</span>
              </Link>
              <button type="button" className="mc-mobile-drawer__link mc-mobile-drawer__logout" onClick={handleLogout}>
                <McIcon name="logout" size={18} />
                <span>Sair</span>
              </button>
            </div>
          ) : (
            <div className="mc-mobile-drawer__account">
              <Link to="/login" className="button button--primary" style={{ width: '100%', justifyContent: 'center' }}>
                <McIcon name="user-plus" size={18} />
                <span>Entrar / Criar Conta</span>
              </Link>
            </div>
          )}
        </div>
      )}

      <div
        className={`mc-header-progress ${isGlobalLoading ? 'is-loading' : ''}`}
        role="progressbar"
        aria-label="Carregando conteúdo"
        aria-busy={isGlobalLoading}
        aria-hidden={!isGlobalLoading}
      />
    </header>
  );
}
