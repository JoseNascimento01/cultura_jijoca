import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainHeader from './components/MainHeader';
import MainFooter from './components/MainFooter';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import EntitySinglePage from './pages/EntitySinglePage';
import PanelPage from './pages/PanelPage';
import FaqPage from './pages/FaqPage';
import LoginPage from './pages/LoginPage';
import { getAuthUser } from './services/api';

function RequireAuth({ children }) {
  const location = useLocation();
  const user = getAuthUser();
  if (!user?.isLoggedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <MainHeader />
      <section id="main-app">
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

          {/* Painel de Controle (protegido por login) */}
          <Route path="/painel" element={<RequireAuth><PanelPage section="index" /></RequireAuth>} />
          <Route path="/panel" element={<RequireAuth><PanelPage section="index" /></RequireAuth>} />
          <Route path="/painel/oportunidades" element={<RequireAuth><PanelPage section="oportunidades" /></RequireAuth>} />
          <Route path="/painel/agentes" element={<RequireAuth><PanelPage section="agentes" /></RequireAuth>} />
          <Route path="/painel/espacos" element={<RequireAuth><PanelPage section="espacos" /></RequireAuth>} />
          <Route path="/painel/eventos" element={<RequireAuth><PanelPage section="eventos" /></RequireAuth>} />
          <Route path="/painel/projetos" element={<RequireAuth><PanelPage section="projetos" /></RequireAuth>} />

          {/* FAQ */}
          <Route path="/duvidas-frequentes" element={<FaqPage />} />
          <Route path="/faq" element={<FaqPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </section>
      <MainFooter />
    </BrowserRouter>
  );
}

