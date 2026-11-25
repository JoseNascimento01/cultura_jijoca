import React, { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import McIcon from './McIcon';
import ThemeLogo from './ThemeLogo';
import { INITIAL_CONFIG, getAuthUser } from '../services/api';

export default function MainHeader() {
  const { enabledEntities } = INITIAL_CONFIG;
  const [authUser, setAuthUser] = useState(() => getAuthUser());

  useEffect(() => {
    const syncAuth = () => setAuthUser(getAuthUser());
    window.addEventListener('mc-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('mc-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);
  const location = useLocation();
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

        <div className="mc-header-menu-user">
          <Link
            to={authUser?.isLoggedIn ? '/painel' : '/login'}
            className="user-pill"
            title={authUser?.isLoggedIn ? 'Ir para o Painel de Controle' : 'Entrar na conta'}
          >
            <span className="user-pill__avatar" aria-hidden="true">
              <McIcon name="accessibility" size={16} />
            </span>
            <span>{authUser?.isLoggedIn ? 'Painel de Controle' : 'Entrar'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

