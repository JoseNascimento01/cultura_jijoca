import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import McIcon from './McIcon';
import ThemeLogo from './ThemeLogo';
import { INITIAL_CONFIG, getAuthUser, logoutUser } from '../services/api';

export default function MainHeader() {
  const { enabledEntities } = INITIAL_CONFIG;
  const [authUser, setAuthUser] = useState(() => getAuthUser());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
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

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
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
    location.pathname.startsWith('/search/agents');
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
    navigate(`/painel?create=${type}`);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logoutUser();
    navigate('/login');
  };

  const renderUserDropdown = () => {
    if (!menuOpen || !authUser?.isLoggedIn) return null;
    return (
      <div className="mc-user-dropdown" role="menu" aria-label="Menu do usuário">
        <Link to="/painel" className="mc-user-dropdown__item" role="menuitem">
          <span>Painel de Controle</span>
        </Link>
        <Link to="/painel/meu-perfil" className="mc-user-dropdown__item" role="menuitem">
          <span>Meu Perfil</span>
        </Link>

        <div className="mc-user-dropdown__row">
          <Link to="/painel/agentes" className="mc-user-dropdown__item" role="menuitem">
            <span>Meus Agentes</span>
          </Link>
          <button
            type="button"
            className="mc-user-dropdown__action"
            title="Criar Agente"
            aria-label="Criar Agente"
            onClick={() => handleQuickCreate('agent')}
          >
            <McIcon name="add" size={14} />
          </button>
        </div>

        <div className="mc-user-dropdown__row">
          <Link to="/painel/eventos" className="mc-user-dropdown__item" role="menuitem">
            <span>Meus Eventos</span>
          </Link>
          <button
            type="button"
            className="mc-user-dropdown__action"
            title="Criar Evento"
            aria-label="Criar Evento"
            onClick={() => handleQuickCreate('event')}
          >
            <McIcon name="add" size={14} />
          </button>
        </div>

        <div className="mc-user-dropdown__row">
          <Link to="/painel/espacos" className="mc-user-dropdown__item" role="menuitem">
            <span>Meus Espaços</span>
          </Link>
          <button
            type="button"
            className="mc-user-dropdown__action"
            title="Criar Espaço"
            aria-label="Criar Espaço"
            onClick={() => handleQuickCreate('space')}
          >
            <McIcon name="add" size={14} />
          </button>
        </div>

        <div className="mc-user-dropdown__row">
          <Link to="/painel/projetos" className="mc-user-dropdown__item" role="menuitem">
            <span>Meus Projetos</span>
          </Link>
          <button
            type="button"
            className="mc-user-dropdown__action"
            title="Criar Projeto"
            aria-label="Criar Projeto"
            onClick={() => handleQuickCreate('project')}
          >
            <McIcon name="add" size={14} />
          </button>
        </div>

        <Link to="/painel/oportunidades" className="mc-user-dropdown__item" role="menuitem">
          <span>Minhas Oportunidades</span>
        </Link>
        <Link to="/painel/inscricoes" className="mc-user-dropdown__item" role="menuitem">
          <span>Minhas inscrições</span>
        </Link>

        <div className="mc-user-dropdown__row">
          <Link to="/painel/termos" className="mc-user-dropdown__item" role="menuitem">
            <span>Visualizar termos</span>
          </Link>
          <Link
            to="/painel/termos"
            className="mc-user-dropdown__action"
            title="Visualizar termos"
            aria-label="Visualizar termos"
          >
            <McIcon name="access" size={13} />
          </Link>
        </div>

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
      className={`main-header ${isOpportunitiesTheme ? 'main-header--opportunities' : ''} ${isAgentsTheme ? 'main-header--agents' : ''} ${isEventsTheme ? 'main-header--events' : ''} ${isSpacesTheme ? 'main-header--spaces' : ''} ${isProjectsTheme ? 'main-header--projects' : ''}`}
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
      </div>
    </header>
  );
}
