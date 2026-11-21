import React from 'react';
import { Link } from 'react-router-dom';
import logoUrl from '../assets/logo-jijoca.svg';

export default function ThemeLogo({ to = '/' }) {
  return (
    <Link to={to} className="theme-logo" aria-label="Mapa da Cultura - Início">
      <img className="theme-logo__img" src={logoUrl} alt="Logo Cultural de Jijoca" />
      <div className="theme-logo__text">
        <span>Mapa da Cultura</span>
        <span className="theme-logo__subtitle">Jijoca de Jericoacoara - CE</span>
      </div>
    </Link>
  );
}
