import React from 'react';
import { Link } from 'react-router-dom';

export default function ThemeLogo({ to = '/' }) {
  return (
    <Link to={to} className="theme-logo" aria-label="Mapa da Cultura - Início">
      <div className="theme-logo__mark" aria-hidden="true">
        <span className="theme-logo__dot" style={{ backgroundColor: '#d14526' }} />
        <span className="theme-logo__dot" style={{ backgroundColor: '#ef7b45', height: '22px' }} />
        <span className="theme-logo__dot" style={{ backgroundColor: '#9c4ec7', height: '32px' }} />
        <span className="theme-logo__dot" style={{ backgroundColor: '#538d0a', height: '24px' }} />
        <span className="theme-logo__dot" style={{ backgroundColor: '#117c83' }} />
      </div>
      <div className="theme-logo__text">
        <span>Mapa da Cultura</span>
        <span className="theme-logo__subtitle">Jijoca de Jericoacoara • CE</span>
      </div>
    </Link>
  );
}

