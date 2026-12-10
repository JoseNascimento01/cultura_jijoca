/**
 * Sistema de Avaliação — Mapa Cultural de Jijoca de Jericoacoara
 *
 * Frente A: avaliação pública (estrelas + comentário) de Agentes, Eventos, Espaços e Projetos.
 * Frente B: avaliação técnica / parecer de mérito de Oportunidades e Editais.
 *
 * Persistência: coleções em `admin-db.json` espelhando as tabelas do modelo relacional
 * (ver `database/schema_avaliacoes.sql`):
 *   reviews               -> avaliacoes_entidades
 *   criteria              -> edital_criterios
 *   technicalEvaluations  -> inscricao_avaliacoes
 *   technicalScores       -> inscricao_avaliacao_notas
 *   inscricoes            -> inscrições formais em editais (com usuário autenticado)
 */
import crypto from 'node:crypto';

const TIPO_TO_ENTITY = {
  agente: 'agent',
  evento: 'event',
  espaco: 'space',
  projeto: 'project',
};
const TIPO_LABEL = {
  agente: 'Agente',
  evento: 'Evento',
  espaco: 'Espaço',
  projeto: 'Projeto',
};

const PAGE_SIZE = 10;
const MAX_COMMENT = 500;
const MAX_PARECER = 4000;
const MAX_CRITERIA = 15;
const PARECER_STATUS = ['Habilitado', 'Inabilitado', 'Recomendado', 'Não Recomendado'];
const REVIEW_STATUS = ['aprovada', 'pendente', 'oculta'];
const STAFF_ROLES = ['admin', 'gestor', 'avaliador'];

export const REVIEW_PERMISSIONS = {
  admin: ['reviews.moderate', 'evaluations.manage'],
  gestor: ['reviews.moderate', 'evaluations.manage'],
  avaliador: ['evaluations.perform'],
};

/* ------------------------------------------------------------------ *
 * Estrutura de dados / migração leve do admin-db.json
 * ------------------------------------------------------------------ */
export function ensureReviewCollections(db) {
  db.reviews = Array.isArray(db.reviews) ? db.reviews : [];
  db.criteria = Array.isArray(db.criteria) ? db.criteria : [];
  db.inscricoes = Array.isArray(db.inscricoes) ? db.inscricoes : [];
  db.technicalEvaluations = Array.isArray(db.technicalEvaluations) ? db.technicalEvaluations : [];
  db.technicalScores = Array.isArray(db.technicalScores) ? db.technicalScores : [];
  db.resultsPublished =
    db.resultsPublished && typeof db.resultsPublished === 'object' ? db.resultsPublished : {};
  db.settings = db.settings && typeof db.settings === 'object' ? db.settings : {};
  db.settings.reviews = {
    commentRequired: false,
    moderationRequired: false,
    ...(db.settings.reviews || {}),
  };
  return db;
}

export function upgradeReviewRoles(db) {
  for (const role of db.roles || []) {
    const extra = REVIEW_PERMISSIONS[role.id];
    if (!extra) continue;
    const set = new Set(role.permissions || []);
    for (const p of extra) set.add(p);
    role.permissions = Array.from(set);
  }
  return db;
}

/** Contas de teste (não são agentes reais da base cultural). */
export function seedTestUsers(db) {
  const users = db.users || [];
  const has = (email) => users.some((u) => String(u.email).toLowerCase() === email);
  if (!has('agente@gmail.com')) {
    users.push({
      id: 'agent-test-1',
      name: 'José',
      email: 'agente@gmail.com',
      password: '1234',
      role: 'agent',
      accountType: 'agent',
      agentKind: 'individual',
      area: 'Cultura Popular',
      bio: 'Agente cultural de teste da plataforma Mapa da Cultura de Jijoca de Jericoacoara.',
      department: 'Comunidade Cultural',
      linkedEventIds: ['6996'],
      active: true,
      avatarUrl: '',
      createdAt: '2026-12-08T21:00:00.000Z',
    });
  } else {
    const ag = users.find((u) => String(u.email).toLowerCase() === 'agente@gmail.com');
    if (ag) {
      const linked = new Set((ag.linkedEventIds || []).map(String));
      linked.add('6996');
      ag.linkedEventIds = Array.from(linked);
    }
  }
  // Garante vínculo do evento 6996 ao agente@gmail.com sem oportunidades vinculadas
  db.entities = db.entities || {};
  db.entities.event = Array.isArray(db.entities.event) ? db.entities.event : [];
  const hasEv6996 = db.entities.event.some((e) => String(e.id) === '6996');
  if (!hasEv6996) {
    db.entities.event.push({
      id: 6996,
      '@entityType': 'event',
      name: 'Música ao vivo MPB, Samba, Forró, Música latino-americana, Música internacional',
      ownerUserId: 'agent-test-1',
      ownerEmail: 'agente@gmail.com',
      status: 1,
    });
  }
  if (!has('avaliador@gmail.com')) {
    users.push({
      id: 'evaluator-test-1',
      name: 'Avaliador de Teste',
      email: 'avaliador@gmail.com',
      password: '1234',
      role: 'avaliador',
      accountType: 'avaliador',
      department: 'Secretaria de Cultura',
      active: true,
      avatarUrl: '',
      createdAt: '2026-12-09T08:00:00.000Z',
    });
  }
  db.users = users;
  return db;
}

/* ------------------------------------------------------------------ *
 * Utilidades
 * ------------------------------------------------------------------ */
function sanitizeText(raw, max) {
  return String(raw ?? '')
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, max);
}

const roleOf = (user) => user?.role || user?.accountType || 'visitor';
const hasPerm = (auth, perm) => Boolean(auth?.permissions?.includes(perm));
const round = (n, d = 2) => Math.round((Number(n) + Number.EPSILON) * 10 ** d) / 10 ** d;
const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function isVisitorUser(user) {
  const role = roleOf(user);
  if (STAFF_ROLES.includes(role)) return false;
  if (['agent', 'individual', 'coletivo', 'collective'].includes(role)) return false;
  return !(String(user.area || '').trim() && String(user.bio || '').trim());
}

function parseTimestamp(raw) {
  if (!raw) return null;
  if (typeof raw === 'object' && raw.date) {
    const t = Date.parse(String(raw.date).replace(' ', 'T'));
    return Number.isNaN(t) ? null : t;
  }
  const t = Date.parse(String(raw));
  return Number.isNaN(t) ? null : t;
}

function eventStartTimestamp(entity) {
  const occ = Array.isArray(entity?.occurrences) ? entity.occurrences[0] : null;
  const candidates = [
    occ?.startsAt,
    occ?.rule?.startsOn,
    entity?.startsAt,
    entity?.startDate,
    entity?.registrationFrom,
  ];
  for (const c of candidates) {
    const t = parseTimestamp(c);
    if (t !== null) return t;
  }
  return null;
}

function isOwnEntity(entity, user, tipo) {
  const mine = new Set(
    [user.id, user.agentId, user.profileId].filter((v) => v !== undefined && v !== null).map(String)
  );
  const email = String(user.email || '').toLowerCase();

  const ownerIds = [
    entity.ownerUserId,
    entity.ownerEntity?.id,
    entity.owner?.id,
    entity.agentId,
    entity.ownerAgentId,
  ].filter((v) => v !== undefined && v !== null);
  if (ownerIds.some((v) => mine.has(String(v)))) return true;

  if (tipo === 'agente' && mine.has(String(entity.id))) return true;

  const emails = [entity.emailPublico, entity.emailPrivado, entity.email, entity.ownerEmail]
    .filter(Boolean)
    .map((e) => String(e).toLowerCase());
  return Boolean(email) && emails.includes(email);
}

function summarize(list) {
  const total = list.length;
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of list) {
    distribution[r.nota] = (distribution[r.nota] || 0) + 1;
    sum += r.nota;
  }
  const dist = {};
  for (const star of [5, 4, 3, 2, 1]) {
    dist[star] = {
      count: distribution[star],
      percent: total ? round((distribution[star] / total) * 100, 1) : 0,
    };
  }
  return { average: total ? round(sum / total, 2) : 0, total, distribution: dist };
}

/* ------------------------------------------------------------------ *
 * Avaliação técnica: cálculo ponderado
 * ------------------------------------------------------------------ */
export function computeWeightedScore(criteria, notasMap) {
  const totalWeight = criteria.reduce((acc, c) => acc + Number(c.peso || 0), 0);
  if (!criteria.length || totalWeight <= 0) return 0;
  let acc = 0;
  for (const c of criteria) {
    const max = Number(c.notaMaxima || 10) || 10;
    const nota = Math.min(Math.max(Number(notasMap?.[c.id] ?? 0), 0), max);
    acc += (nota / max) * Number(c.peso || 0);
  }
  return round((acc / totalWeight) * 10, 2);
}

function criteriaOf(db, oppId) {
  return db.criteria
    .filter((c) => String(c.oportunidadeId) === String(oppId))
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
    .map((c) => ({
      id: c.id,
      nome: c.nome,
      descricao: c.descricao || '',
      peso: c.peso,
      notaMaxima: c.notaMaxima,
      ordem: c.ordem ?? 0,
    }));
}

function scoresOf(db, evaluationId) {
  const map = {};
  for (const s of db.technicalScores) {
    if (s.inscricaoAvaliacaoId === evaluationId) map[s.criterioId] = s.nota;
  }
  return map;
}

function hasConflict(user, insc) {
  if (!user || !insc) return false;
  if (String(user.id) === String(insc.userId)) return true;
  const a = String(user.email || '').toLowerCase();
  const b = String(insc.userEmail || '').toLowerCase();
  return Boolean(a) && a === b;
}

function evaluationsFor(db, inscricaoId) {
  return db.technicalEvaluations.filter((e) => e.inscricaoId === inscricaoId);
}

function inscricaoAverage(db, inscricaoId) {
  const done = evaluationsFor(db, inscricaoId).filter((e) => e.concluida);
  if (!done.length) return null;
  return round(done.reduce((acc, e) => acc + Number(e.notaFinal || 0), 0) / done.length, 2);
}

function syncRegistrationStatus(db, insc) {
  const published = db.resultsPublished[String(insc.opportunityId)];
  let label = 'Enviada';
  if (published && insc.finalStatus) {
    label =
      insc.finalStatus === 'Selecionado'
        ? 'Aprovada'
        : insc.finalStatus === 'Suplente'
          ? 'Concluída'
          : 'Inabilitada';
  } else if (evaluationsFor(db, insc.id).length > 0) {
    label = 'Em avaliação';
  }
  insc.status = label;
  const reg = (db.registrations || []).find((r) => String(r.id) === String(insc.id));
  if (reg) reg.status = label;
}

/* ------------------------------------------------------------------ *
 * Roteador principal
 * ------------------------------------------------------------------ */
/**
 * @returns {Promise<boolean>} true quando a rota foi tratada.
 */
export async function handleReviewRoutes(ctx) {
  const { req, res, pathname, method, parsedUrl, db } = ctx;
  const {
    authenticateRequest,
    readJsonBody,
    sendJson,
    writeAdminDb,
    recordAudit,
    getMergedSingleEntity,
    getPermissionsForRole,
    sanitizeUser,
  } = ctx.helpers;

  const isReviewRoute =
    pathname === '/api/auth/register' ||
    pathname === '/api/auth/profile' ||
    pathname.startsWith('/api/avaliacoes') ||
    pathname.startsWith('/api/oportunidades/') ||
    pathname === '/api/inscricoes' ||
    pathname.startsWith('/api/inscricoes/') ||
    pathname.startsWith('/api/painel/') ||
    pathname === '/api/admin/reviews' ||
    pathname.startsWith('/api/admin/reviews/') ||
    pathname.startsWith('/api/admin/opportunities/');

  if (!isReviewRoute) return false;

  ensureReviewCollections(db);
  const auth = authenticateRequest(req, db);

  const requireAuth = () => {
    if (!auth) throw new HttpError(401, 'Faça login para continuar.', 'unauthenticated');
    return auth;
  };
  const requirePermission = (perm) => {
    requireAuth();
    if (!hasPerm(auth, perm)) {
      throw new HttpError(403, `Acesso negado: seu perfil não possui a permissão "${perm}".`, 'forbidden');
    }
  };

  const fail = (err) => {
    if (err instanceof HttpError) {
      sendJson(res, err.status, { error: err.message, code: err.code || null });
    } else {
      sendJson(res, 500, { error: err?.message || 'Erro interno.' });
    }
    return true;
  };

  const audit = (action, module, targetName, details) => {
    recordAudit(db, { actor: auth?.user, action, module, targetName, details });
  };

  const loadOpportunity = async (id) => {
    const opp = await getMergedSingleEntity(db, 'opportunity', id);
    if (!opp) throw new HttpError(404, 'Edital não encontrado.', 'not_found');
    return opp;
  };

  const parseTipoAndId = (tipoRaw, idRaw) => {
    const tipo = String(tipoRaw || '').toLowerCase();
    if (!TIPO_TO_ENTITY[tipo]) {
      throw new HttpError(422, 'Tipo de entidade inválido. Use agente, evento, espaco ou projeto.');
    }
    const id = String(idRaw ?? '').trim();
    if (!id) throw new HttpError(422, 'Identificador da entidade é obrigatório.');
    return { tipo, id };
  };

  /** Verifica elegibilidade do usuário para avaliar publicamente a entidade. */
  const evaluateEligibility = async (user, tipo, id) => {
    if (!user) return { allowed: false, code: 'login_required', reason: 'Faça login para avaliar.' };
    const entity = await getMergedSingleEntity(db, TIPO_TO_ENTITY[tipo], id);
    if (!entity) return { allowed: false, code: 'not_found', reason: 'Registro não encontrado.' };
    if (isOwnEntity(entity, user, tipo)) {
      return {
        allowed: false,
        code: 'own_entity',
        reason: 'Você não pode avaliar o próprio perfil ou entidades sob sua titularidade.',
      };
    }
    if (tipo === 'evento') {
      const start = eventStartTimestamp(entity);
      if (start !== null && start > Date.now()) {
        return {
          allowed: false,
          code: 'event_not_started',
          reason: 'Este evento ainda não ocorreu. A avaliação será liberada após o início.',
        };
      }
    }
    return { allowed: true, entity };
  };

  const validateReviewPayload = (body, { partial = false } = {}) => {
    const out = {};
    if (!partial || body.nota !== undefined) {
      const nota = Number(body.nota);
      if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
        throw new HttpError(422, 'A nota deve ser um número inteiro de 1 a 5.');
      }
      out.nota = nota;
    }
    if (!partial || body.comentario !== undefined) {
      const comentario = sanitizeText(body.comentario, MAX_COMMENT + 1);
      if (comentario.length > MAX_COMMENT) {
        throw new HttpError(422, `O comentário deve ter no máximo ${MAX_COMMENT} caracteres.`);
      }
      if (db.settings.reviews.commentRequired && !comentario) {
        throw new HttpError(422, 'O comentário é obrigatório.');
      }
      out.comentario = comentario;
    }
    return out;
  };

  const publicReview = (r, viewerId) => {
    const author = (db.users || []).find((u) => String(u.id) === String(r.usuarioId));
    return {
      id: r.id,
      nota: r.nota,
      comentario: r.comentario,
      criadoEm: r.criadoEm,
      atualizadoEm: r.atualizadoEm,
      editada: r.atualizadoEm && r.atualizadoEm !== r.criadoEm,
      autor: author?.name || 'Usuário da plataforma',
      minha: viewerId !== undefined && String(r.usuarioId) === String(viewerId),
      status: r.status,
    };
  };

  try {
    /* ============================ AUTH PÚBLICA ============================ */
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = sanitizeText(body.name, 120);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!name || !email || !password) {
        throw new HttpError(422, 'Preencha nome, e-mail e senha.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(422, 'E-mail inválido.');
      if (password.length < 4) throw new HttpError(422, 'A senha deve ter pelo menos 4 caracteres.');

      let user = (db.users || []).find((u) => String(u.email).toLowerCase() === email);
      if (user) {
        if (String(user.password) !== password) {
          throw new HttpError(409, 'Este e-mail já está cadastrado.', 'email_exists');
        }
        if (user.active === false) throw new HttpError(403, 'Conta desativada pelo administrador.');
      } else {
        const wantsAgent = ['agent', 'individual', 'coletivo', 'collective'].includes(
          String(body.accountType || '')
        );
        user = {
          // Mantém o id local (Date.now) para preservar a titularidade de cadastros locais.
          id:
            /^\d{12,}$/.test(String(body.id ?? '')) &&
            !(db.users || []).some((u) => String(u.id) === String(body.id))
              ? Number(body.id)
              : newId('usr'),
          name,
          email,
          password,
          role: wantsAgent ? 'agent' : 'visitor',
          accountType: wantsAgent ? 'agent' : 'visitor',
          agentKind: sanitizeText(body.agentKind || 'individual', 20),
          area: sanitizeText(body.area, 120),
          bio: sanitizeText(body.bio, 1000),
          department: 'Comunidade Cultural',
          active: true,
          avatarUrl: '',
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);
      }
      const token = crypto.randomBytes(24).toString('hex');
      db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() };
      writeAdminDb(db);
      return sendJson(res, 200, {
        token,
        user: sanitizeUser(user),
        permissions: getPermissionsForRole(db, roleOf(user)),
      });
    }

    if (pathname === '/api/auth/profile' && method === 'PATCH') {
      requireAuth();
      const body = await readJsonBody(req);
      const user = auth.user;
      if (body.name !== undefined) user.name = sanitizeText(body.name, 120) || user.name;
      if (body.area !== undefined) user.area = sanitizeText(body.area, 120);
      if (body.bio !== undefined) user.bio = sanitizeText(body.bio, 1000);
      if (
        !STAFF_ROLES.includes(roleOf(user)) &&
        roleOf(user) === 'visitor' &&
        String(user.area || '').trim() &&
        String(user.bio || '').trim()
      ) {
        user.role = 'agent';
        user.accountType = 'agent';
      }
      writeAdminDb(db);
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        permissions: getPermissionsForRole(db, roleOf(user)),
      });
    }

    /* ======================= FRENTE A — AVALIAÇÃO PÚBLICA ======================= */
    if (pathname === '/api/avaliacoes/minhas' && method === 'GET') {
      requireAuth();
      const sp = parsedUrl.searchParams;
      const tipoFilter = String(sp.get('tipo') || '').toLowerCase();
      const q = String(sp.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);

      const allMine = db.reviews
        .filter((r) => String(r.usuarioId) === String(auth.user.id))
        .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));

      const summaryAll = summarize(allMine);
      const byCategory = { agente: 0, evento: 0, espaco: 0, projeto: 0 };
      for (const r of allMine) {
        if (byCategory[r.entidadeTipo] !== undefined) byCategory[r.entidadeTipo] += 1;
      }

      const singlePaths = {
        agente: 'agente',
        evento: 'evento',
        espaco: 'espaco',
        projeto: 'projeto',
      };
      const fullTypeLabels = {
        agente: 'Agente Cultural',
        evento: 'Evento',
        espaco: 'Espaço Cultural',
        projeto: 'Projeto',
      };

      const nameCache = new Map();
      const getEntName = async (r) => {
        const key = `${r.entidadeTipo}:${r.entidadeId}`;
        if (!nameCache.has(key)) {
          const ent = await getMergedSingleEntity(db, TIPO_TO_ENTITY[r.entidadeTipo], r.entidadeId);
          nameCache.set(key, ent?.name || `${TIPO_LABEL[r.entidadeTipo] || r.entidadeTipo} #${r.entidadeId}`);
        }
        return nameCache.get(key);
      };

      const filtered = [];
      for (const r of allMine) {
        if (tipoFilter && r.entidadeTipo !== tipoFilter) continue;
        const entidadeNome = await getEntName(r);
        if (q && !`${entidadeNome} ${r.comentario || ''}`.toLowerCase().includes(q)) continue;
        filtered.push({
          id: r.id,
          entidade_tipo: r.entidadeTipo,
          tipoLabel: fullTypeLabels[r.entidadeTipo] || TIPO_LABEL[r.entidadeTipo] || r.entidadeTipo,
          entidade_id: r.entidadeId,
          entidade_nome: entidadeNome,
          singleUrl: `/${singlePaths[r.entidadeTipo] || 'agente'}/${r.entidadeId}`,
          nota: r.nota,
          comentario: r.comentario || '',
          status: r.status,
          criado_em: r.criadoEm,
          atualizado_em: r.atualizadoEm,
          editada: Boolean(r.atualizadoEm && r.atualizadoEm !== r.criadoEm),
        });
      }

      const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      const safePage = Math.min(page, totalPages);
      return sendJson(res, 200, {
        summary: {
          total: allMine.length,
          average: summaryAll.average,
          byCategory,
        },
        items: filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
        totalFiltered: filtered.length,
        page: safePage,
        totalPages,
        pageSize: PAGE_SIZE,
      });
    }

    if (pathname === '/api/avaliacoes/resumos' && method === 'GET') {
      const tipo = String(parsedUrl.searchParams.get('tipo') || '').toLowerCase();
      if (!TIPO_TO_ENTITY[tipo]) throw new HttpError(422, 'Tipo de entidade inválido.');
      const grouped = {};
      for (const r of db.reviews) {
        if (r.entidadeTipo !== tipo || r.status !== 'aprovada') continue;
        (grouped[r.entidadeId] = grouped[r.entidadeId] || []).push(r);
      }
      const resumos = {};
      for (const [id, list] of Object.entries(grouped)) {
        const s = summarize(list);
        resumos[id] = { average: s.average, total: s.total };
      }
      return sendJson(res, 200, { tipo, resumos });
    }

    if (pathname === '/api/avaliacoes' && method === 'GET') {
      const { tipo, id } = parseTipoAndId(
        parsedUrl.searchParams.get('tipo'),
        parsedUrl.searchParams.get('id')
      );
      const page = Math.max(1, parseInt(parsedUrl.searchParams.get('page') || '1', 10) || 1);
      const approved = db.reviews
        .filter((r) => r.entidadeTipo === tipo && String(r.entidadeId) === id && r.status === 'aprovada')
        .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
      const summary = summarize(approved);
      const totalPages = Math.max(1, Math.ceil(approved.length / PAGE_SIZE));
      const safePage = Math.min(page, totalPages);
      const items = approved
        .slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
        .map((r) => publicReview(r, auth?.user?.id));

      let mine = null;
      let eligibility = { allowed: false, code: 'login_required', reason: 'Faça login para avaliar.' };
      if (auth) {
        const own = db.reviews.find(
          (r) =>
            r.entidadeTipo === tipo &&
            String(r.entidadeId) === id &&
            String(r.usuarioId) === String(auth.user.id)
        );
        mine = own ? publicReview(own, auth.user.id) : null;
        const elig = await evaluateEligibility(auth.user, tipo, id);
        eligibility = { allowed: elig.allowed, code: elig.code || null, reason: elig.reason || null };
      }
      return sendJson(res, 200, {
        tipo,
        id,
        summary,
        items,
        page: safePage,
        totalPages,
        pageSize: PAGE_SIZE,
        mine,
        eligibility,
      });
    }

    if (pathname === '/api/avaliacoes' && method === 'POST') {
      requireAuth();
      const body = await readJsonBody(req);
      const { tipo, id } = parseTipoAndId(body.tipo, body.id);
      const elig = await evaluateEligibility(auth.user, tipo, id);
      if (!elig.allowed) {
        throw new HttpError(elig.code === 'not_found' ? 404 : 403, elig.reason, elig.code);
      }
      const dupe = db.reviews.find(
        (r) =>
          r.entidadeTipo === tipo &&
          String(r.entidadeId) === id &&
          String(r.usuarioId) === String(auth.user.id)
      );
      if (dupe) {
        throw new HttpError(409, 'Você já avaliou este registro. Edite sua avaliação existente.', 'duplicate');
      }
      const data = validateReviewPayload(body);
      const now = new Date().toISOString();
      const review = {
        id: newId('rev'),
        entidadeTipo: tipo,
        entidadeId: id,
        usuarioId: auth.user.id,
        nota: data.nota,
        comentario: data.comentario || '',
        status: db.settings.reviews.moderationRequired ? 'pendente' : 'aprovada',
        criadoEm: now,
        atualizadoEm: now,
      };
      db.reviews.push(review);
      audit(
        'review_create',
        'avaliacoes',
        elig.entity.name,
        `${auth.user.name} avaliou ${TIPO_LABEL[tipo]} "${elig.entity.name}" com ${data.nota}★`
      );
      writeAdminDb(db);
      return sendJson(res, 201, { review: publicReview(review, auth.user.id) });
    }

    const reviewIdMatch = pathname.match(/^\/api\/avaliacoes\/([^/]+)$/);
    if (reviewIdMatch && (method === 'PATCH' || method === 'DELETE')) {
      requireAuth();
      const review = db.reviews.find((r) => r.id === reviewIdMatch[1]);
      if (!review) throw new HttpError(404, 'Avaliação não encontrada.', 'not_found');
      const isAuthor = String(review.usuarioId) === String(auth.user.id);
      const entity = await getMergedSingleEntity(
        db,
        TIPO_TO_ENTITY[review.entidadeTipo],
        review.entidadeId
      );
      const targetName = entity?.name || `${review.entidadeTipo} #${review.entidadeId}`;

      if (method === 'PATCH') {
        if (!isAuthor) throw new HttpError(403, 'Apenas o autor pode editar a avaliação.', 'forbidden');
        const body = await readJsonBody(req);
        const data = validateReviewPayload(body, { partial: true });
        if (data.nota !== undefined) review.nota = data.nota;
        if (data.comentario !== undefined) review.comentario = data.comentario;
        review.atualizadoEm = new Date().toISOString();
        audit('review_update', 'avaliacoes', targetName, `${auth.user.name} editou sua avaliação de "${targetName}"`);
        writeAdminDb(db);
        return sendJson(res, 200, { review: publicReview(review, auth.user.id) });
      }

      if (!isAuthor && !hasPerm(auth, 'reviews.moderate')) {
        throw new HttpError(403, 'Você não pode excluir esta avaliação.', 'forbidden');
      }
      db.reviews = db.reviews.filter((r) => r.id !== review.id);
      audit(
        'review_delete',
        'avaliacoes',
        targetName,
        isAuthor
          ? `${auth.user.name} excluiu sua avaliação de "${targetName}"`
          : `${auth.user.name} removeu uma avaliação de "${targetName}" (moderação)`
      );
      writeAdminDb(db);
      return sendJson(res, 200, { ok: true });
    }

    /* ---------- Moderação e Resumo Consolidado (Admin/Gestor) ---------- */
    if (pathname === '/api/admin/reviews/summary' && method === 'GET') {
      requirePermission('reviews.moderate');
      const approved = db.reviews.filter((r) => r.status === 'aprovada');
      const overallSummary = summarize(approved);
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const recentCount = db.reviews.filter((r) => {
        const t = Date.parse(r.criadoEm || '');
        return !Number.isNaN(t) && t >= thirtyDaysAgo;
      }).length;
      const hiddenCount = db.reviews.filter((r) => r.status === 'oculta').length;
      const pendingCount = db.reviews.filter((r) => r.status === 'pendente').length;

      const grouped = new Map();
      for (const r of approved) {
        const key = `${r.entidadeTipo}:${r.entidadeId}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(r);
      }

      const byEntity = [];
      for (const [key, list] of grouped.entries()) {
        const [tipo, eid] = key.split(':');
        const ent = await getMergedSingleEntity(db, TIPO_TO_ENTITY[tipo], eid);
        const s = summarize(list);
        byEntity.push({
          entidadeTipo: tipo,
          tipoLabel: TIPO_LABEL[tipo] || tipo,
          entidadeId: eid,
          entidadeNome: ent?.name || `${TIPO_LABEL[tipo] || tipo} #${eid}`,
          total: s.total,
          average: s.average,
        });
      }
      byEntity.sort((a, b) => b.average - a.average || b.total - a.total);

      return sendJson(res, 200, {
        overall: {
          average: overallSummary.average,
          total: db.reviews.length,
          approvedTotal: approved.length,
          recentCount,
          hiddenCount,
          pendingCount,
        },
        byEntity,
      });
    }

    if (pathname === '/api/admin/reviews' && method === 'GET') {
      requirePermission('reviews.moderate');
      const sp = parsedUrl.searchParams;
      const tipo = String(sp.get('tipo') || '').toLowerCase();
      const status = String(sp.get('status') || '');
      const nota = parseInt(sp.get('nota') || '0', 10) || 0;
      const q = String(sp.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);

      const filtered = db.reviews
        .filter((r) => (!tipo || r.entidadeTipo === tipo) && (!status || r.status === status) && (!nota || r.nota === nota))
        .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));

      const nameCache = new Map();
      const entityName = async (r) => {
        const key = `${r.entidadeTipo}:${r.entidadeId}`;
        if (!nameCache.has(key)) {
          const ent = await getMergedSingleEntity(db, TIPO_TO_ENTITY[r.entidadeTipo], r.entidadeId);
          nameCache.set(key, ent?.name || `${TIPO_LABEL[r.entidadeTipo]} #${r.entidadeId}`);
        }
        return nameCache.get(key);
      };

      const enriched = [];
      for (const r of filtered) {
        const author = (db.users || []).find((u) => String(u.id) === String(r.usuarioId));
        const row = {
          id: r.id,
          tipo: r.entidadeTipo,
          tipoLabel: TIPO_LABEL[r.entidadeTipo],
          entidadeId: r.entidadeId,
          entidadeNome: await entityName(r),
          autor: author?.name || 'Usuário removido',
          autorEmail: author?.email || '',
          nota: r.nota,
          comentario: r.comentario,
          status: r.status,
          criadoEm: r.criadoEm,
        };
        if (
          !q ||
          `${row.entidadeNome} ${row.autor} ${row.comentario}`.toLowerCase().includes(q)
        ) {
          enriched.push(row);
        }
      }
      const totalPages = Math.max(1, Math.ceil(enriched.length / PAGE_SIZE));
      const safePage = Math.min(page, totalPages);
      return sendJson(res, 200, {
        items: enriched.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
        total: enriched.length,
        page: safePage,
        totalPages,
        counts: {
          aprovada: db.reviews.filter((r) => r.status === 'aprovada').length,
          pendente: db.reviews.filter((r) => r.status === 'pendente').length,
          oculta: db.reviews.filter((r) => r.status === 'oculta').length,
        },
      });
    }

    const moderateMatch = pathname.match(/^\/api\/admin\/reviews\/([^/]+)$/);
    if (moderateMatch && method === 'PATCH') {
      requirePermission('reviews.moderate');
      const review = db.reviews.find((r) => r.id === moderateMatch[1]);
      if (!review) throw new HttpError(404, 'Avaliação não encontrada.', 'not_found');
      const body = await readJsonBody(req);
      if (!REVIEW_STATUS.includes(body.status)) throw new HttpError(422, 'Status de moderação inválido.');
      review.status = body.status;
      review.atualizadoEm = new Date().toISOString();
      const entity = await getMergedSingleEntity(db, TIPO_TO_ENTITY[review.entidadeTipo], review.entidadeId);
      const label = { aprovada: 'aprovou', oculta: 'ocultou', pendente: 'devolveu para análise' }[body.status];
      audit(
        'review_moderate',
        'avaliacoes',
        entity?.name || review.entidadeId,
        `${auth.user.name} ${label} uma avaliação de "${entity?.name || review.entidadeId}"`
      );
      writeAdminDb(db);
      return sendJson(res, 200, { ok: true, status: review.status });
    }

    /* ================= FRENTE B — AVALIAÇÃO TÉCNICA (EDITAIS) ================= */
    const criteriaMatch = pathname.match(/^\/api\/oportunidades\/([^/]+)\/criterios$/);
    if (criteriaMatch && method === 'GET') {
      return sendJson(res, 200, { criterios: criteriaOf(db, criteriaMatch[1]) });
    }

    if (criteriaMatch && method === 'POST') {
      requirePermission('evaluations.manage');
      const oppId = criteriaMatch[1];
      const opp = await loadOpportunity(oppId);
      const body = await readJsonBody(req);
      const incoming = Array.isArray(body.criterios) ? body.criterios : null;
      if (!incoming) throw new HttpError(422, 'Envie a lista de critérios.');
      if (incoming.length > MAX_CRITERIA) {
        throw new HttpError(422, `O edital pode ter no máximo ${MAX_CRITERIA} critérios.`);
      }
      const concluded = db.technicalEvaluations.some(
        (e) => String(e.opportunityId) === String(oppId) && e.concluida
      );
      if (concluded) {
        throw new HttpError(
          409,
          'Existem pareceres concluídos neste edital. Os critérios não podem mais ser alterados.',
          'locked'
        );
      }
      const clean = incoming.map((c, idx) => {
        const nome = sanitizeText(c.nome, 80);
        const peso = Number(c.peso);
        const notaMaxima = c.notaMaxima === undefined || c.notaMaxima === '' ? 10 : Number(c.notaMaxima);
        if (!nome) throw new HttpError(422, `O critério ${idx + 1} precisa de um nome.`);
        if (!Number.isFinite(peso) || peso <= 0 || peso > 100) {
          throw new HttpError(422, `O peso do critério "${nome}" deve estar entre 0 e 100.`);
        }
        if (!Number.isFinite(notaMaxima) || notaMaxima <= 0 || notaMaxima > 100) {
          throw new HttpError(422, `A nota máxima do critério "${nome}" deve estar entre 0 e 100.`);
        }
        return {
          id: c.id && String(c.id).startsWith('crit-') ? String(c.id) : newId('crit'),
          oportunidadeId: String(oppId),
          nome,
          descricao: sanitizeText(c.descricao, 300),
          peso,
          notaMaxima,
          ordem: idx,
        };
      });
      db.criteria = [
        ...db.criteria.filter((c) => String(c.oportunidadeId) !== String(oppId)),
        ...clean,
      ];
      audit(
        'criteria_update',
        'pareceres',
        opp.name,
        `${auth.user.name} definiu ${clean.length} critério(s) de avaliação no edital "${opp.name}"`
      );
      writeAdminDb(db);
      return sendJson(res, 200, { criterios: criteriaOf(db, oppId) });
    }

    /* ---------- Inscrições formais ---------- */
    if (pathname === '/api/inscricoes' && method === 'POST') {
      requireAuth();
      const user = auth.user;
      if (STAFF_ROLES.includes(roleOf(user))) {
        throw new HttpError(
          403,
          'Contas administrativas da Secretaria de Cultura não realizam inscrições em editais.',
          'staff_account'
        );
      }
      if (isVisitorUser(user)) {
        throw new HttpError(
          403,
          'Complete seu cadastro de Agente (área de atuação e biografia) para se inscrever.',
          'visitor_account'
        );
      }
      const body = await readJsonBody(req);
      const opp = await loadOpportunity(body.opportunityId);
      let insc = db.inscricoes.find(
        (i) => String(i.opportunityId) === String(opp.id) && String(i.userId) === String(user.id)
      );
      if (!insc) {
        const code = `on-${String(Date.now()).slice(-10)}`;
        insc = {
          id: code,
          code,
          opportunityId: String(opp.id),
          title: String(opp.name || 'Edital').toUpperCase(),
          userId: user.id,
          userEmail: user.email,
          responsible: user.name,
          institution: 'SECRETARIA DE CULTURA E TURISMO DE JIJOCA DE JERICOACOARA',
          category: (opp.terms?.area || ['Cultura Popular']).join(' / '),
          sentAt: new Date().toISOString().slice(0, 10),
          status: 'Enviada',
          createdAt: new Date().toISOString(),
        };
        db.inscricoes.push(insc);
        db.registrations.push({ ...insc });
        audit('registration', 'opportunity', opp.name, `${user.name} inscreveu-se no edital "${opp.name}"`);
        writeAdminDb(db);
      }
      return sendJson(res, 201, { inscricao: insc });
    }

    if (pathname === '/api/painel/minhas-avaliacoes' && method === 'GET') {
      requireAuth();
      const user = auth.user;
      const page = Math.max(1, parseInt(parsedUrl.searchParams.get('page') || '1', 10) || 1);

      // Avaliações recebidas no perfil do agente
      const profileReviews = db.reviews
        .filter(
          (r) =>
            r.entidadeTipo === 'agente' &&
            String(r.entidadeId) === String(user.id) &&
            r.status === 'aprovada'
        )
        .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
      const profileSummary = summarize(profileReviews);
      const totalPages = Math.max(1, Math.ceil(profileReviews.length / PAGE_SIZE));
      const safePage = Math.min(page, totalPages);
      const items = profileReviews
        .slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
        .map((r) => publicReview(r, user.id));

      // Eventos vinculados ao agente (ex: evento 6996 para agente@gmail.com)
      const linkedEventIds = new Set((user.linkedEventIds || []).map(String));
      for (const ev of db.entities?.event || []) {
        if (
          String(ev.ownerUserId) === String(user.id) ||
          (user.email && String(ev.ownerEmail || '').toLowerCase() === String(user.email).toLowerCase())
        ) {
          linkedEventIds.add(String(ev.id));
        }
      }
      const events = [];
      for (const evId of linkedEventIds) {
        const fullEv = await getMergedSingleEntity(db, 'event', evId);
        if (!fullEv) continue;
        const evReviews = db.reviews.filter(
          (r) => r.entidadeTipo === 'evento' && String(r.entidadeId) === String(evId) && r.status === 'aprovada'
        );
        const s = summarize(evReviews);
        events.push({
          id: fullEv.id,
          name: fullEv.name,
          status: Number(fullEv.status ?? 1) === 1 ? 'Publicado' : 'Rascunho',
          locality: fullEv.locality || fullEv.endereco || 'Jijoca de Jericoacoara - CE',
          singleUrl: `/evento/${fullEv.id}`,
          summary: { average: s.average, total: s.total },
        });
      }

      // Espaços sob responsabilidade do agente
      const linkedSpaceIds = new Set();
      for (const sp of db.entities?.space || []) {
        if (
          String(sp.ownerUserId) === String(user.id) ||
          (user.email && String(sp.ownerEmail || '').toLowerCase() === String(user.email).toLowerCase())
        ) {
          linkedSpaceIds.add(String(sp.id));
        }
      }
      const spaces = [];
      for (const spId of linkedSpaceIds) {
        const fullSp = await getMergedSingleEntity(db, 'space', spId);
        if (!fullSp) continue;
        const spReviews = db.reviews.filter(
          (r) => r.entidadeTipo === 'espaco' && String(r.entidadeId) === String(spId) && r.status === 'aprovada'
        );
        const s = summarize(spReviews);
        spaces.push({
          id: fullSp.id,
          name: fullSp.name,
          status: Number(fullSp.status ?? 1) === 1 ? 'Publicado' : 'Rascunho',
          locality: fullSp.locality || fullSp.endereco || 'Jijoca de Jericoacoara - CE',
          singleUrl: `/espaco/${fullSp.id}`,
          summary: { average: s.average, total: s.total },
        });
      }

      return sendJson(res, 200, {
        profile: {
          summary: profileSummary,
          items,
          page: safePage,
          totalPages,
          pageSize: PAGE_SIZE,
        },
        events,
        spaces,
      });
    }

    if (pathname === '/api/painel/minhas-inscricoes' && method === 'GET') {
      requireAuth();
      const mine = db.inscricoes.filter((i) => String(i.userId) === String(auth.user.id));
      const out = mine.map((insc) => {
        const published = db.resultsPublished[String(insc.opportunityId)];
        const base = {
          id: insc.id,
          code: insc.code,
          opportunityId: insc.opportunityId,
          title: insc.title,
          sentAt: insc.sentAt,
          status: insc.status,
          resultPublished: Boolean(published),
        };
        if (!published) return base;
        const criterios = criteriaOf(db, insc.opportunityId);
        const done = evaluationsFor(db, insc.id).filter((e) => e.concluida);
        const pontuacao = criterios.map((c) => {
          const vals = done
            .map((e) => scoresOf(db, e.id)[c.id])
            .filter((v) => v !== undefined);
          return {
            criterioId: c.id,
            nome: c.nome,
            peso: c.peso,
            notaMaxima: c.notaMaxima,
            media: vals.length ? round(vals.reduce((a, b) => a + b, 0) / vals.length, 2) : null,
          };
        });
        return {
          ...base,
          finalStatus: insc.finalStatus || 'Inabilitado',
          notaFinal: inscricaoAverage(db, insc.id),
          publishedAt: published.publishedAt,
          pontuacao,
          pareceres: done.map((e, idx) => ({
            avaliador: `Parecerista ${idx + 1}`,
            status: e.statusParecer,
            parecer: e.parecerTecnico,
            notaFinal: e.notaFinal,
          })),
        };
      });
      return sendJson(res, 200, { inscricoes: out });
    }

    /* ---------- Gestão de bancas (Admin/Gestor) ---------- */
    const adminOppMatch = pathname.match(/^\/api\/admin\/opportunities\/([^/]+)\/(avaliacao|assignments|publish-result)(?:\/([^/]+))?$/);
    if (adminOppMatch) {
      requirePermission('evaluations.manage');
      const [, oppId, section, extra] = adminOppMatch;
      const opp = await loadOpportunity(oppId);
      const published = db.resultsPublished[String(oppId)] || null;

      const buildOverview = () => {
        const criterios = criteriaOf(db, oppId);
        const inscricoes = db.inscricoes
          .filter((i) => String(i.opportunityId) === String(oppId))
          .map((insc) => ({
            id: insc.id,
            code: insc.code,
            responsible: insc.responsible,
            userId: insc.userId,
            createdAt: insc.createdAt,
            status: insc.status,
            finalStatus: insc.finalStatus || null,
            mediaFinal: inscricaoAverage(db, insc.id),
            avaliadores: evaluationsFor(db, insc.id).map((e) => {
              const ev = (db.users || []).find((u) => String(u.id) === String(e.avaliadorId));
              return {
                evaluationId: e.id,
                avaliadorId: e.avaliadorId,
                avaliadorNome: ev?.name || 'Avaliador removido',
                concluida: e.concluida,
                notaFinal: e.concluida ? e.notaFinal : null,
                statusParecer: e.statusParecer || null,
              };
            }),
          }));
        const avaliadores = (db.users || [])
          .filter((u) => roleOf(u) === 'avaliador' && u.active !== false)
          .map((u) => ({ id: u.id, name: u.name, email: u.email }));
        return {
          opportunity: { id: opp.id, name: opp.name },
          criterios,
          inscricoes,
          avaliadores,
          resultPublished: published,
        };
      };

      if (section === 'avaliacao' && method === 'GET') {
        return sendJson(res, 200, buildOverview());
      }

      if (section === 'assignments' && method === 'POST') {
        const body = await readJsonBody(req);
        if (published) throw new HttpError(409, 'O resultado já foi publicado.', 'locked');
        const avaliador = (db.users || []).find(
          (u) => String(u.id) === String(body.avaliadorId) && roleOf(u) === 'avaliador' && u.active !== false
        );
        if (!avaliador) throw new HttpError(422, 'Selecione um usuário com papel Avaliador/Parecerista.');
        if (!criteriaOf(db, oppId).length) {
          throw new HttpError(422, 'Defina os critérios de avaliação do edital antes de atribuir pareceristas.');
        }
        const ids = Array.isArray(body.inscricaoIds)
          ? body.inscricaoIds.map(String)
          : body.inscricaoId
            ? [String(body.inscricaoId)]
            : [];
        if (!ids.length) throw new HttpError(422, 'Selecione ao menos uma inscrição.');

        const created = [];
        const skipped = [];
        for (const inscId of ids) {
          const insc = db.inscricoes.find(
            (i) => i.id === inscId && String(i.opportunityId) === String(oppId)
          );
          if (!insc) {
            skipped.push({ inscricaoId: inscId, motivo: 'Inscrição não encontrada neste edital.' });
            continue;
          }
          if (hasConflict(avaliador, insc)) {
            skipped.push({
              inscricaoId: inscId,
              motivo: 'Conflito de interesses: o parecerista é o próprio proponente.',
            });
            continue;
          }
          if (db.technicalEvaluations.some((e) => e.inscricaoId === inscId && String(e.avaliadorId) === String(avaliador.id))) {
            skipped.push({ inscricaoId: inscId, motivo: 'Parecerista já atribuído.' });
            continue;
          }
          const now = new Date().toISOString();
          db.technicalEvaluations.push({
            id: newId('eval'),
            inscricaoId: inscId,
            opportunityId: String(oppId),
            avaliadorId: avaliador.id,
            parecerTecnico: '',
            statusParecer: null,
            notaFinal: 0,
            concluida: false,
            criadoEm: now,
            atualizadoEm: now,
          });
          syncRegistrationStatus(db, insc);
          created.push(inscId);
        }
        if (!created.length) {
          throw new HttpError(422, skipped[0]?.motivo || 'Nenhuma atribuição realizada.', 'conflict');
        }
        audit(
          'assign',
          'pareceres',
          opp.name,
          `${auth.user.name} atribuiu ${avaliador.name} a ${created.length} inscrição(ões) do edital "${opp.name}"`
        );
        writeAdminDb(db);
        return sendJson(res, 201, { created: created.length, skipped, ...buildOverview() });
      }

      if (section === 'assignments' && method === 'DELETE' && extra) {
        if (published) throw new HttpError(409, 'O resultado já foi publicado.', 'locked');
        const row = db.technicalEvaluations.find((e) => e.id === extra && String(e.opportunityId) === String(oppId));
        if (!row) throw new HttpError(404, 'Atribuição não encontrada.', 'not_found');
        if (row.concluida) throw new HttpError(409, 'Parecer já concluído; não é possível remover.', 'locked');
        db.technicalEvaluations = db.technicalEvaluations.filter((e) => e.id !== row.id);
        db.technicalScores = db.technicalScores.filter((s) => s.inscricaoAvaliacaoId !== row.id);
        const insc = db.inscricoes.find((i) => i.id === row.inscricaoId);
        if (insc) syncRegistrationStatus(db, insc);
        audit('unassign', 'pareceres', opp.name, `${auth.user.name} removeu um parecerista do edital "${opp.name}"`);
        writeAdminDb(db);
        return sendJson(res, 200, buildOverview());
      }

      if (section === 'publish-result' && method === 'POST') {
        if (published) throw new HttpError(409, 'O resultado já foi publicado.', 'locked');
        const body = await readJsonBody(req);
        const vagas = Math.max(0, parseInt(body.vagas, 10) || 0);
        const suplentes = Math.max(0, parseInt(body.suplentes, 10) || 0);
        const inscs = db.inscricoes.filter((i) => String(i.opportunityId) === String(oppId));
        if (!inscs.length) throw new HttpError(422, 'Não há inscrições neste edital.');
        const pending = db.technicalEvaluations.filter(
          (e) => String(e.opportunityId) === String(oppId) && !e.concluida
        ).length;
        const notEvaluated = inscs.filter((i) => !evaluationsFor(db, i.id).length).length;
        if (pending > 0 || notEvaluated > 0) {
          throw new HttpError(
            409,
            `Há ${pending} parecer(es) pendente(s) e ${notEvaluated} inscrição(ões) sem parecerista. Conclua todas as avaliações antes de publicar.`,
            'pending'
          );
        }
        const eligible = inscs
          .filter(
            (i) => !evaluationsFor(db, i.id).some((e) => e.statusParecer === 'Inabilitado')
          )
          .map((i) => ({ insc: i, nota: inscricaoAverage(db, i.id) ?? 0 }))
          .sort((a, b) => b.nota - a.nota);
        const eligibleIds = new Map(eligible.map((e, idx) => [e.insc.id, idx]));
        for (const insc of inscs) {
          const pos = eligibleIds.get(insc.id);
          if (pos === undefined) insc.finalStatus = 'Inabilitado';
          else if (pos < (vagas || eligible.length)) insc.finalStatus = 'Selecionado';
          else if (pos < (vagas || eligible.length) + suplentes) insc.finalStatus = 'Suplente';
          else insc.finalStatus = 'Inabilitado';
        }
        db.resultsPublished[String(oppId)] = {
          publishedAt: new Date().toISOString(),
          publishedBy: auth.user.name,
          vagas,
          suplentes,
        };
        for (const insc of inscs) syncRegistrationStatus(db, insc);
        audit(
          'result_published',
          'pareceres',
          opp.name,
          `${auth.user.name} publicou o resultado do edital "${opp.name}" (${inscs.length} inscrições)`
        );
        writeAdminDb(db);
        return sendJson(res, 200, buildOverview());
      }
    }

    const rankingMatch = pathname.match(/^\/api\/oportunidades\/([^/]+)\/ranking$/);
    if (rankingMatch && method === 'GET') {
      requirePermission('evaluations.manage');
      const oppId = rankingMatch[1];
      const opp = await loadOpportunity(oppId);
      const criterios = criteriaOf(db, oppId);
      const rows = db.inscricoes
        .filter((i) => String(i.opportunityId) === String(oppId))
        .map((insc) => {
          const evals = evaluationsFor(db, insc.id);
          const done = evals.filter((e) => e.concluida);
          return {
            inscricaoId: insc.id,
            code: insc.code,
            proponente: insc.responsible,
            pareceristas: evals.length,
            concluidos: done.length,
            notaFinal: inscricaoAverage(db, insc.id),
            statusPareceres: Array.from(new Set(done.map((e) => e.statusParecer))).join(' / '),
            statusFinal: insc.finalStatus || null,
          };
        })
        .sort((a, b) => (b.notaFinal ?? -1) - (a.notaFinal ?? -1))
        .map((row, idx) => ({ posicao: idx + 1, ...row }));
      return sendJson(res, 200, {
        opportunity: { id: opp.id, name: opp.name },
        criterios,
        ranking: rows,
        resultPublished: db.resultsPublished[String(oppId)] || null,
      });
    }

    /* ---------- Painel do Avaliador/Parecerista ---------- */
    if (pathname === '/api/painel/avaliacoes-pendentes' && method === 'GET') {
      requirePermission('evaluations.perform');
      const status = String(parsedUrl.searchParams.get('status') || 'todas');
      const oppFilter = String(parsedUrl.searchParams.get('opportunityId') || '');
      const mine = db.technicalEvaluations.filter(
        (e) => String(e.avaliadorId) === String(auth.user.id)
      );
      const items = [];
      for (const e of mine) {
        if (oppFilter && String(e.opportunityId) !== oppFilter) continue;
        if (status === 'pendente' && e.concluida) continue;
        if (status === 'concluida' && !e.concluida) continue;
        const insc = db.inscricoes.find((i) => i.id === e.inscricaoId);
        if (!insc) continue;
        const opp = await getMergedSingleEntity(db, 'opportunity', e.opportunityId);
        items.push({
          evaluationId: e.id,
          inscricaoId: e.inscricaoId,
          code: insc.code,
          opportunityId: e.opportunityId,
          opportunityTitle: opp?.name || insc.title,
          proponente: insc.responsible,
          sentAt: insc.sentAt,
          concluida: e.concluida,
          statusParecer: e.statusParecer,
          notaFinal: e.notaFinal,
          parecerTecnico: e.parecerTecnico,
          notas: scoresOf(db, e.id),
          criterios: criteriaOf(db, e.opportunityId),
          resultPublished: Boolean(db.resultsPublished[String(e.opportunityId)]),
        });
      }
      const opportunities = Array.from(
        new Map(items.map((i) => [String(i.opportunityId), { id: i.opportunityId, name: i.opportunityTitle }])).values()
      );
      return sendJson(res, 200, {
        items,
        opportunities,
        totals: {
          pendentes: mine.filter((e) => !e.concluida).length,
          concluidas: mine.filter((e) => e.concluida).length,
        },
      });
    }

    const evaluateMatch = pathname.match(/^\/api\/inscricoes\/([^/]+)\/avaliar$/);
    if (evaluateMatch && method === 'POST') {
      requirePermission('evaluations.perform');
      const insc = db.inscricoes.find((i) => i.id === evaluateMatch[1]);
      if (!insc) throw new HttpError(404, 'Inscrição não encontrada.', 'not_found');
      const row = db.technicalEvaluations.find(
        (e) => e.inscricaoId === insc.id && String(e.avaliadorId) === String(auth.user.id)
      );
      if (!row) {
        throw new HttpError(403, 'Esta inscrição não foi atribuída a você.', 'not_assigned');
      }
      if (hasConflict(auth.user, insc)) {
        throw new HttpError(403, 'Conflito de interesses: você não pode avaliar a própria inscrição.', 'conflict');
      }
      if (db.resultsPublished[String(insc.opportunityId)]) {
        throw new HttpError(409, 'O resultado deste edital já foi publicado.', 'locked');
      }
      const body = await readJsonBody(req);
      const criterios = criteriaOf(db, insc.opportunityId);
      const concluir = body.concluir !== false;
      const notasIn = body.notas && typeof body.notas === 'object' ? body.notas : {};
      const notas = {};
      for (const c of criterios) {
        const raw = notasIn[c.id];
        if (raw === undefined || raw === null || raw === '') {
          if (concluir) throw new HttpError(422, `Informe a nota do critério "${c.nome}".`);
          continue;
        }
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0 || n > c.notaMaxima) {
          throw new HttpError(422, `A nota de "${c.nome}" deve estar entre 0 e ${c.notaMaxima}.`);
        }
        notas[c.id] = round(n, 2);
      }
      const parecer = sanitizeText(body.parecerTecnico, MAX_PARECER);
      const statusParecer = body.statusParecer ? String(body.statusParecer) : null;
      if (statusParecer && !PARECER_STATUS.includes(statusParecer)) {
        throw new HttpError(422, 'Status preliminar do parecer inválido.');
      }
      if (concluir) {
        if (!parecer || parecer.length < 10) {
          throw new HttpError(422, 'Redija o parecer técnico descritivo (mínimo de 10 caracteres).');
        }
        if (!statusParecer) throw new HttpError(422, 'Defina o status preliminar do parecer.');
      }

      db.technicalScores = db.technicalScores.filter((s) => s.inscricaoAvaliacaoId !== row.id);
      for (const [criterioId, nota] of Object.entries(notas)) {
        db.technicalScores.push({
          id: newId('score'),
          inscricaoAvaliacaoId: row.id,
          criterioId,
          nota,
        });
      }
      row.parecerTecnico = parecer;
      row.statusParecer = statusParecer;
      row.notaFinal = computeWeightedScore(criterios, notas);
      row.concluida = concluir;
      row.atualizadoEm = new Date().toISOString();

      if (concluir) {
        audit(
          'parecer_concluido',
          'pareceres',
          insc.title,
          `${auth.user.name} concluiu o parecer da inscrição ${insc.code} (nota final ${row.notaFinal.toFixed(2)})`
        );
      }
      writeAdminDb(db);
      return sendJson(res, 200, {
        evaluationId: row.id,
        concluida: row.concluida,
        notaFinal: row.notaFinal,
        statusParecer: row.statusParecer,
      });
    }

    return false;
  } catch (err) {
    return fail(err);
  }
}
