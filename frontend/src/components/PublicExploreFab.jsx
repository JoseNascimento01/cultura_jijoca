import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import McIcon from './McIcon';
import { INITIAL_CONFIG } from '../services/api';

const PUBLIC_ITEMS = [
  { key: 'opportunities', to: '/oportunidades', label: 'Oportunidades', icon: 'opportunity' },
  { key: 'agents', to: '/agentes', label: 'Agentes', icon: 'agent-2' },
  { key: 'events', to: '/eventos', label: 'Eventos', icon: 'event' },
  { key: 'spaces', to: '/espacos', label: 'Espaços', icon: 'space' },
  { key: 'projects', to: '/projetos', label: 'Projetos', icon: 'project' },
];

export default function PublicExploreFab() {
  const location = useLocation();
  const { enabledEntities } = INITIAL_CONFIG;
  const [open, setOpen] = useState(false);
  const [showSpeech, setShowSpeech] = useState(true);

  const isPanelRoute =
    location.pathname.startsWith('/painel') || location.pathname.startsWith('/panel');

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!showSpeech) return undefined;
    const timer = setTimeout(() => setShowSpeech(false), 8000);
    return () => clearTimeout(timer);
  }, [showSpeech]);

  if (isPanelRoute) return null;

  const items = PUBLIC_ITEMS.filter((item) => enabledEntities[item.key]);

  return (
    <nav className={`agent-fab mc-public-fab ${open ? 'is-open' : ''}`} aria-label="Atalhos de navegação">
      {open && (
        <div className="agent-fab__bubbles" role="menu">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={({ isActive }) => `agent-fab__bubble ${isActive ? 'is-active' : ''}`}
            >
              <span className="agent-fab__bubble-label">{item.label}</span>
              <span className="agent-fab__bubble-icon" aria-hidden="true">
                <McIcon name={item.icon} size={18} />
              </span>
            </NavLink>
          ))}
        </div>
      )}

      <div className="mc-fab-trigger-wrap">
        {showSpeech && !open && (
          <div className="mc-fab-speech" role="status">
            <span>Veja mais! Acesse Oportunidades, Agentes, Eventos e mais</span>
            <button
              type="button"
              className="mc-fab-speech__close"
              aria-label="Fechar aviso"
              onClick={() => setShowSpeech(false)}
            >
              ×
            </button>
          </div>
        )}

        <button
          type="button"
          className="agent-fab__trigger"
          onClick={() => {
            setShowSpeech(false);
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          aria-label={open ? 'Fechar atalhos' : 'Abrir atalhos das páginas'}
          title="Explorar páginas"
        >
          <McIcon name={open ? 'close' : 'compass'} size={22} />
        </button>
      </div>
    </nav>
  );
}
