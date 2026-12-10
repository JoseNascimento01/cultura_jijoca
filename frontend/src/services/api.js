/**
 * Cliente de API do Mapa da Cultura — Recorte Municipal: Jijoca de Jericoacoara - CE
 * Infraestrutura de dados unificada do repositório Mapateste (exports/*-ce-jijoca-de-jericoacoara.json)
 * integrada ao Painel do Agente e ao Painel Administrativo da Secretaria de Cultura.
 */

import tempAdminAuth from './tempAdminAuth.json';

const globalMapas =
  typeof window !== 'undefined'
    ? window.MapasCulturais || window.Mapas || window.$MAPAS || null
    : null;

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
    [-2.783, -40.525],
    [-2.791, -40.498],
    [-2.805, -40.448],
    [-2.842, -40.422],
    [-2.898, -40.425],
    [-2.958, -40.455],
    [-2.962, -40.505],
    [-2.905, -40.542],
    [-2.852, -40.578],
    [-2.802, -40.552],
  ],
};

export function isPointInJijocaPolygon(lat, lng) {
  const poly = JIJOCA_TERRITORY.polygon;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];

    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Verifica se o registro possui coordenadas geográficas válidas na região de Jijoca de Jericoacoara
 * para plotagem no mapa interativo municipal.
 */
export function isInsideJijocaTerritory(item) {
  if (!item) return false;
  if (item.location) {
    const lat = Number(item.location.lat ?? item.location.latitude);
    const lng = Number(item.location.lng ?? item.location.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && (lat !== 0 || lng !== 0)) {
      if (isPointInJijocaPolygon(lat, lng)) return true;
      // Aceita coordenadas dentro de Jijoca de Jericoacoara e município vizinho de Cruz
      return lat >= -3.05 && lat <= -2.75 && lng >= -40.62 && lng <= -40.10;
    }
  }
  const mun = (
    item.En_Municipio ||
    item.endereco ||
    item.location?.city ||
    ''
  ).toLowerCase();
  return mun.includes('jijoca') || mun.includes('jericoacoara') || /\bcruz\b/.test(mun);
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
        'Artes integradas',
        'Artes Visuais',
        'Audiovisual',
        'Capoeira',
        'Cultura Afro-brasileira',
        'Cultura Negra',
        'Cultura Popular',
        'Cultura Tradicional',
        'Dança',
        'Fotografia',
        'Literatura',
        'Livro e Literatura',
        'Música',
        'Patrimônio Cultural',
        'Ponto de Cultura - CE',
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
    pinColor: '#09b4d0',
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
      { id: 'Padrão', name: 'Padrão' },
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
      { id: 'Edital', name: 'Edital' },
    ],
  },
};

const SEED_DATA = {
  agent: [],
  opportunity: [],
  space: [],
  event: [],
  project: [],
};

const STORAGE_KEY = 'mapadacultura_jijoca_local_overrides_v7';
const DELETED_KEY = 'mapadacultura_jijoca_deleted_v1';

function loadLocalStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (_) {
    // ignore
  }
  return structuredClone(SEED_DATA);
}

function saveLocalStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (_) {
    // ignore
  }
}

function loadDeletedMap() {
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {
    // ignore
  }
  return {};
}

function saveDeletedMap(map) {
  try {
    localStorage.setItem(DELETED_KEY, JSON.stringify(map));
  } catch (_) {
    // ignore
  }
}

let memoryStore = loadLocalStore();

const remoteEntitiesCache = new Map();
const inFlightRemoteFetch = new Map();

export function notifyDataSynced() {
  remoteEntitiesCache.clear();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mc-data-synced'));
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('mc-data-synced', () => {
    remoteEntitiesCache.clear();
  });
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
  const areas =
    raw.terms?.area?.length > 0
      ? raw.terms.area
      : raw.terms?.linguagens?.length > 0
        ? raw.terms.linguagens
        : [];
  return {
    ...raw,
    '@entityType': raw['@entityType'] || entityType,
    type: typeObj || meta.types[0],
    terms: {
      ...(raw.terms || {}),
      area: areas,
      tag: raw.terms?.tag || [],
      linguagens: raw.terms?.linguagens || [],
    },
    seals: raw.seals || [],
  };
}

export function matchesEntityFilters(item, filters = {}) {
  if (filters.keyword) {
    const kw = String(filters.keyword).trim().toLowerCase();
    if (kw) {
      const hay = [
        item.name,
        item.subTitle,
        item.shortDescription,
        item.longDescription,
        item.endereco,
        item.ownerEntity?.name,
        (item.terms?.area || []).join(' '),
        (item.terms?.tag || []).join(' '),
        (item.terms?.linguagens || []).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(kw)) return false;
    }
  }
  if (filters.type) {
    const tId = typeof item.type === 'object' && item.type ? item.type.id : item.type;
    const tName =
      typeof item.type === 'object' && item.type ? item.type.name : String(item.type || '');
    if (
      String(tId).toLowerCase() !== String(filters.type).toLowerCase() &&
      !tName.toLowerCase().includes(String(filters.type).toLowerCase())
    ) {
      return false;
    }
  }
  if (filters.area) {
    const targetArea = String(filters.area).toLowerCase();
    const areas = [
      ...(item.terms?.area || []),
      ...(item.terms?.linguagens || []),
      ...(item.terms?.tag || []),
    ];
    if (!areas.some((a) => a.toLowerCase().includes(targetArea))) {
      return false;
    }
  }
  if (filters.bounds && item.location) {
    const lat = Number(item.location.lat ?? item.location.latitude);
    const lng = Number(item.location.lng ?? item.location.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      if (
        lat < filters.bounds.swLat ||
        lat > filters.bounds.neLat ||
        lng < filters.bounds.swLng ||
        lng > filters.bounds.neLng
      ) {
        return false;
      }
    }
  }
  return true;
}

export function sortEntities(list, sortMode = 'alphabetical') {
  if (sortMode === 'default') return [...list];
  const copy = [...list];
  if (sortMode === 'alphabetical_desc') {
    return copy.sort((a, b) => (b.name || '').localeCompare(a.name || '', 'pt-BR'));
  }
  return copy.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
}

function mergeLocalAndRemote(entityType, remoteItems, filters = {}) {
  const deletedSet = new Set((loadDeletedMap()[entityType] || []).map(String));
  const localItems = (memoryStore[entityType] || []).map((item) =>
    normalizeEntity(entityType, item)
  );
  const localById = new Map();
  for (const item of localItems) {
    localById.set(String(item.id), item);
  }

  const mergedMap = new Map();
  for (const item of remoteItems) {
    const key = String(item.id);
    if (deletedSet.has(key)) continue;
    const localOverride = localById.get(key);
    const combined = localOverride ? { ...item, ...localOverride } : item;
    if (Number(combined.status ?? 1) === 1 && matchesEntityFilters(combined, filters)) {
      mergedMap.set(key, combined);
    }
  }

  for (const item of localItems) {
    const key = String(item.id);
    if (deletedSet.has(key)) continue;
    if (
      !mergedMap.has(key) &&
      Number(item.status ?? 1) === 1 &&
      matchesEntityFilters(item, filters)
    ) {
      mergedMap.set(key, item);
    }
  }

  return Array.from(mergedMap.values());
}

export function getCachedEntitiesSnapshot(entityType) {
  const cached = remoteEntitiesCache.get(entityType);
  if (!cached) return null;
  return mergeLocalAndRemote(entityType, cached.items);
}

async function fetchAllJijocaRemoteEntities(entityType, forceRefresh = false) {
  const existingCache = remoteEntitiesCache.get(entityType);
  if (!forceRefresh && existingCache) {
    return existingCache.items;
  }

  const flight = inFlightRemoteFetch.get(entityType);
  if (flight) return flight;

  const promise = (async () => {
    try {
      const response = await fetch(`/api/${entityType}/find`, {
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await response.json();
          if (Array.isArray(data)) {
            const normalized = data.map((item) => normalizeEntity(entityType, item));
            remoteEntitiesCache.set(entityType, {
              loadedAt: Date.now(),
              items: normalized,
            });
            return normalized;
          }
        }
      }
    } catch (_) {
      // Fallback para cache anterior ou dados locais
    }
    return existingCache?.items || [];
  })().finally(() => {
    inFlightRemoteFetch.delete(entityType);
  });

  inFlightRemoteFetch.set(entityType, promise);
  return promise;
}

export async function findEntities(entityType, filters = {}) {
  const remoteItems = await fetchAllJijocaRemoteEntities(
    entityType,
    Boolean(filters.refresh)
  );
  return mergeLocalAndRemote(entityType, remoteItems, filters);
}

export async function findOneEntity(entityType, id) {
  const deletedSet = new Set((loadDeletedMap()[entityType] || []).map(String));
  if (deletedSet.has(String(id))) return null;

  const localFound = (memoryStore[entityType] || []).find(
    (item) => String(item.id) === String(id)
  );

  try {
    const response = await fetch(
      `/api/${entityType}/findOne?id=EQ(${encodeURIComponent(String(id))})`,
      { headers: { Accept: 'application/json' } }
    );
    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (data && data.id) {
          const normalized = normalizeEntity(entityType, data);
          return localFound ? { ...normalized, ...localFound } : normalized;
        }
      }
    }
  } catch (_) {
    // Fallback local
  }

  return localFound ? normalizeEntity(entityType, localFound) : null;
}

export async function createEntity(entityType, payload) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const payloadTypeId =
    typeof payload.type === 'object' && payload.type ? payload.type.id : payload.type;
  const typeObj =
    meta.types.find((t) => String(t.id) === String(payloadTypeId)) || meta.types[0];
  const currentUser = getAuthUser();
  const nowIso = new Date().toISOString();

  const existingIds = (memoryStore[entityType] || []).map((e) => Number(e.id) || 0);
  const nextId = Math.max(100000, ...existingIds) + 1;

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
      tag: Array.isArray(payload.tags)
        ? payload.tags
        : payload.tags
          ? String(payload.tags)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : ['JijocaDeJericoacoara'],
      linguagens: [],
    },
    seals: [{ id: 1, name: 'Cadastro Cultural Jijoca' }],
    location: {
      lat: Number((-2.8665 + (Math.random() - 0.5) * 0.01).toFixed(6)),
      lng: Number((-40.474 + (Math.random() - 0.5) * 0.01).toFixed(6)),
      city: 'Jijoca de Jericoacoara - CE',
    },
  };

  memoryStore[entityType] = [newEntity, ...(memoryStore[entityType] || [])];
  saveLocalStore(memoryStore);
  notifyDataSynced();
  return newEntity;
}

export async function updateEntity(entityType, id, payload) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const payloadTypeId =
    typeof payload.type === 'object' && payload.type ? payload.type.id : payload.type;
  const typeObj =
    meta.types.find((t) => String(t.id) === String(payloadTypeId)) ||
    (typeof payload.type === 'object' ? payload.type : undefined);

  const list = memoryStore[entityType] || [];
  const idx = list.findIndex((item) => String(item.id) === String(id));
  if (idx !== -1) {
    const updated = {
      ...list[idx],
      ...payload,
      type: typeObj || list[idx].type || meta.types[0],
      updatedAt: new Date().toISOString(),
    };
    list[idx] = updated;
    saveLocalStore(memoryStore);
    notifyDataSynced();
    return updated;
  }

  const remote = await findOneEntity(entityType, id);
  if (remote) {
    const { _extractedRecord, ...lightRemote } = remote;
    const updated = {
      ...lightRemote,
      ...payload,
      type: typeObj || remote.type || meta.types[0],
      updatedAt: new Date().toISOString(),
    };
    memoryStore[entityType] = [updated, ...list];
    saveLocalStore(memoryStore);
    notifyDataSynced();
    return { ...remote, ...updated };
  }

  return null;
}

export async function deleteEntity(entityType, id) {
  memoryStore[entityType] = (memoryStore[entityType] || []).filter(
    (item) => String(item.id) !== String(id)
  );
  saveLocalStore(memoryStore);

  const deletedMap = loadDeletedMap();
  const prev = deletedMap[entityType] || [];
  if (!prev.includes(String(id))) {
    deletedMap[entityType] = [...prev, String(id)];
    saveDeletedMap(deletedMap);
  }
  notifyDataSynced();
  return true;
}

export async function getCountsSummary() {
  const types = ['opportunity', 'agent', 'event', 'space', 'project'];
  const entries = await Promise.all(
    types.map(async (t) => [t, (await findEntities(t)).length])
  );
  return Object.fromEntries(entries);
}

/* =========================================================
   AUTENTICAÇÃO (Painel do Agente + Painel Administrativo)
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
            accountType: data.user.accountType || data.user.role || 'visitor',
            agentKind: data.user.agentKind || 'individual',
            area: data.user.area || '',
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
  }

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

  const fallbackAgent = tempAdminAuth?.defaultAgent;
  if (
    fallbackAgent &&
    cleanEmail === fallbackAgent.email.toLowerCase() &&
    String(password) === String(fallbackAgent.password)
  ) {
    const sessionUser = {
      id: fallbackAgent.id,
      isLoggedIn: true,
      role: fallbackAgent.role,
      token: 'local-agent-test-session',
      permissions: [],
      profile: {
        id: fallbackAgent.id,
        name: fallbackAgent.name,
        email: fallbackAgent.email,
        role: fallbackAgent.role,
        accountType: fallbackAgent.accountType,
        area: fallbackAgent.area,
        city: fallbackAgent.city,
        avatarUrl: '',
        coverUrl: '',
        bio: fallbackAgent.bio,
        singleUrl: `/agente/${fallbackAgent.id}`,
      },
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionUser));
    notifyAuthChange();
    return sessionUser;
  }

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
  syncServerSession(found, password);
  return sessionUser;
}

/**
 * Cria/recupera a conta no backend para que avaliações, inscrições e pareceres
 * sejam validados no servidor (RBAC real). Falha silenciosa se o servidor estiver offline.
 */
async function syncServerSession(user, password) {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        password,
        accountType: user.accountType || 'visitor',
        agentKind: user.agentKind || 'individual',
        area: user.area || '',
        bio: user.bio || '',
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    const current = getAuthUser();
    if (data?.token && current?.isLoggedIn && String(current.id) === String(user.id)) {
      const merged = {
        ...current,
        token: data.token,
        role: data.user?.role || current.role,
        permissions: data.permissions || current.permissions || [],
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(merged));
      notifyAuthChange();
    }
  } catch (_) {
    // servidor indisponível: mantém sessão local
  }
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
  syncServerSession(newUser, password);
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
  const email = String(user?.profile?.email || '').toLowerCase();
  if (email === 'agente@gmail.com') {
    return [];
  }
  const defaultResponsible = user?.profile?.name || 'Agente Cultural';
  const defaultSeed = [
    {
      id: 'on-1187025792',
      code: 'on-1187025792',
      opportunityId: 2252,
      title: 'LEI ALDIR BLANC - INCISO II | JIJOCA DE JERICOACOARA',
      thumbUrl: '/quadrilha_azul.svg',
      responsible: defaultResponsible,
      institution:
        'ASSOCIAÇÃO CULTURAL E ARTÍSTICA DOS FAZEDORES DE CULTURA DE JIJOCA DE JERICOACOARA',
      category: 'Subsídio Cultural Municipal - Jijoca de Jericoacoara',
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
    opportunityId: opportunity?.id || 2252,
    title: (
      opportunity?.name || 'EDITAL MUNICIPAL DE CULTURA DE JIJOCA DE JERICOACOARA'
    ).toUpperCase(),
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

/** Inscrição formal no servidor (valida papel: administradores e visitantes são bloqueados). */
export async function submitServerRegistration(opportunity) {
  const data = await reviewsRequest('/api/inscricoes', {
    method: 'POST',
    body: { opportunityId: opportunity?.id },
  });
  return data.inscricao;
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
  if (updatedSession.token && !String(updatedSession.token).startsWith('local-')) {
    fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${updatedSession.token}`,
      },
      body: JSON.stringify({
        name: updatedProfile.name,
        area: updatedProfile.area,
        bio: updatedProfile.bio,
      }),
    }).catch(() => {});
  }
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


/* =========================================================
   SISTEMA DE AVALIAÇÃO (pública + técnica)
   ========================================================= */
export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code || null;
  }
}

function sessionToken() {
  const token = getAuthUser()?.token;
  return token && !String(token).startsWith('local-') ? token : '';
}

export async function reviewsRequest(path, { method = 'GET', body } = {}) {
  const token = sessionToken();
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (_) {
    throw new ApiError('Não foi possível conectar ao servidor. Tente novamente.', 0, 'network');
  }
  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    data = null;
  }
  if (!res.ok) {
    const fallback = {
      401: 'Sessão expirada ou ausente. Faça login para continuar.',
      403: 'Você não tem permissão para realizar esta ação.',
      404: 'Registro não encontrado.',
      409: 'Operação em conflito com o estado atual.',
      422: 'Dados inválidos. Revise os campos e tente novamente.',
    }[res.status];
    throw new ApiError(data?.error || fallback || 'Erro inesperado.', res.status, data?.code);
  }
  return data;
}

const REVIEW_TIPO_BY_ENTITY = { agent: 'agente', event: 'evento', space: 'espaco', project: 'projeto' };
export const reviewTipoFromEntityType = (entityType) => REVIEW_TIPO_BY_ENTITY[entityType] || null;

export const getEntityReviews = (tipo, id, page = 1) =>
  reviewsRequest(`/api/avaliacoes?tipo=${encodeURIComponent(tipo)}&id=${encodeURIComponent(id)}&page=${page}`);

export const getReviewSummaries = async (tipo) => {
  const data = await reviewsRequest(`/api/avaliacoes/resumos?tipo=${encodeURIComponent(tipo)}`);
  return data.resumos || {};
};

export const submitEntityReview = (tipo, id, { nota, comentario }) =>
  reviewsRequest('/api/avaliacoes', { method: 'POST', body: { tipo, id, nota, comentario } });

export const updateEntityReview = (reviewId, { nota, comentario }) =>
  reviewsRequest(`/api/avaliacoes/${encodeURIComponent(reviewId)}`, {
    method: 'PATCH',
    body: { nota, comentario },
  });

export const deleteEntityReview = (reviewId) =>
  reviewsRequest(`/api/avaliacoes/${encodeURIComponent(reviewId)}`, { method: 'DELETE' });

export const getOpportunityCriteria = async (oppId) =>
  (await reviewsRequest(`/api/oportunidades/${encodeURIComponent(oppId)}/criterios`)).criterios || [];

export const saveOpportunityCriteria = async (oppId, criterios) =>
  (
    await reviewsRequest(`/api/oportunidades/${encodeURIComponent(oppId)}/criterios`, {
      method: 'POST',
      body: { criterios },
    })
  ).criterios || [];

export const getAssignedEvaluations = (params = {}) => {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.opportunityId) qs.set('opportunityId', params.opportunityId);
  return reviewsRequest(`/api/painel/avaliacoes-pendentes?${qs.toString()}`);
};

export const submitTechnicalEvaluation = (inscricaoId, payload) =>
  reviewsRequest(`/api/inscricoes/${encodeURIComponent(inscricaoId)}/avaliar`, {
    method: 'POST',
    body: payload,
  });

export const getOpportunityRanking = (oppId) =>
  reviewsRequest(`/api/oportunidades/${encodeURIComponent(oppId)}/ranking`);

export const getMyServerRegistrations = async () =>
  (await reviewsRequest('/api/painel/minhas-inscricoes')).inscricoes || [];

export const getMyReviews = (page = 1) =>
  reviewsRequest(`/api/painel/minhas-avaliacoes?page=${page}`);

export const getMySubmittedReviews = ({ tipo = '', q = '', page = 1 } = {}) => {
  const qs = new URLSearchParams();
  if (tipo) qs.set('tipo', tipo);
  if (q) qs.set('q', q);
  if (page) qs.set('page', String(page));
  return reviewsRequest(`/api/avaliacoes/minhas?${qs.toString()}`);
};

export function isVisitorRole(user) {
  if (!user?.isLoggedIn) return false;
  const role = String(user.role || user.profile?.role || user.profile?.accountType || '').toLowerCase();
  if (['admin', 'gestor', 'avaliador'].includes(role)) return false;
  if (String(user.profile?.email || '').toLowerCase() === 'admin@gmail.com') return false;
  return role === 'visitor' || role === 'visitante';
}

/** Cálculo ponderado em tempo real (escala 0–10) — idêntico ao do servidor. */
export function computeWeightedScore(criterios, notas) {
  const totalWeight = criterios.reduce((acc, c) => acc + Number(c.peso || 0), 0);
  if (!criterios.length || totalWeight <= 0) return 0;
  let acc = 0;
  for (const c of criterios) {
    const max = Number(c.notaMaxima || 10) || 10;
    const raw = Number(notas?.[c.id] ?? 0);
    const nota = Math.min(Math.max(Number.isFinite(raw) ? raw : 0, 0), max);
    acc += (nota / max) * Number(c.peso || 0);
  }
  return Math.round(((acc / totalWeight) * 10 + Number.EPSILON) * 100) / 100;
}

export const formatRatingValue = (value) => Number(value || 0).toFixed(1).replace('.', ',');
