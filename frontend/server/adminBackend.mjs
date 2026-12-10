import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import {
  ALL_UFS,
  EXPORTS_DIR,
  extractAllForCity,
  extractElementsInPolygon,
  getCityBoundaryGeoJson,
  listCitiesByUF,
  loadCachedOrExtractCity,
  resolveCityChoice,
  validateUF,
} from './extractor.mjs';
import {
  isValidEntityType,
  queryPortalEntities,
  querySinglePortalEntity,
} from './mapasBridge.mjs';
import {
  ensureReviewCollections,
  handleReviewRoutes,
  seedTestUsers,
  upgradeReviewRoles,
} from './reviewsBackend.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'admin-db.json');

const ENTITY_TYPES = ['agent', 'event', 'space', 'project', 'opportunity'];

const ENTITY_LABELS = {
  agent: 'Agentes',
  event: 'Eventos',
  space: 'Espaços',
  project: 'Projetos',
  opportunity: 'Editais',
};

const ENTITY_SINGLE_LABELS = {
  agent: 'Agente',
  event: 'Evento',
  space: 'Espaço',
  project: 'Projeto',
  opportunity: 'Edital',
};

const DEFAULT_DB = {
  users: [
    {
      id: 'admin-1',
      name: 'Administrador',
      email: 'admin@gmail.com',
      password: '1234',
      role: 'admin',
      accountType: 'admin',
      department: 'Secretaria de Cultura',
      active: true,
      avatarUrl: '',
      createdAt: '2026-12-06T22:22:00.000Z',
    },
  ],
  roles: [
    {
      id: 'admin',
      label: 'Administrador',
      description: 'Acesso total ao Painel Administrativo da Secretaria de Cultura.',
      permissions: [
        'dashboard.view',
        'entities.manage',
        'entities.approve',
        'users.manage',
        'permissions.manage',
        'reports.export',
        'audit.view',
      ],
    },
    {
      id: 'gestor',
      label: 'Gestor Cultural',
      description: 'Gerencia cadastros culturais, editais, aprovações e relatórios.',
      permissions: [
        'dashboard.view',
        'entities.manage',
        'entities.approve',
        'reports.export',
        'audit.view',
      ],
    },
    {
      id: 'avaliador',
      label: 'Parecerista / Avaliador',
      description: 'Analisa cadastros pendentes, inscrições e processos em avaliação.',
      permissions: ['dashboard.view', 'entities.approve', 'reports.export'],
    },
    {
      id: 'agent',
      label: 'Agente Cultural',
      description: 'Acesso apenas ao Painel do Agente Cultural (/painel).',
      permissions: [],
    },
    {
      id: 'visitor',
      label: 'Visitante',
      description: 'Navegação pública e interação básica na plataforma.',
      permissions: [],
    },
  ],
  sessions: {},
  entities: {
    agent: [],
    event: [],
    space: [],
    project: [],
    opportunity: [],
  },
  deletedIds: {
    agent: [],
    event: [],
    space: [],
    project: [],
    opportunity: [],
  },
  registrations: [],
  auditLogs: [],
  reviews: [],
  criteria: [],
  inscricoes: [],
  technicalEvaluations: [],
  technicalScores: [],
  resultsPublished: {},
  settings: { reviews: { commentRequired: false, moderationRequired: false } },
};

function finalizeDb(db) {
  ensureReviewCollections(db);
  upgradeReviewRoles(db);
  seedTestUsers(db);
  return db;
}

export function readAdminDb() {
  return finalizeDb(readAdminDbRaw());
}

function readAdminDbRaw() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
      return structuredClone(DEFAULT_DB);
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_DB),
      ...parsed,
      entities: {
        ...structuredClone(DEFAULT_DB.entities),
        ...(parsed.entities || {}),
      },
      deletedIds: {
        ...structuredClone(DEFAULT_DB.deletedIds),
        ...(parsed.deletedIds || {}),
      },
      sessions: parsed.sessions || {},
      users:
        Array.isArray(parsed.users) && parsed.users.length > 0
          ? parsed.users
          : structuredClone(DEFAULT_DB.users),
      roles:
        Array.isArray(parsed.roles) && parsed.roles.length > 0
          ? parsed.roles
          : structuredClone(DEFAULT_DB.roles),
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch (_) {
    return structuredClone(DEFAULT_DB);
  }
}

export function writeAdminDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function normalizeIsoDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  // Converte formato "2016-05-04 07:38:17.000000" do Mapas Culturais para ISO válido
  const m = s.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})/);
  if (m) return `${m[1]}T${m[2]}Z`;
  return s;
}

export function classifyLocality(item) {
  const ext = item?._extractedRecord;
  const bairro = (ext?.endereco?.bairro || '').trim().toLowerCase();
  const logradouro = (ext?.endereco?.logradouro || '').trim().toLowerCase();
  const raw = `${item?.locality || ''} ${bairro} ${logradouro} ${item?.endereco || ''}`.toLowerCase();

  if (
    bairro === 'jericoacoara' ||
    raw.includes('vila de jericoacoara') ||
    raw.includes('vila de jeri') ||
    raw.includes('praia de jericoacoara') ||
    raw.includes('rua do forró') ||
    raw.includes('rua do forro') ||
    raw.includes('rua principal') ||
    raw.includes('rua são francisco') ||
    raw.includes('duna') ||
    raw.includes('mangue seco') ||
    raw.includes('serrote')
  ) {
    return 'Vila de Jericoacoara';
  }

  if (
    raw.includes('lagoa do paraíso') ||
    raw.includes('lagoa do paraiso') ||
    raw.includes('lagoa de jijoca') ||
    raw.includes('córrego do urubu') ||
    raw.includes('corrego do urubu')
  ) {
    return 'Lagoa do Paraíso';
  }

  if (
    raw.includes('zona rural') ||
    raw.includes('vila chapadinha') ||
    raw.includes('chapadinha') ||
    raw.includes('borges') ||
    raw.includes('baixio') ||
    raw.includes('córrego') ||
    raw.includes('corrego') ||
    raw.includes('comunidade') ||
    raw.includes('sítio') ||
    raw.includes('sitio') ||
    raw.includes('assentamento')
  ) {
    return 'Comunidades';
  }

  // Classificação geográfica por coordenadas GPS reais quando o bairro não foi preenchido
  const lat = Number(item?.location?.lat ?? ext?.geolocalizacao?.latitude);
  const lng = Number(item?.location?.lng ?? ext?.geolocalizacao?.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -3.02 && lat <= -2.76 && lng >= -40.62 && lng <= -40.38) {
    if (lat > -2.825) {
      return 'Vila de Jericoacoara';
    }
    if (lat >= -2.872 && lng > -40.452) {
      return 'Lagoa do Paraíso';
    }
    if (lat < -2.912 || lng < -40.495) {
      return 'Comunidades';
    }
  }

  return 'Sede de Jijoca';
}

function enrichEntityMetadata(type, item) {
  const ext = item?._extractedRecord;
  const createdAt =
    normalizeIsoDate(item.createdAt) ||
    normalizeIsoDate(ext?.detalhes?.criadoEm) ||
    null;
  const updatedAt =
    normalizeIsoDate(item.updatedAt) ||
    normalizeIsoDate(ext?.detalhes?.atualizadoEm) ||
    createdAt;
  const areas =
    item?.terms?.area?.length > 0
      ? item.terms.area
      : item?.terms?.linguagens?.length > 0
        ? item.terms.linguagens
        : [];

  return {
    ...item,
    '@entityType': type,
    status: item.status !== undefined && item.status !== null ? Number(item.status) : 1,
    createdAt,
    updatedAt,
    locality: item.locality || classifyLocality(item),
    terms: {
      ...(item.terms || {}),
      area: areas,
      tag: item.terms?.tag || [],
      linguagens: item.terms?.linguagens || [],
    },
  };
}

/**
 * Unifica a base oficial extraída em `exports/*-ce-jijoca-de-jericoacoara.json` (Mapateste)
 * com quaisquer criações, edições, aprovações ou exclusões salvas em `admin-db.json`.
 */
function isAllowedMunicipalityForType(type, item) {
  if (type !== 'space' && type !== 'project' && type !== 'event') {
    return true;
  }
  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  const mun = norm(item?.En_Municipio || item?._extractedRecord?.endereco?.municipio);
  if (mun) {
    return mun.includes('jijoca') || mun.includes('jericoacoara') || mun === 'cruz';
  }
  const addr = norm(item?.endereco);
  if (!addr) return true;
  return addr.includes('jijoca') || addr.includes('jericoacoara') || /\bcruz\b/.test(addr);
}

async function getMergedEntitiesForType(db, type, queryParams = {}) {
  const deletedSet = new Set((db.deletedIds?.[type] || []).map(String));
  const baseExtracted = (await queryPortalEntities(type, queryParams)).filter((item) =>
    isAllowedMunicipalityForType(type, item)
  );
  const localOverrides = (Array.isArray(db.entities?.[type]) ? db.entities[type] : []).filter(
    (item) => isAllowedMunicipalityForType(type, item)
  );

  const overrideMap = new Map();
  for (const ov of localOverrides) {
    if (ov && ov.id !== undefined) {
      overrideMap.set(String(ov.id), ov);
    }
  }

  const merged = [];
  const seenIds = new Set();

  // 1. Novos registros criados localmente (IDs inexistentes na base extraída) aparecem no topo
  const baseIdSet = new Set(baseExtracted.map((b) => String(b.id)));
  for (const ov of localOverrides) {
    const key = String(ov.id);
    if (deletedSet.has(key) || baseIdSet.has(key)) continue;
    seenIds.add(key);
    merged.push(enrichEntityMetadata(type, ov));
  }

  // 2. Registros reais da base Mapateste mesclados com eventuais edições administrativas
  for (const baseItem of baseExtracted) {
    const key = String(baseItem.id);
    if (deletedSet.has(key) || seenIds.has(key)) continue;
    seenIds.add(key);
    const ov = overrideMap.get(key);
    const combined = ov
      ? {
          ...baseItem,
          ...ov,
          terms: {
            ...(baseItem.terms || {}),
            ...(ov.terms || {}),
          },
        }
      : baseItem;
    merged.push(enrichEntityMetadata(type, combined));
  }

  return merged;
}

async function getMergedSingleEntity(db, type, rawId) {
  const targetId = String(rawId).replace(/^EQ\((.*)\)$/i, '$1').trim();
  const deletedSet = new Set((db.deletedIds?.[type] || []).map(String));
  if (deletedSet.has(targetId)) return null;

  const localOverrides = Array.isArray(db.entities?.[type]) ? db.entities[type] : [];
  const localFound = localOverrides.find((item) => String(item.id) === targetId);
  const baseFound = await querySinglePortalEntity(type, targetId);

  if (!baseFound && !localFound) return null;
  const combined = baseFound && localFound
    ? {
        ...baseFound,
        ...localFound,
        terms: {
          ...(baseFound.terms || {}),
          ...(localFound.terms || {}),
        },
      }
    : (localFound || baseFound);

  return enrichEntityMetadata(type, combined);
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password: _pwd, ...safe } = u;
  return safe;
}

function getPermissionsForRole(db, roleId) {
  const roleObj = (db.roles || []).find((r) => r.id === roleId);
  return roleObj ? roleObj.permissions : [];
}

function recordAudit(db, { actor, action, module, targetName, details }) {
  const entry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actor?.id || 'system',
    actorName: actor?.name || 'Sistema',
    actorRole: actor?.role || 'admin',
    action,
    module,
    targetName: targetName || '',
    details: details || '',
    createdAt: new Date().toISOString(),
  };
  db.auditLogs = [entry, ...(db.auditLogs || [])].slice(0, 500);
  return entry;
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 4_000_000) {
        reject(new Error('Payload muito grande.'));
      }
    });
    req.on('end', () => {
      if (!data) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch (_) {
        reject(new Error('JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function authenticateRequest(req, db) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : (req.headers['x-admin-token'] || '').toString().trim();

  if (!token) return null;
  const session = db.sessions?.[token];
  if (!session) return null;
  const user = (db.users || []).find(
    (u) => String(u.id) === String(session.userId) && u.active !== false
  );
  if (!user) return null;
  const permissions = getPermissionsForRole(db, user.role || user.accountType || 'visitor');
  return { user, token, permissions };
}

function computeMonthTrend(items) {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const prevDate = new Date(curYear, curMonth - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth = prevDate.getMonth();

  let currentMonthCount = 0;
  let prevMonthCount = 0;

  for (const item of items) {
    if (!item?.createdAt) continue;
    const d = new Date(item.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    if (d.getFullYear() === curYear && d.getMonth() === curMonth) {
      currentMonthCount += 1;
    } else if (d.getFullYear() === prevYear && d.getMonth() === prevMonth) {
      prevMonthCount += 1;
    }
  }

  let percentChange = 0;
  if (prevMonthCount > 0) {
    percentChange = Math.round(((currentMonthCount - prevMonthCount) / prevMonthCount) * 100);
  } else if (currentMonthCount > 0) {
    percentChange = 100;
  }

  return {
    currentMonthCount,
    prevMonthCount,
    percentChange,
  };
}

async function buildOverview(db, query = '') {
  const q = (query || '').trim().toLowerCase();
  const matchesQuery = (item, typeLabel = '') => {
    if (!q) return true;
    const hay = [
      item?.name,
      item?.title,
      item?.subTitle,
      item?.shortDescription,
      item?.endereco,
      item?.locality,
      (item?.terms?.area || []).join(' '),
      (item?.terms?.linguagens || []).join(' '),
      typeLabel,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  };

  const indicators = {};
  let totalEntities = 0;
  const allFlat = [];

  for (const type of ENTITY_TYPES) {
    const mergedList = await getMergedEntitiesForType(db, type);
    const filteredList = mergedList.filter((it) => matchesQuery(it, ENTITY_LABELS[type]));
    const activeCount = filteredList.filter((it) => Number(it.status ?? 1) >= 0).length;
    const publishedCount = filteredList.filter((it) => Number(it.status ?? 1) === 1).length;
    const pendingCount = filteredList.filter((it) => Number(it.status ?? 1) === 0).length;
    const trend = computeMonthTrend(filteredList);

    indicators[type] = {
      type,
      label: ENTITY_LABELS[type],
      total: activeCount,
      published: publishedCount,
      pending: pendingCount,
      ...trend,
    };

    totalEntities += activeCount;
    for (const item of filteredList) {
      if (Number(item.status ?? 1) >= 0) {
        allFlat.push(item);
      }
    }
  }

  // Distribuição por Localidade real (413 registros de Jijoca + novos cadastros)
  const localityBuckets = {
    'Sede de Jijoca': 0,
    'Vila de Jericoacoara': 0,
    'Lagoa do Paraíso': 0,
    Comunidades: 0,
  };
  for (const item of allFlat) {
    const loc = item.locality || classifyLocality(item);
    localityBuckets[loc] = (localityBuckets[loc] || 0) + 1;
  }

  const byLocality = Object.entries(localityBuckets).map(([locality, count]) => ({
    locality,
    count,
  }));

  // Distribuição por Categoria / Módulo real
  const byCategory = ENTITY_TYPES.map((type) => {
    const count = indicators[type].total;
    const percentage = totalEntities > 0 ? Math.round((count / totalEntities) * 100) : 0;
    return {
      type,
      label: ENTITY_LABELS[type],
      count,
      percentage,
    };
  });

  // Distribuição por Área Cultural & Linguagem real
  const areaCounts = {};
  for (const item of allFlat) {
    const areas = [
      ...(item?.terms?.area || []),
      ...(item?.terms?.linguagens || []),
    ];
    const uniqueAreas = Array.from(new Set(areas.filter(Boolean)));
    for (const a of uniqueAreas) {
      areaCounts[a] = (areaCounts[a] || 0) + 1;
    }
  }
  const byCulturalArea = Object.entries(areaCounts)
    .map(([area, count]) => ({
      area,
      count,
      percentage: totalEntities > 0 ? Math.round((count / totalEntities) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Pendências Administrativas (cadastros com status === 0 aguardando aprovação)
  const pendingItems = allFlat
    .filter((item) => Number(item.status ?? 1) === 0)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .map((item) => ({
      id: item.id,
      entityType: item['@entityType'],
      name: item.name,
      proponent:
        item.ownerEntity?.name ||
        item.ownerName ||
        item.responsaveis?.[0]?.nome ||
        'Cadastro Cultural',
      typeLabel: ENTITY_LABELS[item['@entityType']] || item['@entityType'],
      singleLabel: ENTITY_SINGLE_LABELS[item['@entityType']] || item['@entityType'],
      locality: item.locality || classifyLocality(item),
      endereco: item.endereco || '',
      shortDescription: item.shortDescription || '',
      area: (item.terms?.area || [])[0] || '',
      createdAt: item.createdAt || null,
      linkOriginal: item.linkOriginal || null,
      status: Number(item.status ?? 0),
    }));

  // Inscrições, Editais e Projetos em Andamento (dados reais)
  const registrations = (db.registrations || []).filter((r) => matchesQuery(r, 'Inscrição'));
  const activeProjects = allFlat.filter((it) => it['@entityType'] === 'project');
  const activeOpportunities = allFlat.filter((it) => it['@entityType'] === 'opportunity');
  const ongoingRegistrations = registrations.filter(
    (r) => r.status === 'Enviada' || r.status === 'Em avaliação' || r.status === 'Pendente'
  );
  const evaluatedRegistrations = registrations.filter(
    (r) => r.status === 'Aprovada' || r.status === 'Inabilitada' || r.status === 'Concluída'
  );
  const ongoingTotal =
    ongoingRegistrations.length + activeProjects.length + activeOpportunities.length;
  const totalTrackedProcesses =
    registrations.length + activeProjects.length + activeOpportunities.length;
  const completedOrPublished =
    evaluatedRegistrations.length +
    activeProjects.filter((p) => Number(p.status ?? 1) === 1).length +
    activeOpportunities.filter((o) => Number(o.status ?? 1) === 1).length;
  const progressPercent =
    totalTrackedProcesses > 0
      ? Math.min(100, Math.round((completedOrPublished / totalTrackedProcesses) * 100))
      : 0;

  // Atividades Recentes reais: combina ações de auditoria + registros mais recentes da base cultural de Jijoca
  const auditActivities = (db.auditLogs || []).filter(
    (log) =>
      !q ||
      `${log.targetName} ${log.details} ${log.module} ${log.actorName}`
        .toLowerCase()
        .includes(q)
  );

  const datasetRecent = [...allFlat]
    .filter((it) => it.updatedAt || it.createdAt)
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
    )
    .slice(0, 8)
    .map((it) => {
      const eType = it['@entityType'];
      const areaSuffix = it.terms?.area?.[0] ? ` (${it.terms.area[0]})` : '';
      return {
        id: `rec-${eType}-${it.id}`,
        module: eType,
        action: 'sync',
        actorName: it.ownerEntity?.name || 'Mapa Cultural CE',
        actorRole: 'agent',
        targetName: it.name,
        details: `${ENTITY_SINGLE_LABELS[eType]} registrado: ${it.name}${areaSuffix}`,
        createdAt: it.updatedAt || it.createdAt,
      };
    });

  const recentActivities = [...auditActivities, ...datasetRecent].slice(0, 10);

  const notifications = [
    ...pendingItems.slice(0, 5).map((p) => ({
      id: `notif-pend-${p.entityType}-${p.id}`,
      kind: 'pending',
      title: `Cadastro pendente: ${p.name}`,
      subtitle: `${p.singleLabel} • ${p.locality}`,
      createdAt: p.createdAt,
      linkModule: p.entityType,
    })),
    ...ongoingRegistrations.slice(0, 3).map((r) => ({
      id: `notif-reg-${r.id}`,
      kind: 'registration',
      title: `Inscrição aguardando análise: ${r.code || r.id}`,
      subtitle: r.title,
      createdAt: r.sentAt,
      linkModule: 'opportunity',
    })),
  ];

  return {
    indicators,
    totalEntities,
    pendingCount: pendingItems.length,
    pendingItems,
    ongoingProcesses: {
      count: ongoingTotal,
      registrationsCount: ongoingRegistrations.length,
      projectsCount: activeProjects.length,
      opportunitiesCount: activeOpportunities.length,
      progressPercent,
    },
    byLocality,
    byCategory,
    byCulturalArea,
    recentActivities,
    notifications,
  };
}

export function createAdminMiddleware() {
  return async function unifiedPortalAndAdminMiddleware(req, res, next) {
    const rawUrl = req.url || '';
    if (!rawUrl.startsWith('/api/')) {
      if (next) return next();
      return sendJson(res, 404, { error: 'Rota não encontrada.' });
    }

    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/api';
    const method = (req.method || 'GET').toUpperCase();

    try {
      const db = readAdminDb();

      /* =====================================================================
         1. INFRAESTRUTURA PÚBLICA DE DADOS DO REPOSITÓRIO MAPATESTE (/api/*)
         ===================================================================== */

      // /api/:entityType/find (e alias /api/agentes) com suporte a sort=nota_desc
      const findMatch = pathname.match(/^\/api\/([a-z]+)\/find$/);
      const isAgentesAlias = pathname === '/api/agentes';
      if ((findMatch || isAgentesAlias) && method === 'GET') {
        const rawType = isAgentesAlias ? 'agent' : findMatch[1];
        if (isValidEntityType(rawType)) {
          const queryObj = {};
          for (const [k, v] of parsedUrl.searchParams.entries()) {
            queryObj[k] = v;
          }
          const merged = await getMergedEntitiesForType(db, rawType, queryObj);
          let publishedOnly = merged.filter((item) => Number(item.status ?? 1) === 1);

          const sortParam = (
            parsedUrl.searchParams.get('sort') ||
            parsedUrl.searchParams.get('ordenar') ||
            ''
          ).toLowerCase();
          if (rawType === 'agent' && (sortParam === 'nota_desc' || sortParam === 'maior_nota')) {
            const grouped = new Map();
            for (const r of db.reviews || []) {
              if (r.entidadeTipo !== 'agente' || r.status !== 'aprovada') continue;
              const k = String(r.entidadeId);
              if (!grouped.has(k)) grouped.set(k, { sum: 0, total: 0 });
              const g = grouped.get(k);
              g.sum += Number(r.nota || 0);
              g.total += 1;
            }
            publishedOnly = [...publishedOnly].sort((a, b) => {
              const ga = grouped.get(String(a.id));
              const gb = grouped.get(String(b.id));
              const avgA = ga && ga.total > 0 ? ga.sum / ga.total : -1;
              const avgB = gb && gb.total > 0 ? gb.sum / gb.total : -1;
              if (avgB !== avgA) return avgB - avgA;
              const totA = ga ? ga.total : 0;
              const totB = gb ? gb.total : 0;
              if (totB !== totA) return totB - totA;
              return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', {
                sensitivity: 'base',
              });
            });
          }
          return sendJson(res, 200, publishedOnly);
        }
      }

      // /api/:entityType/findOne
      const findOneMatch = pathname.match(/^\/api\/([a-z]+)\/findOne$/);
      if (findOneMatch && method === 'GET') {
        const [, rawType] = findOneMatch;
        if (isValidEntityType(rawType)) {
          const rawId = parsedUrl.searchParams.get('id') || '';
          const item = await getMergedSingleEntity(db, rawType, rawId);
          if (!item) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }
          return sendJson(res, 200, item);
        }
      }

      // /api/ufs
      if (pathname === '/api/ufs' && method === 'GET') {
        return sendJson(res, 200, { ufs: ALL_UFS });
      }

      // /api/map-data (dados completos das 5 categorias de Jijoca ou outra cidade em exports/)
      if (pathname === '/api/map-data' && method === 'GET') {
        const rawUf = parsedUrl.searchParams.get('uf') || 'CE';
        const rawCity = parsedUrl.searchParams.get('city') || 'Jijoca de Jericoacoara';
        const force =
          parsedUrl.searchParams.get('force') === '1' ||
          parsedUrl.searchParams.get('force') === 'true';
        const deep =
          parsedUrl.searchParams.get('deep') === '1' ||
          parsedUrl.searchParams.get('deep') === 'true';
        const data = await loadCachedOrExtractCity(rawUf, rawCity, { force, deep });
        return sendJson(res, 200, data);
      }

      // /api/city-boundary
      if (pathname === '/api/city-boundary' && method === 'GET') {
        const rawUf = parsedUrl.searchParams.get('uf') || 'CE';
        const rawCity = parsedUrl.searchParams.get('city') || 'Jijoca de Jericoacoara';
        const boundary = await getCityBoundaryGeoJson(rawUf, rawCity);
        return sendJson(res, 200, boundary);
      }

      // /api/region-elements
      if (pathname === '/api/region-elements' && method === 'POST') {
        const body = await readJsonBody(req);
        const input = Array.isArray(body?.polygons)
          ? body.polygons
          : Array.isArray(body?.polygon)
            ? body.polygon
            : [];
        const data = await extractElementsInPolygon(input);
        return sendJson(res, 200, data);
      }

      // /api/cities
      if (pathname === '/api/cities' && method === 'GET') {
        const rawUf = parsedUrl.searchParams.get('uf') || 'CE';
        const { uf } = validateUF(rawUf);
        const data = await listCitiesByUF(uf);
        return sendJson(res, 200, data);
      }

      // /api/extract/stream (SSE)
      if (pathname === '/api/extract/stream' && method === 'GET') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        const sendEvent = (payload) => {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        };
        try {
          const rawUf = parsedUrl.searchParams.get('uf') || 'CE';
          const rawCity = parsedUrl.searchParams.get('city') || 'Jijoca de Jericoacoara';
          const { uf, ufNome } = validateUF(rawUf);
          const { cities } = await listCitiesByUF(uf);
          const cityItem = resolveCityChoice(cities, rawCity);
          const result = await extractAllForCity(
            uf,
            ufNome,
            cityItem.name,
            (prog) => sendEvent({ type: 'progress', ...prog }),
            { forceFullAgentScan: true }
          );
          sendEvent({
            type: 'complete',
            message: `Extração concluída para ${cityItem.name} (${uf}).`,
            percent: 100,
            result,
          });
        } catch (err) {
          sendEvent({
            type: 'error',
            message: err.message || 'Erro durante a extração.',
          });
        } finally {
          res.end();
        }
        return;
      }

      // /api/exports e /api/download/:filename
      if (pathname === '/api/exports' && method === 'GET') {
        if (!fs.existsSync(EXPORTS_DIR)) {
          return sendJson(res, 200, { files: [] });
        }
        const entries = fs
          .readdirSync(EXPORTS_DIR)
          .filter((f) => f.endsWith('.json'))
          .map((filename) => {
            const stats = fs.statSync(path.join(EXPORTS_DIR, filename));
            return {
              filename,
              sizeBytes: stats.size,
              updatedAt: stats.mtime.toISOString(),
              downloadUrl: `/api/download/${encodeURIComponent(filename)}`,
            };
          })
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return sendJson(res, 200, { files: entries });
      }

      const dlMatch = pathname.match(/^\/api\/download\/([^/]+)$/);
      if (dlMatch && method === 'GET') {
        const safeName = path.basename(decodeURIComponent(dlMatch[1]));
        if (!/^[a-z]+-[a-z]{2}-[a-z0-9-]+\.json$/.test(safeName)) {
          return sendJson(res, 400, { error: 'Nome de arquivo inválido.' });
        }
        const filePath = path.join(EXPORTS_DIR, safeName);
        if (!fs.existsSync(filePath)) {
          return sendJson(res, 404, { error: 'Arquivo não encontrado.' });
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      // Sistema de Avaliação (pública + técnica), auth pública e inscrições
      await handleReviewRoutes({
        req,
        res,
        pathname,
        method,
        parsedUrl,
        db,
        helpers: {
          authenticateRequest,
          readJsonBody,
          sendJson,
          writeAdminDb,
          recordAudit,
          getMergedSingleEntity,
          getPermissionsForRole,
          sanitizeUser,
        },
      });
      if (res.writableEnded) return;

      // Se não for rota /api/admin, passa adiante para o proxy PHP (se houver)
      if (!pathname.startsWith('/api/admin')) {
        if (next) return next();
        return sendJson(res, 404, { error: 'Rota não encontrada.' });
      }

      /* =====================================================================
         2. ENDPOINTS DO PAINEL ADMINISTRATIVO (/api/admin/*)
         ===================================================================== */

      if (pathname === '/api/admin/auth/login' && method === 'POST') {
        const body = await readJsonBody(req);
        const cleanEmail = (body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        const found = (db.users || []).find(
          (u) => u.email.toLowerCase() === cleanEmail && String(u.password) === password
        );

        if (!found) {
          return sendJson(res, 401, { error: 'Credenciais inválidas.' });
        }
        if (found.active === false) {
          return sendJson(res, 403, { error: 'Conta desativada pelo administrador.' });
        }

        const roleId = found.role || found.accountType || 'visitor';
        const permissions = getPermissionsForRole(db, roleId);

        const token = crypto.randomBytes(24).toString('hex');
        db.sessions[token] = {
          userId: found.id,
          createdAt: new Date().toISOString(),
        };

        if (permissions.includes('dashboard.view')) {
          recordAudit(db, {
            actor: found,
            action: 'login',
            module: 'auth',
            targetName: found.email,
            details: `Acesso administrativo realizado por ${found.name}`,
          });
        }
        writeAdminDb(db);

        return sendJson(res, 200, {
          token,
          user: sanitizeUser(found),
          permissions,
        });
      }

      const auth = authenticateRequest(req, db);
      if (!auth) {
        return sendJson(res, 401, {
          error: 'Não autenticado. Faça login com uma conta autorizada.',
        });
      }

      const requirePerm = (perm) => {
        if (!auth.permissions.includes(perm)) {
          sendJson(res, 403, {
            error: `Acesso negado: seu perfil (${auth.user.role}) não possui a permissão "${perm}".`,
          });
          return false;
        }
        return true;
      };

      if (pathname === '/api/admin/auth/me' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, {
          user: sanitizeUser(auth.user),
          permissions: auth.permissions,
        });
      }

      if (pathname === '/api/admin/auth/logout' && method === 'POST') {
        delete db.sessions[auth.token];
        writeAdminDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // Sincronização incremental de cadastros locais criados no navegador
      if (pathname === '/api/admin/sync' && method === 'POST') {
        if (!requirePerm('dashboard.view')) return;
        const body = await readJsonBody(req);
        let changed = false;

        if (body.entities && typeof body.entities === 'object') {
          for (const type of ENTITY_TYPES) {
            const incoming = Array.isArray(body.entities[type]) ? body.entities[type] : [];
            const baseList = await queryPortalEntities(type, {});
            const baseIds = new Set(baseList.map((e) => String(e.id)));
            const current = Array.isArray(db.entities[type]) ? db.entities[type] : [];
            const existingIds = new Set(current.map((e) => String(e.id)));
            for (const item of incoming) {
              if (
                item &&
                item.id !== undefined &&
                !existingIds.has(String(item.id)) &&
                !baseIds.has(String(item.id))
              ) {
                current.push({
                  ...item,
                  '@entityType': type,
                  createdAt: item.createdAt || new Date().toISOString(),
                });
                existingIds.add(String(item.id));
                changed = true;
              }
            }
            db.entities[type] = current;
          }
        }

        if (Array.isArray(body.users)) {
          const existingEmails = new Set((db.users || []).map((u) => u.email.toLowerCase()));
          for (const u of body.users) {
            const email = (u?.email || '').trim().toLowerCase();
            if (email && !existingEmails.has(email)) {
              db.users.push({
                id: u.id || `usr-${Date.now()}`,
                name: u.name || email,
                email,
                password: u.password || '1234',
                role: u.role || u.accountType || 'agent',
                accountType: u.accountType || 'agent',
                department: u.department || 'Comunidade Cultural',
                active: u.active !== false,
                avatarUrl: u.avatarUrl || '',
                createdAt: u.createdAt || new Date().toISOString(),
              });
              existingEmails.add(email);
              changed = true;
            }
          }
        }

        if (Array.isArray(body.registrations)) {
          const existingCodes = new Set(
            (db.registrations || []).map((r) => String(r.id || r.code))
          );
          for (const r of body.registrations) {
            const key = String(r?.id || r?.code || '');
            if (key && !existingCodes.has(key)) {
              db.registrations.push(r);
              existingCodes.add(key);
              changed = true;
            }
          }
        }

        if (changed) writeAdminDb(db);
        return sendJson(res, 200, { ok: true, synced: changed });
      }

      // Overview / Dashboard com os 413 registros reais de Jijoca + cadastros locais
      if (pathname === '/api/admin/overview' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        const q = parsedUrl.searchParams.get('q') || '';
        return sendJson(res, 200, await buildOverview(db, q));
      }

      // Entidades: /api/admin/entities/:type
      const entityMatch = pathname.match(
        /^\/api\/admin\/entities\/([a-z]+)(?:\/([^/]+))?(?:\/(status))?$/
      );
      if (entityMatch) {
        const [, type, itemId, subAction] = entityMatch;
        if (!ENTITY_TYPES.includes(type)) {
          return sendJson(res, 400, { error: 'Tipo de entidade inválido.' });
        }

        if (method === 'GET' && !itemId) {
          if (!requirePerm('dashboard.view')) return;
          const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
          const statusFilter = parsedUrl.searchParams.get('status');
          const localityFilter = parsedUrl.searchParams.get('locality') || '';

          const merged = await getMergedEntitiesForType(db, type);
          const list = merged.filter((item) => {
            if (statusFilter !== null && statusFilter !== '' && statusFilter !== 'all') {
              if (String(item.status ?? 1) !== String(statusFilter)) return false;
            }
            if (localityFilter && item.locality !== localityFilter) {
              return false;
            }
            if (q) {
              const hay = [
                item.name,
                item.subTitle,
                item.shortDescription,
                item.endereco,
                item.locality,
                (item.terms?.area || []).join(' '),
                (item.terms?.linguagens || []).join(' '),
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          });

          return sendJson(res, 200, { items: list });
        }

        if (method === 'POST' && !itemId) {
          if (!requirePerm('entities.manage')) return;
          const body = await readJsonBody(req);
          if (!body.name || !String(body.name).trim()) {
            return sendJson(res, 400, { error: 'Informe o nome ou título do cadastro.' });
          }

          const merged = await getMergedEntitiesForType(db, type);
          const currentLocal = db.entities[type] || [];
          const nextId =
            Math.max(100000, ...merged.map((e) => Number(e.id) || 0)) + 1;
          const nowIso = new Date().toISOString();
          const localityText = body.endereco || body.locality || 'Sede de Jijoca';
          const statusVal = body.status !== undefined ? Number(body.status) : 1;

          const created = {
            id: nextId,
            '@entityType': type,
            ownerUserId: auth.user.id,
            ownerName: body.ownerName || auth.user.name,
            name: String(body.name).trim(),
            type: body.typeObj || { id: Number(body.type) || 1, name: body.typeName || 'Padrão' },
            shortDescription: String(body.shortDescription || '').trim(),
            longDescription: `<p>${String(body.shortDescription || '').trim()}</p>`,
            endereco: localityText.includes('Jijoca')
              ? localityText
              : `${localityText} - Jijoca de Jericoacoara/CE`,
            locality: classifyLocality({ locality: body.locality, endereco: localityText }),
            En_Municipio: 'Jijoca de Jericoacoara',
            En_Estado: 'CE',
            registrationFrom: body.registrationFrom || nowIso.slice(0, 10),
            registrationTo: body.registrationTo || '2027-01-30',
            status: statusVal,
            terms: {
              area: body.area ? [body.area] : ['Cultura Popular'],
              tag: body.tags
                ? String(body.tags)
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                : ['JijocaDeJericoacoara'],
              linguagens: [],
            },
            location: {
              lat: -2.8665,
              lng: -40.474,
              city: 'Jijoca de Jericoacoara - CE',
            },
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          db.entities[type] = [created, ...currentLocal];
          recordAudit(db, {
            actor: auth.user,
            action: 'create',
            module: type,
            targetName: created.name,
            details: `Novo ${ENTITY_SINGLE_LABELS[type].toLowerCase()} cadastrado: ${created.name} (${created.terms.area[0]})`,
          });
          writeAdminDb(db);
          return sendJson(res, 201, { item: created });
        }

        if (itemId && subAction === 'status' && method === 'PATCH') {
          if (!requirePerm('entities.approve')) return;
          const body = await readJsonBody(req);
          const existing = await getMergedSingleEntity(db, type, itemId);
          if (!existing) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }

          const nextStatus = Number(body.status);
          const localList = db.entities[type] || [];
          const idx = localList.findIndex((e) => String(e.id) === String(itemId));
          const updatedOverride = {
            ...(idx !== -1 ? localList[idx] : existing),
            id: existing.id,
            status: nextStatus,
            moderationNote: body.note || existing.moderationNote || '',
            updatedAt: new Date().toISOString(),
          };
          // Evita gravar _extractedRecord pesado dentro de admin-db.json
          delete updatedOverride._extractedRecord;

          if (idx !== -1) {
            localList[idx] = updatedOverride;
          } else {
            localList.push(updatedOverride);
          }
          db.entities[type] = localList;

          const statusVerb =
            nextStatus === 1
              ? 'aprovado/publicado'
              : nextStatus === 0
                ? 'movido para pendência'
                : 'arquivado/rejeitado';
          recordAudit(db, {
            actor: auth.user,
            action: nextStatus === 1 ? 'approve' : 'status',
            module: type,
            targetName: existing.name,
            details: `${ENTITY_SINGLE_LABELS[type]} ${statusVerb}: ${existing.name}`,
          });
          writeAdminDb(db);
          return sendJson(res, 200, { item: await getMergedSingleEntity(db, type, itemId) });
        }

        if (itemId && method === 'PUT') {
          if (!requirePerm('entities.manage')) return;
          const body = await readJsonBody(req);
          const existing = await getMergedSingleEntity(db, type, itemId);
          if (!existing) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }

          const localList = db.entities[type] || [];
          const idx = localList.findIndex((e) => String(e.id) === String(itemId));
          const endereco = body.endereco !== undefined ? body.endereco : existing.endereco;
          const updatedOverride = {
            ...(idx !== -1 ? localList[idx] : existing),
            id: existing.id,
            name: body.name !== undefined ? String(body.name).trim() : existing.name,
            shortDescription:
              body.shortDescription !== undefined
                ? String(body.shortDescription).trim()
                : existing.shortDescription,
            endereco,
            locality: body.locality || classifyLocality({ endereco }),
            status: body.status !== undefined ? Number(body.status) : existing.status,
            terms: {
              ...(existing.terms || {}),
              area: body.area ? [body.area] : existing.terms?.area || [],
            },
            updatedAt: new Date().toISOString(),
          };
          delete updatedOverride._extractedRecord;

          if (idx !== -1) {
            localList[idx] = updatedOverride;
          } else {
            localList.push(updatedOverride);
          }
          db.entities[type] = localList;

          recordAudit(db, {
            actor: auth.user,
            action: 'update',
            module: type,
            targetName: updatedOverride.name,
            details: `${ENTITY_SINGLE_LABELS[type]} atualizado: ${updatedOverride.name}`,
          });
          writeAdminDb(db);
          return sendJson(res, 200, { item: await getMergedSingleEntity(db, type, itemId) });
        }

        if (itemId && method === 'DELETE') {
          if (!requirePerm('entities.manage')) return;
          const existing = await getMergedSingleEntity(db, type, itemId);
          if (!existing) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }

          db.entities[type] = (db.entities[type] || []).filter(
            (e) => String(e.id) !== String(itemId)
          );
          const delList = db.deletedIds[type] || [];
          if (!delList.includes(String(itemId))) {
            db.deletedIds[type] = [...delList, String(itemId)];
          }

          recordAudit(db, {
            actor: auth.user,
            action: 'delete',
            module: type,
            targetName: existing.name,
            details: `${ENTITY_SINGLE_LABELS[type]} removido: ${existing.name}`,
          });
          writeAdminDb(db);
          return sendJson(res, 200, { ok: true });
        }
      }

      // Inscrições / Processos
      if (pathname === '/api/admin/registrations' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, { items: db.registrations || [] });
      }

      const regMatch = pathname.match(/^\/api\/admin\/registrations\/([^/]+)$/);
      if (regMatch && method === 'PATCH') {
        if (!requirePerm('entities.approve')) return;
        const [, regId] = regMatch;
        const body = await readJsonBody(req);
        const list = db.registrations || [];
        const idx = list.findIndex((r) => String(r.id) === String(regId));
        if (idx === -1) {
          return sendJson(res, 404, { error: 'Inscrição não encontrada.' });
        }
        list[idx] = {
          ...list[idx],
          status: body.status || list[idx].status,
          updatedAt: new Date().toISOString(),
        };
        recordAudit(db, {
          actor: auth.user,
          action: 'evaluate',
          module: 'opportunity',
          targetName: list[idx].code || list[idx].title,
          details: `Inscrição ${list[idx].code || list[idx].id} alterada para "${list[idx].status}"`,
        });
        writeAdminDb(db);
        return sendJson(res, 200, { item: list[idx] });
      }

      // Usuários
      if (pathname === '/api/admin/users' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, {
          items: (db.users || []).map(sanitizeUser),
          roles: db.roles || [],
        });
      }

      if (pathname === '/api/admin/users' && method === 'POST') {
        if (!requirePerm('users.manage')) return;
        const body = await readJsonBody(req);
        const email = (body.email || '').trim().toLowerCase();
        const name = (body.name || '').trim();
        const password = String(body.password || '1234');
        const role = body.role || 'gestor';

        if (!name || !email) {
          return sendJson(res, 400, { error: 'Nome e e-mail são obrigatórios.' });
        }
        if ((db.users || []).some((u) => u.email.toLowerCase() === email)) {
          return sendJson(res, 400, { error: 'Já existe um usuário com este e-mail.' });
        }

        const newUser = {
          id: `usr-${Date.now()}`,
          name,
          email,
          password,
          role,
          accountType: role === 'agent' || role === 'visitor' ? role : 'admin',
          department: body.department || 'Secretaria de Cultura',
          active: true,
          avatarUrl: '',
          createdAt: new Date().toISOString(),
        };
        db.users.push(newUser);
        recordAudit(db, {
          actor: auth.user,
          action: 'create',
          module: 'users',
          targetName: newUser.name,
          details: `Usuário cadastrado: ${newUser.name} (${newUser.role})`,
        });
        writeAdminDb(db);
        return sendJson(res, 201, { item: sanitizeUser(newUser) });
      }

      const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
      if (userMatch && method === 'PUT') {
        if (!requirePerm('users.manage')) return;
        const [, userId] = userMatch;
        const body = await readJsonBody(req);
        const idx = (db.users || []).findIndex((u) => String(u.id) === String(userId));
        if (idx === -1) {
          return sendJson(res, 404, { error: 'Usuário não encontrado.' });
        }
        const prev = db.users[idx];
        const isRootAdmin = prev.email.toLowerCase() === 'admin@gmail.com';
        db.users[idx] = {
          ...prev,
          name: body.name !== undefined ? String(body.name).trim() : prev.name,
          department:
            body.department !== undefined ? String(body.department).trim() : prev.department,
          role: isRootAdmin ? 'admin' : body.role || prev.role,
          active: isRootAdmin
            ? true
            : body.active !== undefined
              ? Boolean(body.active)
              : prev.active,
          ...(body.password ? { password: String(body.password) } : {}),
        };
        recordAudit(db, {
          actor: auth.user,
          action: 'update',
          module: 'users',
          targetName: db.users[idx].name,
          details: `Perfil/status atualizado: ${db.users[idx].name} (${db.users[idx].role})`,
        });
        writeAdminDb(db);
        return sendJson(res, 200, { item: sanitizeUser(db.users[idx]) });
      }

      if (userMatch && method === 'DELETE') {
        if (!requirePerm('users.manage')) return;
        const [, userId] = userMatch;
        const target = (db.users || []).find((u) => String(u.id) === String(userId));
        if (!target) {
          return sendJson(res, 404, { error: 'Usuário não encontrado.' });
        }
        if (target.email.toLowerCase() === 'admin@gmail.com') {
          return sendJson(res, 400, {
            error: 'A conta principal de administrador não pode ser excluída.',
          });
        }
        db.users = db.users.filter((u) => String(u.id) !== String(userId));
        recordAudit(db, {
          actor: auth.user,
          action: 'delete',
          module: 'users',
          targetName: target.name,
          details: `Usuário removido: ${target.email}`,
        });
        writeAdminDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // Permissões por perfil
      if (pathname === '/api/admin/permissions' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, { roles: db.roles || [] });
      }

      const roleMatch = pathname.match(/^\/api\/admin\/permissions\/([^/]+)$/);
      if (roleMatch && method === 'PUT') {
        if (!requirePerm('permissions.manage')) return;
        const [, roleId] = roleMatch;
        if (roleId === 'admin') {
          return sendJson(res, 400, {
            error: 'O perfil Administrador mantém todas as permissões do sistema.',
          });
        }
        const body = await readJsonBody(req);
        const idx = (db.roles || []).findIndex((r) => r.id === roleId);
        if (idx === -1) {
          return sendJson(res, 404, { error: 'Perfil não encontrado.' });
        }
        db.roles[idx] = {
          ...db.roles[idx],
          permissions: Array.isArray(body.permissions)
            ? body.permissions
            : db.roles[idx].permissions,
        };
        recordAudit(db, {
          actor: auth.user,
          action: 'permissions',
          module: 'permissions',
          targetName: db.roles[idx].label,
          details: `Permissões atualizadas para o perfil ${db.roles[idx].label}`,
        });
        writeAdminDb(db);
        return sendJson(res, 200, { role: db.roles[idx] });
      }

      // Relatórios
      if (pathname === '/api/admin/reports' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, await buildOverview(db));
      }

      if (pathname === '/api/admin/reports/export-log' && method === 'POST') {
        if (!requirePerm('reports.export')) return;
        const body = await readJsonBody(req);
        recordAudit(db, {
          actor: auth.user,
          action: 'export',
          module: 'reports',
          targetName: `Relatório ${(body.format || 'CSV').toUpperCase()}`,
          details: `Exportação realizada em formato ${(body.format || 'CSV').toUpperCase()} (${body.scope || 'Geral'})`,
        });
        writeAdminDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // Auditoria
      if (pathname === '/api/admin/audit' && method === 'GET') {
        if (!requirePerm('audit.view')) return;
        const moduleFilter = parsedUrl.searchParams.get('module') || '';
        const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
        const logs = (db.auditLogs || []).filter((log) => {
          if (moduleFilter && log.module !== moduleFilter) return false;
          if (q) {
            const hay = `${log.actorName} ${log.action} ${log.module} ${log.targetName} ${log.details}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return sendJson(res, 200, { items: logs });
      }

      return sendJson(res, 404, { error: 'Endpoint administrativo não encontrado.' });
    } catch (err) {
      return sendJson(res, 500, {
        error: err.message || 'Erro interno no servidor de dados culturais.',
      });
    }
  };
}

export function adminBackendVitePlugin() {
  const middleware = createAdminMiddleware();
  return {
    name: 'mapadacultura-unified-data-and-admin',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.ADMIN_PORT || 8787);
  const middleware = createAdminMiddleware();
  const server = http.createServer((req, res) => middleware(req, res));
  server.listen(port, () => {
    console.log(`[MapaDaCulturaBackend] Rodando em http://localhost:${port}/api`);
  });
}
