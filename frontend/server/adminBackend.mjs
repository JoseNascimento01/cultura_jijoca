import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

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
  registrations: [],
  auditLogs: [],
};

export function readAdminDb() {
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
      sessions: parsed.sessions || {},
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : structuredClone(DEFAULT_DB.users),
      roles: Array.isArray(parsed.roles) && parsed.roles.length > 0 ? parsed.roles : structuredClone(DEFAULT_DB.roles),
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

function classifyLocality(item) {
  const raw = `${item?.locality || ''} ${item?.endereco || ''} ${item?.location?.city || ''}`.toLowerCase();
  if (raw.includes('vila de jericoacoara') || raw.includes('jeri') && !raw.includes('jijoca de jericoacoara')) {
    return 'Vila de Jericoacoara';
  }
  if (raw.includes('vila') && raw.includes('jericoacoara')) {
    return 'Vila de Jericoacoara';
  }
  if (raw.includes('paraiso') || raw.includes('paraíso') || raw.includes('lagoa')) {
    return 'Lagoa do Paraíso';
  }
  if (
    raw.includes('borges') ||
    raw.includes('baixio') ||
    raw.includes('córrego') ||
    raw.includes('corrego') ||
    raw.includes('comunidade') ||
    raw.includes('mangue') ||
    raw.includes('serrote')
  ) {
    return 'Comunidades';
  }
  if (raw.includes('sede') || raw.includes('centro') || raw.trim().length > 0) {
    return 'Sede de Jijoca';
  }
  return 'Sede de Jijoca';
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
      if (data.length > 2_000_000) {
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
      } catch (err) {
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
  const user = (db.users || []).find((u) => String(u.id) === String(session.userId) && u.active !== false);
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

function buildOverview(db, query = '') {
  const q = (query || '').trim().toLowerCase();
  const matchesQuery = (item, typeLabel = '') => {
    if (!q) return true;
    const hay = `${item?.name || ''} ${item?.title || ''} ${item?.shortDescription || ''} ${item?.endereco || ''} ${item?.locality || ''} ${typeLabel}`.toLowerCase();
    return hay.includes(q);
  };

  const indicators = {};
  let totalEntities = 0;
  const allFlat = [];

  for (const type of ENTITY_TYPES) {
    const rawList = Array.isArray(db.entities[type]) ? db.entities[type] : [];
    const filteredList = rawList.filter((it) => matchesQuery(it, ENTITY_LABELS[type]));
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
        allFlat.push({ ...item, '@entityType': type });
      }
    }
  }

  // Distribuição por Localidade (dados reais)
  const localityBuckets = {
    'Sede de Jijoca': 0,
    'Vila de Jericoacoara': 0,
    'Lagoa do Paraíso': 0,
    Comunidades: 0,
  };
  for (const item of allFlat) {
    const loc = classifyLocality(item);
    localityBuckets[loc] = (localityBuckets[loc] || 0) + 1;
  }

  const byLocality = Object.entries(localityBuckets).map(([locality, count]) => ({
    locality,
    count,
  }));

  // Distribuição por Categoria / Módulo (dados reais)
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

  // Distribuição por Área Cultural (dados reais)
  const areaCounts = {};
  for (const item of allFlat) {
    const areas = item?.terms?.area || (item?.area ? [item.area] : []);
    for (const a of areas) {
      if (!a) continue;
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
      proponent: item.ownerName || item.responsible || 'Cadastro Municipal',
      typeLabel: ENTITY_LABELS[item['@entityType']] || item['@entityType'],
      singleLabel: ENTITY_SINGLE_LABELS[item['@entityType']] || item['@entityType'],
      locality: classifyLocality(item),
      endereco: item.endereco || '',
      shortDescription: item.shortDescription || '',
      area: (item.terms?.area || [])[0] || item.area || '',
      createdAt: item.createdAt || null,
      status: Number(item.status ?? 0),
    }));

  // Inscrições e Projetos em Andamento
  const registrations = (db.registrations || []).filter((r) => matchesQuery(r, 'Inscrição'));
  const activeProjects = (db.entities.project || []).filter(
    (p) => Number(p.status ?? 1) >= 0 && matchesQuery(p, 'Projetos')
  );
  const ongoingRegistrations = registrations.filter(
    (r) => r.status === 'Enviada' || r.status === 'Em avaliação' || r.status === 'Pendente'
  );
  const evaluatedRegistrations = registrations.filter(
    (r) => r.status === 'Aprovada' || r.status === 'Inabilitada' || r.status === 'Concluída'
  );
  const ongoingTotal = ongoingRegistrations.length + activeProjects.length;
  const totalTrackedProcesses = registrations.length + activeProjects.length;
  const completedOrPublished =
    evaluatedRegistrations.length +
    activeProjects.filter((p) => Number(p.status ?? 1) === 1).length;
  const progressPercent =
    totalTrackedProcesses > 0
      ? Math.min(100, Math.round((completedOrPublished / totalTrackedProcesses) * 100))
      : 0;

  // Atividades Recentes reais (do log de auditoria)
  const recentActivities = (db.auditLogs || [])
    .filter((log) => !q || `${log.targetName} ${log.details} ${log.module} ${log.actorName}`.toLowerCase().includes(q))
    .slice(0, 10);

  // Notificações reais baseadas em pendências e inscrições em aberto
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
  return async function adminMiddleware(req, res, next) {
    const rawUrl = req.url || '';
    if (!rawUrl.startsWith('/api/admin')) {
      if (next) return next();
      return sendJson(res, 404, { error: 'Rota não encontrada.' });
    }

    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/api/admin';
    const method = (req.method || 'GET').toUpperCase();

    try {
      const db = readAdminDb();

      // 1. Login administrativo / unificado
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

      // Todas as rotas abaixo exigem autenticação validada no backend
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

      // Sessão atual e permissões
      if (pathname === '/api/admin/auth/me' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, {
          user: sanitizeUser(auth.user),
          permissions: auth.permissions,
        });
      }

      // Logout
      if (pathname === '/api/admin/auth/logout' && method === 'POST') {
        delete db.sessions[auth.token];
        writeAdminDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // Sincronização incremental de registros existentes no navegador (sem dados inventados)
      if (pathname === '/api/admin/sync' && method === 'POST') {
        if (!requirePerm('dashboard.view')) return;
        const body = await readJsonBody(req);
        let changed = false;

        if (body.entities && typeof body.entities === 'object') {
          for (const type of ENTITY_TYPES) {
            const incoming = Array.isArray(body.entities[type]) ? body.entities[type] : [];
            const current = Array.isArray(db.entities[type]) ? db.entities[type] : [];
            const existingIds = new Set(current.map((e) => String(e.id)));
            for (const item of incoming) {
              if (item && item.id !== undefined && !existingIds.has(String(item.id))) {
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
          const existingCodes = new Set((db.registrations || []).map((r) => String(r.id || r.code)));
          for (const r of body.registrations) {
            const key = String(r?.id || r?.code || '');
            if (key && !existingCodes.has(key)) {
              db.registrations.push(r);
              existingCodes.add(key);
              changed = true;
            }
          }
        }

        if (changed) {
          writeAdminDb(db);
        }
        return sendJson(res, 200, { ok: true, synced: changed });
      }

      // Overview / Dashboard
      if (pathname === '/api/admin/overview' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        const q = parsedUrl.searchParams.get('q') || '';
        return sendJson(res, 200, buildOverview(db, q));
      }

      // Entidades: /api/admin/entities/:type (e /:id, /:id/status)
      const entityMatch = pathname.match(/^\/api\/admin\/entities\/([a-z]+)(?:\/([^/]+))?(?:\/(status))?$/);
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

          const list = (db.entities[type] || [])
            .filter((item) => {
              if (statusFilter !== null && statusFilter !== '' && statusFilter !== 'all') {
                if (String(item.status ?? 1) !== String(statusFilter)) return false;
              }
              if (localityFilter && classifyLocality(item) !== localityFilter) {
                return false;
              }
              if (q) {
                const hay = `${item.name || ''} ${item.shortDescription || ''} ${item.endereco || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            })
            .map((item) => ({
              ...item,
              locality: classifyLocality(item),
            }));

          return sendJson(res, 200, { items: list });
        }

        if (method === 'POST' && !itemId) {
          if (!requirePerm('entities.manage')) return;
          const body = await readJsonBody(req);
          if (!body.name || !String(body.name).trim()) {
            return sendJson(res, 400, { error: 'Informe o nome ou título do cadastro.' });
          }

          const current = db.entities[type] || [];
          const nextId =
            Math.max(0, ...current.map((e) => Number(e.id) || 0)) + 1;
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
            locality: classifyLocality({ endereco: localityText }),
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
            },
            location: {
              lat: -2.8665,
              lng: -40.474,
              city: 'Jijoca de Jericoacoara - CE',
            },
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          db.entities[type] = [created, ...current];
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
          const list = db.entities[type] || [];
          const idx = list.findIndex((e) => String(e.id) === String(itemId));
          if (idx === -1) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }
          const nextStatus = Number(body.status);
          list[idx] = {
            ...list[idx],
            status: nextStatus,
            moderationNote: body.note || list[idx].moderationNote || '',
            updatedAt: new Date().toISOString(),
          };
          const statusVerb =
            nextStatus === 1 ? 'aprovado/publicado' : nextStatus === 0 ? 'movido para pendência' : 'arquivado/rejeitado';
          recordAudit(db, {
            actor: auth.user,
            action: nextStatus === 1 ? 'approve' : 'status',
            module: type,
            targetName: list[idx].name,
            details: `${ENTITY_SINGLE_LABELS[type]} ${statusVerb}: ${list[idx].name}`,
          });
          writeAdminDb(db);
          return sendJson(res, 200, { item: list[idx] });
        }

        if (itemId && method === 'PUT') {
          if (!requirePerm('entities.manage')) return;
          const body = await readJsonBody(req);
          const list = db.entities[type] || [];
          const idx = list.findIndex((e) => String(e.id) === String(itemId));
          if (idx === -1) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }
          const prev = list[idx];
          const endereco = body.endereco !== undefined ? body.endereco : prev.endereco;
          const updated = {
            ...prev,
            name: body.name !== undefined ? String(body.name).trim() : prev.name,
            shortDescription:
              body.shortDescription !== undefined ? String(body.shortDescription).trim() : prev.shortDescription,
            endereco,
            locality: classifyLocality({ endereco }),
            status: body.status !== undefined ? Number(body.status) : prev.status,
            terms: {
              ...(prev.terms || {}),
              area: body.area ? [body.area] : prev.terms?.area || ['Cultura Popular'],
            },
            updatedAt: new Date().toISOString(),
          };
          list[idx] = updated;
          recordAudit(db, {
            actor: auth.user,
            action: 'update',
            module: type,
            targetName: updated.name,
            details: `${ENTITY_SINGLE_LABELS[type]} atualizado: ${updated.name}`,
          });
          writeAdminDb(db);
          return sendJson(res, 200, { item: updated });
        }

        if (itemId && method === 'DELETE') {
          if (!requirePerm('entities.manage')) return;
          const list = db.entities[type] || [];
          const target = list.find((e) => String(e.id) === String(itemId));
          if (!target) {
            return sendJson(res, 404, { error: 'Registro não encontrado.' });
          }
          db.entities[type] = list.filter((e) => String(e.id) !== String(itemId));
          recordAudit(db, {
            actor: auth.user,
            action: 'delete',
            module: type,
            targetName: target.name,
            details: `${ENTITY_SINGLE_LABELS[type]} removido: ${target.name}`,
          });
          writeAdminDb(db);
          return sendJson(res, 200, { ok: true });
        }
      }

      // Inscrições / Processos: /api/admin/registrations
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

      // Usuários: /api/admin/users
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
        // Garante que o admin principal nunca perca perfil admin nem fique desativado acidentalmente
        const isRootAdmin = prev.email.toLowerCase() === 'admin@gmail.com';
        db.users[idx] = {
          ...prev,
          name: body.name !== undefined ? String(body.name).trim() : prev.name,
          department: body.department !== undefined ? String(body.department).trim() : prev.department,
          role: isRootAdmin ? 'admin' : body.role || prev.role,
          active: isRootAdmin ? true : body.active !== undefined ? Boolean(body.active) : prev.active,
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
          return sendJson(res, 400, { error: 'A conta principal de administrador não pode ser excluída.' });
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

      // Permissões por perfil: /api/admin/permissions
      if (pathname === '/api/admin/permissions' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, { roles: db.roles || [] });
      }

      const roleMatch = pathname.match(/^\/api\/admin\/permissions\/([^/]+)$/);
      if (roleMatch && method === 'PUT') {
        if (!requirePerm('permissions.manage')) return;
        const [, roleId] = roleMatch;
        if (roleId === 'admin') {
          return sendJson(res, 400, { error: 'O perfil Administrador mantém todas as permissões do sistema.' });
        }
        const body = await readJsonBody(req);
        const idx = (db.roles || []).findIndex((r) => r.id === roleId);
        if (idx === -1) {
          return sendJson(res, 404, { error: 'Perfil não encontrado.' });
        }
        db.roles[idx] = {
          ...db.roles[idx],
          permissions: Array.isArray(body.permissions) ? body.permissions : db.roles[idx].permissions,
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

      // Relatórios + registro de exportação
      if (pathname === '/api/admin/reports' && method === 'GET') {
        if (!requirePerm('dashboard.view')) return;
        return sendJson(res, 200, buildOverview(db));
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
      return sendJson(res, 500, { error: err.message || 'Erro interno no servidor administrativo.' });
    }
  };
}

export function adminBackendVitePlugin() {
  const middleware = createAdminMiddleware();
  return {
    name: 'mapadacultura-admin-backend',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

// Permite execução standalone opcional: `node frontend/server/adminBackend.mjs`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.ADMIN_PORT || 8787);
  const middleware = createAdminMiddleware();
  const server = http.createServer((req, res) => middleware(req, res));
  server.listen(port, () => {
    console.log(`[AdminBackend] Rodando em http://localhost:${port}/api/admin`);
  });
}
