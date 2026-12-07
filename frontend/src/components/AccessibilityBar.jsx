import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const FONT_KEY = 'mc-a11y-font-scale';
const CONTRAST_KEY = 'mc-a11y-contrast';
const MIN_SCALE = 90;
const MAX_SCALE = 125;
const STEP = 5;
const VLIBRAS_SRC = 'https://vlibras.gov.br/app/vlibras-plugin.js';
const VLIBRAS_APP = 'https://vlibras.gov.br/app';

function readScale() {
  try {
    const v = parseInt(window.localStorage.getItem(FONT_KEY) || '100', 10);
    if (Number.isNaN(v)) return 100;
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, v));
  } catch {
    return 100;
  }
}

function readContrast() {
  try {
    return window.localStorage.getItem(CONTRAST_KEY) === 'high';
  } catch {
    return false;
  }
}

function applyScale(scale) {
  document.documentElement.style.fontSize = `${scale}%`;
}

function applyContrast(high) {
  if (high) document.documentElement.setAttribute('data-contrast', 'high');
  else document.documentElement.removeAttribute('data-contrast');
}

// Aplica as preferências o quanto antes (evita "flash" ao carregar)
if (typeof window !== 'undefined') {
  applyScale(readScale());
  applyContrast(readContrast());
}

function initVLibras() {
  if (typeof window === 'undefined') return;
  if (document.querySelector('[vw]')) return; // já existe uma instância
  if (window.__mcVLibrasLoading) return;
  window.__mcVLibrasLoading = true;

  const wrapper = document.createElement('div');
  wrapper.setAttribute('vw', '');
  wrapper.className = 'enabled mc-vlibras';
  wrapper.innerHTML =
    '<div vw-access-button class="active"></div>' +
    '<div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
  document.body.appendChild(wrapper);

  const script = document.createElement('script');
  script.src = VLIBRAS_SRC;
  script.async = true;
  script.onload = () => {
    try {
      if (window.VLibras && !window.__mcVLibrasWidget) {
        window.__mcVLibrasWidget = new window.VLibras.Widget(VLIBRAS_APP);
      }
    } catch {
      /* falha silenciosa: o widget é opcional */
    }
  };
  script.onerror = () => {
    window.__mcVLibrasLoading = false;
  };
  document.body.appendChild(script);
}

export default function AccessibilityBar() {
  const location = useLocation();
  const [scale, setScale] = useState(readScale);
  const [highContrast, setHighContrast] = useState(readContrast);

  useEffect(() => {
    applyScale(scale);
    try {
      window.localStorage.setItem(FONT_KEY, String(scale));
    } catch {
      /* ignore */
    }
  }, [scale]);

  useEffect(() => {
    applyContrast(highContrast);
    try {
      window.localStorage.setItem(CONTRAST_KEY, highContrast ? 'high' : 'normal');
    } catch {
      /* ignore */
    }
  }, [highContrast]);

  useEffect(() => {
    initVLibras();
  }, []);

  const handleSkip = useCallback((event) => {
    event.preventDefault();
    const target = document.getElementById('main-content');
    if (!target) return;
    const focusTarget =
      target.querySelector('h1') ||
      target.querySelector('a[href], button:not([disabled]), input, select, textarea') ||
      target;
    if (!focusTarget.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(focusTarget.tagName)) {
      focusTarget.setAttribute('tabindex', '-1');
    }
    focusTarget.focus({ preventScroll: true });
    focusTarget.scrollIntoView({ block: 'start' });
  }, []);

  const isAdminRoute = /^\/(painel|panel)\/admin/.test(location.pathname);

  return (
    <>
      <a href="#main-content" className="a11y-skip-link" onClick={handleSkip}>
        Pular para o conteúdo principal
      </a>
      <div
        className={`a11y-bar ${isAdminRoute ? 'a11y-bar--admin' : ''}`}
        role="region"
        aria-label="Ferramentas de acessibilidade"
      >
        <div className="a11y-bar__group" role="group" aria-label="Tamanho da fonte">
          <button
            type="button"
            className="a11y-bar__btn"
            onClick={() => setScale((s) => Math.max(MIN_SCALE, s - STEP))}
            disabled={scale <= MIN_SCALE}
            aria-label="Diminuir tamanho da fonte"
          >
            A-
          </button>
          <button
            type="button"
            className="a11y-bar__btn"
            onClick={() => setScale(100)}
            aria-label="Tamanho da fonte padrão"
            aria-pressed={scale === 100}
          >
            A
          </button>
          <button
            type="button"
            className="a11y-bar__btn"
            onClick={() => setScale((s) => Math.min(MAX_SCALE, s + STEP))}
            disabled={scale >= MAX_SCALE}
            aria-label="Aumentar tamanho da fonte"
          >
            A+
          </button>
        </div>
        <button
          type="button"
          className="a11y-bar__btn a11y-bar__btn--contrast"
          onClick={() => setHighContrast((v) => !v)}
          aria-pressed={highContrast}
          aria-label="Alternar modo de alto contraste"
        >
          Alto contraste
        </button>
        <span className="a11y-bar__status" role="status" aria-live="polite">
          {`Fonte ${scale}%${highContrast ? ', alto contraste ativado' : ''}`}
        </span>
      </div>
    </>
  );
}
