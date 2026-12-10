import {
  ENTITY_META,
  createEntity,
  deleteEntity,
  getAuthUser,
  getLocalSnapshotForAdminSync,
  notifyDataSynced,
  updateEntity,
} from './api';
import tempAdminAuth from './tempAdminAuth.json';

const ADMIN_LOCAL_AUDIT_KEY = 'mapadacultura_jijoca_admin_audit_v1';
const ADMIN_LOCAL_ROLES_KEY = 'mapadacultura_jijoca_admin_roles_v1';

const DEFAULT_ROLES = [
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
];

export const PERMISSION_CATALOG = [
  { id: 'dashboard.view', label: 'Visualizar Dashboard e Indicadores' },
  { id: 'entities.manage', label: 'Criar, Editar e Excluir Cadastros Culturais' },
  { id: 'entities.approve', label: 'Aprovar / Revisar Pendências e Inscrições' },
  { id: 'users.manage', label: 'Gerenciar Usuários e Perfis' },
  { id: 'permissions.manage', label: 'Configurar Matriz de Permissões' },
  { id: 'reports.export', label: 'Gerar e Exportar Relatórios (CSV/Excel/PDF)' },
  { id: 'audit.view', label: 'Consultar Trilha de Auditoria' },
];

function getAuthHeaders() {
  const user = getAuthUser();
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (user?.token) {
    headers.Authorization = `Bearer ${user.token}`;
  }
  return headers;
}

async function adminRequest(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('BACKEND_UNAVAILABLE');
  }
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || 'Erro na operação administrativa.');
    err.status = res.status;
    throw err;
  }
  return data;
}

function classifyLocalityClient(item) {
  const raw = `${item?.locality || ''} ${item?.endereco || ''} ${item?.location?.city || ''}`.toLowerCase();
  if ((raw.includes('vila') && raw.includes('jericoacoara')) || (raw.includes('jeri') && !raw.includes('jijoca de jericoacoara'))) {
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
  return 'Sede de Jijoca';
}

function readLocalAudit() {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_LOCAL_AUDIT_KEY) || '[]');
  } catch (_) {
    return [];
  }
}

function pushLocalAudit(action, module, targetName, details) {
  const user = getAuthUser();
  const entry = {
    id: `aud-${Date.now()}`,
    actorId: user?.id || 'admin-1',
    actorName: user?.profile?.name || 'Administrador',
    actorRole: user?.role || 'admin',
    action,
    module,
    targetName,
    details,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...readLocalAudit()].slice(0, 300);
  try {
    localStorage.setItem(ADMIN_LOCAL_AUDIT_KEY, JSON.stringify(next));
  } catch (_) {
    // ignore
  }
  return entry;
}

function buildFallbackOverview(query = '') {
  const snap = getLocalSnapshotForAdminSync();
  const q = (query || '').trim().toLowerCase();
  const types = ['agent', 'event', 'space', 'project', 'opportunity'];
  const labels = {
    agent: 'Agentes',
    event: 'Eventos',
    space: 'Espaços',
    project: 'Projetos',
    opportunity: 'Editais',
  };
  const singleLabels = {
    agent: 'Agente',
    event: 'Evento',
    space: 'Espaço',
    project: 'Projeto',
    opportunity: 'Edital',
  };

  const indicators = {};
  let totalEntities = 0;
  const allFlat = [];

  for (const type of types) {
    const rawList = (snap.entities[type] || []).filter((it) => {
      if (!q) return true;
      return `${it.name || ''} ${it.shortDescription || ''} ${it.endereco || ''}`.toLowerCase().includes(q);
    });
    const active = rawList.filter((it) => Number(it.status ?? 1) >= 0);
    indicators[type] = {
      type,
      label: labels[type],
      total: active.length,
      published: active.filter((it) => Number(it.status ?? 1) === 1).length,
      pending: active.filter((it) => Number(it.status ?? 1) === 0).length,
      currentMonthCount: active.length,
      prevMonthCount: 0,
      percentChange: 0,
    };
    totalEntities += active.length;
    active.forEach((it) => allFlat.push({ ...it, '@entityType': type }));
  }

  const localityBuckets = {
    'Sede de Jijoca': 0,
    'Vila de Jericoacoara': 0,
    'Lagoa do Paraíso': 0,
    Comunidades: 0,
  };
  allFlat.forEach((it) => {
    const loc = classifyLocalityClient(it);
    localityBuckets[loc] = (localityBuckets[loc] || 0) + 1;
  });

  const byLocality = Object.entries(localityBuckets).map(([locality, count]) => ({ locality, count }));
  const byCategory = types.map((type) => ({
    type,
    label: labels[type],
    count: indicators[type].total,
    percentage: totalEntities > 0 ? Math.round((indicators[type].total / totalEntities) * 100) : 0,
  }));

  const areaCounts = {};
  allFlat.forEach((it) => {
    (it.terms?.area || []).forEach((a) => {
      areaCounts[a] = (areaCounts[a] || 0) + 1;
    });
  });
  const byCulturalArea = Object.entries(areaCounts)
    .map(([area, count]) => ({
      area,
      count,
      percentage: totalEntities > 0 ? Math.round((count / totalEntities) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const pendingItems = allFlat
    .filter((it) => Number(it.status ?? 1) === 0)
    .map((it) => ({
      id: it.id,
      entityType: it['@entityType'],
      name: it.name,
      proponent: it.ownerName || 'Cadastro Municipal',
      typeLabel: labels[it['@entityType']],
      singleLabel: singleLabels[it['@entityType']],
      locality: classifyLocalityClient(it),
      endereco: it.endereco || '',
      shortDescription: it.shortDescription || '',
      area: (it.terms?.area || [])[0] || '',
      createdAt: it.createdAt || null,
      status: 0,
    }));

  const regs = snap.registrations || [];
  const ongoingRegs = regs.filter((r) => r.status === 'Enviada' || r.status === 'Em avaliação');
  const activeProjects = indicators.project.total;

  return {
    indicators,
    totalEntities,
    pendingCount: pendingItems.length,
    pendingItems,
    ongoingProcesses: {
      count: ongoingRegs.length + activeProjects,
      registrationsCount: ongoingRegs.length,
      projectsCount: activeProjects,
      progressPercent:
        regs.length + activeProjects > 0
          ? Math.round(((regs.length - ongoingRegs.length + indicators.project.published) / (regs.length + activeProjects)) * 100)
          : 0,
    },
    byLocality,
    byCategory,
    byCulturalArea,
    recentActivities: readLocalAudit().slice(0, 10),
    notifications: pendingItems.slice(0, 6).map((p) => ({
      id: `notif-${p.entityType}-${p.id}`,
      kind: 'pending',
      title: `Cadastro pendente: ${p.name}`,
      subtitle: `${p.singleLabel} • ${p.locality}`,
      createdAt: p.createdAt,
      linkModule: p.entityType,
    })),
  };
}

export async function verifyAdminSession() {
  const user = getAuthUser();
  if (!user?.isLoggedIn) {
    return { allowed: false, reason: 'unauthenticated', permissions: [] };
  }
  try {
    const data = await adminRequest('/api/admin/auth/me');
    return {
      allowed: true,
      user: data.user,
      permissions: data.permissions || [],
    };
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      return {
        allowed: false,
        reason: err.status === 403 ? 'forbidden' : 'unauthenticated',
        message: err.message,
        permissions: [],
      };
    }
    // Fallback estático caso backend Node não esteja rodando
    const allowedRoles = ['admin', 'gestor', 'avaliador'];
    if (allowedRoles.includes(user.role)) {
      const roleObj = DEFAULT_ROLES.find((r) => r.id === user.role) || DEFAULT_ROLES[0];
      return {
        allowed: true,
        user: user.profile,
        permissions: roleObj.permissions,
      };
    }
    return { allowed: false, reason: 'forbidden', permissions: [] };
  }
}

export async function syncAdminBackendSnapshot() {
  try {
    const snapshot = getLocalSnapshotForAdminSync();
    await adminRequest('/api/admin/sync', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    });
  } catch (_) {
    // silencioso em modo estático
  }
}

export async function fetchAdminOverview(query = '') {
  try {
    const qs = query ? `?q=${encodeURIComponent(query)}` : '';
    return await adminRequest(`/api/admin/overview${qs}`);
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    return buildFallbackOverview(query);
  }
}

export async function fetchAdminEntities(entityType, filters = {}) {
  try {
    const qs = new URLSearchParams();
    if (filters.q) qs.set('q', filters.q);
    if (filters.status !== undefined && filters.status !== 'all') qs.set('status', filters.status);
    if (filters.locality) qs.set('locality', filters.locality);
    const data = await adminRequest(`/api/admin/entities/${entityType}?${qs.toString()}`);
    return data.items || [];
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    const snap = getLocalSnapshotForAdminSync();
    return (snap.entities[entityType] || []).map((it) => ({
      ...it,
      locality: classifyLocalityClient(it),
    }));
  }
}

export async function createAdminEntity(entityType, payload) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const typeObj =
    meta.types.find((t) => String(t.id) === String(payload.type)) || meta.types[0];

  try {
    const data = await adminRequest(`/api/admin/entities/${entityType}`, {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        typeObj,
        typeName: typeObj.name,
      }),
    });
    notifyDataSynced();
    return data.item;
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    const created = await createEntity(entityType, payload);
    pushLocalAudit('create', entityType, created.name, `Novo cadastro criado: ${created.name}`);
    return created;
  }
}

export async function updateAdminEntity(entityType, id, payload) {
  try {
    const data = await adminRequest(`/api/admin/entities/${entityType}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    notifyDataSynced();
    return data.item;
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    const updated = await updateEntity(entityType, id, payload);
    pushLocalAudit('update', entityType, payload.name || String(id), `Cadastro atualizado: ${payload.name || id}`);
    return updated;
  }
}

export async function setAdminEntityStatus(entityType, id, status, note = '') {
  try {
    const data = await adminRequest(`/api/admin/entities/${entityType}/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    });
    notifyDataSynced();
    return data.item;
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    const updated = await updateEntity(entityType, id, { status });
    pushLocalAudit(
      status === 1 ? 'approve' : 'status',
      entityType,
      updated?.name || String(id),
      `Status alterado para ${status === 1 ? 'Aprovado' : 'Pendente'}`
    );
    return updated;
  }
}

export async function deleteAdminEntity(entityType, id) {
  try {
    await adminRequest(`/api/admin/entities/${entityType}/${id}`, {
      method: 'DELETE',
    });
    notifyDataSynced();
    return true;
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    await deleteEntity(entityType, id);
    pushLocalAudit('delete', entityType, String(id), `Registro #${id} removido`);
    return true;
  }
}

export async function fetchAdminRegistrations() {
  try {
    const data = await adminRequest('/api/admin/registrations');
    return data.items || [];
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    return getLocalSnapshotForAdminSync().registrations || [];
  }
}

export async function updateAdminRegistrationStatus(id, status) {
  try {
    const data = await adminRequest(`/api/admin/registrations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return data.item;
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    return { id, status };
  }
}

export async function fetchAdminUsers() {
  try {
    return await adminRequest('/api/admin/users');
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    const snap = getLocalSnapshotForAdminSync();
    const adminDef = tempAdminAuth.defaultAdmin;
    let roles = DEFAULT_ROLES;
    try {
      const savedRoles = JSON.parse(localStorage.getItem(ADMIN_LOCAL_ROLES_KEY) || 'null');
      if (Array.isArray(savedRoles)) roles = savedRoles;
    } catch (_) {
      // ignore
    }
    return {
      items: [
        { ...adminDef, active: true, createdAt: '2026-12-06T22:22:00.000Z' },
        ...(snap.users || []).map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role || u.accountType || 'agent',
          department: 'Comunidade Cultural',
          active: true,
        })),
      ],
      roles,
    };
  }
}

export async function createAdminUser(payload) {
  return adminRequest('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminUser(id, payload) {
  return adminRequest(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminUser(id) {
  return adminRequest(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function updateRolePermissions(roleId, permissions) {
  try {
    const data = await adminRequest(`/api/admin/permissions/${encodeURIComponent(roleId)}`, {
      method: 'PUT',
      body: JSON.stringify({ permissions }),
    });
    return data.role;
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    const next = DEFAULT_ROLES.map((r) => (r.id === roleId ? { ...r, permissions } : r));
    localStorage.setItem(ADMIN_LOCAL_ROLES_KEY, JSON.stringify(next));
    pushLocalAudit('permissions', 'permissions', roleId, `Permissões atualizadas (${roleId})`);
    return next.find((r) => r.id === roleId);
  }
}

export async function fetchAdminAuditLogs(filters = {}) {
  try {
    const qs = new URLSearchParams();
    if (filters.module) qs.set('module', filters.module);
    if (filters.q) qs.set('q', filters.q);
    const data = await adminRequest(`/api/admin/audit?${qs.toString()}`);
    return data.items || [];
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    return readLocalAudit();
  }
}

export async function logReportExport(format, scope = 'Painel Geral') {
  try {
    await adminRequest('/api/admin/reports/export-log', {
      method: 'POST',
      body: JSON.stringify({ format, scope }),
    });
  } catch (_) {
    pushLocalAudit('export', 'reports', `Relatório ${format.toUpperCase()}`, `Exportação ${scope}`);
  }
}

/* =========================================================
   UTILITÁRIOS DE EXPORTAÇÃO REAL (CSV / EXCEL / PDF)
   ========================================================= */
function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportRowsToCsv(filename, columns, rows) {
  const escapeCsv = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const header = columns.map((c) => escapeCsv(c.label)).join(';');
  const lines = rows.map((r) => columns.map((c) => escapeCsv(r[c.key])).join(';'));
  const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportRowsToExcel(filename, sheetTitle, columns, rows) {
  const escHtml = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const ths = columns
    .map(
      (c) =>
        `<th style="background:#1f4d2b;color:#ffffff;padding:8px 12px;border:1px solid #cbd5cb;text-align:left;">${escHtml(c.label)}</th>`
    )
    .join('');
  const trs = rows
    .map(
      (r) =>
        `<tr>${columns
          .map(
            (c) =>
              `<td style="padding:6px 10px;border:1px solid #e2dac9;">${escHtml(r[c.key])}</td>`
          )
          .join('')}</tr>`
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8" /><title>${escHtml(sheetTitle)}</title></head>
      <body>
        <h3>Secretaria de Cultura de Jijoca de Jericoacoara — ${escHtml(sheetTitle)}</h3>
        <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
      </body>
    </html>
  `;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  triggerBlobDownload(blob, filename.endsWith('.xls') ? filename : `${filename}.xls`);
}

export function exportRowsToPdfPrint(reportTitle, summaryItems, columns, rows) {
  const escHtml = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const win = window.open('', '_blank', 'width=980,height=760');
  if (!win) {
    window.print();
    return;
  }

  const cardsHtml = (summaryItems || [])
    .map(
      (s) => `
      <div style="border:1px solid #dfd3bc;border-radius:10px;padding:10px 14px;background:#fbf6ec;min-width:120px;">
        <div style="font-size:12px;color:#5a4a38;">${escHtml(s.label)}</div>
        <div style="font-size:22px;font-weight:700;color:#1f4d2b;">${escHtml(s.value)}</div>
      </div>`
    )
    .join('');

  const ths = columns.map((c) => `<th>${escHtml(c.label)}</th>`).join('');
  const trs =
    rows.length > 0
      ? rows
          .map(
            (r) =>
              `<tr>${columns.map((c) => `<td>${escHtml(r[c.key])}</td>`).join('')}</tr>`
          )
          .join('')
      : `<tr><td colspan="${columns.length}" style="text-align:center;color:#777;">Nenhum registro encontrado no período atual.</td></tr>`;

  win.document.write(`<!DOCTYPE html>
  <html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>${escHtml(reportTitle)} - Secretaria de Cultura de Jijoca de Jericoacoara</title>
    <style>
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #2a2118; padding: 28px; }
      h1 { font-size: 22px; color: #1f4d2b; margin: 0 0 4px; }
      p.sub { color: #5a4a38; font-size: 13px; margin: 0 0 18px; }
      .cards { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      th { background: #1f4d2b; color: #fff; text-align: left; padding: 8px 10px; }
      td { border-bottom: 1px solid #e6dcc8; padding: 8px 10px; }
      @media print { body { padding: 0; } }
    </style>
  </head>
  <body>
    <h1>${escHtml(reportTitle)}</h1>
    <p class="sub">Secretaria Municipal de Cultura de Jijoca de Jericoacoara - CE • Emitido em ${new Date().toLocaleString('pt-BR')}</p>
    <div class="cards">${cardsHtml}</div>
    <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
    <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
  </body>
  </html>`);
  win.document.close();
}


/* =========================================================
   MODERAÇÃO DE AVALIAÇÕES & BANCAS TÉCNICAS (/painel/admin)
   ========================================================= */
export async function fetchAdminReviews(filters = {}) {
  const qs = new URLSearchParams();
  if (filters.tipo) qs.set('tipo', filters.tipo);
  if (filters.status) qs.set('status', filters.status);
  if (filters.nota) qs.set('nota', String(filters.nota));
  if (filters.q) qs.set('q', filters.q);
  if (filters.page) qs.set('page', String(filters.page));
  return adminRequest(`/api/admin/reviews?${qs.toString()}`);
}

export async function moderateAdminReview(reviewId, status) {
  return adminRequest(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PATCH',
    body: { status },
  });
}

export async function deleteAdminReview(reviewId) {
  return adminRequest(`/api/avaliacoes/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
  });
}

export async function fetchOpportunityEvaluationOverview(oppId) {
  return adminRequest(`/api/admin/opportunities/${encodeURIComponent(oppId)}/avaliacao`);
}

export async function assignOpportunityEvaluator(oppId, { avaliadorId, inscricaoIds }) {
  return adminRequest(`/api/admin/opportunities/${encodeURIComponent(oppId)}/assignments`, {
    method: 'POST',
    body: { avaliadorId, inscricaoIds },
  });
}

export async function removeOpportunityAssignment(oppId, evaluationId) {
  return adminRequest(
    `/api/admin/opportunities/${encodeURIComponent(oppId)}/assignments/${encodeURIComponent(evaluationId)}`,
    { method: 'DELETE' }
  );
}

export async function publishOpportunityResult(oppId, { vagas, suplentes }) {
  return adminRequest(`/api/admin/opportunities/${encodeURIComponent(oppId)}/publish-result`, {
    method: 'POST',
    body: { vagas, suplentes },
  });
}

export async function fetchAdminReviewsSummary() {
  return adminRequest('/api/admin/reviews/summary');
}
