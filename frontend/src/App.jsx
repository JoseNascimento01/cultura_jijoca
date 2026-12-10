import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainHeader from './components/MainHeader';
import MainFooter from './components/MainFooter';
import PublicExploreFab from './components/PublicExploreFab';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import EntitySinglePage from './pages/EntitySinglePage';
import PanelPage from './pages/PanelPage';
import VisitorPanelPage from './pages/VisitorPanelPage';
import AdminPanelPage from './pages/AdminPanelPage';
import FaqPage from './pages/FaqPage';
import LoginPage from './pages/LoginPage';
import AccessibilityBar from './components/AccessibilityBar';
import { getAuthUser, isVisitorRole } from './services/api';

function RequireAuth({ children }) {
  const location = useLocation();
  const user = getAuthUser();
  if (!user?.isLoggedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function RequireAgentPanelAccess({ children }) {
  const location = useLocation();
  const user = getAuthUser();
  if (!user?.isLoggedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  const allowVisitorConfig = location.pathname.includes('configuracoes-privacidade');
  if (isVisitorRole(user) && !allowVisitorConfig) {
    return <Navigate to="/painel/visitante" replace />;
  }
  return children;
}

function AppChromeHeader() {
  const location = useLocation();
  if (
    location.pathname.startsWith('/painel/admin') ||
    location.pathname.startsWith('/panel/admin')
  ) {
    return null;
  }
  return <MainHeader />;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AccessibilityBar />
      <AppChromeHeader />
      <section id="main-app">
        <main id="main-content" className="a11y-main">
        <Routes>
          {/* Home (site/index) */}
          <Route path="/" element={<HomePage />} />

          {/* Páginas de Busca + aliases do PHP */}
          <Route path="/oportunidades" element={<SearchPage entityType="opportunity" />} />
          <Route path="/search/opportunities" element={<SearchPage entityType="opportunity" />} />

          <Route path="/agentes" element={<SearchPage entityType="agent" />} />
          <Route path="/search/agents" element={<SearchPage entityType="agent" />} />

          <Route path="/eventos" element={<SearchPage entityType="event" />} />
          <Route path="/search/events" element={<SearchPage entityType="event" />} />

          <Route path="/espacos" element={<SearchPage entityType="space" />} />
          <Route path="/search/spaces" element={<SearchPage entityType="space" />} />

          <Route path="/projetos" element={<SearchPage entityType="project" />} />
          <Route path="/search/projects" element={<SearchPage entityType="project" />} />

          {/* Páginas Single e Edit de Entidades + aliases do PHP */}
          <Route path="/oportunidade/:id" element={<EntitySinglePage entityType="opportunity" />} />
          <Route path="/opportunity/single/:id" element={<EntitySinglePage entityType="opportunity" />} />

          <Route path="/agente/:id" element={<EntitySinglePage entityType="agent" />} />
          <Route path="/agent/single/:id" element={<EntitySinglePage entityType="agent" />} />

          <Route path="/evento/:id" element={<EntitySinglePage entityType="event" />} />
          <Route path="/event/single/:id" element={<EntitySinglePage entityType="event" />} />

          <Route path="/espaco/:id" element={<EntitySinglePage entityType="space" />} />
          <Route path="/space/single/:id" element={<EntitySinglePage entityType="space" />} />

          <Route path="/projeto/:id" element={<EntitySinglePage entityType="project" />} />
          <Route path="/project/single/:id" element={<EntitySinglePage entityType="project" />} />

          {/* Login */}
          <Route path="/login" element={<LoginPage />} />

          {/* Painel Administrativo da Secretaria de Cultura */}
          <Route path="/painel/admin" element={<RequireAuth><AdminPanelPage /></RequireAuth>} />
          <Route path="/painel/admin/:module" element={<RequireAuth><AdminPanelPage /></RequireAuth>} />
          <Route path="/panel/admin" element={<RequireAuth><AdminPanelPage /></RequireAuth>} />
          <Route path="/panel/admin/:module" element={<RequireAuth><AdminPanelPage /></RequireAuth>} />

          {/* Painel do Visitante */}
          <Route path="/painel/visitante" element={<RequireAuth><VisitorPanelPage /></RequireAuth>} />

          {/* Painel de Controle do Agente (bloqueado para Visitantes) */}
          <Route path="/painel" element={<RequireAgentPanelAccess><PanelPage section="index" /></RequireAgentPanelAccess>} />
          <Route path="/panel" element={<RequireAgentPanelAccess><PanelPage section="index" /></RequireAgentPanelAccess>} />
          <Route path="/painel/:section" element={<RequireAgentPanelAccess><PanelPage /></RequireAgentPanelAccess>} />
          <Route path="/panel/:section" element={<RequireAgentPanelAccess><PanelPage /></RequireAgentPanelAccess>} />

          {/* FAQ */}
          <Route path="/duvidas-frequentes" element={<FaqPage />} />
          <Route path="/faq" element={<FaqPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </main>
      </section>
      <MainFooter />
      <PublicExploreFab />
    </BrowserRouter>
  );
}

