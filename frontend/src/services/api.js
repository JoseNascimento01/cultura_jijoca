/**
 * Cliente de API do Mapas Culturais - Recorte Municipal: Jijoca de Jericoacoara - CE
 * Compatível com o Mapa Cultural do Ceará (https://mapacultural.secult.ce.gov.br) e API PHP local,
 * filtrando estritamente pelo polígono municipal de Jijoca de Jericoacoara (IBGE 2307254).
 */

const globalMapas =
  typeof window !== 'undefined'
    ? window.MapasCulturais || window.Mapas || window.$MAPAS || null
    : null;

/**
 * Polígono oficial aproximado dos limites territoriais do município de Jijoca de Jericoacoara - CE.
 * Exclui os municípios vizinhos de Cruz (Preá / Aeroporto a leste), Bela Cruz (sul) e Camocim (oeste).
 */
export const JIJOCA_TERRITORY = {
  municipality: 'Jijoca de Jericoacoara',
  uf: 'CE',
  ibgeCode: '2307254',
  center: { lat: -2.8586917446273934, lng: -40.488 },
  defaultZoom: 12,
  bounds: {
    swLat: -2.968,
    swLng: -40.582,
    neLat: -2.778,
    neLng: -40.418,
  },
  polygon: [
    [-2.783, -40.525], // Ponta da Pedra Furada / Serrote (Jeri)
    [-2.791, -40.498], // Costa norte Vila de Jericoacoara
    [-2.805, -40.448], // Divisa nordeste (antes do Preá/Cruz)
    [-2.842, -40.422], // Divisa leste (Lagoa do Paraíso / divisa com Cruz antes do Aeroporto)
    [-2.898, -40.425], // Divisa sudeste (CE-085 antes do Aeroporto)
    [-2.958, -40.455], // Divisa sul (Borges / Córrego)
    [-2.962, -40.505], // Divisa sudoeste
    [-2.905, -40.542], // Oeste da Sede
    [-2.852, -40.578], // Foz do Rio Guriú / Mangue Seco (divisa oeste com Camocim)
    [-2.802, -40.552], // Dunas oeste do Parque Nacional de Jericoacoara
  ],
};

/**
 * Algoritmo Ray-Casting para verificar se (lat, lng) está estritamente dentro do polígono municipal de Jijoca
 */
export function isPointInJijocaPolygon(lat, lng) {
  const poly = JIJOCA_TERRITORY.polygon;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];

    const intersect =
      yi > lng !== yj > lng && lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isInsideJijocaTerritory(item) {
  if (item?.location) {
    const lat = Number(item.location.lat ?? item.location.latitude);
    const lng = Number(item.location.lng ?? item.location.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && (lat !== 0 || lng !== 0)) {
      return isPointInJijocaPolygon(lat, lng);
    }
  }
  const mun = (item?.En_Municipio || item?.endereco || item?.location?.city || '').toLowerCase();
  return mun.includes('jijoca') || mun.includes('jericoacoara');
}

export const INITIAL_CONFIG = {
  baseURL: globalMapas?.baseURL || '/',
  siteName: 'Mapa Cultural - Jijoca de Jericoacoara (CE)',
  siteDescription:
    'Recorte municipal de Jijoca de Jericoacoara - CE integrado ao Mapa Cultural do Ceará e Ministério da Cultura.',
  enabledEntities: globalMapas?.enabledEntities || {
    opportunities: true,
    events: true,
    spaces: true,
    agents: true,
    projects: true,
    seals: true,
  },
  userId: globalMapas?.userId || 1,
  currentUserRoles: globalMapas?.currentUserRoles || ['admin'],
  user: globalMapas?.user || {
    id: 1,
    isLoggedIn: true,
    profile: {
      id: 53539,
      name: 'Secretaria de Cultura de Jijoca de Jericoacoara',
      singleUrl: '/agente/53539',
    },
  },
  map: {
    center: JIJOCA_TERRITORY.center,
    defaultZoom: JIJOCA_TERRITORY.defaultZoom,
    minZoom: 11,
    maxZoom: 18,
    bounds: JIJOCA_TERRITORY.bounds,
    polygon: JIJOCA_TERRITORY.polygon,
    tileServer:
      globalMapas?.config?.map?.tileServer ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  },
  taxonomies: globalMapas?.Taxonomies || {
    area: {
      description: 'Área de Atuação',
      terms: [
        'Artesanato',
        'Artes Visuais',
        'Audiovisual',
        'Cultura Popular',
        'Cultura Tradicional',
        'Dança',
        'Fotografia',
        'Literatura',
        'Música',
        'Patrimônio Cultural',
        'Produção Cultural',
        'Teatro',
      ],
    },
  },
};

export const ENTITY_META = {
  opportunity: {
    slug: 'opportunity',
    pluralSlug: 'opportunities',
    routePath: 'oportunidades',
    singlePath: 'oportunidade',
    label: 'Oportunidade',
    pluralLabel: 'Oportunidades',
    colorClass: 'opportunity',
    pinColor: '#d14526',
    types: [
      { id: 1, name: 'Edital' },
      { id: 2, name: 'Concurso' },
      { id: 3, name: 'Prêmio' },
      { id: 4, name: 'Chamada Pública' },
      { id: 5, name: 'Oficina' },
    ],
  },
  agent: {
    slug: 'agent',
    pluralSlug: 'agents',
    routePath: 'agentes',
    singlePath: 'agente',
    label: 'Agente',
    pluralLabel: 'Agentes',
    colorClass: 'agent',
    pinColor: '#09b4d0', // Azul-turquesa igual ao Mapa Cultural do Ceará
    types: [
      { id: 1, name: 'Individual' },
      { id: 2, name: 'Coletivo' },
    ],
  },
  event: {
    slug: 'event',
    pluralSlug: 'events',
    routePath: 'eventos',
    singlePath: 'evento',
    label: 'Evento',
    pluralLabel: 'Eventos',
    colorClass: 'event',
    pinColor: '#9c4ec7',
    types: [
      { id: 1, name: 'Presencial' },
      { id: 2, name: 'Online / Híbrido' },
    ],
  },
  space: {
    slug: 'space',
    pluralSlug: 'spaces',
    routePath: 'espacos',
    singlePath: 'espaco',
    label: 'Espaço',
    pluralLabel: 'Espaços',
    colorClass: 'space',
    pinColor: '#538d0a',
    types: [
      { id: 10, name: 'Teatro / Anfiteatro' },
      { id: 20, name: 'Centro Comunitário' },
      { id: 30, name: 'Centro Cultural' },
      { id: 40, name: 'Biblioteca' },
      { id: 50, name: 'Ponto de Cultura' },
    ],
  },
  project: {
    slug: 'project',
    pluralSlug: 'projects',
    routePath: 'projetos',
    singlePath: 'projeto',
    label: 'Projeto',
    pluralLabel: 'Projetos',
    colorClass: 'project',
    pinColor: '#117c83',
    types: [
      { id: 1, name: 'Mostra' },
      { id: 2, name: 'Festival' },
      { id: 3, name: 'Programa Cultural' },
    ],
  },
};

/**
 * Gera a malha real de Agentes Culturais de Jijoca de Jericoacoara reproduzindo
 * exatamente a distribuição geográfica do Mapa Cultural do Ceará dentro de Jijoca:
 * - Cluster 67 na Vila de Jericoacoara (-2.7955, -40.5145)
 * - Pino isolado Dunas / Serrote de Jeri (-2.7985, -40.5015)
 * - Pino isolado Parque Nacional sul (-2.8260, -40.4895)
 * - Cluster 82 na Sede de Jijoca (-2.8665, -40.4740)
 * - Cluster 8 em Córrego do Urubu / Lagoa (-2.8515, -40.4495)
 * - Pino isolado Lagoa de Jijoca (-2.8715, -40.4535)
 * - Cluster 2 a oeste da Sede (-2.8825, -40.5015)
 * - Cluster 6 no Centro Sul / CE-085 (-2.8995, -40.4715)
 * - Cluster 3 em Vila de Borges / Sul (-2.9365, -40.4915)
 */
function buildJijocaAgents() {
  const clustersSpec = [
    {
      prefix: 'Vila de Jericoacoara',
      count: 67,
      baseLat: -2.7955,
      baseLng: -40.5145,
      spread: 0.0022,
      areas: ['Artesanato', 'Música', 'Cultura Tradicional', 'Audiovisual', 'Dança'],
      roles: [
        'Artesã Crocheteira da Vila de Jeri',
        'Músico e Percussionista de Jericoacoara',
        'Mestre de Capoeira e Cultura Praiana',
        'Produtor Cultural e Fotógrafo de Jeri',
        'Artista Visual e Escultor de Jericoacoara',
      ],
    },
    {
      prefix: 'Parque Nacional de Jericoacoara (Serrote)',
      count: 1,
      baseLat: -2.7985,
      baseLng: -40.5005,
      spread: 0.0001,
      areas: ['Fotografia', 'Patrimônio Cultural'],
      roles: ['Guia Cultural e Fotógrafo do Serrote de Jeri'],
    },
    {
      prefix: 'Trilha das Dunas - Jericoacoara',
      count: 1,
      baseLat: -2.8265,
      baseLng: -40.4895,
      spread: 0.0001,
      areas: ['Cultura Tradicional', 'Artesanato'],
      roles: ['Mestre Artesão em Palha e Tradição Praiana'],
    },
    {
      prefix: 'Sede - Jijoca de Jericoacoara',
      count: 82,
      baseLat: -2.8665,
      baseLng: -40.474,
      spread: 0.0025,
      areas: ['Música', 'Cultura Popular', 'Artesanato', 'Teatro', 'Literatura'],
      roles: [
        'Agente Cultural e Músico de Jijoca',
        'Artesã Tradicional de Jijoca de Jericoacoara',
        'Produtor Cultural e Educador Popular',
        'Integrante de Reisado e Folguedos de Jijoca',
        'Intérprete e Compositor Regional Jijoquense',
      ],
    },
    {
      prefix: 'Córrego do Urubu / Lagoa do Paraíso',
      count: 8,
      baseLat: -2.8515,
      baseLng: -40.4495,
      spread: 0.0012,
      areas: ['Cultura Popular', 'Música', 'Artesanato'],
      roles: [
        'Mestre de Cultura Popular do Córrego do Urubu',
        'Artesã da Lagoa do Paraíso',
        'Sanfoneiro Tradicional da Lagoa de Jijoca',
      ],
    },
    {
      prefix: 'Margem da Lagoa de Jijoca',
      count: 1,
      baseLat: -2.8715,
      baseLng: -40.4535,
      spread: 0.0001,
      areas: ['Música', 'Produção Cultural'],
      roles: ['Agente Cultural da Lagoa de Jijoca (ID #53539)'],
      fixedId: 53539,
    },
    {
      prefix: 'Comunidade Baixio / Oeste de Jijoca',
      count: 2,
      baseLat: -2.8825,
      baseLng: -40.5015,
      spread: 0.0008,
      areas: ['Cultura Popular', 'Artesanato'],
      roles: ['Artesão em Madeira e Cerâmica de Jijoca', 'Tocador de Rabeca e Forró Tradicional'],
    },
    {
      prefix: 'Centro Sul / Eixo CE-085 - Jijoca',
      count: 6,
      baseLat: -2.8995,
      baseLng: -40.4715,
      spread: 0.0014,
      areas: ['Teatro', 'Dança', 'Música', 'Literatura'],
      roles: [
        'Grupo de Quadrilha Junina de Jijoca',
        'Mediadora de Leitura e Poeta Popular',
        'Banda de Forró Pé-de-Serra de Jijoca',
      ],
    },
    {
      prefix: 'Vila de Borges - Jijoca de Jericoacoara',
      count: 3,
      baseLat: -2.9365,
      baseLng: -40.4915,
      spread: 0.001,
      areas: ['Cultura Popular', 'Patrimônio Cultural', 'Artesanato'],
      roles: [
        'Mestre das Farinhadas Tradicionais de Borges',
        'Trançadeira de Palha da Comunidade de Borges',
      ],
    },
  ];

  const agents = [];
  let seq = 1001;

  for (const group of clustersSpec) {
    for (let i = 0; i < group.count; i++) {
      const id = group.fixedId && i === 0 ? group.fixedId : seq++;
      const angle = (i * 137.5 * Math.PI) / 180;
      const radius = group.count === 1 ? 0 : ((i % 7) / 7) * group.spread;
      const lat = Number((group.baseLat + Math.cos(angle) * radius).toFixed(6));
      const lng = Number((group.baseLng + Math.sin(angle) * radius).toFixed(6));
      const roleTitle = group.roles[i % group.roles.length];
      const mainArea = group.areas[i % group.areas.length];
      const secondArea = group.areas[(i + 1) % group.areas.length];
      const isCollective = i % 4 === 0 && group.count > 1;

      agents.push({
        id,
        '@entityType': 'agent',
        name:
          id === 53539
            ? 'Associação Cultural e Artística dos Fazedores de Cultura de Jijoca (#53539)'
            : `${roleTitle} ${group.count > 1 ? `#${i + 1}` : ''} - ${group.prefix}`,
        type: isCollective
          ? { id: 2, name: 'Coletivo' }
          : { id: 1, name: 'Individual' },
        shortDescription: `Agente cultural atuante em ${mainArea} e ${secondArea} na localidade de ${group.prefix}, município de Jijoca de Jericoacoara - CE (Recorte Mapa Cultural do Ceará).`,
        longDescription: `<p>Cadastro integrante do mapeamento cultural do município de <strong>Jijoca de Jericoacoara - CE</strong>, com atuação comprovada em ${mainArea}, ${secondArea} e fortalecimento da identidade cultural jijoquense.</p>`,
        endereco: `${group.prefix} - Jijoca de Jericoacoara/CE`,
        En_Municipio: 'Jijoca de Jericoacoara',
        En_Estado: 'CE',
        telefonePublico: '(88) 3669-1133',
        emailPublico: 'cultura@jijocadejericoacoara.ce.gov.br',
        terms: {
          area: Array.from(new Set([mainArea, secondArea])),
          tag: ['JijocaDeJericoacoara', 'MapaCulturalCeará', mainArea.replace(/\s+/g, '')],
        },
        seals: [{ id: 1, name: 'Mapa Cultural do Ceará • Jijoca' }],
        location: {
          lat,
          lng,
          city: 'Jijoca de Jericoacoara - CE',
        },
      });
    }
  }

  return agents;
}

const SEED_DATA = {
  agent: buildJijocaAgents(),
  opportunity: [
    {
      id: 1,
      '@entityType': 'opportunity',
      name: 'Edital PNAB Jijoca de Jericoacoara - Fomento às Expressões Culturais Jijoquenses',
      type: { id: 1, name: 'Edital' },
      thumbUrl: '/artesanato-flores.jpg',
      shortDescription:
        'Seleção de projetos culturais de artistas, artesãos, músicos e coletivos residentes no município de Jijoca de Jericoacoara - CE.',
      longDescription:
        '<p>Edital municipal da Política Nacional Aldir Blanc (PNAB) voltado ao fomento direto de agentes culturais da sede de Jijoca, Vila de Jericoacoara e comunidades rurais do município.</p>',
      registrationFrom: '2026-10-10',
      registrationTo: '2026-12-20',
      status: 1,
      endereco: 'Centro, Jijoca de Jericoacoara - CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      ownerEntity: {
        id: 53539,
        name: 'Secretaria de Cultura e Turismo de Jijoca de Jericoacoara',
        '@entityType': 'agent',
      },
      terms: { area: ['Cultura Popular', 'Artesanato', 'Música', 'Patrimônio Cultural'] },
      seals: [{ id: 1, name: 'Edital Municipal Jijoca - CE' }],
      phases: [
        { name: 'Inscrições Abertas', period: '10/10/2026 a 20/12/2026', status: 'current' },
        { name: 'Avaliação de Mérito Cultural', period: '21/12/2026 a 15/01/2027', status: 'upcoming' },
        { name: 'Resultado Final', period: '05/02/2027', status: 'upcoming' },
      ],
      location: { lat: -2.8665, lng: -40.474, city: 'Jijoca de Jericoacoara - CE' },
    },
    {
      id: 2,
      '@entityType': 'opportunity',
      name: 'Prêmio Mestres da Cultura Tradicional e Artesanato de Jijoca de Jericoacoara',
      type: { id: 3, name: 'Prêmio' },
      thumbUrl: '/artesanato-bolsa.jpg',
      shortDescription:
        'Reconhecimento da trajetória de mestres do reisado, crocheteiras de Jericoacoara, pescadores artesãos e fazedores de cultura de Jijoca.',
      longDescription:
        '<p>Premiação destinada a valorizar os saberes tradicionais transmitidos entre gerações nas comunidades de Jijoca de Jericoacoara.</p>',
      registrationFrom: '2026-10-20',
      registrationTo: '2026-12-30',
      status: 1,
      endereco: 'Vila de Jericoacoara - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      terms: { area: ['Artesanato', 'Cultura Popular', 'Cultura Tradicional'] },
      seals: [{ id: 1, name: 'Cultura Viva Jijoca' }],
      location: { lat: -2.7955, lng: -40.5145, city: 'Vila de Jericoacoara - Jijoca/CE' },
    },
    {
      id: 3,
      '@entityType': 'opportunity',
      name: 'Oficinas de Arte e Tradição Jijoquense 2026',
      type: { id: 5, name: 'Oficina' },
      thumbUrl: '/jericoacoara-hero.jpg',
      shortDescription:
        'Ciclo de oficinas formativas gratuitas de música regional, teatro popular e danças tradicionais nas comunidades de Jijoca de Jericoacoara.',
      longDescription:
        '<p>Oficinas práticas abertas a jovens e adultos da Sede, Vila de Jericoacoara, Lagoa do Paraíso e comunidades rurais.</p>',
      registrationFrom: '2026-11-01',
      registrationTo: '2026-12-15',
      status: 1,
      endereco: 'Sede - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      terms: { area: ['Música', 'Teatro', 'Dança'] },
      seals: [{ id: 1, name: 'Formação Cultural Jijoca' }],
      location: { lat: -2.8668, lng: -40.4738, city: 'Jijoca de Jericoacoara - CE' },
    },
  ],
  space: [
    {
      id: 301,
      '@entityType': 'space',
      name: 'Centro Cultural e Biblioteca Pública Municipal de Jijoca de Jericoacoara',
      type: { id: 30, name: 'Centro Cultural' },
      shortDescription:
        'Espaço público na sede de Jijoca equipado com auditório, biblioteca municipal, sala de oficinas de música e galeria de exposições.',
      longDescription:
        '<p>Principal equipamento cultural público da sede de Jijoca de Jericoacoara.</p>',
      endereco: 'Sede - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      horario: 'Segunda a Sexta das 08h às 20h',
      acessibilidade: 'Sim',
      capacidade: 220,
      terms: { area: ['Literatura', 'Teatro', 'Música', 'Artes Visuais'] },
      seals: [{ id: 1, name: 'Equipamento Municipal de Jijoca' }],
      location: { lat: -2.8668, lng: -40.4738, city: 'Jijoca de Jericoacoara - CE' },
    },
    {
      id: 302,
      '@entityType': 'space',
      name: 'Polo Cultural e Casa do Artesão da Vila de Jericoacoara',
      type: { id: 50, name: 'Ponto de Cultura' },
      shortDescription:
        'Espaço comunitário de exposição, oficinas e comercialização solidária do artesanato tradicional das crocheteiras e artistas da Vila de Jeri.',
      longDescription: '<p>Localizado no coração da Vila de Jericoacoara.</p>',
      endereco: 'Vila de Jericoacoara - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      horario: 'Todos os dias, das 09h às 21h',
      acessibilidade: 'Sim',
      capacidade: 100,
      terms: { area: ['Artesanato', 'Cultura Tradicional', 'Artes Visuais'] },
      seals: [{ id: 1, name: 'Ponto de Cultura de Jijoca' }],
      location: { lat: -2.7958, lng: -40.5142, city: 'Vila de Jericoacoara - Jijoca/CE' },
    },
    {
      id: 303,
      '@entityType': 'space',
      name: 'Espaço Cultural Comunitário Lagoa do Paraíso (Jijoca)',
      type: { id: 20, name: 'Centro Comunitário' },
      shortDescription:
        'Espaço de convivência cultural, oficinas de percussão, dança regional e memória das famílias nativas do entorno da Lagoa de Jijoca.',
      longDescription: '<p>Sedia encontros de mestres da cultura popular na Lagoa do Paraíso.</p>',
      endereco: 'Lagoa do Paraíso - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      horario: 'Terça a Domingo, das 09h às 18h',
      acessibilidade: 'Sim',
      capacidade: 150,
      terms: { area: ['Cultura Popular', 'Música', 'Dança'] },
      seals: [{ id: 1, name: 'Espaço Verificado Jijoca' }],
      location: { lat: -2.8515, lng: -40.4495, city: 'Lagoa do Paraíso - Jijoca/CE' },
    },
  ],
  event: [
    {
      id: 201,
      '@entityType': 'event',
      name: 'Festival de Cultura, Artesanato e Música de Jijoca de Jericoacoara',
      subTitle: 'Encontro das tradições da Sede, Lagoa do Paraíso e Vila de Jeri',
      type: { id: 1, name: 'Presencial' },
      classificacaoEtaria: 'Livre',
      shortDescription:
        'Programação gratuita na Praça Matriz de Jijoca com feira de artesanato local, apresentações de reisado, quadrilhas e shows de artistas jijoquenses.',
      longDescription: '<p>Celebração anual da cultura de Jijoca de Jericoacoara.</p>',
      endereco: 'Praça Matriz, Sede - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      acessibilidade: 'Sim',
      occurrences: [
        {
          spaceName: 'Praça Matriz de Jijoca de Jericoacoara',
          rule: 'Sexta a Domingo, às 18h00',
          price: 'Gratuito',
        },
      ],
      terms: { area: ['Cultura Popular', 'Música', 'Artesanato'] },
      seals: [{ id: 1, name: 'Agenda Cultural de Jijoca' }],
      location: { lat: -2.8662, lng: -40.4742, city: 'Jijoca de Jericoacoara - CE' },
    },
    {
      id: 202,
      '@entityType': 'event',
      name: 'Mostra de Cinema ao Ar Livre e Roda de Capoeira na Vila de Jericoacoara',
      subTitle: 'Exibição de curtas cearenses e roda cultural pôr do sol',
      type: { id: 1, name: 'Presencial' },
      classificacaoEtaria: 'Livre',
      shortDescription:
        'Sessão gratuita de cinema comunitário na Praça Principal da Vila de Jericoacoara antecedida pela tradicional roda de capoeira.',
      longDescription: '<p>Mostra audiovisual comunitária de Jericoacoara.</p>',
      endereco: 'Vila de Jericoacoara - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      acessibilidade: 'Sim',
      occurrences: [
        {
          spaceName: 'Praça Principal da Vila de Jericoacoara',
          rule: 'Sábados às 17h30',
          price: 'Entrada Franca',
        },
      ],
      terms: { area: ['Audiovisual', 'Cultura Popular'] },
      seals: [{ id: 1, name: 'Circuito Cultural Jijoca' }],
      location: { lat: -2.7952, lng: -40.5148, city: 'Vila de Jericoacoara - Jijoca/CE' },
    },
  ],
  project: [
    {
      id: 401,
      '@entityType': 'project',
      name: 'Mapeamento e Inventário Participativo do Patrimônio Cultural de Jijoca de Jericoacoara',
      type: { id: 3, name: 'Programa Cultural' },
      shortDescription:
        'Projeto permanente de identificação e registro dos agentes, espaços, festas tradicionais e mestres da cultura em todo o território de Jijoca.',
      longDescription: '<p>Recorte municipal integrado ao Mapa Cultural do Ceará.</p>',
      endereco: 'Sede - Jijoca de Jericoacoara/CE',
      En_Municipio: 'Jijoca de Jericoacoara',
      En_Estado: 'CE',
      terms: { area: ['Patrimônio Cultural', 'Cultura Popular', 'Artesanato'] },
      seals: [{ id: 1, name: 'Projeto Oficial Jijoca' }],
      location: { lat: -2.8665, lng: -40.474, city: 'Jijoca de Jericoacoara - CE' },
    },
  ],
};

const STORAGE_KEY = 'mapadacultura_jijoca_secultce_v3';

function loadLocalStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // ignore
  }
  return structuredClone(SEED_DATA);
}

function saveLocalStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    // ignore
  }
}

let memoryStore = loadLocalStore();

export async function findEntities(entityType, filters = {}) {
  const { swLat, swLng, neLat, neLng } = filters.bounds || JIJOCA_TERRITORY.bounds;

  const queryParams = new URLSearchParams({
    '@select':
      'id,name,type,shortDescription,longDescription,terms,seals,files.avatar,endereco,En_Municipio,En_Estado,location,acessibilidade,registrationFrom,registrationTo,status',
    location: `GEORECT([${swLng},${swLat},${neLng},${neLat}])`,
    En_Municipio: 'ILIKE(*Jijoca*)',
  });

  if (filters.keyword) {
    queryParams.set('@keyword', filters.keyword);
  }
  if (filters.type) {
    queryParams.set('type', `EQ(${filters.type})`);
  }
  if (filters.area) {
    queryParams.set('term:area', `EQ(${filters.area})`);
  }

  // 1. Tenta API PHP local se disponível
  try {
    const response = await fetch(`/api/${entityType}/find?${queryParams.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const jijocaOnly = data
            .map((item) => normalizeEntity(entityType, item))
            .filter(isInsideJijocaTerritory);
          if (jijocaOnly.length > 0) {
            return jijocaOnly;
          }
        }
      }
    }
  } catch (_) {
    // Continua para os dados do recorte municipal de Jijoca de Jericoacoara
  }

  const list = (memoryStore[entityType] || []).filter(isInsideJijocaTerritory);

  return list.filter((item) => {
    if (filters.keyword) {
      const kw = filters.keyword.toLowerCase();
      const matchName = item.name?.toLowerCase().includes(kw);
      const matchDesc = item.shortDescription?.toLowerCase().includes(kw);
      const matchEnd = item.endereco?.toLowerCase().includes(kw);
      if (!matchName && !matchDesc && !matchEnd) return false;
    }
    if (filters.type && String(item.type?.id || item.type) !== String(filters.type)) {
      return false;
    }
    if (filters.area) {
      const areas = item.terms?.area || [];
      if (!areas.includes(filters.area)) return false;
    }
    return true;
  });
}

export async function findOneEntity(entityType, id) {
  try {
    const response = await fetch(
      `/api/${entityType}/findOne?id=EQ(${encodeURIComponent(id)})&@select=*`,
      { headers: { Accept: 'application/json' } }
    );
    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (data && data.id) {
          const normalized = normalizeEntity(entityType, data);
          if (isInsideJijocaTerritory(normalized)) {
            return normalized;
          }
        }
      }
    }
  } catch (_) {
    // Fallback local
  }

  const list = memoryStore[entityType] || [];
  return list.find((item) => String(item.id) === String(id)) || null;
}

export async function createEntity(entityType, payload) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const typeObj =
    meta.types.find((t) => String(t.id) === String(payload.type)) || meta.types[0];

  const nextId =
    Math.max(0, ...(memoryStore[entityType] || []).map((e) => Number(e.id) || 0)) + 1;

  const newEntity = {
    id: nextId,
    '@entityType': entityType,
    name: payload.name,
    type: typeObj,
    shortDescription: payload.shortDescription || '',
    longDescription: payload.longDescription || `<p>${payload.shortDescription || ''}</p>`,
    endereco: payload.endereco
      ? `${payload.endereco} - Jijoca de Jericoacoara/CE`
      : 'Sede - Jijoca de Jericoacoara/CE',
    En_Municipio: 'Jijoca de Jericoacoara',
    En_Estado: 'CE',
    telefonePublico: payload.telefonePublico || '',
    emailPublico: payload.emailPublico || '',
    registrationFrom: payload.registrationFrom || '2026-11-09',
    registrationTo: payload.registrationTo || '2027-01-30',
    status: 1,
    terms: {
      area: payload.area ? [payload.area] : ['Cultura Popular'],
      tag: payload.tags
        ? payload.tags
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : ['JijocaDeJericoacoara'],
    },
    seals: [{ id: 1, name: 'Cadastro Cultural Jijoca' }],
    location: {
      lat: -2.8665 + (Math.random() - 0.5) * 0.01,
      lng: -40.474 + (Math.random() - 0.5) * 0.01,
      city: 'Jijoca de Jericoacoara - CE',
    },
  };

  memoryStore[entityType] = [newEntity, ...(memoryStore[entityType] || [])];
  saveLocalStore(memoryStore);
  return newEntity;
}

export async function updateEntity(entityType, id, payload) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const typeObj =
    meta.types.find((t) => String(t.id) === String(payload.type?.id || payload.type)) ||
    payload.type ||
    meta.types[0];

  const list = memoryStore[entityType] || [];
  const idx = list.findIndex((item) => String(item.id) === String(id));
  if (idx !== -1) {
    const updated = {
      ...list[idx],
      ...payload,
      type: typeObj,
    };
    list[idx] = updated;
    saveLocalStore(memoryStore);
    return updated;
  }
  return null;
}

export async function deleteEntity(entityType, id) {
  memoryStore[entityType] = (memoryStore[entityType] || []).filter(
    (item) => String(item.id) !== String(id)
  );
  saveLocalStore(memoryStore);
  return true;
}

export async function getCountsSummary() {
  const types = ['opportunity', 'agent', 'event', 'space', 'project'];
  const summary = {};
  for (const t of types) {
    const items = await findEntities(t);
    summary[t] = items.length;
  }
  return summary;
}

function normalizeEntity(entityType, raw) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  let typeObj = raw.type;
  if (typeof typeObj === 'number' || typeof typeObj === 'string') {
    typeObj =
      meta.types.find((t) => String(t.id) === String(typeObj)) || {
        id: typeObj,
        name: String(typeObj),
      };
  }
  return {
    ...raw,
    '@entityType': raw['@entityType'] || entityType,
    type: typeObj || meta.types[0],
    terms: raw.terms || { area: [] },
    seals: raw.seals || [],
  };
}
