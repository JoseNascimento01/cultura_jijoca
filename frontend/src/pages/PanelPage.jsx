import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import McIcon from '../components/McIcon';
import EntityCard from '../components/EntityCard';
import CreateEntityModal from '../components/CreateEntityModal';
import {
  ENTITY_META,
  findEntities,
  getAuthUser,
  getCountsSummary,
  logoutUser,
} from '../services/api';

export default function PanelPage({ section = 'index' }) {
  const navigate = useNavigate();
  const user = getAuthUser();
  const [counts, setCounts] = useState({
    opportunity: 0,
    event: 0,
    agent: 0,
    space: 0,
    project: 0,
  });
  const [items, setItems] = useState([]);
  const [modalType, setModalType] = useState(null);

  const sectionEntityType = {
    oportunidades: 'opportunity',
    eventos: 'event',
    agentes: 'agent',
    espacos: 'space',
    projetos: 'project',
  }[section];

  const loadPanel = async () => {
    const summary = await getCountsSummary();
    setCounts(summary);

    if (sectionEntityType) {
      const list = await findEntities(sectionEntityType);
      setItems(list);
    } else {
      const opps = await findEntities('opportunity');
      const ags = await findEntities('agent');
      setItems([...opps.slice(0, 2), ...ags.slice(0, 2)]);
    }
  };

  useEffect(() => {
    loadPanel();
  }, [section]);

  return (
    <article className="panel">
      {/* aside.panel__sidebar (substitui layouts/panel.php e panel--nav) */}
      <aside className="panel__sidebar">
        <nav className="panel-sidebar" aria-label="Menu do Painel de Controle">
          <div className="panel-sidebar__group">
            <div className="panel-sidebar__title">Painel de Controle</div>
            <NavLink
              to="/painel"
              end
              className={({ isActive }) =>
                `panel-sidebar__link ${isActive ? 'active' : ''}`
              }
            >
              <McIcon name="dashboard" size={18} /> Principal
            </NavLink>
          </div>

          <div className="panel-sidebar__group">
            <div className="panel-sidebar__title">Editais e Oportunidades</div>
            <NavLink
              to="/painel/oportunidades"
              className={({ isActive }) =>
                `panel-sidebar__link ${isActive ? 'active' : ''}`
              }
            >
              <McIcon name="opportunity" size={18} /> Minhas Oportunidades
            </NavLink>
          </div>

          <div className="panel-sidebar__group">
            <div className="panel-sidebar__title">Entidades Culturais</div>
            <NavLink
              to="/painel/agentes"
              className={({ isActive }) =>
                `panel-sidebar__link ${isActive ? 'active' : ''}`
              }
            >
              <McIcon name="agent-2" size={18} /> Meus Agentes
            </NavLink>
            <NavLink
              to="/painel/espacos"
              className={({ isActive }) =>
                `panel-sidebar__link ${isActive ? 'active' : ''}`
              }
            >
              <McIcon name="space" size={18} /> Meus Espaços
            </NavLink>
            <NavLink
              to="/painel/eventos"
              className={({ isActive }) =>
                `panel-sidebar__link ${isActive ? 'active' : ''}`
              }
            >
              <McIcon name="event" size={18} /> Meus Eventos
            </NavLink>
            <NavLink
              to="/painel/projetos"
              className={({ isActive }) =>
                `panel-sidebar__link ${isActive ? 'active' : ''}`
              }
            >
              <McIcon name="project" size={18} /> Meus Projetos
            </NavLink>
          </div>
        </nav>
      </aside>

      {/* main.panel__main */}
      <main className="panel__main">
        <div className="panel-home">
          <header className="panel-home__header">
            <div className="panel-home__header--title">
              <h1 className="title">
                {sectionEntityType
                  ? `Gerenciar ${ENTITY_META[sectionEntityType].pluralLabel}`
                  : 'Painel de Controle'}
              </h1>
            </div>

            <div className="panel-home__header--user">
              <div className="panel-home__header--user-profile">
                <span className="user-pill__avatar">
                  {user?.profile?.name ? user.profile.name.charAt(0) : 'A'}
                </span>
                <span className="name">Olá, {user?.profile?.name || 'Agente Cultural'}</span>
              </div>
              <div className="panel-home__header--user-button">
                <Link
                  to="/agente/101"
                  className="button button--primary button--sm"
                >
                  <McIcon name="agent-1" size={16} /> Acessar meu perfil
                </Link>
              </div>
            </div>
          </header>

          {/* Resumo de Entidades (panel--entities-summary) */}
          <section className="panel-summary-grid" aria-label="Resumo das entidades">
            <div
              className="panel-summary-card"
              style={{ borderLeftColor: 'var(--mc-opportunities-500)' }}
            >
              <span className="panel-summary-card__count opportunity__color">
                {counts.opportunity}
              </span>
              <span className="panel-summary-card__label">Oportunidades</span>
              <button
                type="button"
                className="button button--sm opportunity__background"
                style={{ marginTop: '0.5rem' }}
                onClick={() => setModalType('opportunity')}
              >
                <McIcon name="add" size={15} /> Criar
              </button>
            </div>

            <div
              className="panel-summary-card"
              style={{ borderLeftColor: 'var(--mc-agents-500)' }}
            >
              <span className="panel-summary-card__count agent__color">{counts.agent}</span>
              <span className="panel-summary-card__label">Agentes</span>
              <button
                type="button"
                className="button button--sm agent__background"
                style={{ marginTop: '0.5rem' }}
                onClick={() => setModalType('agent')}
              >
                <McIcon name="add" size={15} /> Criar
              </button>
            </div>

            <div
              className="panel-summary-card"
              style={{ borderLeftColor: 'var(--mc-spaces-500)' }}
            >
              <span className="panel-summary-card__count space__color">{counts.space}</span>
              <span className="panel-summary-card__label">Espaços</span>
              <button
                type="button"
                className="button button--sm space__background"
                style={{ marginTop: '0.5rem' }}
                onClick={() => setModalType('space')}
              >
                <McIcon name="add" size={15} /> Criar
              </button>
            </div>

            <div
              className="panel-summary-card"
              style={{ borderLeftColor: 'var(--mc-events-500)' }}
            >
              <span className="panel-summary-card__count event__color">{counts.event}</span>
              <span className="panel-summary-card__label">Eventos</span>
              <button
                type="button"
                className="button button--sm event__background"
                style={{ marginTop: '0.5rem' }}
                onClick={() => setModalType('event')}
              >
                <McIcon name="add" size={15} /> Criar
              </button>
            </div>

            <div
              className="panel-summary-card"
              style={{ borderLeftColor: 'var(--mc-projects-500)' }}
            >
              <span className="panel-summary-card__count project__color">{counts.project}</span>
              <span className="panel-summary-card__label">Projetos</span>
              <button
                type="button"
                className="button button--sm project__background"
                style={{ marginTop: '0.5rem' }}
                onClick={() => setModalType('project')}
              >
                <McIcon name="add" size={15} /> Criar
              </button>
            </div>
          </section>

          {/* Listagem Recente ou da Seção Selecionada */}
          <section className="entity-section-card">
            <h3>
              {sectionEntityType
                ? `Todos os registros de ${ENTITY_META[sectionEntityType].pluralLabel}`
                : 'Últimas Oportunidades e Cadastros Editados'}
            </h3>
            <div className="cards-grid">
              {items.map((entity) => (
                <EntityCard
                  key={`${entity['@entityType']}-${entity.id}`}
                  entity={entity}
                />
              ))}
            </div>
          </section>
        </div>
      </main>

      <CreateEntityModal
        entityType={modalType || 'agent'}
        isOpen={Boolean(modalType)}
        onClose={() => setModalType(null)}
        onCreated={() => loadPanel()}
      />
    </article>
  );
}

