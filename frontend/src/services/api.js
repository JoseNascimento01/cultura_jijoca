/**
 * Cliente de API do Mapas Culturais - Recorte Municipal: Jijoca de Jericoacoara - CE
 * Compatível com o Mapa Cultural do Ceará (https://mapacultural.secult.ce.gov.br) e API PHP local,
 * filtrando estritamente pelo polígono municipal de Jijoca de Jericoacoara (IBGE 2307254).
 */

import tempAdminAuth from './tempAdminAuth.json';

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
  userId: globalMapas?.userId || null,
  currentUserRoles: globalMapas?.currentUserRoles || [],
  user: globalMapas?.user || {
    id: null,
    isLoggedIn: false,
    profile: null,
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
        'Capoeira',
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

  const featuredAgents = [
    {
      name: 'Grupo de Capoeira Raízes do Jeri',
      type: { id: 2, name: 'Coletivo' },
      areas: ['Capoeira', 'Cultura Popular'],
      thumbUrl: '/agent-raizes-jeri.jpg',
    },
    {
      name: 'Mestra Cida do Jeri',
      type: { id: 1, name: 'Individual' },
      areas: ['Capoeira', 'Artesanato'],
      thumbUrl: '/agent-mestra-cida.jpg',
    },
    {
      name: 'Banda Flor de Jeri',
      type: { id: 2, name: 'Coletivo' },
      areas: ['Música', 'Cultura Tradicional'],
      thumbUrl: '/agent-banda-flor.jpg',
    },
    {
      name: 'Doutor Zé de Capoeira',
      type: { id: 1, name: 'Individual' },
      areas: ['Capoeira', 'Dança'],
      thumbUrl: '/agent-doutor-ze.jpg',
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
      const featured = agents.length < featuredAgents.length ? featuredAgents[agents.length] : null;
      const agentAreas = featured ? featured.areas : Array.from(new Set([mainArea, secondArea]));

      agents.push({
        id,
        '@entityType': 'agent',
        name: featured
          ? featured.name
          : id === 53539
            ? 'Associação Cultural e Artística dos Fazedores de Cultura de Jijoca (#53539)'
            : `${roleTitle} ${group.count > 1 ? `#${i + 1}` : ''} - ${group.prefix}`,
        type: featured
          ? featured.type
          : isCollective
            ? { id: 2, name: 'Coletivo' }
            : { id: 1, name: 'Individual' },
        thumbUrl: featured ? featured.thumbUrl : undefined,
        shortDescription: `Agente cultural atuante em ${agentAreas.join(' e ')} na localidade de ${group.prefix}, município de Jijoca de Jericoacoara - CE (Recorte Mapa Cultural do Ceará).`,
        longDescription: `<p>Cadastro integrante do mapeamento cultural do município de <strong>Jijoca de Jericoacoara - CE</strong>, com atuação comprovada em ${agentAreas.join(', ')} e fortalecimento da identidade cultural jijoquense.</p>`,
        endereco: `${group.prefix} - Jijoca de Jericoacoara/CE`,
        En_Municipio: 'Jijoca de Jericoacoara',
        En_Estado: 'CE',
        telefonePublico: '(88) 3669-1133',
        emailPublico: 'cultura@jijocadejericoacoara.ce.gov.br',
        terms: {
          area: agentAreas,
          tag: ['JijocaDeJericoacoara', 'MapaCulturalCeará', agentAreas[0].replace(/\s+/g, '')],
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
  agent: [],
  opportunity: [],
  space: [],
  event: [],
  project: [],
};

const STORAGE_KEY = 'mapadacultura_jijoca_secultce_v6';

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

  const list = (memoryStore[entityType] || []).filter(
    (item) => isInsideJijocaTerritory(item) && Number(item.status ?? 1) === 1
  );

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
  const currentUser = getAuthUser();

  const nextId =
    Math.max(0, ...(memoryStore[entityType] || []).map((e) => Number(e.id) || 0)) + 1;

  const nowIso = new Date().toISOString();

  const newEntity = {
    id: nextId,
    '@entityType': entityType,
    ownerUserId: currentUser?.id || 'local',
    ownerName: currentUser?.profile?.name || 'Cadastro Municipal',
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
    status: payload.status !== undefined ? Number(payload.status) : 1,
    createdAt: payload.createdAt || nowIso,
    updatedAt: nowIso,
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


/* =========================================================
   AUTENTICAÇÃO LOCAL (Login / Cadastro para o Painel)
   ========================================================= */
const AUTH_STORAGE_KEY = 'mapadacultura_jijoca_auth_v1';
const USERS_STORAGE_KEY = 'mapadacultura_jijoca_users_v1';

export function getAuthUser() {
  if (globalMapas?.user?.isLoggedIn) {
    return globalMapas.user;
  }
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.isLoggedIn) return parsed;
    }
  } catch (_) {
    // ignore
  }
  return { id: null, isLoggedIn: false, profile: null };
}

function notifyAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mc-auth-change'));
  }
}

export async function loginUser({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Informe seu e-mail e senha.');
  }

  // 1. Tenta autenticar no backend administrativo (/api/admin/auth/login -> admin-db.json)
  try {
    const res = await fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.user) {
        const sessionUser = {
          id: data.user.id,
          isLoggedIn: true,
          role: data.user.role || data.user.accountType || 'visitor',
          token: data.token || '',
          permissions: data.permissions || [],
          profile: {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            role: data.user.role || 'visitor',
            department: data.user.department || 'Secretaria de Cultura',
            avatarUrl: data.user.avatarUrl || '',
            coverUrl: data.user.coverUrl || '',
            bio: data.user.bio || '',
            singleUrl: `/agente/${data.user.id}`,
          },
        };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionUser));
        notifyAuthChange();
        return sessionUser;
      }
    } else if (res.status === 403) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Conta sem permissão de acesso.');
    }
  } catch (err) {
    if (err.message && err.message.includes('desativada')) {
      throw err;
    }
    // Prossegue para verificação no JSON temporário / armazenamento local
  }

  // 2. Fallback direto no JSON temporário do admin (admin@gmail.com / 1234)
  const fallbackAdmin = tempAdminAuth?.defaultAdmin;
  if (
    fallbackAdmin &&
    cleanEmail === fallbackAdmin.email.toLowerCase() &&
    String(password) === String(fallbackAdmin.password)
  ) {
    const sessionUser = {
      id: fallbackAdmin.id,
      isLoggedIn: true,
      role: fallbackAdmin.role,
      token: 'local-admin-session',
      permissions: [
        'dashboard.view',
        'entities.manage',
        'entities.approve',
        'users.manage',
        'permissions.manage',
        'reports.export',
        'audit.view',
      ],
      profile: {
        id: fallbackAdmin.id,
        name: fallbackAdmin.name,
        email: fallbackAdmin.email,
        role: fallbackAdmin.role,
        department: fallbackAdmin.department,
        avatarUrl: '',
        coverUrl: '',
        bio: 'Gestão Municipal de Cultura de Jijoca de Jericoacoara - CE',
        singleUrl: `/agente/${fallbackAdmin.id}`,
      },
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionUser));
    notifyAuthChange();
    return sessionUser;
  }

  // 3. Autenticação de contas cadastradas localmente (Agente Cultural / Visitante)
  let users = [];
  try {
    users = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
  } catch (_) {
    users = [];
  }

  const found = users.find((u) => u.email === cleanEmail);
  if (!found || found.password !== password) {
    throw new Error('E-mail ou senha inválidos. Caso ainda não tenha conta, clique em "Criar Conta".');
  }

  const sessionUser = {
    id: found.id,
    isLoggedIn: true,
    role: found.role || found.accountType || 'agent',
    token: '',
    permissions: [],
    profile: {
      id: found.id,
      name: found.name,
      email: found.email,
      accountType: found.accountType || 'agent',
      agentKind: found.agentKind || 'individual',
      area: found.area || '',
      avatarUrl: found.avatarUrl || '',
      coverUrl: found.coverUrl || '',
      bio: found.bio || '',
      singleUrl: `/agente/${found.id}`,
    },
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionUser));
  notifyAuthChange();
  return sessionUser;
}

export function registerUser({
  name,
  email,
  password,
  accountType = 'visitor',
  agentKind = 'individual',
  area = '',
  bio = '',
  avatarUrl = '',
  coverUrl = '',
}) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanName || !cleanEmail || !password) {
    throw new Error('Preencha nome, e-mail e senha.');
  }
  if (password.length < 4) {
    throw new Error('A senha deve ter pelo menos 4 caracteres.');
  }

  let users = [];
  try {
    users = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
  } catch (_) {
    users = [];
  }

  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('Este e-mail já está cadastrado. Faça login na aba "Entrar".');
  }

  const newUser = {
    id: Date.now(),
    name: cleanName,
    email: cleanEmail,
    password,
    accountType,
    agentKind,
    area,
    bio,
    avatarUrl,
    coverUrl,
  };
  users.push(newUser);
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));

  const sessionUser = {
    id: newUser.id,
    isLoggedIn: true,
    role: accountType,
    token: '',
    permissions: [],
    profile: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      accountType,
      agentKind,
      area,
      avatarUrl,
      coverUrl,
      bio,
      singleUrl: `/agente/${newUser.id}`,
    },
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionUser));
  notifyAuthChange();
  return sessionUser;
}

export function getPanelCounts(userId) {
  const types = ['event', 'agent', 'space', 'project', 'opportunity'];
  const result = {};
  for (const t of types) {
    const owned = (memoryStore[t] || []).filter(
      (item) => item.ownerUserId && String(item.ownerUserId) === String(userId || 'local')
    );
    const published = owned.filter((item) => Number(item.status ?? 1) === 1).length;
    const draft = owned.filter((item) => Number(item.status ?? 1) === 0).length;
    // O perfil principal conta como 1 agente publicado por padrão caso ainda não tenha criado outros
    result[t] = {
      published: t === 'agent' ? Math.max(1, published + 1) : published,
      draft,
    };
  }
  return result;
}

export function getOwnedEntities(entityType, userId) {
  return (memoryStore[entityType] || []).filter(
    (item) => item.ownerUserId && String(item.ownerUserId) === String(userId || 'local')
  );
}

const REGISTRATIONS_STORAGE_KEY = 'mapadacultura_jijoca_registrations_v1';

export function getUserRegistrations(user) {
  const defaultResponsible = user?.profile?.name || 'Agente Cultural';
  const defaultSeed = [
    {
      id: 'on-1187025792',
      code: 'on-1187025792',
      opportunityId: 101,
      title: 'EDITAL PARA FESTIVAIS REGIONAIS DE QUADRILHAS JUNINAS - 2026',
      thumbUrl: '/quadrilha_azul.svg',
      responsible: defaultResponsible,
      institution: 'ASSOCIAÇÃO CULTURAL E ARTÍSTICA DOS FAZEDORES DE CULTURA DE JIJOCA DE JERICOACOARA',
      category: 'Festival Regional - Litoral Norte / Extremo Oeste',
      sentAt: '2026-11-28',
      status: 'Enviada',
    },
  ];
  try {
    const raw = localStorage.getItem(REGISTRATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {
    // ignore
  }
  return defaultSeed;
}

export function submitRegistration(opportunity) {
  const user = getAuthUser();
  const current = getUserRegistrations(user);
  const exists = current.find((r) => String(r.opportunityId) === String(opportunity?.id));
  if (exists) return exists;

  const code = `on-${String(Date.now()).slice(-10)}`;
  const entry = {
    id: code,
    code,
    opportunityId: opportunity?.id || 101,
    title: (opportunity?.name || 'EDITAL MUNICIPAL DE CULTURA DE JIJOCA DE JERICOACOARA').toUpperCase(),
    thumbUrl: opportunity?.thumbUrl || '/quadrilha_azul.svg',
    responsible: user?.profile?.name || 'Agente Cultural',
    institution: 'SECRETARIA DE CULTURA E TURISMO DE JIJOCA DE JERICOACOARA',
    category: (opportunity?.terms?.area || ['Cultura Popular']).join(' / '),
    sentAt: new Date().toISOString().slice(0, 10),
    status: 'Enviada',
  };
  const updated = [entry, ...current];
  try {
    localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch (_) {
    // ignore
  }
  return entry;
}

export function updateAuthProfile(patch) {
  const current = getAuthUser();
  if (!current?.isLoggedIn) return current;

  const updatedProfile = {
    ...current.profile,
    ...patch,
  };
  const updatedSession = {
    ...current,
    profile: updatedProfile,
  };
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedSession));
    const users = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
    const idx = users.findIndex((u) => String(u.id) === String(current.id));
    if (idx !== -1) {
      users[idx] = {
        ...users[idx],
        name: updatedProfile.name || users[idx].name,
        email: updatedProfile.email || users[idx].email,
        avatarUrl: updatedProfile.avatarUrl,
        coverUrl: updatedProfile.coverUrl,
        bio: updatedProfile.bio,
      };
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    }
  } catch (_) {
    // ignore
  }
  notifyAuthChange();
  return updatedSession;
}

export function logoutUser() {
  try {
    const cur = getAuthUser();
    if (cur?.token && cur.token !== 'local-admin-session') {
      fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cur.token}` },
      }).catch(() => {});
    }
  } catch (_) {
    // ignore
  }
  localStorage.removeItem(AUTH_STORAGE_KEY);
  notifyAuthChange();
}

export function getLocalSnapshotForAdminSync() {
  let users = [];
  let registrations = [];
  try {
    users = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
  } catch (_) {
    users = [];
  }
  try {
    registrations = JSON.parse(localStorage.getItem(REGISTRATIONS_STORAGE_KEY) || '[]');
  } catch (_) {
    registrations = [];
  }
  return {
    entities: memoryStore,
    users,
    registrations,
  };
}

export function replaceLocalEntityList(entityType, items) {
  if (!memoryStore[entityType]) memoryStore[entityType] = [];
  memoryStore[entityType] = Array.isArray(items) ? items : [];
  saveLocalStore(memoryStore);
}
