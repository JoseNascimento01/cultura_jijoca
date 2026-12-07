export type CategoryKey =
  | 'eventos'
  | 'espacos'
  | 'agentes'
  | 'projetos'
  | 'oportunidades';

export interface UFInfo {
  uf: string;
  nome: string;
}

export interface CityItem {
  index: number;
  name: string;
  normalizedKey: string;
  slug: string;
  spacesCount: number;
  isOfficialIbge: boolean;
  ibgeId?: number;
}

export interface ExtractedGalleryItem {
  url: string;
  titulo?: string | null;
  cadastradoEm?: string | null;
}

export interface ExtractedVideoItem {
  titulo: string;
  url: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  cadastradoEm?: string | null;
}

export interface ExtractedAttachmentItem {
  titulo: string;
  url: string;
  tipo?: string | null;
  cadastradoEm?: string | null;
}

export interface ExtractedResponsibleItem {
  id: number | null;
  nome: string;
  papel?: string | null;
  tipo?: string | null;
  municipio?: string | null;
  estado?: string | null;
  url?: string | null;
}

export interface ExtractedAgendaItem {
  id?: number | null;
  titulo: string;
  eventoId?: number | null;
  eventoNome?: string | null;
  espacoId?: number | null;
  espacoNome?: string | null;
  endereco?: string | null;
  dataInicio?: string | null;
  dataFim?: string | null;
  horarioInicio?: string | null;
  horarioFim?: string | null;
  frequencia?: string | null;
  descricao?: string | null;
  preco?: string | null;
  url?: string | null;
}

export interface ExtractedEntityLink {
  id: number;
  name: string;
  singleUrl?: string | null;
}

export interface ExtractedRecord {
  id: number;
  categoria: CategoryKey;
  nome: string;
  subtitulo: string | null;
  tipo: string | null;
  status: number | null;
  descricaoCurta: string | null;
  descricaoLonga: string | null;
  atuacao: {
    areas: string[];
    linguagens: string[];
    tags: string[];
    todas: string[];
  };
  imagens: {
    avatarGrande: string | null;
    avatarMedia: string | null;
    capa: string | null;
    galeria: string[];
    galeriaDetalhes?: ExtractedGalleryItem[];
    principal: string | null;
  };
  videos?: ExtractedVideoItem[];
  anexos: string[];
  anexosDetalhes?: ExtractedAttachmentItem[];
  endereco: {
    completo: string | null;
    logradouro: string | null;
    numero: string | null;
    complemento: string | null;
    bairro: string | null;
    cep: string | null;
    municipio: string | null;
    estado: string | null;
    pais: string | null;
  };
  geolocalizacao: {
    latitude: string | number | null;
    longitude: string | number | null;
    regiao: string | null;
    mesorregiao: string | null;
    microrregiao: string | null;
    codigoIbgeMunicipio: string | null;
  };
  contatos: {
    emailPublico: string | null;
    emailPrivado: string | null;
    telefonePublico: string | null;
    telefone1: string | null;
    telefone2: string | null;
  };
  redesSociais: {
    site: string | null;
    facebook: string | null;
    instagram: string | null;
    twitter: string | null;
    youtube: string | null;
    linkedin: string | null;
    spotify: string | null;
    pinterest: string | null;
  };
  detalhes: {
    criadoEm: string | null;
    atualizadoEm: string | null;
    inscricoesDe: string | null;
    inscricoesAte: string | null;
    horario: string | null;
    capacidade: string | null;
    classificacaoEtaria: string | null;
    preco: string | null;
    valor: string | null;
    acessibilidade: string | null;
    acessibilidadeFisica: string | null;
    traducaoLibras: string | null;
    descricaoSonora: string | null;
    nomeCompleto: string | null;
    nomeSocial: string | null;
    escolaridade: string | null;
    genero: string | null;
    raca: string | null;
    comunidadesTradicional: string | null;
    artista: string | null;
    organizador: string | null;
    publico: string | null;
    ocorrencias: unknown[];
  };
  responsavel: {
    id: number | null;
    nome: string | null;
    municipio: string | null;
    estado: string | null;
    url: string | null;
  } | null;
  responsaveis?: ExtractedResponsibleItem[];
  agenda?: ExtractedAgendaItem[];
  vinculos: {
    projeto: { id: number; name: string; singleUrl?: string } | null;
    objetoTipo: string | null;
    objetoId: number | null;
    pai?: ExtractedEntityLink | null;
    espacos?: ExtractedEntityLink[];
    eventos?: ExtractedEntityLink[];
    projetos?: ExtractedEntityLink[];
    oportunidades?: ExtractedEntityLink[];
  };
  linkOriginal: string | null;
  dadosCompletosApi: Record<string, unknown>;
}

export interface CategoryExportPayload {
  metadata: {
    fonte: string;
    categoria: CategoryKey;
    categoriaTitulo: string;
    entidadeApi: 'event' | 'space' | 'agent' | 'project' | 'opportunity';
    uf: string;
    ufNome: string;
    cidade: string;
    arquivo: string;
    extraidoEm: string;
    totalRegistros: number;
  };
  registros: ExtractedRecord[];
}

export interface CategoryFileSummary {
  categoria: CategoryKey;
  titulo: string;
  filename: string;
  downloadUrl: string;
  total: number;
  registros: ExtractedRecord[];
}

export interface CategoryDiffSummary {
  added: number;
  updated: number;
  removed: number;
}

export interface SyncInfo {
  syncedAt: string;
  fromCache: boolean;
  added: number;
  updated: number;
  removed: number;
  byCategory: Record<CategoryKey, CategoryDiffSummary>;
}

export interface CityExtractionResult {
  uf: string;
  ufNome: string;
  cidade: string;
  cidadeSlug: string;
  extraidoEm: string;
  totalGeral: number;
  arquivos: CategoryFileSummary[];
  syncInfo?: SyncInfo;
}

export interface ExtractionProgressEvent {
  type: 'progress' | 'complete' | 'error';
  step?: CategoryKey | 'init' | 'saving';
  message: string;
  percent?: number;
  counts?: Partial<Record<CategoryKey, number>>;
  result?: CityExtractionResult;
}

export type CityBoundaryGeometry =
  | { type: 'Polygon'; coordinates: number[][][] }
  | { type: 'MultiPolygon'; coordinates: number[][][][] };

export interface CityBoundaryResponse {
  uf: string;
  ufNome: string;
  cidade: string;
  ibgeId: number | null;
  geometry: CityBoundaryGeometry | null;
}

export interface RegionElementsResponse {
  total: number;
  registrosPorCategoria: Record<CategoryKey, ExtractedRecord[]>;
  registros: ExtractedRecord[];
}
