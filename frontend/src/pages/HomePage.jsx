import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import McIcon from '../components/McIcon';
import EntityCard from '../components/EntityCard';
import InteractiveMap from '../components/InteractiveMap';
import { SunMotif, DuneWave, DuneHeroTransition, RegisterDuneCorner } from '../components/DuneDecor';
import { Skeleton, SkeletonMapPlaceholder } from '../components/Skeleton';
import { INITIAL_CONFIG, findEntities } from '../services/api';

export default function HomePage() {
  const { enabledEntities } = INITIAL_CONFIG;

  const [opportunities, setOpportunities] = useState([]);
  const [agents, setAgents] = useState([]);
  const [events, setEvents] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      findEntities('opportunity'),
      findEntities('agent'),
      findEntities('event'),
      findEntities('space'),
      findEntities('project'),
    ])
      .then(([opps, ags, evs, sps, prjs]) => {
        setOpportunities(opps);
        setAgents(ags);
        setEvents(evs);
        setSpaces(sps);
        setProjects(prjs);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="home-page">
      {/* 1. home-header */}
      <section className="home-header">
        <div className="home-header__media" aria-hidden="true">
          <img
            src="/praia.png"
            alt=""
            className="home-header__photo"
            fetchpriority="high"
          />
          <svg
            className="home-header__media-wave"
            viewBox="0 0 1440 90"
            preserveAspectRatio="none"
          >
            <path
              d="M0,26 C260,84 520,68 760,36 C1010,4 1230,66 1440,22 L1440,90 L0,90 Z"
              fill="#e6d2a8"
              opacity=".72"
            />
            <path
              d="M0,48 C270,94 530,82 770,54 C1020,24 1235,78 1440,42 L1440,90 L0,90 Z"
              fill="#fbf3e4"
            />
          </svg>
        </div>
        <SunMotif className="home-header__sun" />

        <div className="home-header__content">
          <div className="home-header__main">
            <h1 className="home-header__title">
              <span className="home-header__title-lead">Boas-vindas ao Mapa da Cultura de</span>
              <span className="home-header__title-main">Jijoca de Jericoacoara</span>
            </h1>
            <span className="home-header__divider" aria-hidden="true"><i /></span>
            <p className="home-header__description home-header__description--short">
              Plataforma municipal de mapeamento cultural de Jijoca de Jericoacoara - CE. Encontre e
              cadastre agentes, editais, espaços, eventos e projetos de todas as comunidades do
              município.
            </p>
            <p className="home-header__description home-header__description--full">
              Plataforma municipal de gestão e mapeamento cultural de Jijoca de Jericoacoara - CE,
              integrada ao Sistema Nacional de Informações e Indicadores Culturais (MinC). Aqui
              você encontra e cadastra agentes culturais, editais e oportunidades, espaços,
              eventos e projetos da Sede de Jijoca, Vila de Jericoacoara, Lagoa do Paraíso e de
              todas as comunidades do município.
            </p>
            <a href="#home-map" className="button button--primary button--lg button--rounded home-header__cta">
              <McIcon name="compass" size={20} />
              Explorar o mapa
              <McIcon name="chevron" size={20} />
            </a>
          </div>
        </div>
      </section>

      {/* 2. home-opportunities */}
      {enabledEntities.opportunities && opportunities.length > 0 && (
        <section className="home-opportunities">
          <div className="home-opportunities__header">
            <div className="home-opportunities__heading">
              <h2 className="section-title section-title--bar">Oportunidades do momento</h2>
              <p className="section-description">
                Cadastre-se, participe de editais e oportunidades e concorra aos benefícios sem
                sair de casa
              </p>
            </div>
            <Link to="/oportunidades" className="button button--outline-dark button--rounded">
              Ver todas as oportunidades <McIcon name="chevron" size={18} />
            </Link>
          </div>
          <div className="home-opportunities__content">
            <div className="cards-grid cards-grid--featured">
              {opportunities.slice(0, 2).map((opp) => (
                <EntityCard key={opp.id} entity={opp} variant="featured" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. home-entities */}
      <section className="home-entities">
        <DuneHeroTransition />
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

          <div className="home-entities__content--cards" aria-busy={loading}>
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
                  {loading ? (
                    <Skeleton variant="title" dark width="96px" height="28px" />
                  ) : (
                    <span style={{ fontSize: '2rem', fontWeight: 800 }} className="opportunity__color mc-fade-in">
                      {opportunities.length} ativas
                    </span>
                  )}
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
                  {loading ? (
                    <Skeleton variant="title" dark width="110px" height="28px" />
                  ) : (
                    <span style={{ fontSize: '2rem', fontWeight: 800 }} className="event__color mc-fade-in">
                      {events.length} na agenda
                    </span>
                  )}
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
                  {loading ? (
                    <Skeleton variant="title" dark width="115px" height="28px" />
                  ) : (
                    <span style={{ fontSize: '2rem', fontWeight: 800 }} className="space__color mc-fade-in">
                      {spaces.length} mapeados
                    </span>
                  )}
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
                  {loading ? (
                    <Skeleton variant="title" dark width="105px" height="28px" />
                  ) : (
                    <span style={{ fontSize: '2rem', fontWeight: 800 }} className="agent__color mc-fade-in">
                      {agents.length} inscritos
                    </span>
                  )}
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

      {/* 5. home-register */}
      <section className="home-register">
        <DuneWave className="home-register__wave-top" />
        <div className="home-register__media" aria-hidden="true">
          <img
            src="/artesanato-bolsa.jpg"
            alt="Artesanato em crochê tradicional de Jijoca de Jericoacoara"
            className="home-register__photo-main"
            loading="lazy"
          />
          <div className="home-register__photo-detail-wrap">
            <img
              src="/artesanato-flores.jpg"
              alt="Detalhe de flores de crochê artesanal"
              className="home-register__photo-detail"
              loading="lazy"
            />
          </div>
        </div>

        <SunMotif className="home-register__sun" />

        <div className="home-register__container">
          <div className="home-register__content">
            <h2 className="home-register__content--title">
              Faça seu cadastro e<br />
              colabore com o<br />
              Mapas Culturais
            </h2>
            <span className="home-register__divider" aria-hidden="true" />
            <p className="home-register__content--description">
              Cadastre-se na plataforma e compartilhe informações, participe das ações e fortaleça
              a cultura de Jijoca de Jericoacoara.
            </p>
            <Link
              to="/painel"
              className="button button--primary button--lg button--rounded home-register__cta"
            >
              <McIcon name="user-plus" size={20} />
              Acessar Cadastro
              <McIcon name="chevron" size={20} />
            </Link>
          </div>
        </div>

        <RegisterDuneCorner className="home-register__dunes" />
      </section>

      {/* 6. home-map */}
      <section className="home-map" id="home-map">
        <div className="home-map__header">
          <h2 className="section-title section-title--bar">Visualize também no mapa</h2>
          <p className="section-description">
            Os agentes, espaços e eventos cadastrados contam com a geolocalização de seus
            endereços, encontre-os aqui:
          </p>
        </div>
        <div className="home-map__content" aria-busy={loading}>
          {loading ? (
            <SkeletonMapPlaceholder height="460px" />
          ) : (
            <div className="mc-fade-in">
              <InteractiveMap entities={[...spaces, ...agents, ...events]} height={460} />
            </div>
          )}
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

