import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import McIcon from './McIcon';
import ThemeLogo from './ThemeLogo';
import { INITIAL_CONFIG } from '../services/api';

export default function MainHeader() {
  const { enabledEntities, user } = INITIAL_CONFIG;

  return (
    <header className="main-header" id="main-header">
      <div className="main-header__content">
        <ThemeLogo to="/" />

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
          <Link to="/painel" className="user-pill" title="Ir para o Painel de Controle">
            <span className="user-pill__avatar">
              {user?.profile?.name ? user.profile.name.charAt(0).toUpperCase() : 'M'}
            </span>
            <span>Painel de Controle</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

