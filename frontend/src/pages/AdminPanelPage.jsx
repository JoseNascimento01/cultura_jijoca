import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ThemeLogo from '../components/ThemeLogo';
import McIcon from '../components/McIcon';
import { ENTITY_META, INITIAL_CONFIG, getAuthUser, logoutUser } from '../services/api';
import {
  PERMISSION_CATALOG,
  createAdminEntity,
  createAdminUser,
  deleteAdminEntity,
  deleteAdminUser,
  exportRowsToCsv,
  exportRowsToExcel,
  exportRowsToPdfPrint,
  fetchAdminAuditLogs,
  fetchAdminEntities,
  fetchAdminOverview,
  fetchAdminRegistrations,
  fetchAdminUsers,
  logReportExport,
  setAdminEntityStatus,
  syncAdminBackendSnapshot,
  updateAdminEntity,
  updateAdminRegistrationStatus,
  updateAdminUser,
  updateRolePermissions,
  verifyAdminSession,
} from '../services/adminApi';
import '../styles/admin.css';

const NAV_ITEMS = [
  { key: 'dashboard', to: '/painel/admin', label: 'Dashboard', end: true },
  { key: 'agentes', to: '/painel/admin/agentes', label: 'Agentes Culturais', entityType: 'agent' },
  { key: 'eventos', to: '/painel/admin/eventos', label: 'Eventos', entityType: 'event' },
  { key: 'espacos', to: '/painel/admin/espacos', label: 'Espaços Culturais', entityType: 'space' },
  { key: 'projetos', to: '/painel/admin/projetos', label: 'Projetos', entityType: 'project' },
  { key: 'oportunidades', to: '/painel/admin/oportunidades', label: 'Editais e Oportunidades', entityType: 'opportunity' },
  { key: 'usuarios', to: '/painel/admin/usuarios', label: 'Usuários e Permissões' },
  { key: 'relatorios', to: '/painel/admin/relatorios', label: 'Relatórios' },
  { key: 'auditoria', to: '/painel/admin/auditoria', label: 'Auditoria' },
];

const KPI_CONFIG = [
  { type: 'agent', label: 'Agentes', to: '/painel/admin/agentes' },
  { type: 'event', label: 'Eventos', to: '/painel/admin/eventos' },
  { type: 'space', label: 'Espaços', to: '/painel/admin/espacos' },
  { type: 'project', label: 'Projetos', to: '/painel/admin/projetos' },
  { type: 'opportunity', label: 'Editais', to: '/painel/admin/oportunidades' },
];

const LOCALITY_OPTIONS = [
  'Sede de Jijoca',
  'Vila de Jericoacoara',
  'Lagoa do Paraíso',
  'Comunidades',
];

const LOCALITY_COLORS = {
  'Sede de Jijoca': '#254f38',
  'Vila de Jericoacoara': '#469b93',
  'Lagoa do Paraíso': '#dfa84e',
  Comunidades: '#e08c44',
};

const CATEGORY_COLORS = {
  agent: '#e59242',
  event: '#8b5cf6',
  space: '#469b93',
  project: '#5ca35f',
  opportunity: '#ee8b43',
};

const ROLE_LABELS = {
  admin: 'Administrador',
  gestor: 'Gestor Cultural',
  avaliador: 'Parecerista / Avaliador',
  agent: 'Agente Cultural',
  visitor: 'Visitante',
};

function AdminOutlineIcon({ name, size = 19 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (name) {
    case 'dashboard':
      return (
        <svg {...props}>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case 'agentes':
    case 'agent':
    case 'usuarios':
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
          <circle cx="16.5" cy="9" r="2.5" />
          <path d="M16.5 14c2.4 0 4.3 1.5 4.5 4.2" />
        </svg>
      );
    case 'eventos':
    case 'event':
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
          <path d="M8 2.8v3.4M16 2.8v3.4M3.5 9.5h17" />
          <circle cx="9" cy="14" r="1" fill="currentColor" />
          <circle cx="13" cy="14" r="1" fill="currentColor" />
        </svg>
      );
    case 'espacos':
    case 'space':
      return (
        <svg {...props}>
          <path d="M3 9.5L12 4l9 5.5" />
          <path d="M5 9.5v8.5M9.5 9.5v8.5M14.5 9.5v8.5M19 9.5v8.5" />
          <path d="M3 18.5h18M2 21h20" />
        </svg>
      );
    case 'projetos':
    case 'project':
      return (
        <svg {...props}>
          <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.2H18.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7z" />
        </svg>
      );
    case 'oportunidades':
    case 'relatorios':
      return (
        <svg {...props}>
          <path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9L14 3z" />
          <path d="M14 3v6h6M8 13h8M8 17h5" />
        </svg>
      );
    case 'opportunity':
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3z" />
        </svg>
      );
    case 'auditoria':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
          <path d="M8.8 11.2l1.6 1.6 3.2-3.2" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8.5-3 8.5h18S18 15 18 8" />
          <path d="M13.7 20a2 2 0 0 1-3.4 0" />
        </svg>
      );
    case 'download':
      return (
        <svg {...props}>
          <path d="M12 4v11M7.5 11L12 15.5 16.5 11" />
          <path d="M4 19h16" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case 'rocket':
      return (
        <svg {...props}>
          <path d="M14.5 4.5c3-.5 5 1.5 4.5 4.5-.6 3.5-3.4 6.7-7 8.5l-3.5-3.5c1.8-3.6 5-6.4 8.5-7z" />
          <path d="M8.5 14l-3 1 1-3M10 17.5l-2 2.5" />
          <circle cx="14.5" cy="9.5" r="1.2" />
        </svg>
      );
    case 'bars':
      return (
        <svg {...props}>
          <path d="M4 20h16M7 20v-7M12 20V8M17 20v-11" />
        </svg>
      );
    case 'clipboard':
      return (
        <svg {...props}>
          <rect x="5" y="4.5" width="14" height="16" rx="2" />
          <path d="M9 3h6v3H9zM8.5 11h7M8.5 15h5" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...props}>
          <path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z" />
        </svg>
      );
    default:
      return <McIcon name={name} size={size} />;
  }
}

function SidebarPalmDunes() {
  return (
    <div className="adm-sidebar__art" aria-hidden="true">
      <svg viewBox="0 0 256 112" preserveAspectRatio="none">
        <path
          d="M0 58 C64 66 135 84 256 98 L256 112 L0 112 Z"
          fill="#8fa98d"
          opacity="0.72"
        />
        <path
          d="M0 72 C78 78 156 96 256 106 L256 112 L0 112 Z"
          fill="#265038"
        />
        {/* Coqueiro estilizado à direita do menu lateral */}
        <path
          d="M196 102 C194 78 197 56 203 36"
          stroke="#265038"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <g fill="#3a6b4d">
          <path d="M203 36 C188 28 175 30 167 37 C178 35 190 35 203 36 Z" />
          <path d="M203 36 C186 38 173 46 168 56 C179 48 190 42 203 36 Z" />
          <path d="M203 36 C197 22 200 11 208 6 C205 16 203 26 203 36 Z" />
          <path d="M203 36 C217 26 230 27 239 34 C227 33 215 34 203 36 Z" />
          <path d="M203 36 C218 38 230 45 236 55 C225 47 214 41 203 36 Z" />
          <path d="M203 36 C209 46 212 56 211 66 C208 55 205 45 203 36 Z" />
        </g>
      </svg>
    </div>
  );
}

function MainDecorWaves() {
  return (
    <>
      <svg className="adm-main__top-waves" viewBox="0 0 420 130" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M90 120 C190 88 290 62 420 52 M140 128 C230 98 320 74 420 66"
          stroke="#dccba9"
          strokeWidth="1.4"
          fill="none"
        />
      </svg>
      <svg className="adm-main__bottom-waves" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M0 36 C260 12 520 44 820 26 C1090 10 1290 22 1440 14 L1440 48 L0 48 Z"
          fill="#8fa98d"
          opacity="0.55"
        />
        <path
          d="M280 48 C540 24 840 38 1120 20 C1270 10 1375 14 1440 20 L1440 48 Z"
          fill="#234d36"
        />
      </svg>
    </>
  );
}

function formatPtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('pt-BR');
}

function formatPtActivityDate(iso) {
  if (!iso) return 'Registro recente';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const datePart = d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${datePart} • ${hh}h${mm}`;
}

export default function AdminPanelPage() {
  const { module: paramModule } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const activeModule = paramModule || 'dashboard';
  const currentNav = NAV_ITEMS.find((n) => n.key === activeModule) || NAV_ITEMS[0];
  const activeEntityType = currentNav.entityType || null;

  const [authUser, setAuthUser] = useState(() => getAuthUser());
  const [sessionState, setSessionState] = useState({
    checking: true,
    allowed: false,
    reason: '',
    permissions: [],
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifAlignLeft, setNotifAlignLeft] = useState(false);
  const [notifMobileTop, setNotifMobileTop] = useState(72);
  const [areaSearch, setAreaSearch] = useState('');
  const [areaPageSize, setAreaPageSize] = useState('10');
  const [areaPage, setAreaPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Dados reais do backend / banco
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Estado de módulos de entidades
  const [moduleItems, setModuleItems] = useState([]);
  const [modulePage, setModulePage] = useState(1);
  const [recentRecordsFallback, setRecentRecordsFallback] = useState([]);
  const [loadingModule, setLoadingModule] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [localityFilter, setLocalityFilter] = useState('');
  const [oppSubTab, setOppSubTab] = useState(() =>
    searchParams.get('tab') === 'inscricoes' ? 'inscricoes' : 'editais'
  );
  const [registrations, setRegistrations] = useState([]);

  // Usuários & Permissões
  const [usersData, setUsersData] = useState({ items: [], roles: [] });
  const [usersSubTab, setUsersSubTab] = useState('users');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'gestor',
    department: 'Secretaria de Cultura',
  });

  // Auditoria
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditModuleFilter, setAuditModuleFilter] = useState('');

  // Modal Criar/Editar Entidade e Modal Detalhes
  const [entityModal, setEntityModal] = useState(null); // { mode: 'create'|'edit', entityType, item? }
  const [detailModal, setDetailModal] = useState(null); // item pendente ou entidade

  const notifRef = useRef(null);
  const exportRef = useRef(null);
  const pendingTableRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const hasPerm = (perm) => sessionState.permissions.includes(perm);

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
    setExportOpen(false);
    if (searchParams.get('tab') === 'inscricoes') {
      setOppSubTab('inscricoes');
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setExportOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const updateNotifPosition = () => {
      if (!notifRef.current) return;
      const rect = notifRef.current.getBoundingClientRect();
      setNotifAlignLeft(rect.right < 320);
      setNotifMobileTop(Math.max(56, Math.round(rect.bottom + 8)));
    };
    updateNotifPosition();
    window.addEventListener('resize', updateNotifPosition);
    window.addEventListener('scroll', updateNotifPosition, true);
    return () => {
      window.removeEventListener('resize', updateNotifPosition);
      window.removeEventListener('scroll', updateNotifPosition, true);
    };
  }, [notifOpen]);

  // Validação de acesso no cliente + backend
  useEffect(() => {
    let active = true;
    async function initAccess() {
      const current = getAuthUser();
      setAuthUser(current);
      if (!current?.isLoggedIn) {
        if (active) {
          setSessionState({ checking: false, allowed: false, reason: 'unauthenticated', permissions: [] });
        }
        return;
      }
      const check = await verifyAdminSession();
      if (!active) return;
      if (check.allowed) {
        await syncAdminBackendSnapshot();
      }
      setSessionState({
        checking: false,
        allowed: check.allowed,
        reason: check.reason || '',
        message: check.message || '',
        permissions: check.permissions || [],
      });
    }
    initAccess();
    return () => {
      active = false;
    };
  }, []);

  const refreshOverview = async (q = globalQuery) => {
    setLoadingOverview(true);
    try {
      const data = await fetchAdminOverview(q);
      setOverview(data);
      if ((data?.pendingItems || []).length === 0) {
        const [ags, evs, sps, opps] = await Promise.all([
          fetchAdminEntities('agent', { q }),
          fetchAdminEntities('event', { q }),
          fetchAdminEntities('space', { q }),
          fetchAdminEntities('opportunity', { q }),
        ]);
        const combined = [...opps, ...evs, ...sps, ...ags.slice(0, 12)]
          .sort(
            (a, b) =>
              new Date(b.updatedAt || b.createdAt || 0).getTime() -
              new Date(a.updatedAt || a.createdAt || 0).getTime()
          )
          .slice(0, 6);
        setRecentRecordsFallback(combined);
      } else {
        setRecentRecordsFallback([]);
      }
    } catch (err) {
      showToast(err.message || 'Falha ao carregar indicadores.');
    } finally {
      setLoadingOverview(false);
    }
  };

  const refreshActiveModule = async () => {
    if (!sessionState.allowed) return;
    setLoadingModule(true);
    try {
      if (activeEntityType) {
        const list = await fetchAdminEntities(activeEntityType, {
          q: globalQuery,
          status: statusFilter,
          locality: localityFilter,
        });
        setModuleItems(list);
        if (activeEntityType === 'opportunity') {
          const regs = await fetchAdminRegistrations();
          setRegistrations(regs);
        }
      } else if (activeModule === 'usuarios') {
        const res = await fetchAdminUsers();
        setUsersData(res);
      } else if (activeModule === 'auditoria' && hasPerm('audit.view')) {
        const logs = await fetchAdminAuditLogs({
          module: auditModuleFilter,
          q: globalQuery,
        });
        setAuditLogs(logs);
      }
    } catch (err) {
      showToast(err.message || 'Erro ao carregar dados do módulo.');
    } finally {
      setLoadingModule(false);
    }
  };

  useEffect(() => {
    if (!sessionState.allowed) return;
    refreshOverview(globalQuery);
  }, [sessionState.allowed, globalQuery]);

  useEffect(() => {
    setModulePage(1);
  }, [activeModule, statusFilter, localityFilter, globalQuery]);

  useEffect(() => {
    if (!sessionState.allowed) return;
    refreshActiveModule();
  }, [sessionState.allowed, activeModule, statusFilter, localityFilter, auditModuleFilter, globalQuery]);

  const handleApproveEntity = async (entityType, id) => {
    try {
      await setAdminEntityStatus(entityType, id, 1);
      showToast('Cadastro aprovado e publicado no Mapa da Cultura!');
      await Promise.all([refreshOverview(), refreshActiveModule()]);
      setDetailModal(null);
    } catch (err) {
      showToast(err.message || 'Não foi possível aprovar.');
    }
  };

  const handleSetPendingEntity = async (entityType, id, nextStatus) => {
    try {
      await setAdminEntityStatus(entityType, id, nextStatus);
      showToast(nextStatus === 0 ? 'Movido para aguardando aprovação.' : 'Registro arquivado.');
      await Promise.all([refreshOverview(), refreshActiveModule()]);
      setDetailModal(null);
    } catch (err) {
      showToast(err.message || 'Não foi possível alterar o status.');
    }
  };

  const handleDeleteEntity = async (entityType, item) => {
    if (!window.confirm(`Deseja realmente remover "${item.name}"?`)) return;
    try {
      await deleteAdminEntity(entityType, item.id);
      showToast('Registro excluído com sucesso.');
      await Promise.all([refreshOverview(), refreshActiveModule()]);
    } catch (err) {
      showToast(err.message || 'Não foi possível excluir.');
    }
  };

  const handleExport = async (format) => {
    setExportOpen(false);
    if (!hasPerm('reports.export')) {
      showToast('Seu perfil não possui permissão para exportar relatórios.');
      return;
    }

    const typesToFetch = activeEntityType
      ? [activeEntityType]
      : ['agent', 'event', 'space', 'project', 'opportunity'];

    const allRows = [];
    for (const t of typesToFetch) {
      const list = await fetchAdminEntities(t, { q: globalQuery });
      const label = ENTITY_META[t]?.pluralLabel || t;
      for (const it of list) {
        allRows.push({
          id: it.id,
          name: it.name,
          module: label,
          type: it.type?.name || 'Padrão',
          area: (it.terms?.area || []).join(', ') || '—',
          locality: it.locality || 'Sede de Jijoca',
          status:
            Number(it.status ?? 1) === 1
              ? 'Aprovado / Publicado'
              : Number(it.status ?? 1) === 0
                ? 'Pendente'
                : 'Arquivado',
          createdAt: formatPtDate(it.createdAt),
        });
      }
    }

    const columns = [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Nome / Proponente' },
      { key: 'module', label: 'Módulo' },
      { key: 'type', label: 'Tipo' },
      { key: 'area', label: 'Área Cultural' },
      { key: 'locality', label: 'Localidade' },
      { key: 'status', label: 'Status' },
      { key: 'createdAt', label: 'Data de Cadastro' },
    ];

    const scopeLabel = activeEntityType ? currentNav.label : 'Indicadores e Cadastros Culturais';
    const fileBase = `secult-jijoca-${activeModule}-${new Date().toISOString().slice(0, 10)}`;

    await logReportExport(format, scopeLabel);

    if (format === 'csv') {
      exportRowsToCsv(fileBase, columns, allRows);
      showToast('Arquivo CSV exportado com sucesso!');
    } else if (format === 'excel') {
      exportRowsToExcel(fileBase, `Relatório — ${scopeLabel}`, columns, allRows);
      showToast('Planilha Excel (.xls) exportada com sucesso!');
    } else {
      const summary = KPI_CONFIG.map((k) => ({
        label: k.label,
        value: overview?.indicators?.[k.type]?.total ?? 0,
      }));
      exportRowsToPdfPrint(`Relatório Administrativo — ${scopeLabel}`, summary, columns, allRows);
    }

    if (activeModule === 'auditoria') {
      refreshActiveModule();
    } else {
      refreshOverview();
    }
  };

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  // Donut Chart geométrico real
  const donutSegments = useMemo(() => {
    const cats = overview?.byCategory || [];
    const total = cats.reduce((acc, c) => acc + (c.count || 0), 0);
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    if (total === 0) return { total: 0, circumference, radius, slices: [] };

    let offsetAcc = 0;
    const slices = cats
      .filter((c) => c.count > 0)
      .map((c) => {
        const fraction = c.count / total;
        const length = fraction * circumference;
        const slice = {
          ...c,
          color: CATEGORY_COLORS[c.type] || '#234d36',
          dashArray: `${Math.max(0, length - 2)} ${circumference}`,
          dashOffset: -offsetAcc,
        };
        offsetAcc += length;
        return slice;
      });
    return { total, circumference, radius, slices };
  }, [overview]);

  // Escala real do gráfico de barras por localidade
  const localityChart = useMemo(() => {
    const items = overview?.byLocality || LOCALITY_OPTIONS.map((locality) => ({ locality, count: 0 }));
    const rawMax = Math.max(0, ...items.map((i) => i.count));
    const niceMax = rawMax === 0 ? 4 : Math.ceil(rawMax / 4) * 4;
    const ticks = [niceMax, Math.round(niceMax * 0.75), Math.round(niceMax * 0.5), Math.round(niceMax * 0.25), 0];
    return { items, max: niceMax, ticks };
  }, [overview]);

  // Redirecionamentos de autenticação e permissão
  if (!authUser?.isLoggedIn && !sessionState.checking) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (sessionState.checking) {
    return (
      <div className="adm-denied">
        <div className="adm-denied__card">
          <h1>Verificando credenciais...</h1>
          <p>Validando acesso junto à Secretaria de Cultura de Jijoca de Jericoacoara.</p>
        </div>
      </div>
    );
  }

  if (!sessionState.allowed) {
    return (
      <div className="adm-denied">
        <div className="adm-denied__card">
          <h1>Acesso Restrito</h1>
          <p>
            {sessionState.message ||
              'Esta área é exclusiva para perfis administrativos da Secretaria Municipal de Cultura.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/painel" className="adm-btn-ghost">
              Ir para Painel do Agente
            </Link>
            <button type="button" className="adm-btn-approve" onClick={handleLogout}>
              Entrar com outra conta
            </button>
          </div>
        </div>
      </div>
    );
  }

  const userName = authUser?.profile?.name || 'Administrador';
  const userRoleLabel = ROLE_LABELS[authUser?.role] || 'Administrador';
  const userInitials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const renderDashboard = () => {
    const indicators = overview?.indicators || {};
    const pendingItems = overview?.pendingItems || [];
    const pendingCount = overview?.pendingCount || 0;
    const ongoing = overview?.ongoingProcesses || { count: 0, progressPercent: 0 };
    const activities = overview?.recentActivities || [];

    return (
      <>
        {/* 1. Cards com indicadores gerais */}
        <section className="adm-kpi-grid" aria-label="Indicadores culturais">
          {KPI_CONFIG.map((kpi) => {
            const stat = indicators[kpi.type] || { total: 0, percentChange: 0 };
            const sign = stat.percentChange >= 0 ? '↑' : '↓';
            return (
              <Link key={kpi.type} to={kpi.to} className="adm-kpi-card">
                <div className="adm-kpi-card__top">
                  <span className={`adm-kpi-card__badge adm-kpi-card__badge--${kpi.type}`}>
                    <AdminOutlineIcon name={kpi.type} size={20} />
                  </span>
                  <span className="adm-kpi-card__label">{kpi.label}</span>
                </div>
                <div className="adm-kpi-card__value">
                  {Number(stat.total || 0).toLocaleString('pt-BR')}
                </div>
                <div className="adm-kpi-card__trend">
                  <span>
                    {sign} {Math.abs(stat.percentChange || 0)}%
                  </span>
                  <span className="muted">em relação ao mês anterior</span>
                </div>
              </Link>
            );
          })}
        </section>

        {/* 2. Cadastros aguardando aprovação & Processos em andamento */}
        <section className="adm-banners-grid" aria-label="Acompanhamento de processos">
          <div className="adm-banner-card adm-banner-card--amber">
            <div className="adm-banner-card__left">
              <span className="adm-banner-card__icon adm-banner-card__icon--amber">
                <AdminOutlineIcon name="clock" size={22} />
              </span>
              <div>
                <h2 className="adm-banner-card__title">Cadastros Aguardando Aprovação</h2>
                <p className="adm-banner-card__sub">
                  {pendingCount}{' '}
                  {pendingCount === 1
                    ? 'novo cadastro pendente de análise'
                    : 'novos cadastros pendentes de análise'}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="adm-banner-card__btn"
              onClick={() => pendingTableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            >
              <span>Revisar →</span>
            </button>
          </div>

          <div className="adm-banner-card adm-banner-card--green">
            <div className="adm-banner-card__left">
              <span className="adm-banner-card__icon adm-banner-card__icon--green">
                <AdminOutlineIcon name="rocket" size={22} />
              </span>
              <div>
                <h2 className="adm-banner-card__title">Inscrições e Projetos em Andamento</h2>
                <p className="adm-banner-card__sub">
                  {ongoing.count}{' '}
                  {ongoing.count === 1 ? 'processo em fase de avaliação' : 'processos em fase de avaliação'}
                </p>
              </div>
            </div>
            <Link
              to="/painel/admin/oportunidades?tab=inscricoes"
              className="adm-banner-card__btn"
            >
              <span>Acompanhar</span>
            </Link>
            <div className="adm-banner-card__progress" aria-hidden="true">
              <div
                className="adm-banner-card__progress-bar"
                style={{ width: `${ongoing.count > 0 ? Math.max(12, ongoing.progressPercent) : 0}%` }}
              />
            </div>
          </div>
        </section>

        {/* 3. Gráficos de distribuição por localidade e categoria */}
        <section className="adm-charts-grid" aria-label="Gráficos de distribuição cultural">
          <div className="adm-panel-card">
            <div className="adm-panel-card__head">
              <h2 className="adm-panel-card__title">
                <AdminOutlineIcon name="bars" size={18} />
                <span>Distribuição Cultural por Localidade</span>
              </h2>
            </div>

            <div className="adm-barchart">
              <div className="adm-barchart__yaxis" aria-hidden="true">
                {localityChart.ticks.map((tick, idx) => (
                  <span key={idx}>{tick.toLocaleString('pt-BR')}</span>
                ))}
              </div>
              <div className="adm-barchart__plot">
                <div className="adm-barchart__grid" aria-hidden="true">
                  {localityChart.ticks.map((_, idx) => (
                    <div key={idx} className="adm-barchart__grid-line" />
                  ))}
                </div>
                <div className="adm-barchart__bars">
                  {localityChart.items.map((loc) => {
                    const heightPct =
                      loc.count > 0 ? Math.max(8, Math.round((loc.count / localityChart.max) * 100)) : 3;
                    return (
                      <div key={loc.locality} className="adm-barchart__col">
                        <span className="adm-barchart__val">{loc.count.toLocaleString('pt-BR')}</span>
                        <div
                          className="adm-barchart__bar"
                          style={{
                            height: `${heightPct}%`,
                            background: LOCALITY_COLORS[loc.locality] || '#254f38',
                            opacity: loc.count === 0 ? 0.25 : 1,
                          }}
                          title={`${loc.locality}: ${loc.count}`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="adm-barchart__xlabels">
                  {localityChart.items.map((loc) => (
                    <span key={loc.locality}>{loc.locality}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="adm-panel-card">
            <div className="adm-panel-card__head">
              <h2 className="adm-panel-card__title">
                <AdminOutlineIcon name="bars" size={18} />
                <span>Distribuição por Categoria</span>
              </h2>
            </div>

            <div className="adm-donut-wrap">
              <svg className="adm-donut-svg" viewBox="0 0 160 160" role="img" aria-label="Gráfico de categorias">
                <circle
                  cx="80"
                  cy="80"
                  r={donutSegments.radius}
                  fill="none"
                  stroke="#ebe0cc"
                  strokeWidth="26"
                />
                {donutSegments.slices.map((slice) => (
                  <circle
                    key={slice.type}
                    cx="80"
                    cy="80"
                    r={donutSegments.radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth="26"
                    strokeDasharray={slice.dashArray}
                    strokeDashoffset={slice.dashOffset}
                    transform="rotate(-90 80 80)"
                  >
                    <title>{`${slice.label}: ${slice.count} (${slice.percentage}%)`}</title>
                  </circle>
                ))}
                <text
                  x="80"
                  y="77"
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="800"
                  fill="#241f18"
                >
                  {donutSegments.total}
                </text>
                <text x="80" y="94" textAnchor="middle" fontSize="10" fill="#6f6250">
                  registros
                </text>
              </svg>

              <div className="adm-donut-legend">
                {(overview?.byCategory || []).map((cat) => (
                  <div key={cat.type} className="adm-donut-legend__row">
                    <span className="adm-donut-legend__left">
                      <span
                        className="adm-donut-legend__dot"
                        style={{ background: CATEGORY_COLORS[cat.type] || '#234d36' }}
                      />
                      <span>{cat.label}</span>
                    </span>
                    <span className="adm-donut-legend__pct">{cat.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Tabela de Pendências Administrativas & Atividades Recentes */}
        <section className="adm-bottom-grid" ref={pendingTableRef}>
          <div className="adm-panel-card">
            <div className="adm-panel-card__head">
              <h2 className="adm-panel-card__title">
                <AdminOutlineIcon name="clipboard" size={18} />
                <span>Pendências Administrativas</span>
              </h2>
              {hasPerm('entities.manage') && (
                <button
                  type="button"
                  className="adm-btn-ghost"
                  onClick={() => setEntityModal({ mode: 'create', entityType: 'agent' })}
                >
                  + Novo Cadastro
                </button>
              )}
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Nome / Proponente</th>
                    <th>Tipo</th>
                    <th>Localidade</th>
                    <th>Data de Envio</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingItems.length === 0 ? (
                    recentRecordsFallback.length > 0 ? (
                      recentRecordsFallback.map((rec) => {
                        const eType = rec['@entityType'] || 'agent';
                        const typeLabels = {
                          agent: 'Agentes',
                          event: 'Eventos',
                          space: 'Espaços',
                          project: 'Projetos',
                          opportunity: 'Editais',
                        };
                        const singlePaths = {
                          agent: '/agente',
                          event: '/evento',
                          space: '/espaco',
                          project: '/projeto',
                          opportunity: '/oportunidade',
                        };
                        return (
                          <tr key={`${eType}-${rec.id}`}>
                            <td>
                              <strong>{rec.name}</strong>
                            </td>
                            <td>{typeLabels[eType] || eType}</td>
                            <td>{rec.locality || 'Sede de Jijoca'}</td>
                            <td>{formatPtDate(rec.createdAt)}</td>
                            <td>
                              <span className="adm-badge adm-badge--approved">Publicado</span>
                            </td>
                            <td>
                              <div className="adm-row-actions">
                                <button
                                  type="button"
                                  className="adm-btn-ghost"
                                  onClick={() =>
                                    setDetailModal({
                                      ...rec,
                                      entityType: eType,
                                      typeLabel: typeLabels[eType] || eType,
                                      area: (rec.terms?.area || [])[0] || '',
                                    })
                                  }
                                >
                                  Detalhes
                                </button>
                                <Link
                                  to={`${singlePaths[eType]}/${rec.id}`}
                                  className="adm-btn-approve"
                                  style={{ textDecoration: 'none' }}
                                >
                                  Abrir
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="adm-empty">
                          {loadingOverview
                            ? 'Carregando pendências...'
                            : 'Nenhum cadastro pendente de aprovação no momento.'}
                        </td>
                      </tr>
                    )
                  ) : (
                    pendingItems.slice(0, 8).map((item) => (
                      <tr key={`${item.entityType}-${item.id}`}>
                        <td>
                          <strong>{item.name}</strong>
                        </td>
                        <td>{item.typeLabel}</td>
                        <td>{item.locality}</td>
                        <td>{formatPtDate(item.createdAt)}</td>
                        <td>
                          <span className="adm-badge adm-badge--pending">Pendente</span>
                        </td>
                        <td>
                          <div className="adm-row-actions">
                            {hasPerm('entities.approve') && (
                              <button
                                type="button"
                                className="adm-btn-approve"
                                onClick={() => handleApproveEntity(item.entityType, item.id)}
                              >
                                Aprovar
                              </button>
                            )}
                            <button
                              type="button"
                              className="adm-btn-ghost"
                              onClick={() => setDetailModal(item)}
                            >
                              Detalhes
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="adm-panel-card">
            <div className="adm-panel-card__head">
              <h2 className="adm-panel-card__title">
                <AdminOutlineIcon name="bolt" size={18} />
                <span>Atividades Recentes</span>
              </h2>
              {hasPerm('audit.view') && (
                <Link to="/painel/admin/auditoria" className="adm-btn-ghost">
                  Ver tudo
                </Link>
              )}
            </div>

            {activities.length === 0 ? (
              <div className="adm-empty">Nenhuma atividade registrada ainda.</div>
            ) : (
              <div className="adm-activity-list">
                {activities.slice(0, 5).map((act) => {
                  const isGreen = act.module === 'space' || act.action === 'approve';
                  return (
                    <div key={act.id} className="adm-activity-item">
                      <span
                        className={`adm-activity-item__icon ${isGreen ? 'adm-activity-item__icon--space' : ''}`}
                      >
                        <AdminOutlineIcon
                          name={
                            act.module === 'space'
                              ? 'space'
                              : act.module === 'event'
                                ? 'event'
                                : act.module === 'opportunity' || act.module === 'reports'
                                  ? 'oportunidades'
                                  : 'agent'
                          }
                          size={16}
                        />
                      </span>
                      <div>
                        <div className="adm-activity-item__title">{act.details || act.targetName}</div>
                        <div className="adm-activity-item__time">
                          {formatPtActivityDate(act.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </>
    );
  };

  const renderEntityModule = () => {
    const meta = ENTITY_META[activeEntityType] || ENTITY_META.agent;
    const singleRouteMap = {
      agent: '/agente',
      event: '/evento',
      space: '/espaco',
      project: '/projeto',
      opportunity: '/oportunidade',
    };
    const PAGE_SIZE = 25;
    const totalPages = Math.max(1, Math.ceil(moduleItems.length / PAGE_SIZE));
    const safePage = Math.min(modulePage, totalPages);
    const pagedItems = moduleItems.slice(
      (safePage - 1) * PAGE_SIZE,
      safePage * PAGE_SIZE
    );

    return (
      <div className="adm-panel-card">
        <div className="adm-module-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h2 className="adm-panel-card__title">
              <AdminOutlineIcon name={activeModule} size={20} />
              <span>Gestão de {currentNav.label}</span>
            </h2>
            {activeEntityType === 'opportunity' && (
              <div className="adm-tabs" role="tablist">
                <button
                  type="button"
                  className={`adm-tab-btn ${oppSubTab === 'editais' ? 'is-active' : ''}`}
                  onClick={() => {
                    setOppSubTab('editais');
                    setSearchParams({});
                  }}
                >
                  Editais ({moduleItems.length})
                </button>
                <button
                  type="button"
                  className={`adm-tab-btn ${oppSubTab === 'inscricoes' ? 'is-active' : ''}`}
                  onClick={() => {
                    setOppSubTab('inscricoes');
                    setSearchParams({ tab: 'inscricoes' });
                  }}
                >
                  Inscrições Recebidas ({registrations.length})
                </button>
              </div>
            )}
          </div>

          <div className="adm-module-filters">
            {oppSubTab !== 'inscricoes' && (
              <>
                <select
                  className="adm-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filtrar por status"
                >
                  <option value="all">Todos os status</option>
                  <option value="1">Aprovados / Publicados</option>
                  <option value="0">Aguardando Aprovação</option>
                  <option value="-1">Arquivados</option>
                </select>

                <select
                  className="adm-select"
                  value={localityFilter}
                  onChange={(e) => setLocalityFilter(e.target.value)}
                  aria-label="Filtrar por localidade"
                >
                  <option value="">Todas as localidades</option>
                  {LOCALITY_OPTIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </>
            )}

            {hasPerm('entities.manage') && oppSubTab !== 'inscricoes' && (
              <button
                type="button"
                className="adm-export-btn"
                onClick={() => setEntityModal({ mode: 'create', entityType: activeEntityType })}
              >
                <span>+ Novo {meta.label}</span>
              </button>
            )}
          </div>
        </div>

        {activeEntityType === 'opportunity' && oppSubTab === 'inscricoes' ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Edital / Oportunidade</th>
                  <th>Proponente</th>
                  <th>Categoria</th>
                  <th>Envio</th>
                  <th>Status</th>
                  <th>Avaliação</th>
                </tr>
              </thead>
              <tbody>
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="adm-empty">
                      Nenhuma inscrição registrada em editais até o momento.
                    </td>
                  </tr>
                ) : (
                  registrations.map((reg) => (
                    <tr key={reg.id}>
                      <td><strong>{reg.code || reg.id}</strong></td>
                      <td>{reg.title}</td>
                      <td>{reg.responsible}</td>
                      <td>{reg.category || '—'}</td>
                      <td>{formatPtDate(reg.sentAt)}</td>
                      <td>
                        <span
                          className={`adm-badge ${
                            reg.status === 'Aprovada'
                              ? 'adm-badge--approved'
                              : reg.status === 'Inabilitada'
                                ? 'adm-badge--rejected'
                                : 'adm-badge--pending'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </td>
                      <td>
                        {hasPerm('entities.approve') ? (
                          <select
                            className="adm-select"
                            style={{ height: 32, fontSize: '0.78rem' }}
                            value={reg.status}
                            onChange={async (e) => {
                              await updateAdminRegistrationStatus(reg.id, e.target.value);
                              showToast('Status da inscrição atualizado!');
                              await Promise.all([refreshOverview(), refreshActiveModule()]);
                            }}
                          >
                            <option value="Enviada">Enviada</option>
                            <option value="Em avaliação">Em avaliação</option>
                            <option value="Aprovada">Aprovada</option>
                            <option value="Inabilitada">Inabilitada</option>
                          </select>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome / Título</th>
                  <th>Tipo</th>
                  <th>Área Cultural</th>
                  <th>Localidade</th>
                  <th>Data</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {moduleItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="adm-empty">
                      {loadingModule
                        ? 'Carregando registros...'
                        : `Nenhum registro de ${meta.label.toLowerCase()} encontrado para os filtros selecionados.`}
                    </td>
                  </tr>
                ) : (
                  pagedItems.map((item) => {
                    const st = Number(item.status ?? 1);
                    const thumb = item.thumbUrl || item.files?.avatar?.url || '';
                    return (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  flexShrink: 0,
                                  border: '1px solid #dfd3bc',
                                }}
                                loading="lazy"
                              />
                            ) : null}
                            <div>
                              <strong>{item.name}</strong>
                              {item.endereco && (
                                <div style={{ fontSize: '0.74rem', color: '#6f6250' }}>
                                  {item.endereco}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>{item.type?.name || 'Padrão'}</td>
                        <td>{(item.terms?.area || []).slice(0, 3).join(', ') || '—'}</td>
                        <td>{item.locality || 'Sede de Jijoca'}</td>
                        <td>{formatPtDate(item.createdAt)}</td>
                        <td>
                          <span
                            className={`adm-badge ${
                              st === 1
                                ? 'adm-badge--approved'
                                : st === 0
                                  ? 'adm-badge--pending'
                                  : 'adm-badge--rejected'
                            }`}
                          >
                            {st === 1 ? 'Publicado' : st === 0 ? 'Pendente' : 'Arquivado'}
                          </span>
                        </td>
                        <td>
                          <div className="adm-row-actions">
                            {st !== 1 && hasPerm('entities.approve') && (
                              <button
                                type="button"
                                className="adm-btn-approve"
                                onClick={() => handleApproveEntity(activeEntityType, item.id)}
                              >
                                Aprovar
                              </button>
                            )}
                            <button
                              type="button"
                              className="adm-btn-ghost"
                              onClick={() =>
                                setDetailModal({
                                  ...item,
                                  entityType: activeEntityType,
                                  typeLabel: currentNav.label,
                                  area: (item.terms?.area || []).join(', '),
                                })
                              }
                            >
                              Detalhes
                            </button>
                            {st === 1 && (
                              <Link
                                to={`${singleRouteMap[activeEntityType]}/${item.id}`}
                                className="adm-btn-ghost"
                              >
                                Ver página
                              </Link>
                            )}
                            {hasPerm('entities.manage') && (
                              <>
                                <button
                                  type="button"
                                  className="adm-btn-ghost"
                                  onClick={() =>
                                    setEntityModal({
                                      mode: 'edit',
                                      entityType: activeEntityType,
                                      item,
                                    })
                                  }
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  className="adm-btn-danger"
                                  onClick={() => handleDeleteEntity(activeEntityType, item)}
                                >
                                  Excluir
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {moduleItems.length > PAGE_SIZE && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 10px 4px',
                  fontSize: '0.82rem',
                  color: '#5b4e3d',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <span>
                  Exibindo {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, moduleItems.length)} de{' '}
                  <strong>{moduleItems.length}</strong> registros reais
                </span>
                <div className="adm-row-actions">
                  <button
                    type="button"
                    className="adm-btn-ghost"
                    disabled={safePage <= 1}
                    onClick={() => setModulePage((p) => Math.max(1, p - 1))}
                  >
                    ← Anterior
                  </button>
                  <span style={{ padding: '0 8px', fontWeight: 700 }}>
                    Página {safePage} de {totalPages}
                  </span>
                  <button
                    type="button"
                    className="adm-btn-ghost"
                    disabled={safePage >= totalPages}
                    onClick={() => setModulePage((p) => Math.min(totalPages, p + 1))}
                  >
                    Próxima →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderUsersAndPermissions = () => {
    const users = usersData.items || [];
    const roles = usersData.roles || [];

    const handleCreateUser = async (e) => {
      e.preventDefault();
      try {
        await createAdminUser(userForm);
        setUserModalOpen(false);
        setUserForm({
          name: '',
          email: '',
          password: '',
          role: 'gestor',
          department: 'Secretaria de Cultura',
        });
        showToast('Usuário cadastrado com sucesso!');
        refreshActiveModule();
      } catch (err) {
        showToast(err.message || 'Erro ao cadastrar usuário.');
      }
    };

    const handleTogglePermission = async (roleObj, permId) => {
      if (!hasPerm('permissions.manage') || roleObj.id === 'admin') return;
      const exists = roleObj.permissions.includes(permId);
      const nextPerms = exists
        ? roleObj.permissions.filter((p) => p !== permId)
        : [...roleObj.permissions, permId];
      try {
        await updateRolePermissions(roleObj.id, nextPerms);
        showToast(`Permissões do perfil "${roleObj.label}" atualizadas!`);
        refreshActiveModule();
      } catch (err) {
        showToast(err.message || 'Erro ao salvar permissões.');
      }
    };

    return (
      <div className="adm-panel-card">
        <div className="adm-module-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <h2 className="adm-panel-card__title">
              <AdminOutlineIcon name="usuarios" size={20} />
              <span>Usuários e Controle de Permissões</span>
            </h2>
            <div className="adm-tabs">
              <button
                type="button"
                className={`adm-tab-btn ${usersSubTab === 'users' ? 'is-active' : ''}`}
                onClick={() => setUsersSubTab('users')}
              >
                Usuários ({users.length})
              </button>
              <button
                type="button"
                className={`adm-tab-btn ${usersSubTab === 'permissions' ? 'is-active' : ''}`}
                onClick={() => setUsersSubTab('permissions')}
              >
                Perfis e Permissões
              </button>
            </div>
          </div>

          {usersSubTab === 'users' && hasPerm('users.manage') && (
            <button
              type="button"
              className="adm-export-btn"
              onClick={() => setUserModalOpen(true)}
            >
              + Novo Usuário
            </button>
          )}
        </div>

        {usersSubTab === 'users' ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Setor / Vínculo</th>
                  <th>Perfil de Acesso</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isRoot = u.email?.toLowerCase() === 'admin@gmail.com';
                  return (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>{u.department || 'Secretaria de Cultura'}</td>
                      <td>
                        {hasPerm('users.manage') && !isRoot ? (
                          <select
                            className="adm-select"
                            style={{ height: 32, fontSize: '0.78rem' }}
                            value={u.role || 'agent'}
                            onChange={async (e) => {
                              await updateAdminUser(u.id, { role: e.target.value });
                              showToast('Perfil do usuário atualizado!');
                              refreshActiveModule();
                            }}
                          >
                            {Object.entries(ROLE_LABELS).map(([id, label]) => (
                              <option key={id} value={id}>
                                {label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="adm-badge adm-badge--role">
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`adm-badge ${u.active !== false ? 'adm-badge--approved' : 'adm-badge--rejected'}`}>
                          {u.active !== false ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td>
                        {hasPerm('users.manage') && !isRoot ? (
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-btn-ghost"
                              onClick={async () => {
                                await updateAdminUser(u.id, { active: u.active === false });
                                showToast('Status da conta atualizado.');
                                refreshActiveModule();
                              }}
                            >
                              {u.active === false ? 'Ativar' : 'Desativar'}
                            </button>
                            <button
                              type="button"
                              className="adm-btn-danger"
                              onClick={async () => {
                                if (!window.confirm(`Remover usuário ${u.name}?`)) return;
                                await deleteAdminUser(u.id);
                                showToast('Usuário removido.');
                                refreshActiveModule();
                              }}
                            >
                              Remover
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#776957' }}>Conta Principal</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Permissão do Sistema</th>
                  {roles.map((r) => (
                    <th key={r.id} style={{ textAlign: 'center' }}>
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_CATALOG.map((perm) => (
                  <tr key={perm.id}>
                    <td>
                      <strong>{perm.label}</strong>
                      <div style={{ fontSize: '0.73rem', color: '#786a58' }}>{perm.id}</div>
                    </td>
                    {roles.map((r) => {
                      const checked = r.permissions.includes(perm.id);
                      const disabled = r.id === 'admin' || !hasPerm('permissions.manage');
                      return (
                        <td key={r.id} style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => handleTogglePermission(r, perm.id)}
                            aria-label={`${r.label} - ${perm.label}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {userModalOpen && (
          <div className="adm-modal-backdrop" role="dialog" aria-modal="true">
            <div className="adm-modal">
              <div className="adm-modal__head">
                <h3>Novo Usuário do Sistema</h3>
                <button type="button" className="adm-btn-ghost" onClick={() => setUserModalOpen(false)}>
                  ✕
                </button>
              </div>
              <form onSubmit={handleCreateUser}>
                <div className="adm-modal__body">
                  <div className="adm-field">
                    <label htmlFor="adm-u-name">Nome completo *</label>
                    <input
                      id="adm-u-name"
                      className="adm-input"
                      required
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="adm-u-email">E-mail de acesso *</label>
                    <input
                      id="adm-u-email"
                      type="email"
                      className="adm-input"
                      required
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="adm-u-pass">Senha inicial *</label>
                    <input
                      id="adm-u-pass"
                      type="password"
                      minLength={4}
                      className="adm-input"
                      required
                      placeholder="Mínimo 4 caracteres"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="adm-u-role">Perfil de Permissão</label>
                    <select
                      id="adm-u-role"
                      className="adm-select"
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    >
                      {Object.entries(ROLE_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="adm-field">
                    <label htmlFor="adm-u-dept">Setor / Lotação</label>
                    <input
                      id="adm-u-dept"
                      className="adm-input"
                      value={userForm.department}
                      onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                    />
                  </div>
                </div>
                <div className="adm-modal__foot">
                  <button type="button" className="adm-btn-ghost" onClick={() => setUserModalOpen(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="adm-btn-approve">
                    Salvar Usuário
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderReports = () => {
    const byCat = overview?.byCategory || [];
    const byLoc = overview?.byLocality || [];
    const byArea = overview?.byCulturalArea || [];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="adm-panel-card">
          <div className="adm-module-toolbar">
            <div>
              <h2 className="adm-panel-card__title">
                <AdminOutlineIcon name="relatorios" size={20} />
                <span>Relatórios Gerenciais Consolidados</span>
              </h2>
              <p style={{ fontSize: '0.83rem', color: '#655847', marginTop: 4 }}>
                Dados consolidados em tempo real a partir dos cadastros reais do município de Jijoca de Jericoacoara.
              </p>
            </div>
            <div className="adm-row-actions">
              <button type="button" className="adm-btn-ghost" onClick={() => handleExport('csv')}>
                Baixar CSV
              </button>
              <button type="button" className="adm-btn-ghost" onClick={() => handleExport('excel')}>
                Baixar Excel (.xls)
              </button>
              <button type="button" className="adm-export-btn" onClick={() => handleExport('pdf')}>
                <AdminOutlineIcon name="download" size={16} />
                <span>Gerar PDF Oficial</span>
              </button>
            </div>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Módulo Cultural</th>
                  <th>Total de Cadastros</th>
                  <th>Publicados / Aprovados</th>
                  <th>Aguardando Aprovação</th>
                  <th>Participação no Acervo</th>
                </tr>
              </thead>
              <tbody>
                {byCat.map((c) => {
                  const ind = overview?.indicators?.[c.type] || {};
                  return (
                    <tr key={c.type}>
                      <td><strong>{c.label}</strong></td>
                      <td>{c.count}</td>
                      <td>{ind.published ?? 0}</td>
                      <td>{ind.pending ?? 0}</td>
                      <td>{c.percentage}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="adm-charts-grid">
          <div className="adm-panel-card">
            <h3 className="adm-panel-card__title" style={{ marginBottom: 12 }}>
              Distribuição Territorial (Localidades)
            </h3>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Localidade</th>
                  <th>Registros</th>
                </tr>
              </thead>
              <tbody>
                {byLoc.map((l) => (
                  <tr key={l.locality}>
                    <td>{l.locality}</td>
                    <td><strong>{l.count}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="adm-panel-card">
            <h3 className="adm-panel-card__title" style={{ marginBottom: 12 }}>
              Áreas Culturais Mapeadas
            </h3>
            {byArea.length === 0 ? (
              <div className="adm-empty">Nenhuma área cultural contabilizada até o momento.</div>
            ) : (() => {
              const normalizeStr = (s) =>
                String(s || '')
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .toLowerCase();
              const cleanQuery = areaSearch.trim();
              const normQuery = normalizeStr(cleanQuery);
              const filteredAreas = normQuery
                ? byArea.filter((a) => normalizeStr(a.area).includes(normQuery))
                : byArea;
              const isShowAll = areaPageSize === 'all';
              const numericSize = isShowAll
                ? Math.max(1, filteredAreas.length)
                : Math.max(1, parseInt(areaPageSize, 10) || 10);
              const totalAreaPages = isShowAll
                ? 1
                : Math.max(1, Math.ceil(filteredAreas.length / numericSize));
              const safeAreaPage = Math.min(Math.max(1, areaPage), totalAreaPages);
              const startIdx = isShowAll ? 0 : (safeAreaPage - 1) * numericSize;
              const visibleAreas = isShowAll
                ? filteredAreas
                : filteredAreas.slice(startIdx, startIdx + numericSize);
              const showingStart = filteredAreas.length === 0 ? 0 : startIdx + 1;
              const showingEnd = Math.min(startIdx + visibleAreas.length, filteredAreas.length);

              return (
                <>
                  <div className="adm-areas-toolbar">
                    <div className="adm-areas-search">
                      <svg
                        className="adm-areas-search__icon"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <input
                        type="search"
                        className="adm-areas-search__input"
                        placeholder="Buscar área cultural..."
                        aria-label="Buscar área cultural"
                        value={areaSearch}
                        onChange={(e) => {
                          setAreaSearch(e.target.value);
                          setAreaPage(1);
                        }}
                      />
                      {areaSearch && (
                        <button
                          type="button"
                          className="adm-areas-search__clear"
                          aria-label="Limpar busca de área cultural"
                          onClick={() => {
                            setAreaSearch('');
                            setAreaPage(1);
                          }}
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <label className="adm-areas-size">
                      <span>Exibir:</span>
                      <select
                        className="adm-select adm-areas-size__select"
                        aria-label="Quantidade de áreas culturais por página"
                        value={areaPageSize}
                        onChange={(e) => {
                          setAreaPageSize(e.target.value);
                          setAreaPage(1);
                        }}
                      >
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="all">Todos</option>
                      </select>
                    </label>
                  </div>

                  {filteredAreas.length === 0 ? (
                    <div className="adm-empty">
                      Nenhuma área encontrada para &lsquo;{cleanQuery}&rsquo;.
                    </div>
                  ) : (
                    <>
                      <div className="adm-table-wrap">
                        <table className="adm-table adm-table--areas">
                          <thead>
                            <tr>
                              <th>Área de Atuação</th>
                              <th>Cadastros</th>
                              <th>Proporção</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visibleAreas.map((a) => (
                              <tr key={a.area}>
                                <td>{a.area}</td>
                                <td className="adm-num-cell">
                                  <strong>{a.count}</strong>
                                </td>
                                <td className="adm-num-cell">{a.percentage}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="adm-areas-footer">
                        <span className="adm-areas-footer__summary">
                          Mostrando <strong>{showingStart}–{showingEnd}</strong> de{' '}
                          <strong>{filteredAreas.length}</strong>{' '}
                          {filteredAreas.length === 1 ? 'área' : 'áreas'}
                        </span>

                        {!isShowAll && totalAreaPages > 1 && (
                          <div className="adm-areas-footer__nav">
                            <button
                              type="button"
                              className="adm-btn-ghost"
                              disabled={safeAreaPage <= 1}
                              onClick={() => setAreaPage((p) => Math.max(1, p - 1))}
                            >
                              Anterior
                            </button>
                            <span className="adm-areas-footer__page">
                              {safeAreaPage} / {totalAreaPages}
                            </span>
                            <button
                              type="button"
                              className="adm-btn-ghost"
                              disabled={safeAreaPage >= totalAreaPages}
                              onClick={() => setAreaPage((p) => Math.min(totalAreaPages, p + 1))}
                            >
                              Próxima
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    );
  };

  const renderAudit = () => {
    if (!hasPerm('audit.view')) {
      return (
        <div className="adm-panel-card">
          <div className="adm-empty">Seu perfil não possui permissão para visualizar a trilha de auditoria.</div>
        </div>
      );
    }

    return (
      <div className="adm-panel-card">
        <div className="adm-module-toolbar">
          <h2 className="adm-panel-card__title">
            <AdminOutlineIcon name="auditoria" size={20} />
            <span>Registro de Auditoria do Sistema</span>
          </h2>
          <div className="adm-module-filters">
            <select
              className="adm-select"
              value={auditModuleFilter}
              onChange={(e) => setAuditModuleFilter(e.target.value)}
              aria-label="Filtrar módulo de auditoria"
            >
              <option value="">Todos os módulos</option>
              <option value="auth">Autenticação</option>
              <option value="agent">Agentes Culturais</option>
              <option value="event">Eventos</option>
              <option value="space">Espaços Culturais</option>
              <option value="project">Projetos</option>
              <option value="opportunity">Editais e Inscrições</option>
              <option value="users">Usuários</option>
              <option value="permissions">Permissões</option>
              <option value="reports">Relatórios / Exportações</option>
            </select>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Data / Hora</th>
                <th>Usuário Responsável</th>
                <th>Perfil</th>
                <th>Módulo</th>
                <th>Ação</th>
                <th>Descrição Detalhada</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="adm-empty">
                    {loadingModule ? 'Carregando trilha de auditoria...' : 'Nenhum evento registrado para este filtro.'}
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatPtActivityDate(log.createdAt)}</td>
                    <td><strong>{log.actorName}</strong></td>
                    <td>
                      <span className="adm-badge adm-badge--role">
                        {ROLE_LABELS[log.actorRole] || log.actorRole}
                      </span>
                    </td>
                    <td>{log.module}</td>
                    <td>
                      <span className="adm-badge adm-badge--approved">{log.action}</span>
                    </td>
                    <td>{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const notifications = overview?.notifications || [];

  return (
    <div className="adm-shell">
      <div
        className={`adm-sidebar-backdrop ${sidebarOpen ? 'is-open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* MENU LATERAL */}
      <aside className={`adm-sidebar ${sidebarOpen ? 'is-open' : ''}`} aria-label="Menu Administrativo">
        <div className="adm-sidebar__brands">
          <ThemeLogo to="/" />
          <div className="adm-sidebar__prefeitura">
            <img src="/logo_prefeitura.png" alt="Prefeitura Municipal de Jijoca de Jericoacoara" />
          </div>
        </div>

        <nav className="adm-sidebar__nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
            >
              <span className="adm-nav-link__icon">
                <AdminOutlineIcon name={item.key} size={19} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <SidebarPalmDunes />

        <div className="adm-sidebar__user">
          <span className="adm-sidebar__avatar">
            {authUser?.profile?.avatarUrl ? (
              <img src={authUser.profile.avatarUrl} alt={userName} />
            ) : (
              userInitials
            )}
          </span>
          <div className="adm-sidebar__user-info">
            <span className="adm-sidebar__user-name">{userName}</span>
            <span className="adm-sidebar__user-role">{userRoleLabel}</span>
          </div>
          <button
            type="button"
            className="adm-sidebar__logout"
            onClick={handleLogout}
            title="Sair do Painel Administrativo"
            aria-label="Sair do Painel Administrativo"
          >
            <McIcon name="logout" size={17} />
          </button>
        </div>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="adm-main">
        <MainDecorWaves />

        <div className="adm-content-wrap">
          {/* CABEÇALHO */}
          <header className="adm-topbar">
            <div className="adm-topbar__heading">
              <button
                type="button"
                className="adm-mobile-toggle"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label="Abrir menu lateral"
              >
                <McIcon name={sidebarOpen ? 'close' : 'menu'} size={22} />
              </button>
              <div>
                <h1 className="adm-topbar__title">Painel Administrativo</h1>
                <p className="adm-topbar__subtitle">
                  Secretaria de Cultura de Jijoca de Jericoacoara — Painel do Sistema
                </p>
              </div>
            </div>

            <div className="adm-topbar__actions">
              <div className="adm-search" role="search">
                <McIcon name="search" size={17} />
                <input
                  type="search"
                  placeholder="Buscar agentes, eventos, espaços ou editais..."
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  aria-label="Buscar no painel administrativo"
                />
                {globalQuery && (
                  <button
                    type="button"
                    className="adm-search__clear"
                    onClick={() => setGlobalQuery('')}
                    aria-label="Limpar busca"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Notificações */}
              <div className="adm-popover-anchor" ref={notifRef}>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notificações administrativas"
                  aria-expanded={notifOpen}
                  aria-haspopup="true"
                  aria-controls="adm-notif-popover"
                >
                  <AdminOutlineIcon name="bell" size={19} />
                  {notifications.length > 0 && <span className="adm-icon-btn__dot" />}
                </button>
                {notifOpen && (
                  <div
                    className={`adm-dropdown adm-dropdown--notif ${
                      notifAlignLeft ? 'adm-dropdown--align-left' : ''
                    }`}
                    style={{ '--adm-notif-top': `${notifMobileTop}px` }}
                    id="adm-notif-popover"
                    role="menu"
                  >
                    <div className="adm-dropdown__head">
                      Notificações ({notifications.length})
                    </div>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '12px 10px', fontSize: '0.81rem', color: '#756754' }}>
                        Nenhuma pendência ou alerta em aberto.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className="adm-dropdown__item"
                          onClick={() => {
                            setNotifOpen(false);
                            const navTarget = NAV_ITEMS.find((i) => i.entityType === n.linkModule);
                            if (navTarget) navigate(navTarget.to);
                          }}
                        >
                          <strong>{n.title}</strong>
                          <small>{n.subtitle}</small>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Exportação */}
              <div className="adm-popover-anchor" ref={exportRef}>
                <button
                  type="button"
                  className="adm-export-btn"
                  onClick={() => setExportOpen((v) => !v)}
                  aria-expanded={exportOpen}
                >
                  <AdminOutlineIcon name="download" size={17} />
                  <span>Exportar (CSV / Excel / PDF)</span>
                </button>
                {exportOpen && (
                  <div className="adm-dropdown" role="menu">
                    <div className="adm-dropdown__head">Exportar dados reais</div>
                    <button type="button" className="adm-dropdown__item" onClick={() => handleExport('csv')}>
                      <strong>Exportar CSV (.csv)</strong>
                      <small>Compatível com Excel, LibreOffice e BI</small>
                    </button>
                    <button type="button" className="adm-dropdown__item" onClick={() => handleExport('excel')}>
                      <strong>Exportar Planilha Excel (.xls)</strong>
                      <small>Tabela formatada da Secretaria de Cultura</small>
                    </button>
                    <button type="button" className="adm-dropdown__item" onClick={() => handleExport('pdf')}>
                      <strong>Exportar Relatório PDF</strong>
                      <small>Documento oficial pronto para impressão/PDF</small>
                    </button>
                  </div>
                )}
              </div>

              <Link to="/" className="adm-dept-pill" title="Voltar ao Mapa Público">
                <AdminOutlineIcon name="usuarios" size={17} />
                <span>{authUser?.profile?.department || 'Secretaria de Cultura'}</span>
              </Link>
            </div>
          </header>

          {/* CONTEÚDO DO MÓDULO SELECIONADO */}
          {activeModule === 'dashboard' && renderDashboard()}
          {activeEntityType && renderEntityModule()}
          {activeModule === 'usuarios' && renderUsersAndPermissions()}
          {activeModule === 'relatorios' && renderReports()}
          {activeModule === 'auditoria' && renderAudit()}
        </div>
      </div>

      {/* MODAL CRIAR / EDITAR ENTIDADE */}
      {entityModal && (
        <AdminEntityFormModal
          modal={entityModal}
          onClose={() => setEntityModal(null)}
          onSaved={async (msg) => {
            setEntityModal(null);
            showToast(msg);
            await Promise.all([refreshOverview(), refreshActiveModule()]);
          }}
          onError={(msg) => showToast(msg)}
        />
      )}

      {/* MODAL DE DETALHES DO CADASTRO */}
      {detailModal && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adm-modal">
            <div className="adm-modal__head">
              <h3>Detalhes do Registro #{detailModal.id}</h3>
              <button type="button" className="adm-btn-ghost" onClick={() => setDetailModal(null)}>
                ✕
              </button>
            </div>
            <div className="adm-modal__body">
              <div className="adm-field">
                <label>Nome / Proponente</label>
                <div><strong>{detailModal.name}</strong></div>
              </div>
              <div className="adm-field">
                <label>Módulo / Categoria</label>
                <div>
                  {detailModal.typeLabel}
                  {detailModal.type?.name ? ` • ${detailModal.type.name}` : ''}
                  {detailModal.area ? ` • ${detailModal.area}` : ''}
                </div>
              </div>
              <div className="adm-field">
                <label>Localidade e Endereço</label>
                <div>{detailModal.locality} — {detailModal.endereco || 'Jijoca de Jericoacoara - CE'}</div>
              </div>
              {(detailModal.telefonePublico || detailModal.emailPublico) && (
                <div className="adm-field">
                  <label>Contato Público</label>
                  <div>
                    {[detailModal.telefonePublico, detailModal.emailPublico]
                      .filter(Boolean)
                      .join(' • ')}
                  </div>
                </div>
              )}
              {(detailModal.registrationFrom || detailModal.registrationTo) && (
                <div className="adm-field">
                  <label>Período de Inscrição</label>
                  <div>
                    {formatPtDate(detailModal.registrationFrom)} até{' '}
                    {formatPtDate(detailModal.registrationTo)}
                  </div>
                </div>
              )}
              <div className="adm-field">
                <label>Data de Registro</label>
                <div>{formatPtDate(detailModal.createdAt)}</div>
              </div>
              <div className="adm-field">
                <label>Descrição</label>
                <div>{detailModal.shortDescription || 'Sem descrição complementar informada.'}</div>
              </div>
              {detailModal.linkOriginal && (
                <div className="adm-field">
                  <a
                    href={detailModal.linkOriginal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-btn-ghost"
                    style={{ alignSelf: 'flex-start' }}
                  >
                    ↗ Ver registro original no Mapa Cultural do Ceará
                  </a>
                </div>
              )}
            </div>
            <div className="adm-modal__foot">
              <button type="button" className="adm-btn-ghost" onClick={() => setDetailModal(null)}>
                Fechar
              </button>
              {hasPerm('entities.approve') && Number(detailModal.status ?? 1) === 1 && (
                <button
                  type="button"
                  className="adm-btn-ghost"
                  onClick={() => handleSetPendingEntity(detailModal.entityType, detailModal.id, 0)}
                >
                  Mover p/ Revisão
                </button>
              )}
              {hasPerm('entities.approve') && Number(detailModal.status ?? 1) !== 1 && (
                <>
                  <button
                    type="button"
                    className="adm-btn-danger"
                    onClick={() => handleSetPendingEntity(detailModal.entityType, detailModal.id, -1)}
                  >
                    Arquivar / Rejeitar
                  </button>
                  <button
                    type="button"
                    className="adm-btn-approve"
                    onClick={() => handleApproveEntity(detailModal.entityType, detailModal.id)}
                  >
                    Aprovar Cadastro
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="adm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function AdminEntityFormModal({ modal, onClose, onSaved, onError }) {
  const [entityType, setEntityType] = useState(modal.entityType || 'agent');
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const areas = INITIAL_CONFIG.taxonomies?.area?.terms || ['Cultura Popular', 'Música', 'Artesanato'];
  const editing = modal.mode === 'edit' ? modal.item : null;

  const [name, setName] = useState(editing?.name || '');
  const [type, setType] = useState(editing?.type?.id || meta.types[0]?.id || 1);
  const [area, setArea] = useState((editing?.terms?.area || [])[0] || areas[0] || 'Cultura Popular');
  const [locality, setLocality] = useState(editing?.locality || 'Sede de Jijoca');
  const [shortDescription, setShortDescription] = useState(editing?.shortDescription || '');
  const [status, setStatus] = useState(editing ? Number(editing.status ?? 1) : 1);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateAdminEntity(entityType, editing.id, {
          name: name.trim(),
          area,
          endereco: `${locality} - Jijoca de Jericoacoara/CE`,
          shortDescription: shortDescription.trim(),
          status: Number(status),
        });
        onSaved(`${meta.label} atualizado com sucesso!`);
      } else {
        await createAdminEntity(entityType, {
          name: name.trim(),
          type,
          area,
          endereco: `${locality} - Jijoca de Jericoacoara/CE`,
          locality,
          shortDescription: shortDescription.trim(),
          status: Number(status),
        });
        onSaved(`${meta.label} cadastrado com sucesso!`);
      }
    } catch (err) {
      onError(err.message || 'Erro ao salvar cadastro.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true">
      <div className="adm-modal">
        <div className="adm-modal__head">
          <h3>{editing ? `Editar ${meta.label}` : `Novo Cadastro Cultural`}</h3>
          <button type="button" className="adm-btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="adm-modal__body">
            {!editing && (
              <div className="adm-field">
                <label htmlFor="adm-ent-module">Módulo *</label>
                <select
                  id="adm-ent-module"
                  className="adm-select"
                  value={entityType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setEntityType(nextType);
                    setType(ENTITY_META[nextType]?.types[0]?.id || 1);
                  }}
                >
                  <option value="agent">Agente Cultural</option>
                  <option value="event">Evento</option>
                  <option value="space">Espaço Cultural</option>
                  <option value="project">Projeto</option>
                  <option value="opportunity">Edital / Oportunidade</option>
                </select>
              </div>
            )}

            <div className="adm-field">
              <label htmlFor="adm-ent-name">Nome / Proponente *</label>
              <input
                id="adm-ent-name"
                className="adm-input"
                required
                placeholder={`Nome d${entityType === 'opportunity' ? 'o edital' : 'o cadastro'}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="adm-field">
                <label htmlFor="adm-ent-type">Classificação</label>
                <select
                  id="adm-ent-type"
                  className="adm-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {meta.types.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adm-field">
                <label htmlFor="adm-ent-area">Área Cultural</label>
                <select
                  id="adm-ent-area"
                  className="adm-select"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="adm-field">
                <label htmlFor="adm-ent-loc">Localidade em Jijoca *</label>
                <select
                  id="adm-ent-loc"
                  className="adm-select"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                >
                  {LOCALITY_OPTIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adm-field">
                <label htmlFor="adm-ent-status">Situação Inicial</label>
                <select
                  id="adm-ent-status"
                  className="adm-select"
                  value={status}
                  onChange={(e) => setStatus(Number(e.target.value))}
                >
                  <option value={1}>Aprovado / Publicado</option>
                  <option value={0}>Aguardando Aprovação (Pendente)</option>
                </select>
              </div>
            </div>

            <div className="adm-field">
              <label htmlFor="adm-ent-desc">Descrição resumida *</label>
              <textarea
                id="adm-ent-desc"
                className="adm-textarea"
                rows={3}
                required
                placeholder="Resumo da atuação cultural, objetivo do edital ou caracterização do espaço..."
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="adm-modal__foot">
            <button type="button" className="adm-btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="adm-btn-approve">
              {saving ? 'Salvando...' : editing ? 'Salvar Alterações' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
