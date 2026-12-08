import React, { useCallback, useEffect, useState } from 'react';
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

  const loadAll = useCallback((showSkeleton = true) => {
    if (showSkeleton) setLoading(true);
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

  useEffect(() => {
    loadAll(true);
    const handleSync = () => loadAll(false);
    window.addEventListener('mc-data-synced', handleSync);

    if (
      window.location.hash === '#home-map' ||
      new URLSearchParams(window.location.search).get('tab') === 'map'
    ) {
      requestAnimationFrame(() => {
        document.getElementById('home-map')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    return () => window.removeEventListener('mc-data-synced', handleSync);
  }, [loadAll]);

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

        <RegisterDuneCorner className="home-register__embroidery-corner" />
      </section>

      <div className="home-embroidery-divider" aria-hidden="true" />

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
              <InteractiveMap
                entities={[...spaces, ...agents, ...events, ...projects]}
                height={460}
              />
            </div>
          )}
        </div>
      </section>

      {/* 7. home-developers */}
      <section className="home-developers" aria-labelledby="home-developers-title">
        <div className="home-developers__content">
          <div className="home-dev-badge-wrap">
            <span className="dev-icon" aria-hidden="true">
              <McIcon name="code" size={28} />
            </span>
            <svg
              className="home-dev-badge-rays"
              width="34"
              height="34"
              viewBox="0 0 34 34"
              fill="none"
              aria-hidden="true"
            >
              <path d="M6 16 L12 4" stroke="#efb03c" strokeWidth="3" strokeLinecap="round" />
              <path d="M13 21 L25 11" stroke="#efb03c" strokeWidth="3" strokeLinecap="round" />
              <path d="M16 28 L29 24" stroke="#efb03c" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>

          <h2 id="home-developers-title" className="home-developers__content--title">
            Alô, desenvolvedores!
          </h2>
          <svg
            className="home-dev-underline"
            viewBox="0 0 210 14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 9 C26 2, 44 12, 68 6 C94 1, 118 11, 146 6 C170 2, 190 9, 206 5"
              stroke="#efb03c"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>

          <p className="home-developers__content--description">
            O Mapas Culturais é um software livre de gestão do fomento à cultura e mapeamento
            colaborativo. Ele foi criado de forma colaborativa pela hacklab/, órgãos públicos de
            cultura, organizações não governamentais, empresas e coletivos que acreditam na
            plataforma. Você pode contribuir para o seu desenvolvimento através do GitHub.
          </p>

          <div className="home-developers__content--link">
            <svg className="home-dev-cta-rays home-dev-cta-rays--left" width="26" height="32" viewBox="0 0 26 32" fill="none" aria-hidden="true">
              <path d="M22 8 L8 4" stroke="#b9c9ad" strokeWidth="3" strokeLinecap="round" />
              <path d="M21 16 L4 16" stroke="#b9c9ad" strokeWidth="3" strokeLinecap="round" />
              <path d="M22 24 L9 28" stroke="#b9c9ad" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <a
              className="link home-dev-cta"
              href="https://github.com/culturagovbr/mapadacultura"
              target="_blank"
              rel="noreferrer"
            >
              <McIcon name="github" size={20} />
              <span>Acessar repositório no GitHub</span>
              <span aria-hidden="true">→</span>
            </a>
            <svg className="home-dev-cta-rays home-dev-cta-rays--right" width="26" height="32" viewBox="0 0 26 32" fill="none" aria-hidden="true">
              <path d="M4 8 L18 4" stroke="#b9c9ad" strokeWidth="3" strokeLinecap="round" />
              <path d="M5 16 L22 16" stroke="#b9c9ad" strokeWidth="3" strokeLinecap="round" />
              <path d="M4 24 L17 28" stroke="#b9c9ad" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>

          <div className="home-dev-strip">
            <div className="home-dev-strip__intro">
              <svg
                className="home-dev-laptop"
                viewBox="0 0 116 96"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="44" cy="46" r="34" fill="#d7e2ca" opacity="0.7" />
                <circle cx="80" cy="56" r="22" fill="#f3e2c4" opacity="0.8" />
                <path d="M50 18 L46 10 M58 17 L59 8 M66 19 L72 12" stroke="#537a4e" strokeWidth="2.4" strokeLinecap="round" />
                <rect x="22" y="24" width="60" height="40" rx="5" transform="rotate(-6 22 24)" fill="#1d4b2c" />
                <rect x="27" y="29" width="50" height="30" rx="2.5" transform="rotate(-6 27 29)" fill="#fffaf0" />
                <path
                  d="M52 34 C46.5 34 42.5 38 42.5 43 C42.5 49.5 52 56 52 56 C52 56 61.5 49.5 61.5 43 C61.5 38 57.5 34 52 34 Z"
                  fill="#eb9a36"
                />
                <circle cx="52" cy="43" r="3.8" fill="#fffaf0" />
                <path d="M24 66 L86 59 L102 70 L42 79 Z" fill="#4f7c54" />
                <path d="M36 69 L80 64 L84 67 L40 72 Z" fill="#1d4b2c" opacity="0.65" />
              </svg>
              <div className="home-dev-strip__intro-text">
                <h3>Contribua com o projeto</h3>
                <p>Existem várias formas de fazer parte do Mapas Culturais.</p>
              </div>
            </div>

            <div className="home-dev-strip__divider" aria-hidden="true" />

            <div className="home-dev-strip__items">
              <a
                className="home-dev-strip__item"
                href="https://github.com/culturagovbr/mapadacultura"
                target="_blank"
                rel="noreferrer"
              >
                <span className="home-dev-strip__icon home-dev-strip__icon--green" aria-hidden="true">
                  <McIcon name="code" size={20} />
                </span>
                <span className="home-dev-strip__item-text">
                  <strong>Explorar o código-fonte</strong>
                  <small>Conheça e estude o projeto.</small>
                </span>
              </a>

              <a
                className="home-dev-strip__item"
                href="https://github.com/culturagovbr/mapadacultura/pulls"
                target="_blank"
                rel="noreferrer"
              >
                <span className="home-dev-strip__icon home-dev-strip__icon--warm" aria-hidden="true">
                  <McIcon name="agent-2" size={20} />
                </span>
                <span className="home-dev-strip__item-text">
                  <strong>Contribuir com o projeto</strong>
                  <small>Envie melhorias e novas ideias.</small>
                </span>
              </a>

              <a
                className="home-dev-strip__item"
                href="https://github.com/culturagovbr/mapadacultura/issues"
                target="_blank"
                rel="noreferrer"
              >
                <span className="home-dev-strip__icon home-dev-strip__icon--green" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20 8h-2.81a5.985 5.985 0 0 0-1.82-1.96L17 4.41 15.59 3l-2.17 2.17a6.002 6.002 0 0 0-2.83 0L8.41 3 7 4.41l1.62 1.63C7.88 6.55 7.26 7.22 6.81 8H4v2h2.09c-.05.33-.09.66-.09 1v1H4v2h2v1c0 .34.04.67.09 1H4v2h2.81A5.998 5.998 0 0 0 12 21a5.998 5.998 0 0 0 5.19-3H20v-2h-2.09c.05-.33.09-.66.09-1v-1h2v-2h-2v-1c0-.34-.04-.67-.09-1H20V8zm-6 8h-4v-2h4v2zm0-4h-4v-2h4v2z" />
                  </svg>
                </span>
                <span className="home-dev-strip__item-text">
                  <strong>Reportar problemas</strong>
                  <small>Ajude a tornar o Mapas ainda melhor.</small>
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

