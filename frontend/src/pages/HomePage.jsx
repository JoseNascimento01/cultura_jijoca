import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import McIcon from '../components/McIcon';
import EntityCard from '../components/EntityCard';
import InteractiveMap from '../components/InteractiveMap';
import { INITIAL_CONFIG, findEntities } from '../services/api';

export default function HomePage() {
  const navigate = useNavigate();
  const { enabledEntities } = INITIAL_CONFIG;

  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchTarget, setSearchTarget] = useState('oportunidades');

  const [opportunities, setOpportunities] = useState([]);
  const [agents, setAgents] = useState([]);
  const [events, setEvents] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [projects, setProjects] = useState([]);
  const [featureTab, setFeatureTab] = useState('all');

  useEffect(() => {
    Promise.all([
      findEntities('opportunity'),
      findEntities('agent'),
      findEntities('event'),
      findEntities('space'),
      findEntities('project'),
    ]).then(([opps, ags, evs, sps, prjs]) => {
      setOpportunities(opps);
      setAgents(ags);
      setEvents(evs);
      setSpaces(sps);
      setProjects(prjs);
    });
  }, []);

  const allFeatured = [...opportunities, ...agents, ...spaces, ...events, ...projects];

  const featuredByTab = {
    all: allFeatured,
    agents,
    spaces,
    events,
    projects,
  }[featureTab] || allFeatured;

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const qs = searchKeyword.trim() ? `?keyword=${encodeURIComponent(searchKeyword.trim())}` : '';
    navigate(`/${searchTarget}${qs}`);
  };

  return (
    <div className="home-page">
      {/* 1. home-header */}
      <section className="home-header">
        <div className="home-header__content">
          <div className="home-header__main">
            <h1 className="home-header__title">
              Boas-vindas ao Mapa da Cultura de Jijoca de Jericoacoara
            </h1>
            <p className="home-header__description">
              Plataforma municipal de gestão e mapeamento cultural de Jijoca de Jericoacoara - CE,
              integrada ao Sistema Nacional de Informações e Indicadores Culturais (MinC). Aqui
              você encontra e cadastra agentes culturais, editais e oportunidades, espaços,
              eventos e projetos da Sede de Jijoca, Vila de Jericoacoara, Lagoa do Paraíso e de
              todas as comunidades do município.
            </p>
          </div>

          {/* home-search */}
          <form className="home-search-bar" onSubmit={handleHeroSearch}>
            <McIcon name="search" size={22} />
            <input
              type="search"
              className="home-search-bar__input"
              placeholder="Busque por editais, agentes, eventos, espaços ou projetos..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
            />
            <select
              className="home-search-bar__select"
              value={searchTarget}
              onChange={(e) => setSearchTarget(e.target.value)}
              aria-label="Selecionar entidade para busca"
            >
              <option value="oportunidades">Oportunidades</option>
              <option value="agentes">Agentes</option>
              <option value="eventos">Eventos</option>
              <option value="espacos">Espaços</option>
              <option value="projetos">Projetos</option>
            </select>
            <button type="submit" className="button button--primary">
              Pesquisar
            </button>
          </form>
        </div>
      </section>

      {/* 2. home-opportunities */}
      {enabledEntities.opportunities && opportunities.length > 0 && (
        <section className="home-opportunities">
          <div className="home-opportunities__header">
            <h2 className="section-title">Oportunidades do momento</h2>
            <p className="section-description">
              Cadastre-se, participe de editais e oportunidades e concorra aos benefícios sem sair
              de casa
            </p>
          </div>
          <div className="home-opportunities__content">
            <div className="cards-grid">
              {opportunities.map((opp) => (
                <EntityCard key={opp.id} entity={opp} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. home-entities */}
      <section className="home-entities">
        <div className="home-entities__content">
          <div className="home-entities__content--header">
            <h2 className="section-title">
              Aqui você encontra as informações da cultura de sua região!
            </h2>
            <p className="section-description">
              Faça parte você também: cadastre seus agentes, projetos, espaços, eventos e
              oportunidades.
            </p>
          </div>

          <div className="home-entities__content--cards">
            {enabledEntities.opportunities && (
              <div className="card">
                <div className="card__left">
                  <div className="card__left--content">
                    <div className="card__left--content-icon opportunity__background">
                      <McIcon name="opportunity" />
                    </div>
                    <div className="card__left--content-title">
                      <span className="title">Oportunidades</span>
                    </div>
                  </div>
                  <span style={{ fontSize: '2rem', fontWeight: 800 }} className="opportunity__color">
                    {opportunities.length} ativas
                  </span>
                </div>
                <div className="card__right">
                  <p>
                    Faça a sua inscrição ou acesse o resultado de diversas convocatórias como
                    editais, oficinas, prêmios e concursos.
                  </p>
                  <div>
                    <Link to="/oportunidades" className="button button--sm opportunity__background">
                      Ver todos <McIcon name="access" size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {enabledEntities.events && (
              <div className="card">
                <div className="card__left">
                  <div className="card__left--content">
                    <div className="card__left--content-icon event__background">
                      <McIcon name="event" />
                    </div>
                    <div className="card__left--content-title">
                      <span className="title">Eventos</span>
                    </div>
                  </div>
                  <span style={{ fontSize: '2rem', fontWeight: 800 }} className="event__color">
                    {events.length} na agenda
                  </span>
                </div>
                <div className="card__right">
                  <p>
                    Pesquise eventos culturais nos campos de busca combinada ou divulgue seus
                    eventos gratuitamente na plataforma.
                  </p>
                  <div>
                    <Link to="/eventos" className="button button--sm event__background">
                      Ver todos <McIcon name="access" size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {enabledEntities.spaces && (
              <div className="card">
                <div className="card__left">
                  <div className="card__left--content">
                    <div className="card__left--content-icon space__background">
                      <McIcon name="space" />
                    </div>
                    <div className="card__left--content-title">
                      <span className="title">Espaços</span>
                    </div>
                  </div>
                  <span style={{ fontSize: '2rem', fontWeight: 800 }} className="space__color">
                    {spaces.length} mapeados
                  </span>
                </div>
                <div className="card__right">
                  <p>
                    Procure por espaços culturais incluídos na plataforma e cadastre os espaços
                    onde desenvolve suas atividades artísticas e culturais.
                  </p>
                  <div>
                    <Link to="/espacos" className="button button--sm space__background">
                      Ver todos <McIcon name="access" size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {enabledEntities.agents && (
              <div className="card">
                <div className="card__left">
                  <div className="card__left--content">
                    <div className="card__left--content-icon agent__background">
                      <McIcon name="agent-2" />
                    </div>
                    <div className="card__left--content-title">
                      <span className="title">Agentes</span>
                    </div>
                  </div>
                  <span style={{ fontSize: '2rem', fontWeight: 800 }} className="agent__color">
                    {agents.length} inscritos
                  </span>
                </div>
                <div className="card__right">
                  <p>
                    Rede colaborativa de artistas, gestores, produtores, coletivos e instituições
                    culturais de todo o país.
                  </p>
                  <div>
                    <Link to="/agentes" className="button button--sm agent__background">
                      Ver todos <McIcon name="access" size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. home-feature */}
      <section className="home-feature">
        <div className="home-feature__header">
          <h2 className="section-title">Em destaque</h2>
          <p className="section-description">
            Confira os últimos destaques de cada uma das entidades culturais
          </p>
        </div>

        <div className="home-feature__content">
          <div className="mc-tabs__header" role="tablist">
            {[
              { slug: 'all', label: 'Todos' },
              { slug: 'agents', label: 'Agentes' },
              { slug: 'spaces', label: 'Espaços' },
              { slug: 'events', label: 'Eventos' },
              { slug: 'projects', label: 'Projetos' },
            ].map((tab) => (
              <button
                key={tab.slug}
                type="button"
                role="tab"
                aria-selected={featureTab === tab.slug}
                className={`mc-tab-btn ${featureTab === tab.slug ? 'active' : ''}`}
                onClick={() => setFeatureTab(tab.slug)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="cards-grid">
            {featuredByTab.slice(0, 6).map((item) => (
              <EntityCard key={`${item['@entityType']}-${item.id}`} entity={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. home-register */}
      <section className="home-register">
        <div className="home-register__content">
          <h2 className="home-register__content--title">
            Faça seu cadastro e colabore com o Mapas Culturais
          </h2>
          <p className="home-register__content--description">
            Colabore com a plataforma livre, colaborativa e interativa de mapeamento do cenário
            cultural e instrumento de governança digital no aprimoramento da gestão pública, dos
            mecanismos de participação e da democratização do acesso às políticas culturais.
          </p>
          <Link to="/painel" className="button button--bg button--lg">
            Acessar Painel / Cadastro <McIcon name="access" size={18} />
          </Link>
        </div>
      </section>

      {/* 6. home-map */}
      <section className="home-map">
        <div className="home-map__header">
          <h2 className="section-title">Visualize também no mapa</h2>
          <p className="section-description">
            Os agentes, espaços e eventos cadastrados contam com a geolocalização de seus
            endereços, encontre-os aqui:
          </p>
        </div>
        <div className="home-map__content">
          <InteractiveMap entities={[...spaces, ...agents, ...events]} height={460} />
        </div>
      </section>

      {/* 7. home-developers */}
      <section className="home-developers">
        <div className="home-developers__content">
          <span className="dev-icon">
            <McIcon name="code" size={28} />
          </span>
          <h2 className="home-developers__content--title">Alô desenvolvedores</h2>
          <p className="home-developers__content--description">
            O Mapas Culturais é um software livre de gestão do fomento à cultura e mapeamento
            colaborativo. Ele foi criado de forma colaborativa pela hacklab/, órgãos públicos de
            cultura, organizações não governamentais, empresas e coletivos que acreditam na
            plataforma. Você pode contribuir para o seu desenvolvimento através do GitHub.
          </p>
          <div className="home-developers__content--link">
            <a
              className="link"
              href="https://github.com/culturagovbr/mapadacultura"
              target="_blank"
              rel="noreferrer"
            >
              Conheça o repositório <McIcon name="github" size={20} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

