import { loadCachedOrExtractCity } from "./extractor.mjs";
const ENTITY_TO_CATEGORY = {
  opportunity: "oportunidades",
  agent: "agentes",
  event: "eventos",
  space: "espacos",
  project: "projetos"
};
const ENTITY_TYPE_CATALOG = {
  opportunity: [
    { id: 1, name: "Edital" },
    { id: 2, name: "Concurso" },
    { id: 3, name: "Pr\xEAmio" },
    { id: 4, name: "Chamada P\xFAblica" },
    { id: 5, name: "Oficina" }
  ],
  agent: [
    { id: 1, name: "Individual" },
    { id: 2, name: "Coletivo" }
  ],
  event: [
    { id: 1, name: "Presencial" },
    { id: 2, name: "Online / H\xEDbrido" }
  ],
  space: [
    { id: 10, name: "Teatro / Anfiteatro" },
    { id: 20, name: "Centro Comunit\xE1rio" },
    { id: 30, name: "Centro Cultural" },
    { id: 40, name: "Biblioteca" },
    { id: 50, name: "Ponto de Cultura" }
  ],
  project: [
    { id: 1, name: "Mostra" },
    { id: 2, name: "Festival" },
    { id: 3, name: "Programa Cultural" }
  ]
};
function resolveTypeObject(entityType, rawType) {
  const catalog = ENTITY_TYPE_CATALOG[entityType];
  if (!rawType) return catalog[0];
  const lower = rawType.trim().toLowerCase();
  const matched = catalog.find((t) => t.name.toLowerCase() === lower);
  if (matched) return matched;
  if (lower.includes("coletiv")) return catalog[1] || { id: 2, name: rawType };
  if (lower.includes("individ")) return catalog[0] || { id: 1, name: rawType };
  return { id: rawType, name: rawType };
}
function formatOccurrences(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item) => {
    if (!item || typeof item !== "object") return null;
    const obj = item;
    const spaceObj = obj.space && typeof obj.space === "object" ? obj.space : null;
    const spaceName = String(
      spaceObj?.name || obj.spaceName || "Local a confirmar"
    );
    const ruleObj = obj.rule && typeof obj.rule === "object" ? obj.rule : null;
    const rule = String(
      ruleObj?.description || obj.description || ruleObj?.startsOn || obj.startsOn || "Programa\xE7\xE3o cultural"
    );
    const price = String(
      ruleObj?.price || obj.price || "Gratuito / Consultar"
    );
    return { spaceName, rule, price };
  }).filter((x) => Boolean(x));
}
function mapExtractedRecordToPortalEntity(entityType, rec, fallbackCity, fallbackUf) {
  const latNum = Number(rec.geolocalizacao.latitude);
  const lngNum = Number(rec.geolocalizacao.longitude);
  const hasGps = rec.geolocalizacao.latitude !== null && rec.geolocalizacao.longitude !== null && Number.isFinite(latNum) && Number.isFinite(lngNum) && !(latNum === 0 && lngNum === 0);
  const avatarBest = rec.imagens.avatarGrande || rec.imagens.avatarMedia || rec.imagens.principal || rec.imagens.galeria?.[0] || null;
  const thumbUrl = rec.imagens.principal || rec.imagens.avatarMedia || rec.imagens.avatarGrande || rec.imagens.capa || rec.imagens.galeria?.[0] || null;
  const gallery = Array.isArray(rec.imagens.galeriaDetalhes) && rec.imagens.galeriaDetalhes.length > 0 ? rec.imagens.galeriaDetalhes : (rec.imagens.galeria || []).map((url) => ({ url, titulo: null }));
  const downloads = Array.isArray(rec.anexosDetalhes) && rec.anexosDetalhes.length > 0 ? rec.anexosDetalhes : (rec.anexos || []).map((url) => ({
    titulo: decodeURIComponent(url.split("/").pop() || "Anexo"),
    url,
    tipo: "Download",
    cadastradoEm: null
  }));
  const endereco = rec.endereco.completo || [
    rec.endereco.logradouro,
    rec.endereco.numero,
    rec.endereco.bairro,
    rec.endereco.municipio || fallbackCity,
    rec.endereco.estado || fallbackUf
  ].filter(Boolean).join(", ");
  const areas = rec.atuacao.areas.length > 0 ? rec.atuacao.areas : rec.atuacao.todas.length > 0 ? rec.atuacao.todas : [];
  return {
    id: rec.id,
    "@entityType": entityType,
    name: rec.nome,
    subTitle: rec.subtitulo,
    type: resolveTypeObject(entityType, rec.tipo),
    status: rec.status ?? 1,
    shortDescription: rec.descricaoCurta || "",
    longDescription: rec.descricaoLonga || rec.descricaoCurta || "",
    thumbUrl,
    files: {
      ...avatarBest ? { avatar: { url: avatarBest } } : {},
      ...rec.imagens.capa ? { cover: { url: rec.imagens.capa } } : {}
    },
    videos: Array.isArray(rec.videos) ? rec.videos : [],
    gallery,
    downloads,
    responsaveis: Array.isArray(rec.responsaveis) ? rec.responsaveis : [],
    agenda: Array.isArray(rec.agenda) ? rec.agenda : [],
    vinculos: rec.vinculos || null,
    terms: {
      area: areas,
      tag: rec.atuacao.tags || [],
      linguagens: rec.atuacao.linguagens || []
    },
    seals: [{ id: 1, name: `Mapa Cultural do Cear\xE1 \u2022 ${fallbackCity}` }],
    endereco: endereco || `${fallbackCity} - ${fallbackUf}`,
    En_Municipio: rec.endereco.municipio || fallbackCity,
    En_Estado: rec.endereco.estado || fallbackUf,
    telefonePublico: rec.contatos.telefonePublico || rec.contatos.telefone1 || rec.contatos.telefone2 || null,
    emailPublico: rec.contatos.emailPublico || null,
    location: hasGps ? {
      lat: latNum,
      lng: lngNum,
      city: `${rec.endereco.municipio || fallbackCity} - ${rec.endereco.estado || fallbackUf}`
    } : null,
    registrationFrom: rec.detalhes.inscricoesDe || null,
    registrationTo: rec.detalhes.inscricoesAte || null,
    ownerEntity: rec.responsavel?.nome ? { id: rec.responsavel.id, name: rec.responsavel.nome } : null,
    occurrences: formatOccurrences(rec.detalhes.ocorrencias),
    linkOriginal: rec.linkOriginal,
    _extractedRecord: rec
  };
}
const JIJOCA_UF = "CE";
const JIJOCA_CITY = "Jijoca de Jericoacoara";
const mappedBaseCache = /* @__PURE__ */ new Map();
function isAllowedJijocaOrCruzRecord(entityType, rec) {
  if (entityType !== "space" && entityType !== "project" && entityType !== "event") {
    return true;
  }
  if (entityType === "event" && Number(rec?.id) === 2280) {
    return false;
  }
  const norm = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const mun = norm(rec?.endereco?.municipio);
  if (!mun) {
    const text = `${norm(rec?.nome)} ${norm(rec?.descricaoCurta)}`;
    return text.includes("jijoca") || text.includes("jericoacoara") || /\bcruz\b/.test(text);
  }
  return mun.includes("jijoca") || mun.includes("jericoacoara") || mun === "cruz";
}
function getBaseMappedList(entityType, data) {
  const cached = mappedBaseCache.get(entityType);
  if (cached && cached.sourceData === data) {
    return cached.entities;
  }
  const cat = ENTITY_TO_CATEGORY[entityType];
  const file = data.arquivos.find((a) => a.categoria === cat);
  if (!file) return [];
  const entities = file.registros
    .filter((rec) => isAllowedJijocaOrCruzRecord(entityType, rec))
    .map((rec) => mapExtractedRecordToPortalEntity(entityType, rec, data.cidade, data.uf));
  mappedBaseCache.set(entityType, { sourceData: data, entities });
  return entities;
}
function unwrapEqParam(raw) {
  if (!raw) return "";
  const m = raw.match(/^EQ\((.*)\)$/i);
  return (m ? m[1] : raw).trim();
}
async function queryPortalEntities(entityType, query, cityResultOverride) {
  const data = cityResultOverride || await loadCachedOrExtractCity(JIJOCA_UF, JIJOCA_CITY, { force: false });
  const baseEntities = getBaseMappedList(entityType, data);
  const keyword = String(query["@keyword"] || query.keyword || "").trim().toLowerCase();
  const typeFilter = unwrapEqParam(query.type).toLowerCase();
  const areaFilter = unwrapEqParam(query["term:area"] || query.area).toLowerCase();
  let georect = null;
  if (query.crop === "1" && query.location) {
    const m = query.location.match(
      /GEORECT\(\s*\[([^,\]]+),([^,\]]+),([^,\]]+),([^\]]+)\]\s*\)/i
    );
    if (m) {
      const nums = m.slice(1).map(Number);
      if (nums.every((n) => Number.isFinite(n))) {
        georect = [nums[0], nums[1], nums[2], nums[3]];
      }
    }
  }
  const filtered = baseEntities.filter((ent) => {
    if (keyword) {
      const hay = [
        ent.name,
        ent.subTitle,
        ent.shortDescription,
        ent.longDescription,
        ent.endereco,
        ent.terms.area.join(" "),
        ent.terms.linguagens.join(" "),
        ent.terms.tag.join(" "),
        ent.ownerEntity?.name
      ].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    if (typeFilter) {
      const idMatch = String(ent.type.id).toLowerCase() === typeFilter;
      const nameMatch = ent.type.name.toLowerCase().includes(typeFilter);
      if (!idMatch && !nameMatch) return false;
    }
    if (areaFilter) {
      const allTerms = [
        ...ent.terms.area,
        ...ent.terms.linguagens,
        ...ent.terms.tag
      ].map((t) => t.toLowerCase());
      if (!allTerms.some((t) => t.includes(areaFilter) || areaFilter.includes(t))) {
        return false;
      }
    }
    if (georect && ent.location) {
      const [swLng, swLat, neLng, neLat] = georect;
      if (ent.location.lat < swLat || ent.location.lat > neLat || ent.location.lng < swLng || ent.location.lng > neLng) {
        return false;
      }
    }
    return true;
  });
  return filtered;
}
async function querySinglePortalEntity(entityType, rawId) {
  const targetId = unwrapEqParam(rawId);
  const data = await loadCachedOrExtractCity(JIJOCA_UF, JIJOCA_CITY, {
    force: false
  });
  const baseEntities = getBaseMappedList(entityType, data);
  return baseEntities.find((item) => String(item.id) === String(targetId)) || null;
}
function isValidEntityType(raw) {
  return raw === "opportunity" || raw === "agent" || raw === "event" || raw === "space" || raw === "project";
}
export {
  isValidEntityType,
  mapExtractedRecordToPortalEntity,
  queryPortalEntities,
  querySinglePortalEntity
};
