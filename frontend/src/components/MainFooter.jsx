import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import ThemeLogo from './ThemeLogo';
import McIcon from './McIcon';
import { INITIAL_CONFIG } from '../services/api';

export default function MainFooter() {
  const { enabledEntities } = INITIAL_CONFIG;
  const location = useLocation();
  if (location.pathname.startsWith('/painel') || location.pathname.startsWith('/panel')) {
    return null;
  }
  const isOpportunitiesPage =
    location.pathname === '/oportunidades' ||
    location.pathname === '/search/opportunities' ||
    location.pathname === '/agentes' ||
    location.pathname === '/search/agents' ||
    location.pathname === '/eventos' ||
    location.pathname === '/search/events' ||
    location.pathname === '/espacos' ||
    location.pathname === '/search/spaces' ||
    location.pathname === '/projetos' ||
    location.pathname === '/search/projects' ||
    location.pathname === '/login';

  return (
    <footer className={`main-footer ${isOpportunitiesPage ? 'main-footer--compact' : ''}`}>
      <div className="main-footer__content">
        <div className="main-footer__content--logo">
          <ThemeLogo to="/" />
          <p style={{ fontSize: '0.88rem', color: 'var(--mc-gray-700)' }}>
            Plataforma livre, colaborativa e interativa de mapeamento do cenário cultural e
            gestão de políticas públicas de cultura.
          </p>
          <div className="main-footer__content--logo-share">
            <a
              href="https://github.com/culturagovbr/mapadacultura"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <McIcon name="github" size={20} />
            </a>
          </div>
        </div>

        <div className="main-footer__content--links">
          <ul className="main-footer__content--links-group">
            <li>Acesse</li>
            {enabledEntities.opportunities && (
              <li>
                <Link to="/oportunidades">
                  <McIcon name="opportunity" size={16} /> Editais e oportunidades
                </Link>
              </li>
            )}
            {enabledEntities.events && (
              <li>
                <Link to="/eventos">
                  <McIcon name="event" size={16} /> Eventos
                </Link>
              </li>
            )}
            {enabledEntities.agents && (
              <li>
                <Link to="/agentes">
                  <McIcon name="agent" size={16} /> Agentes
                </Link>
              </li>
            )}
            {enabledEntities.spaces && (
              <li>
                <Link to="/espacos">
                  <McIcon name="space" size={16} /> Espaços
                </Link>
              </li>
            )}
            {enabledEntities.projects && (
              <li>
                <Link to="/projetos">
                  <McIcon name="project" size={16} /> Projetos
                </Link>
              </li>
            )}
          </ul>

          <ul className="main-footer__content--links-group">
            <li>Painel</li>
            <li>
              <Link to="/painel">Painel de Controle</Link>
            </li>
            <li>
              <Link to="/painel/oportunidades">Minhas oportunidades</Link>
            </li>
            <li>
              <Link to="/painel/eventos">Meus eventos</Link>
            </li>
            <li>
              <Link to="/painel/agentes">Meus agentes</Link>
            </li>
            <li>
              <Link to="/painel/espacos">Meus espaços</Link>
            </li>
          </ul>

          <ul className="main-footer__content--links-group">
            <li>Ajuda e Privacidade</li>
            <li>
              <Link to="/duvidas-frequentes">Dúvidas frequentes (FAQ)</Link>
            </li>
            <li>
              <a
                href="https://github.com/culturagovbr/mapadacultura"
                target="_blank"
                rel="noreferrer"
              >
                Código-fonte (GitHub)
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="main-footer__reg">
        <div className="main-footer__reg-content">
          <span>
            Desenvolvido com software livre <strong>Mapas Culturais</strong> • Front-end HTML5, CSS3 & React (Vite)
          </span>
          <span>Ministério da Cultura • Governo Federal</span>
        </div>
      </div>
    </footer>
  );
}

