import { fileURLToPath as __fileURLToPath } from "node:url";
const __dirname = path.dirname(__fileURLToPath(import.meta.url));
import fs from "fs";
import path from "path";
const BASE_URL = "https://mapacultural.secult.ce.gov.br";
const EXPORTS_DIR = path.resolve(__dirname, "../exports");
const UF_MAP = {
  AC: "Acre",
  AL: "Alagoas",
  AP: "Amap\xE1",
  AM: "Amazonas",
  BA: "Bahia",
  CE: "Cear\xE1",
  DF: "Distrito Federal",
  ES: "Esp\xEDrito Santo",
  GO: "Goi\xE1s",
  MA: "Maranh\xE3o",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  MG: "Minas Gerais",
  PA: "Par\xE1",
  PB: "Para\xEDba",
  PR: "Paran\xE1",
  PE: "Pernambuco",
  PI: "Piau\xED",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul",
  RO: "Rond\xF4nia",
  RR: "Roraima",
  SC: "Santa Catarina",
  SP: "S\xE3o Paulo",
  SE: "Sergipe",
  TO: "Tocantins"
};
const ALL_UFS = Object.entries(UF_MAP).map(([uf, nome]) => ({
  uf,
  nome
}));
const CATEGORY_META = {
  eventos: { titulo: "Eventos", entidadeApi: "event" },
  espacos: { titulo: "Espa\xE7os", entidadeApi: "space" },
  agentes: { titulo: "Agentes", entidadeApi: "agent" },
  projetos: { titulo: "Projetos", entidadeApi: "project" },
  oportunidades: { titulo: "Oportunidades", entidadeApi: "opportunity" }
};
function normalizeTextKey(input) {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function slugify(input) {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function validateUF(rawUf) {
  const clean = rawUf.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean) || !UF_MAP[clean]) {
    throw new Error(
      `UF inv\xE1lida: "${rawUf}". Informe exatamente 2 letras de uma UF brasileira (ex: CE, SP, BA).`
    );
  }
  return { uf: clean, ufNome: UF_MAP[clean] };
}
async function fetchJsonWithRetry(url, retries = 3, timeoutMs = 3e4) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "MapaCulturalExtractor/1.0"
        }
      });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} em ${url}`);
      }
      const text = await res.text();
      if (!text || !text.trim()) {
        return [];
      }
      return JSON.parse(text);
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
function cleanCityCandidate(raw, uf) {
  let s = raw.trim();
  const ufRegex = new RegExp(`(\\s*[-/,]\\s*|\\s+\\()${uf}\\)?$`, "i");
  s = s.replace(ufRegex, "").trim();
  return s;
}
const GARBAGE_CITY_KEYS = /* @__PURE__ */ new Set([
  "value",
  "null",
  "undefined",
  "none",
  "na",
  "n a",
  "teste",
  "test",
  "cidade",
  "municipio",
  "brasil",
  "brazil",
  "outro",
  "outros",
  "outra",
  "ceara",
  "nao informado"
]);
function isReasonableCityName(name) {
  if (!name || name.length < 3 || name.length > 48) return false;
  if (/[0-9@_/\\|<>]/.test(name)) return false;
  if (/http|www\.|rua |av\.|avenida|travessa/i.test(name)) return false;
  const key = normalizeTextKey(name);
  if (!key || GARBAGE_CITY_KEYS.has(key)) return false;
  return true;
}
function toTitleCasePt(str) {
  const lowerWords = /* @__PURE__ */ new Set(["da", "de", "do", "das", "dos", "e"]);
  return str.toLowerCase().split(/\s+/).map((word, idx) => {
    if (idx > 0 && lowerWords.has(word)) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  }).join(" ");
}
const CACHE_DIR = path.resolve(__dirname, "../.cache");
let cachedBrazilMunicipalities = null;
const cachedCityPolygons = /* @__PURE__ */ new Map();
async function getAllBrazilMunicipalities() {
  if (cachedBrazilMunicipalities) return cachedBrazilMunicipalities;
  const cacheFile = path.join(CACHE_DIR, "ibge-municipios.json");
  if (fs.existsSync(cacheFile)) {
    try {
      const stats = fs.statSync(cacheFile);
      if (Date.now() - stats.mtimeMs < 7 * 24 * 60 * 60 * 1e3) {
        const parsed = JSON.parse(fs.readFileSync(cacheFile, "utf-8"));
        if (Array.isArray(parsed) && parsed.length > 5e3) {
          cachedBrazilMunicipalities = parsed;
          return parsed;
        }
      }
    } catch {
    }
  }
  try {
    const raw = await fetchJsonWithRetry("https://servicodados.ibge.gov.br/api/v1/localidades/municipios", 3, 25e3);
    if (Array.isArray(raw) && raw.length > 0) {
      const parsed = [];
      for (const m of raw) {
        if (!m?.id || !m?.nome) continue;
        const ufSigla = m.microrregiao?.mesorregiao?.UF?.sigla || m["regiao-imediata"]?.["regiao-intermediaria"]?.UF?.sigla || "";
        parsed.push({
          id: Number(m.id),
          nome: m.nome.trim(),
          uf: ufSigla.toUpperCase(),
          normalizedKey: normalizeTextKey(m.nome)
        });
      }
      cachedBrazilMunicipalities = parsed;
      try {
        if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.writeFileSync(cacheFile, JSON.stringify(parsed), "utf-8");
      } catch {
      }
      return parsed;
    }
  } catch {
  }
  return [];
}
async function getCityPolygon(ibgeId) {
  if (!ibgeId) return null;
  if (cachedCityPolygons.has(ibgeId)) {
    return cachedCityPolygons.get(ibgeId) ?? null;
  }
  const cacheFile = path.join(CACHE_DIR, `malha-${ibgeId}.json`);
  if (fs.existsSync(cacheFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFile, "utf-8"));
      if (parsed && (parsed.type === "Polygon" || parsed.type === "MultiPolygon")) {
        cachedCityPolygons.set(ibgeId, parsed);
        return parsed;
      }
    } catch {
    }
  }
  try {
    const geojson = await fetchJsonWithRetry(
      `https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${ibgeId}?formato=application/vnd.geo+json`,
      2,
      2e4
    );
    const geom = geojson?.features?.[0]?.geometry ?? null;
    cachedCityPolygons.set(ibgeId, geom);
    if (geom) {
      try {
        if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.writeFileSync(cacheFile, JSON.stringify(geom), "utf-8");
      } catch {
      }
    }
    return geom;
  } catch {
    cachedCityPolygons.set(ibgeId, null);
    return null;
  }
}
const UF_CITIES_CACHE_TTL_MS = 12 * 60 * 60 * 1e3;
const ufCitiesMemoryCache = /* @__PURE__ */ new Map();
const ufCitiesInFlight = /* @__PURE__ */ new Map();
async function listCitiesByUF(rawUf) {
  const { uf, ufNome } = validateUF(rawUf);
  const mem = ufCitiesMemoryCache.get(uf);
  if (mem && Date.now() - mem.loadedAt <= UF_CITIES_CACHE_TTL_MS) {
    return mem.data;
  }
  const diskCacheFile = path.join(CACHE_DIR, `cities-${uf.toLowerCase()}.json`);
  if (fs.existsSync(diskCacheFile)) {
    try {
      const stats = fs.statSync(diskCacheFile);
      if (Date.now() - stats.mtimeMs <= UF_CITIES_CACHE_TTL_MS) {
        const parsed = JSON.parse(fs.readFileSync(diskCacheFile, "utf-8"));
        if (parsed?.uf === uf && Array.isArray(parsed.cities) && parsed.cities.length > 0) {
          ufCitiesMemoryCache.set(uf, { loadedAt: Date.now(), data: parsed });
          return parsed;
        }
      }
    } catch {
    }
  }
  const existingFlight = ufCitiesInFlight.get(uf);
  if (existingFlight) return existingFlight;
  const work = (async () => {
    const [allIbge, ufIbgeResult, spacesResult, agentsSampleResult] = await Promise.allSettled([
      getAllBrazilMunicipalities(),
      fetchJsonWithRetry(
        `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`
      ),
      fetchJsonWithRetry(
        `${BASE_URL}/api/space/find?@select=En_Municipio,geoMunicipio&En_Estado=ILIKE(${encodeURIComponent(
          uf
        )})&@limit=5000`
      ),
      fetchJsonWithRetry(
        `${BASE_URL}/api/agent/find?@select=En_Municipio,geoMunicipio&En_Estado=ILIKE(${encodeURIComponent(
          uf
        )})&@limit=5000&@page=1`
      )
    ]);
    const byKey = /* @__PURE__ */ new Map();
    if (allIbge.status === "fulfilled" && allIbge.value.length > 0) {
      for (const m of allIbge.value) {
        if (m.uf === uf && m.normalizedKey) {
          byKey.set(m.normalizedKey, {
            name: m.nome,
            spacesCount: 0,
            isOfficialIbge: true,
            ibgeId: m.id
          });
        }
      }
    }
    if (byKey.size === 0 && ufIbgeResult.status === "fulfilled" && Array.isArray(ufIbgeResult.value)) {
      for (const m of ufIbgeResult.value) {
        if (!m?.nome) continue;
        const key = normalizeTextKey(m.nome);
        if (!key) continue;
        byKey.set(key, {
          name: m.nome.trim(),
          spacesCount: 0,
          isOfficialIbge: true,
          ibgeId: m.id ? Number(m.id) : void 0
        });
      }
    }
    if (spacesResult.status === "fulfilled" && Array.isArray(spacesResult.value)) {
      for (const sp of spacesResult.value) {
        const candidates = [sp.geoMunicipio, sp.En_Municipio].filter(
          (v) => typeof v === "string" && v.trim().length > 0
        );
        let matched = false;
        for (const rawName of candidates) {
          const cleaned = cleanCityCandidate(rawName, uf);
          const key = normalizeTextKey(cleaned);
          if (!key) continue;
          const existing = byKey.get(key);
          if (existing) {
            existing.spacesCount += 1;
            matched = true;
            break;
          }
        }
        if (!matched && candidates.length > 0) {
          const cleaned = cleanCityCandidate(candidates[0], uf);
          const key = normalizeTextKey(cleaned);
          if (key && isReasonableCityName(cleaned)) {
            const existing = byKey.get(key);
            if (existing) {
              existing.spacesCount += 1;
            } else {
              byKey.set(key, {
                name: cleaned === cleaned.toUpperCase() || cleaned === cleaned.toLowerCase() ? toTitleCasePt(cleaned) : cleaned,
                spacesCount: 1,
                isOfficialIbge: false
              });
            }
          }
        }
      }
    }
    if (agentsSampleResult.status === "fulfilled" && Array.isArray(agentsSampleResult.value)) {
      for (const ag of agentsSampleResult.value) {
        const rawName = ag.geoMunicipio || ag.En_Municipio;
        if (!rawName || typeof rawName !== "string") continue;
        const cleaned = cleanCityCandidate(rawName, uf);
        const key = normalizeTextKey(cleaned);
        if (!key || byKey.has(key)) continue;
        if (isReasonableCityName(cleaned) && uf !== "CE") {
          byKey.set(key, {
            name: cleaned === cleaned.toUpperCase() || cleaned === cleaned.toLowerCase() ? toTitleCasePt(cleaned) : cleaned,
            spacesCount: 0,
            isOfficialIbge: false
          });
        }
      }
    }
    const sorted = Array.from(byKey.entries()).sort((a, b) => a[1].name.localeCompare(b[1].name, "pt-BR")).map(([key, item], idx) => ({
      index: idx + 1,
      name: item.name,
      normalizedKey: key,
      slug: slugify(item.name),
      spacesCount: item.spacesCount,
      isOfficialIbge: item.isOfficialIbge,
      ibgeId: item.ibgeId
    }));
    const payload = { uf, ufNome, cities: sorted };
    ufCitiesMemoryCache.set(uf, { loadedAt: Date.now(), data: payload });
    try {
      if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
      fs.writeFileSync(diskCacheFile, JSON.stringify(payload), "utf-8");
    } catch {
    }
    return payload;
  })();
  ufCitiesInFlight.set(uf, work);
  try {
    return await work;
  } finally {
    ufCitiesInFlight.delete(uf);
  }
}
function resolveCityChoice(cities, userInput) {
  const trimmed = userInput.trim();
  if (!trimmed) {
    throw new Error("Nome da cidade n\xE3o informado.");
  }
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    const byIndex = cities.find((c) => c.index === num);
    if (byIndex) return byIndex;
  }
  const key = normalizeTextKey(trimmed);
  const exact = cities.find((c) => c.normalizedKey === key);
  if (exact) return exact;
  const prefixMatches = cities.filter((c) => c.normalizedKey.startsWith(key));
  if (prefixMatches.length === 1) return prefixMatches[0];
  const subMatches = cities.filter((c) => c.normalizedKey.includes(key));
  if (subMatches.length === 1) return subMatches[0];
  if (prefixMatches.length > 1 || subMatches.length > 1) {
    const suggestions = (prefixMatches.length > 1 ? prefixMatches : subMatches).slice(0, 5).map((c) => c.name).join(", ");
    throw new Error(`Cidade "${trimmed}" \xE9 amb\xEDgua. Correspond\xEAncias: ${suggestions}`);
  }
  throw new Error(
    `Cidade "${trimmed}" n\xE3o encontrada na lista da UF selecionada. Verifique a grafia.`
  );
}
const SPACE_SELECT = [
  "id",
  "name",
  "shortDescription",
  "longDescription",
  "type",
  "status",
  "public",
  "createTimestamp",
  "updateTimestamp",
  "capacidade",
  "horario",
  "acessibilidade",
  "acessibilidade_fisica",
  "criterios",
  "endereco",
  "En_CEP",
  "En_Nome_Logradouro",
  "En_Num",
  "En_Complemento",
  "En_Bairro",
  "En_Municipio",
  "En_Estado",
  "location",
  "geoPais",
  "geoRegiao",
  "geoEstado",
  "geoMesorregiao",
  "geoMicrorregiao",
  "geoMunicipio",
  "geoMunicipio_cod",
  "emailPublico",
  "emailPrivado",
  "telefonePublico",
  "telefone1",
  "telefone2",
  "site",
  "facebook",
  "twitter",
  "googleplus",
  "instagram",
  "terms",
  "singleUrl",
  "parent.{id,name,singleUrl}",
  "owner.{id,name,singleUrl,En_Municipio,En_Estado,location}",
  "__agentRelations",
  "eventOccurrences.{id,eventId,spaceId,startsOn,startsAt,endsAt,until,frequency,price,description,rule,event.{id,name,singleUrl,owner.{id,name,singleUrl}}}"
].join(",");
const AGENT_SELECT = [
  "id",
  "name",
  "nomeCompleto",
  "nomeSocial",
  "type",
  "status",
  "shortDescription",
  "longDescription",
  "createTimestamp",
  "updateTimestamp",
  "publicLocation",
  "location",
  "endereco",
  "En_CEP",
  "En_Nome_Logradouro",
  "En_Num",
  "En_Complemento",
  "En_Bairro",
  "En_Municipio",
  "En_Estado",
  "En_Pais",
  "geoPais",
  "geoRegiao",
  "geoEstado",
  "geoMesorregiao",
  "geoMicrorregiao",
  "geoMunicipio",
  "geoMunicipio_cod",
  "emailPublico",
  "emailPrivado",
  "telefonePublico",
  "telefone1",
  "telefone2",
  "site",
  "facebook",
  "twitter",
  "instagram",
  "linkedin",
  "spotify",
  "youtube",
  "pinterest",
  "escolaridade",
  "pessoaDeficiente",
  "comunidadesTradicional",
  "comunidadesTradicionalOutros",
  "raca",
  "genero",
  "orientacaoSexual",
  "agenteItinerante",
  "dataDeNascimento",
  "idoso",
  "localizacao",
  "terms",
  "singleUrl",
  "parent.{id,name,singleUrl}",
  "__agentRelations",
  "spaces.{id,name,singleUrl}",
  "events.{id,name,singleUrl}",
  "projects.{id,name,singleUrl}",
  "ownedOpportunities.{id,name,singleUrl}"
].join(",");
const EVENT_SELECT = [
  "id",
  "name",
  "subTitle",
  "type",
  "status",
  "shortDescription",
  "longDescription",
  "rules",
  "createTimestamp",
  "updateTimestamp",
  "classificacaoEtaria",
  "telefonePublico",
  "registrationInfo",
  "preco",
  "traducaoLibras",
  "descricaoSonora",
  "site",
  "facebook",
  "twitter",
  "instagram",
  "linkedin",
  "spotify",
  "youtube",
  "pinterest",
  "artista",
  "organizador",
  "publico",
  "event_attendance",
  "terms",
  "singleUrl",
  "owner.{id,name,singleUrl,En_Municipio,En_Estado,location}",
  "__agentRelations",
  "project.{id,name,singleUrl}",
  "occurrences.{id,spaceId,frequency,startsOn,startsAt,endsAt,until,description,price,rule,space.{id,name,endereco,En_Bairro,En_Municipio,En_Estado,singleUrl,location}}"
].join(",");
const PROJECT_SELECT = [
  "id",
  "name",
  "type",
  "status",
  "shortDescription",
  "longDescription",
  "createTimestamp",
  "updateTimestamp",
  "registrationFrom",
  "registrationTo",
  "site",
  "facebook",
  "twitter",
  "instagram",
  "linkedin",
  "spotify",
  "youtube",
  "pinterest",
  "contraPartida",
  "valor",
  "isAccountability",
  "terms",
  "singleUrl",
  "parent.{id,name,singleUrl}",
  "owner.{id,name,singleUrl,En_Municipio,En_Estado,location}",
  "__agentRelations",
  "events.{id,name,singleUrl}"
].join(",");
const OPPORTUNITY_SELECT = [
  "id",
  "type",
  "name",
  "shortDescription",
  "longDescription",
  "registrationFrom",
  "registrationTo",
  "publishedRegistrations",
  "registrationCategories",
  "createTimestamp",
  "updateTimestamp",
  "status",
  "parent.{id,name,singleUrl}",
  "children",
  "objectType",
  "objectId",
  "terms",
  "registrationCategTitle",
  "registrationCategDescription",
  "registrationLimitPerOwner",
  "registrationLimit",
  "site",
  "facebook",
  "twitter",
  "instagram",
  "linkedin",
  "spotify",
  "youtube",
  "pinterest",
  "projectName",
  "hasVacanciesForQuotaHolders",
  "numberVacancies",
  "isOpportunityPhase",
  "isLastPhase",
  "autopublishOpinions",
  "publishedOpinions",
  "useRegistrationsDraw",
  "isPublishedDraw",
  "diligence_days",
  "use_diligence",
  "use_multiple_diligence",
  "type_day_response_diligence",
  "initialDateCounterArgument",
  "finalDateCounterArgument",
  "claimDisabled",
  "claimEmail",
  "isAccountabilityPhase",
  "appealEnabled",
  "recourse_date_initial",
  "recourse_date_end",
  "singleUrl",
  "owner.{id,name,singleUrl,En_Municipio,En_Estado,location}",
  "__agentRelations"
].join(",");
const FILES_PARAM_STANDARD = "(avatar,avatar.avatarBig,avatar.avatarMedium,header,header.header,gallery,downloads)";
const FILES_PARAM_OPPORTUNITY = "(avatar,avatar.avatarBig,avatar.avatarMedium,header,header.header,gallery,downloads,rules)";
async function fetchByIdChunks(entity, select, ids, chunkSize = 150) {
  if (ids.length === 0) return [];
  const chunks = [];
  for (let i = 0; i < ids.length; i += chunkSize) {
    chunks.push(ids.slice(i, i + chunkSize));
  }
  const filesParam = entity === "opportunity" ? FILES_PARAM_OPPORTUNITY : FILES_PARAM_STANDARD;
  const all = [];
  for (let i = 0; i < chunks.length; i += 4) {
    const slice = chunks.slice(i, i + 4);
    const responses = await Promise.all(
      slice.map((chunk) => {
        const url = `${BASE_URL}/api/${entity}/find?@select=${select}&@files=${filesParam}&id=IN(${chunk.join(
          ","
        )})`;
        return fetchJsonWithRetry(url);
      })
    );
    for (const r of responses) {
      if (Array.isArray(r)) all.push(...r);
    }
  }
  return all;
}
function dedupeById(items) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    const id = Number(item.id);
    if (!Number.isNaN(id)) {
      map.set(id, item);
    }
  }
  return Array.from(map.values());
}
function extractDateString(val) {
  if (!val) return null;
  if (typeof val === "string") return val;
  if (typeof val === "object" && val !== null && "date" in val) {
    const d = val.date;
    return typeof d === "string" ? d : null;
  }
  return null;
}
function extractString(val) {
  if (val === null || val === void 0) return null;
  if (typeof val === "string") {
    const t = val.trim();
    return t.length > 0 ? t : null;
  }
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object" && "name" in val) {
    const n = val.name;
    return typeof n === "string" && n.trim() ? n.trim() : null;
  }
  return null;
}
function sanitizeHttpUrl(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
function buildVideoItem(rawUrl, titulo, cadastradoEm) {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (!safeUrl) return null;
  let embedUrl = null;
  let thumbnailUrl = null;
  try {
    const u = new URL(safeUrl);
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
      let videoId = null;
      if (host === "youtu.be") {
        videoId = u.pathname.split("/").filter(Boolean)[0] || null;
      } else if (u.searchParams.get("v")) {
        videoId = u.searchParams.get("v");
      } else if (u.pathname.startsWith("/shorts/")) {
        videoId = u.pathname.split("/")[2] || null;
      } else if (u.pathname.startsWith("/embed/")) {
        videoId = u.pathname.split("/")[2] || null;
      } else if (u.pathname.startsWith("/live/")) {
        videoId = u.pathname.split("/")[2] || null;
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        embedUrl = `https://www.youtube.com/embed/${videoId}`;
        thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      }
    } else if (host === "vimeo.com" || host === "player.vimeo.com") {
      const segs = u.pathname.split("/").filter(Boolean);
      const vimeoId = segs.find((s) => /^\d+$/.test(s)) || null;
      if (vimeoId) {
        embedUrl = `https://player.vimeo.com/video/${vimeoId}`;
      }
    }
  } catch {
  }
  return {
    titulo: titulo && titulo.trim() || "V\xEDdeo cultural",
    url: safeUrl,
    embedUrl,
    thumbnailUrl,
    cadastradoEm: cadastradoEm || null
  };
}
function decodeHtmlEntities(str) {
  return str.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}
function extractFileUrls(raw) {
  const getUrl = (obj) => {
    if (!obj || typeof obj !== "object") return null;
    const u = obj.url;
    return sanitizeHttpUrl(u);
  };
  const getUrlList = (obj) => {
    if (!Array.isArray(obj)) return [];
    return Array.from(
      new Set(obj.map((entry) => getUrl(entry)).filter((u) => Boolean(u)))
    );
  };
  const avatarOrig = getUrl(raw["@files:avatar"]);
  const avatarGrande = getUrl(raw["@files:avatar.avatarBig"]) || avatarOrig;
  const avatarMedia = getUrl(raw["@files:avatar.avatarMedium"]) || avatarOrig;
  const capa = getUrl(raw["@files:header.header"]) || getUrl(raw["@files:header"]);
  const galeria = getUrlList(raw["@files:gallery"] ?? raw["@files:gallery.url"]);
  const downloads = getUrlList(raw["@files:downloads"] ?? raw["@files:downloads.url"]);
  const rulesRaw = raw["@files:rules"];
  const rulesUrls = Array.isArray(rulesRaw) ? getUrlList(rulesRaw) : getUrl(rulesRaw) ? [getUrl(rulesRaw)] : [];
  const anexos = Array.from(/* @__PURE__ */ new Set([...rulesUrls, ...downloads]));
  const anexosDetalhes = anexos.map((url) => {
    const filename = decodeURIComponent(url.split("/").pop() || "Documento");
    const isRule = rulesUrls.includes(url);
    return {
      titulo: isRule ? `Regulamento / Edital (${filename})` : filename,
      url,
      tipo: isRule ? "Regulamento" : "Download",
      cadastradoEm: null
    };
  });
  return { avatarGrande, avatarMedia, capa, galeria, anexos, anexosDetalhes };
}
function extractEntityLinkList(rawList) {
  if (!Array.isArray(rawList)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const obj = item;
    const id = Number(obj.id);
    const name = extractString(obj.name);
    if (!Number.isFinite(id) || !name || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      name,
      singleUrl: extractString(obj.singleUrl)
    });
  }
  return out;
}
function normalizeRecord(categoria, raw) {
  const terms = raw.terms && typeof raw.terms === "object" ? raw.terms : {};
  const areas = Array.isArray(terms.area) ? terms.area.map(String).filter(Boolean) : [];
  const linguagens = Array.isArray(terms.linguagem) ? terms.linguagem.map(String).filter(Boolean) : [];
  const tags = Array.isArray(terms.tag) ? terms.tag.map(String).filter(Boolean) : [];
  const todas = Array.from(/* @__PURE__ */ new Set([...areas, ...linguagens, ...tags]));
  const files = extractFileUrls(raw);
  const principal = files.avatarGrande || files.avatarMedia || files.capa || files.galeria[0] || null;
  const location = raw.location && typeof raw.location === "object" ? raw.location : null;
  const ownerRaw = raw.owner && typeof raw.owner === "object" ? raw.owner : null;
  const parentRaw = raw.parent && typeof raw.parent === "object" ? raw.parent : null;
  const projectRaw = raw.project && typeof raw.project === "object" ? raw.project : null;
  const occurrencesRaw = Array.isArray(raw.occurrences) ? raw.occurrences : Array.isArray(raw.eventOccurrences) ? raw.eventOccurrences : [];
  const firstOccurrenceSpace = occurrencesRaw.length > 0 && typeof occurrencesRaw[0] === "object" && occurrencesRaw[0] !== null && "space" in occurrencesRaw[0] && typeof occurrencesRaw[0].space === "object" ? occurrencesRaw[0].space ?? null : null;
  const fallbackMunicipio = extractString(raw.En_Municipio) || extractString(raw.geoMunicipio) || (firstOccurrenceSpace ? extractString(firstOccurrenceSpace.En_Municipio) : null) || (ownerRaw ? extractString(ownerRaw.En_Municipio) : null);
  const fallbackEstado = extractString(raw.En_Estado) || extractString(raw.geoEstado) || (firstOccurrenceSpace ? extractString(firstOccurrenceSpace.En_Estado) : null) || (ownerRaw ? extractString(ownerRaw.En_Estado) : null);
  const responsaveisMap = /* @__PURE__ */ new Map();
  const addResp = (item) => {
    const key = item.id ? `id:${item.id}` : `name:${item.nome.toLowerCase()}`;
    if (!responsaveisMap.has(key)) {
      responsaveisMap.set(key, item);
    }
  };
  if (ownerRaw && extractString(ownerRaw.name)) {
    addResp({
      id: ownerRaw.id ? Number(ownerRaw.id) : null,
      nome: extractString(ownerRaw.name),
      papel: "Respons\xE1vel principal",
      municipio: extractString(ownerRaw.En_Municipio),
      estado: extractString(ownerRaw.En_Estado),
      url: extractString(ownerRaw.singleUrl)
    });
  } else if (typeof raw.owner === "number") {
    addResp({
      id: raw.owner,
      nome: `Agente #${raw.owner}`,
      papel: "Respons\xE1vel principal",
      url: `${BASE_URL}/agente/${raw.owner}/`
    });
  }
  const relationsRaw = Array.isArray(raw._agentRelations) ? raw._agentRelations : Array.isArray(raw.agentRelations) ? raw.agentRelations : [];
  for (const rel of relationsRaw) {
    if (!rel || typeof rel !== "object") continue;
    const relObj = rel;
    const ag = relObj.agent && typeof relObj.agent === "object" ? relObj.agent : null;
    const agName = ag ? extractString(ag.name) : null;
    if (!ag || !agName) continue;
    addResp({
      id: ag.id ? Number(ag.id) : null,
      nome: agName,
      papel: extractString(relObj.type) || "Agente relacionado / Co-respons\xE1vel",
      municipio: extractString(ag.En_Municipio),
      estado: extractString(ag.En_Estado),
      url: extractString(ag.singleUrl)
    });
  }
  if (parentRaw && extractString(parentRaw.name)) {
    addResp({
      id: parentRaw.id ? Number(parentRaw.id) : null,
      nome: extractString(parentRaw.name),
      papel: categoria === "agentes" ? "Entidade / Coletivo pai" : "V\xEDnculo superior",
      url: extractString(parentRaw.singleUrl)
    });
  }
  const organizador = extractString(raw.organizador);
  if (organizador) {
    addResp({
      id: null,
      nome: organizador,
      papel: "Organiza\xE7\xE3o"
    });
  }
  const videos = [];
  const rawYoutube = extractString(raw.youtube);
  if (rawYoutube) {
    const vid = buildVideoItem(rawYoutube, `V\xEDdeo - ${extractString(raw.name) || "Canal"}`);
    if (vid && vid.embedUrl) {
      videos.push(vid);
    }
  }
  const agenda = [];
  for (const occ of occurrencesRaw) {
    if (!occ || typeof occ !== "object") continue;
    const o = occ;
    const r = o.rule && typeof o.rule === "object" ? o.rule : o;
    const sp = o.space && typeof o.space === "object" ? o.space : null;
    const ev = o.event && typeof o.event === "object" ? o.event : null;
    const dataInicio = extractDateString(r.startsOn ?? o.startsOn);
    const dataFim = extractDateString(r.until ?? o.until);
    const horarioInicio = extractString(r.startsAt ?? o.startsAt);
    const horarioFim = extractString(r.endsAt ?? o.endsAt);
    const descricao = extractString(r.description ?? o.description);
    const preco = extractString(r.price ?? o.price);
    const frequencia = extractString(r.frequency ?? o.frequency);
    const espacoId = sp?.id ? Number(sp.id) : o.spaceId ? Number(o.spaceId) : null;
    const espacoNome = sp ? extractString(sp.name) : null;
    const eventoId = ev?.id ? Number(ev.id) : o.eventId ? Number(o.eventId) : null;
    const eventoNome = ev ? extractString(ev.name) : null;
    agenda.push({
      id: o.id ? Number(o.id) : null,
      titulo: eventoNome || espacoNome || descricao || extractString(raw.name) || "Programa\xE7\xE3o",
      eventoId,
      eventoNome,
      espacoId,
      espacoNome,
      endereco: sp ? extractString(sp.endereco) : null,
      dataInicio,
      dataFim,
      horarioInicio,
      horarioFim,
      frequencia,
      descricao,
      preco,
      url: ev ? extractString(ev.singleUrl) : sp ? extractString(sp.singleUrl) : null
    });
  }
  if (categoria === "oportunidades") {
    const regDe = extractDateString(raw.registrationFrom);
    const regAte = extractDateString(raw.registrationTo);
    if (regDe || regAte) {
      agenda.push({
        titulo: "Per\xEDodo de Inscri\xE7\xF5es",
        dataInicio: regDe,
        dataFim: regAte,
        descricao: regDe && regAte ? `De ${regDe} at\xE9 ${regAte}` : regDe || regAte
      });
    }
    const recIni = extractDateString(raw.recourse_date_initial);
    const recFim = extractDateString(raw.recourse_date_end);
    if (recIni || recFim) {
      agenda.push({
        titulo: "Per\xEDodo de Recursos",
        dataInicio: recIni,
        dataFim: recFim,
        descricao: recIni && recFim ? `De ${recIni} at\xE9 ${recFim}` : recIni || recFim
      });
    }
    const argIni = extractDateString(raw.initialDateCounterArgument);
    const argFim = extractDateString(raw.finalDateCounterArgument);
    if (argIni || argFim) {
      agenda.push({
        titulo: "Contrarraz\xF5es / Impugna\xE7\xE3o",
        dataInicio: argIni,
        dataFim: argFim,
        descricao: argIni && argFim ? `De ${argIni} at\xE9 ${argFim}` : argIni || argFim
      });
    }
    if (Array.isArray(raw.children)) {
      for (const child of raw.children) {
        if (!child || typeof child !== "object") continue;
        const c = child;
        const cname = extractString(c.name);
        if (!cname) continue;
        agenda.push({
          id: c.id ? Number(c.id) : null,
          titulo: cname,
          dataInicio: extractDateString(c.registrationFrom),
          dataFim: extractDateString(c.registrationTo),
          url: extractString(c.singleUrl)
        });
      }
    }
  }
  return {
    id: Number(raw.id),
    categoria,
    nome: extractString(raw.name) || `Registro #${raw.id}`,
    subtitulo: extractString(raw.subTitle) || extractString(raw.projectName),
    tipo: extractString(raw.type),
    status: typeof raw.status === "number" ? raw.status : null,
    descricaoCurta: extractString(raw.shortDescription),
    descricaoLonga: extractString(raw.longDescription),
    atuacao: {
      areas,
      linguagens,
      tags,
      todas
    },
    imagens: {
      avatarGrande: files.avatarGrande,
      avatarMedia: files.avatarMedia,
      capa: files.capa,
      galeria: files.galeria,
      galeriaDetalhes: files.galeria.map((url) => ({ url, titulo: null })),
      principal
    },
    videos,
    anexos: files.anexos,
    anexosDetalhes: files.anexosDetalhes,
    endereco: {
      completo: extractString(raw.endereco) || (firstOccurrenceSpace ? extractString(firstOccurrenceSpace.endereco) : null),
      logradouro: extractString(raw.En_Nome_Logradouro),
      numero: extractString(raw.En_Num),
      complemento: extractString(raw.En_Complemento),
      bairro: extractString(raw.En_Bairro) || (firstOccurrenceSpace ? extractString(firstOccurrenceSpace.En_Bairro) : null),
      cep: extractString(raw.En_CEP),
      municipio: fallbackMunicipio,
      estado: fallbackEstado,
      pais: extractString(raw.En_Pais) || extractString(raw.geoPais)
    },
    geolocalizacao: (() => {
      const parseValidCoords = (loc) => {
        if (!loc || typeof loc !== "object") return null;
        const obj = loc;
        const lat = Number(obj.latitude);
        const lng = Number(obj.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 && lng === 0 || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
          return null;
        }
        return { lat, lng };
      };
      const direct = parseValidCoords(location);
      const fromSpace = firstOccurrenceSpace ? parseValidCoords(firstOccurrenceSpace.location) : null;
      const fromOwner = ownerRaw ? parseValidCoords(ownerRaw.location) : null;
      const resolved = direct || fromSpace || fromOwner;
      return {
        latitude: resolved ? resolved.lat : null,
        longitude: resolved ? resolved.lng : null,
        regiao: extractString(raw.geoRegiao),
        mesorregiao: extractString(raw.geoMesorregiao),
        microrregiao: extractString(raw.geoMicrorregiao),
        codigoIbgeMunicipio: extractString(raw.geoMunicipio_cod)
      };
    })(),
    contatos: {
      emailPublico: extractString(raw.emailPublico),
      emailPrivado: extractString(raw.emailPrivado),
      telefonePublico: extractString(raw.telefonePublico),
      telefone1: extractString(raw.telefone1),
      telefone2: extractString(raw.telefone2)
    },
    redesSociais: {
      site: extractString(raw.site),
      facebook: extractString(raw.facebook),
      instagram: extractString(raw.instagram),
      twitter: extractString(raw.twitter),
      youtube: rawYoutube,
      linkedin: extractString(raw.linkedin),
      spotify: extractString(raw.spotify),
      pinterest: extractString(raw.pinterest)
    },
    detalhes: {
      criadoEm: extractDateString(raw.createTimestamp),
      atualizadoEm: extractDateString(raw.updateTimestamp),
      inscricoesDe: extractDateString(raw.registrationFrom),
      inscricoesAte: extractDateString(raw.registrationTo),
      horario: extractString(raw.horario),
      capacidade: extractString(raw.capacidade),
      classificacaoEtaria: extractString(raw.classificacaoEtaria),
      preco: extractString(raw.preco),
      valor: extractString(raw.valor),
      acessibilidade: extractString(raw.acessibilidade),
      acessibilidadeFisica: extractString(raw.acessibilidade_fisica),
      traducaoLibras: extractString(raw.traducaoLibras),
      descricaoSonora: extractString(raw.descricaoSonora),
      nomeCompleto: extractString(raw.nomeCompleto),
      nomeSocial: extractString(raw.nomeSocial),
      escolaridade: extractString(raw.escolaridade),
      genero: extractString(raw.genero),
      raca: extractString(raw.raca),
      comunidadesTradicional: extractString(raw.comunidadesTradicional),
      artista: extractString(raw.artista),
      organizador,
      publico: extractString(raw.publico),
      ocorrencias: occurrencesRaw
    },
    responsavel: ownerRaw ? {
      id: ownerRaw.id ? Number(ownerRaw.id) : null,
      nome: extractString(ownerRaw.name),
      municipio: extractString(ownerRaw.En_Municipio),
      estado: extractString(ownerRaw.En_Estado),
      url: extractString(ownerRaw.singleUrl)
    } : typeof raw.owner === "number" ? {
      id: raw.owner,
      nome: null,
      municipio: null,
      estado: null,
      url: `${BASE_URL}/agente/${raw.owner}/`
    } : null,
    responsaveis: Array.from(responsaveisMap.values()),
    agenda,
    vinculos: {
      projeto: projectRaw ? {
        id: Number(projectRaw.id),
        name: extractString(projectRaw.name) || "",
        singleUrl: extractString(projectRaw.singleUrl) || void 0
      } : null,
      objetoTipo: extractString(raw.objectType),
      objetoId: raw.objectId ? Number(raw.objectId) : null,
      pai: parentRaw && extractString(parentRaw.name) ? {
        id: Number(parentRaw.id),
        name: extractString(parentRaw.name),
        singleUrl: extractString(parentRaw.singleUrl)
      } : null,
      espacos: extractEntityLinkList(raw.spaces),
      eventos: extractEntityLinkList(raw.events),
      projetos: extractEntityLinkList(raw.projects),
      oportunidades: extractEntityLinkList(raw.ownedOpportunities)
    },
    linkOriginal: extractString(raw.singleUrl),
    dadosCompletosApi: raw
  };
}
async function fetchHtmlMediaForRecord(rec) {
  const safeUrl = sanitizeHttpUrl(rec.linkOriginal);
  if (!safeUrl) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12e3);
  try {
    const res = await fetch(safeUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MapaCulturalExtractor/1.0)",
        Accept: "text/html,application/xhtml+xml"
      }
    });
    clearTimeout(timer);
    if (!res.ok) return;
    const html = await res.text();
    if (!html || html.length < 500) return;
    const vgMatch = html.match(/<ul[^>]*js-videogallery[^>]*>([\s\S]*?)<\/ul>/i);
    if (vgMatch) {
      const seenVideos = new Set((rec.videos || []).map((v) => v.url));
      const nextVideos = [...rec.videos || []];
      const liMatches = vgMatch[1].matchAll(/<a[^>]*data-videolink=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi);
      for (const m of liMatches) {
        const anchorTag = m[0];
        const videoUrl = decodeHtmlEntities(m[1]);
        const titleAttrMatch = anchorTag.match(/title=['"]([^'"]*)['"]/i);
        const h1Match = m[2].match(/<h1[^>]*class=['"][^'"]*title[^'"]*['"][^>]*>([\s\S]*?)<\/h1>/i);
        const videoTitle = h1Match ? decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, "")) : "V\xEDdeo";
        const regAt = titleAttrMatch ? decodeHtmlEntities(titleAttrMatch[1]) : null;
        const parsed = buildVideoItem(videoUrl, videoTitle, regAt);
        if (parsed && !seenVideos.has(parsed.url)) {
          seenVideos.add(parsed.url);
          nextVideos.push(parsed);
        }
      }
      rec.videos = nextVideos;
    }
    const galMatch = html.match(/<div[^>]*js-gallery[^>]*>([\s\S]*?)<\/div>\s*(?:<\/div>|<!--)/i) || html.match(/<div[^>]*class=['"][^'"]*js-gallery[^'"]*['"][^>]*>([\s\S]{0,60000})/);
    if (galMatch) {
      const urlToTitle = /* @__PURE__ */ new Map();
      const itemRegex = /<a[^>]*href=['"]([^'"]+\/files\/[^'"]+)['"][^>]*>/gi;
      for (const m of galMatch[1].matchAll(itemRegex)) {
        const href = sanitizeHttpUrl(decodeHtmlEntities(m[1]));
        if (!href) continue;
        const titleM = m[0].match(/title=['"]([^'"]*)['"]/i);
        const rawTitle = titleM ? decodeHtmlEntities(titleM[1]).replace(/\s*-\s*Cadastrado em.*$/i, "").trim() : "";
        if (!rec.imagens.galeria.includes(href)) {
          rec.imagens.galeria.push(href);
        }
        if (rawTitle) urlToTitle.set(href, rawTitle);
      }
      rec.imagens.galeriaDetalhes = rec.imagens.galeria.map((u) => ({
        url: u,
        titulo: urlToTitle.get(u) || null
      }));
    }
    const dlMatch = html.match(/<ul[^>]*js-downloads[^>]*>([\s\S]*?)<\/ul>/i);
    if (dlMatch) {
      const seenDl = new Set(rec.anexos);
      const urlToMeta = /* @__PURE__ */ new Map();
      for (const d of rec.anexosDetalhes || []) {
        urlToMeta.set(d.url, d);
      }
      const dlItems = dlMatch[1].matchAll(/<a[^>]*href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi);
      for (const m of dlItems) {
        const href = sanitizeHttpUrl(decodeHtmlEntities(m[1]));
        if (!href) continue;
        const titleAttrM = m[0].match(/title=['"]([^'"]*)['"]/i);
        const spanText = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ""));
        const item = {
          titulo: spanText || decodeURIComponent(href.split("/").pop() || "Anexo"),
          url: href,
          tipo: urlToMeta.get(href)?.tipo || "Download",
          cadastradoEm: titleAttrM ? decodeHtmlEntities(titleAttrM[1]) : null
        };
        if (!seenDl.has(href)) {
          seenDl.add(href);
          rec.anexos.push(href);
        }
        urlToMeta.set(href, item);
      }
      rec.anexosDetalhes = rec.anexos.map(
        (u) => urlToMeta.get(u) || {
          titulo: decodeURIComponent(u.split("/").pop() || "Anexo"),
          url: u
        }
      );
    }
    if (!rec.imagens.capa) {
      const bannerM = html.match(
        /background-image:\s*url\(['"]?(https:\/\/mapacultural\.secult\.ce\.gov\.br\/files\/[^'")\s]+)['"]?\)/i
      );
      if (bannerM) {
        const safeBanner = sanitizeHttpUrl(bannerM[1]);
        if (safeBanner) rec.imagens.capa = safeBanner;
      }
    }
    if (!rec.imagens.principal) {
      rec.imagens.principal = rec.imagens.avatarGrande || rec.imagens.avatarMedia || rec.imagens.capa || rec.imagens.galeria[0] || null;
    }
  } catch {
    clearTimeout(timer);
  }
}
async function enrichCityDatasetsMediaAndAgenda(datasets) {
  const allRecords = [
    ...datasets.eventos,
    ...datasets.espacos,
    ...datasets.agentes,
    ...datasets.projetos,
    ...datasets.oportunidades
  ];
  const CONCURRENCY = 14;
  for (let i = 0; i < allRecords.length; i += CONCURRENCY) {
    const batch = allRecords.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map((r) => fetchHtmlMediaForRecord(r)));
  }
  const eventsByOwnerId = /* @__PURE__ */ new Map();
  const eventsBySpaceId = /* @__PURE__ */ new Map();
  const eventsByProjectId = /* @__PURE__ */ new Map();
  for (const ev of datasets.eventos) {
    if (ev.responsavel?.id) {
      const list = eventsByOwnerId.get(ev.responsavel.id) || [];
      list.push(ev);
      eventsByOwnerId.set(ev.responsavel.id, list);
    }
    if (ev.vinculos.projeto?.id) {
      const list = eventsByProjectId.get(ev.vinculos.projeto.id) || [];
      list.push(ev);
      eventsByProjectId.set(ev.vinculos.projeto.id, list);
    }
    for (const ag of ev.agenda || []) {
      if (ag.espacoId) {
        const list = eventsBySpaceId.get(ag.espacoId) || [];
        list.push(ev);
        eventsBySpaceId.set(ag.espacoId, list);
      }
    }
  }
  const pushUniqueAgenda = (target, item) => {
    const sig = `${item.eventoId || ""}|${item.espacoId || ""}|${item.titulo}|${item.dataInicio || ""}|${item.horarioInicio || ""}`;
    if (!target.some(
      (x) => `${x.eventoId || ""}|${x.espacoId || ""}|${x.titulo}|${x.dataInicio || ""}|${x.horarioInicio || ""}` === sig
    )) {
      target.push(item);
    }
  };
  for (const sp of datasets.espacos) {
    const agenda = [...sp.agenda || []];
    for (const ev of eventsBySpaceId.get(sp.id) || []) {
      const matchOcc = (ev.agenda || []).find((o) => o.espacoId === sp.id);
      pushUniqueAgenda(agenda, {
        titulo: ev.nome,
        eventoId: ev.id,
        eventoNome: ev.nome,
        espacoId: sp.id,
        espacoNome: sp.nome,
        dataInicio: matchOcc?.dataInicio || null,
        dataFim: matchOcc?.dataFim || null,
        horarioInicio: matchOcc?.horarioInicio || null,
        horarioFim: matchOcc?.horarioFim || null,
        descricao: matchOcc?.descricao || ev.descricaoCurta,
        preco: matchOcc?.preco || ev.detalhes.preco,
        url: ev.linkOriginal
      });
    }
    sp.agenda = agenda;
  }
  for (const ag of datasets.agentes) {
    const agenda = [...ag.agenda || []];
    for (const ev of eventsByOwnerId.get(ag.id) || []) {
      const firstOcc = ev.agenda?.[0];
      pushUniqueAgenda(agenda, {
        titulo: ev.nome,
        eventoId: ev.id,
        eventoNome: ev.nome,
        espacoId: firstOcc?.espacoId || null,
        espacoNome: firstOcc?.espacoNome || null,
        dataInicio: firstOcc?.dataInicio || null,
        dataFim: firstOcc?.dataFim || null,
        horarioInicio: firstOcc?.horarioInicio || null,
        horarioFim: firstOcc?.horarioFim || null,
        descricao: firstOcc?.descricao || ev.descricaoCurta,
        preco: firstOcc?.preco || ev.detalhes.preco,
        url: ev.linkOriginal
      });
    }
    for (const evLink of ag.vinculos.eventos || []) {
      pushUniqueAgenda(agenda, {
        titulo: evLink.name,
        eventoId: evLink.id,
        eventoNome: evLink.name,
        url: evLink.singleUrl || null
      });
    }
    ag.agenda = agenda;
  }
  for (const pr of datasets.projetos) {
    const agenda = [...pr.agenda || []];
    for (const ev of eventsByProjectId.get(pr.id) || []) {
      const firstOcc = ev.agenda?.[0];
      pushUniqueAgenda(agenda, {
        titulo: ev.nome,
        eventoId: ev.id,
        eventoNome: ev.nome,
        espacoId: firstOcc?.espacoId || null,
        espacoNome: firstOcc?.espacoNome || null,
        dataInicio: firstOcc?.dataInicio || null,
        dataFim: firstOcc?.dataFim || null,
        horarioInicio: firstOcc?.horarioInicio || null,
        descricao: firstOcc?.descricao || ev.descricaoCurta,
        url: ev.linkOriginal
      });
    }
    for (const evLink of pr.vinculos.eventos || []) {
      pushUniqueAgenda(agenda, {
        titulo: evLink.name,
        eventoId: evLink.id,
        eventoNome: evLink.name,
        url: evLink.singleUrl || null
      });
    }
    pr.agenda = agenda;
  }
}
const inFlightCitySync = /* @__PURE__ */ new Map();
const cachedCityResultsMemory = /* @__PURE__ */ new Map();
function recordFingerprint(rec) {
  return JSON.stringify({
    nome: rec.nome,
    subtitulo: rec.subtitulo,
    tipo: rec.tipo,
    status: rec.status,
    descricaoCurta: rec.descricaoCurta,
    descricaoLonga: rec.descricaoLonga,
    atuacao: rec.atuacao.todas,
    principal: rec.imagens.principal,
    capa: rec.imagens.capa,
    galeria: rec.imagens.galeria,
    videos: (rec.videos || []).map((v) => v.url),
    anexos: rec.anexos,
    responsaveis: (rec.responsaveis || []).map((r) => r.nome),
    agenda: (rec.agenda || []).map((a) => `${a.titulo}:${a.dataInicio || ""}`),
    endereco: rec.endereco.completo,
    lat: rec.geolocalizacao.latitude,
    lng: rec.geolocalizacao.longitude,
    atualizadoEm: rec.detalhes.atualizadoEm,
    ocorrencias: rec.detalhes.ocorrencias,
    linkOriginal: rec.linkOriginal
  });
}
function computeCategoryDiff(prevRecords, nextRecords) {
  const prevMap = /* @__PURE__ */ new Map();
  for (const rec of prevRecords) {
    prevMap.set(rec.id, recordFingerprint(rec));
  }
  let added = 0;
  let updated = 0;
  const nextIds = /* @__PURE__ */ new Set();
  for (const rec of nextRecords) {
    nextIds.add(rec.id);
    const prevFp = prevMap.get(rec.id);
    if (prevFp === void 0) {
      added += 1;
    } else if (prevFp !== recordFingerprint(rec)) {
      updated += 1;
    }
  }
  let removed = 0;
  for (const id of prevMap.keys()) {
    if (!nextIds.has(id)) {
      removed += 1;
    }
  }
  return { added, updated, removed };
}
const GENERIC_CITY_STOP_TOKENS = /* @__PURE__ */ new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "em",
  "no",
  "na",
  "sao",
  "santa",
  "santo",
  "nova",
  "novo",
  "velha",
  "velho",
  "vila",
  "lagoa",
  "porto",
  "rio",
  "praia",
  "serra",
  "pedra",
  "campo",
  "campos",
  "monte",
  "montes",
  "vale",
  "agua",
  "aguas",
  "grande",
  "pequeno",
  "pequena",
  "norte",
  "sul",
  "leste",
  "oeste",
  "baixo",
  "baixa",
  "alto",
  "alta",
  "bom",
  "boa",
  "bela",
  "belo",
  "cruz",
  "brejo",
  "varzea",
  "barra",
  "riacho",
  "olho",
  "olhos",
  "passo",
  "ponte",
  "morro",
  "chapada",
  "fazenda",
  "municipio",
  "cidade",
  "distrito",
  "estado"
]);
const UF_NAME_TO_SIGLA = new Map(
  Object.entries(UF_MAP).map(([sigla, nome]) => [normalizeTextKey(nome), sigla])
);
function normalizeStateToUf(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  if (UF_MAP[upper]) return upper;
  const norm = normalizeTextKey(trimmed);
  return UF_NAME_TO_SIGLA.get(norm) ?? null;
}
function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const curr = new Array(n + 1);
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[n];
}
function pointInRing(pt, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > pt[1] !== yj > pt[1] && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
function pointInGeoJson(lat, lng, geom) {
  if (!geom) return false;
  const pt = [lng, lat];
  if (geom.type === "Polygon") {
    if (!pointInRing(pt, geom.coordinates[0])) return false;
    for (let h = 1; h < geom.coordinates.length; h++) {
      if (pointInRing(pt, geom.coordinates[h])) return false;
    }
    return true;
  }
  return geom.coordinates.some((poly) => {
    if (!pointInRing(pt, poly[0])) return false;
    for (let h = 1; h < poly.length; h++) {
      if (pointInRing(pt, poly[h])) return false;
    }
    return true;
  });
}
function parseRawLatLng(loc) {
  if (!loc || typeof loc !== "object") return null;
  const obj = loc;
  const lat = Number(obj.latitude);
  const lng = Number(obj.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 && lng === 0 || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  return { lat, lng };
}
function extractOwnerId(raw) {
  const owner = raw.owner;
  if (typeof owner === "number" && !Number.isNaN(owner)) return owner;
  if (owner && typeof owner === "object" && "id" in owner) {
    const id = Number(owner.id);
    return Number.isNaN(id) ? null : id;
  }
  return null;
}
function extractParentId(raw) {
  const parent = raw.parent;
  if (typeof parent === "number" && !Number.isNaN(parent)) return parent;
  if (parent && typeof parent === "object" && "id" in parent) {
    const id = Number(parent.id);
    return Number.isNaN(id) ? null : id;
  }
  return null;
}
async function fetchAllCompactPages(entity, select, concurrency = 5) {
  const all = [];
  let page = 1;
  let done = false;
  while (!done) {
    const batchPages = Array.from({ length: concurrency }, (_, i) => page + i);
    const responses = await Promise.all(
      batchPages.map(
        (pg) => fetchJsonWithRetry(
          `${BASE_URL}/api/${entity}/find?@select=${select}&@limit=5000&@page=${pg}`,
          3,
          45e3
        ).catch(() => [])
      )
    );
    for (const batch of responses) {
      if (Array.isArray(batch) && batch.length > 0) {
        all.push(...batch);
      }
      if (!Array.isArray(batch) || batch.length < 5e3) {
        done = true;
      }
    }
    page += concurrency;
  }
  const deduped = /* @__PURE__ */ new Map();
  for (const r of all) {
    const id = Number(r.id);
    if (!Number.isNaN(id)) deduped.set(id, r);
  }
  return Array.from(deduped.values());
}
const AGENT_COMPACT_SELECT = "id,name,En_Estado,En_Municipio,En_Bairro,En_CEP,endereco,geoEstado,geoMunicipio,geoMunicipio_cod,location,parent";
const AGENT_FULL_INDEX_TTL_MS = 5 * 60 * 1e3;
let cachedAgentIndex = null;
let inFlightAgentIndexLoad = null;
async function getGlobalAgentIndex(forceFullScan) {
  const now = Date.now();
  if (!forceFullScan && cachedAgentIndex && now - cachedAgentIndex.loadedAt <= AGENT_FULL_INDEX_TTL_MS) {
    return cachedAgentIndex.records;
  }
  const diskCacheFile = path.join(CACHE_DIR, "agents-compact-index.json");
  if (!forceFullScan && !cachedAgentIndex && fs.existsSync(diskCacheFile)) {
    try {
      const stats = fs.statSync(diskCacheFile);
      if (now - stats.mtimeMs <= AGENT_FULL_INDEX_TTL_MS) {
        const parsed = JSON.parse(
          fs.readFileSync(diskCacheFile, "utf-8")
        );
        if (Array.isArray(parsed) && parsed.length > 0) {
          cachedAgentIndex = { loadedAt: stats.mtimeMs, records: parsed };
          return parsed;
        }
      }
    } catch {
    }
  }
  if (inFlightAgentIndexLoad) {
    return inFlightAgentIndexLoad;
  }
  inFlightAgentIndexLoad = (async () => {
    const records = await fetchAllCompactPages("agent", AGENT_COMPACT_SELECT, 6);
    cachedAgentIndex = { loadedAt: Date.now(), records };
    try {
      if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
      fs.writeFileSync(diskCacheFile, JSON.stringify(records), "utf-8");
    } catch {
    }
    return records;
  })().finally(() => {
    inFlightAgentIndexLoad = null;
  });
  return inFlightAgentIndexLoad;
}
function buildCityMatcher(uf, cityName, ibgeId, allBrazilCities, cityPolygon) {
  const cityNorm = normalizeTextKey(cityName);
  const rawTokens = cityNorm.split(" ").filter(Boolean);
  const distinctTokens = rawTokens.filter(
    (t) => t.length >= 5 && !GENERIC_CITY_STOP_TOKENS.has(t)
  );
  const otherCitiesInUf = /* @__PURE__ */ new Set();
  const allCitiesOtherThanTarget = /* @__PURE__ */ new Set();
  for (const m of allBrazilCities) {
    if (!m.normalizedKey) continue;
    if (m.normalizedKey === cityNorm && m.uf === uf) continue;
    allCitiesOtherThanTarget.add(m.normalizedKey);
    if (m.uf === uf) {
      otherCitiesInUf.add(m.normalizedKey);
    }
  }
  const isCityTextMatch = (rawVal, allowBroadSubstring = false) => {
    if (typeof rawVal !== "string" || !rawVal.trim()) return false;
    const cleaned = cleanCityCandidate(rawVal, uf);
    const n = normalizeTextKey(cleaned);
    if (!n) return false;
    if (n === cityNorm) return true;
    if (!allowBroadSubstring && otherCitiesInUf.has(n)) return false;
    if (cityNorm.length >= 6) {
      const maxEdits = Math.min(3, Math.floor(cityNorm.length * 0.18));
      if (levenshteinDistance(n, cityNorm) <= maxEdits) return true;
    }
    const words = n.split(" ").filter(Boolean);
    for (const tok of distinctTokens) {
      if (tok.length >= 6) {
        if (n.includes(tok)) return true;
        for (const w of words) {
          if (w.length >= 6 && levenshteinDistance(w, tok) <= 2) {
            return true;
          }
        }
      } else if (!allowBroadSubstring && words.includes(tok)) {
        return true;
      }
    }
    return false;
  };
  const isStateCompatible = (rec) => {
    const s1 = normalizeStateToUf(rec.En_Estado);
    const s2 = normalizeStateToUf(rec.geoEstado);
    if (s1 && s1 !== uf) return false;
    if (!s1 && s2 && s2 !== uf) return false;
    return true;
  };
  const isExplicitlyOtherCity = (rec) => {
    if (!isStateCompatible(rec)) return true;
    const checkField = (val) => {
      if (typeof val !== "string" || !val.trim()) return "none";
      if (isCityTextMatch(val, false)) return "match";
      const cleaned = normalizeTextKey(cleanCityCandidate(val, uf));
      if (!cleaned) return "none";
      if (otherCitiesInUf.has(cleaned) || allCitiesOtherThanTarget.has(cleaned)) {
        return "other";
      }
      return "none";
    };
    const enCheck = checkField(rec.En_Municipio);
    if (enCheck === "match") return false;
    if (enCheck === "other") return true;
    const geoCheck = checkField(rec.geoMunicipio);
    if (geoCheck === "match") return false;
    if (geoCheck === "other") return true;
    return false;
  };
  const matchesCoreEntity = (rec, knownCeps) => {
    if (!isStateCompatible(rec)) return false;
    if (ibgeId && String(rec.geoMunicipio_cod || "").trim() === String(ibgeId)) {
      return true;
    }
    if (isCityTextMatch(rec.En_Municipio, false) || isCityTextMatch(rec.geoMunicipio, false)) {
      return true;
    }
    if (isExplicitlyOtherCity(rec)) {
      return false;
    }
    const coords = parseRawLatLng(rec.location);
    if (coords && cityPolygon && pointInGeoJson(coords.lat, coords.lng, cityPolygon)) {
      return true;
    }
    if (isCityTextMatch(rec.En_Bairro, true) || isCityTextMatch(rec.endereco, true) || isCityTextMatch(rec.name, true)) {
      return true;
    }
    if (typeof rec.En_CEP === "string") {
      const cepDigits = rec.En_CEP.replace(/\D/g, "");
      if (cepDigits.length === 8 && knownCeps.has(cepDigits)) {
        return true;
      }
    }
    return false;
  };
  return {
    cityNorm,
    distinctTokens,
    isCityTextMatch,
    isStateCompatible,
    isExplicitlyOtherCity,
    matchesCoreEntity
  };
}
async function extractAllForCity(uf, ufNome, cityName, onProgress, options) {
  const counts = {};
  const ufLower = uf.toLowerCase();
  const citySlug = slugify(cityName);
  onProgress?.({
    step: "init",
    message: `Carregando malha oficial do IBGE e preparando varredura bruta para ${cityName} (${uf})...`,
    percent: 4,
    counts
  });
  const allBrazilCities = await getAllBrazilMunicipalities();
  const ibgeMatch = allBrazilCities.find(
    (m) => m.uf === uf && m.normalizedKey === normalizeTextKey(cityName)
  );
  const cityPolygon = await getCityPolygon(ibgeMatch?.id);
  const matcher = buildCityMatcher(
    uf,
    cityName,
    ibgeMatch?.id,
    allBrazilCities,
    cityPolygon
  );
  onProgress?.({
    step: "espacos",
    message: `Varrendo TODOS os espa\xE7os da plataforma para ${cityName} (${uf})...`,
    percent: 12,
    counts
  });
  const allSpaces = await fetchAllCompactPages(
    "space",
    "id,name,En_Estado,En_Municipio,En_Bairro,En_CEP,endereco,geoEstado,geoMunicipio,geoMunicipio_cod,location,owner,parent",
    4
  );
  const spaceById = new Map(
    allSpaces.map((s) => [Number(s.id), s])
  );
  onProgress?.({
    step: "agentes",
    message: `Varrendo TODOS os agentes da plataforma para ${cityName} (${uf})...`,
    percent: 28,
    counts
  });
  const tokenSearchPatterns = Array.from(
    /* @__PURE__ */ new Set([
      cityName,
      ...matcher.distinctTokens,
      ...matcher.distinctTokens.filter((t) => t.length >= 6).map((t) => t.slice(0, 4))
    ])
  ).filter((t) => t.length >= 4);
  const liveAgentQueries = [
    // Always get newest 1000 agents live so newly created agents are captured instantly
    fetchJsonWithRetry(
      `${BASE_URL}/api/agent/find?@select=${AGENT_COMPACT_SELECT}&@order=id%20DESC&@limit=1000`
    ).catch(() => [])
  ];
  if (ibgeMatch?.id) {
    liveAgentQueries.push(
      fetchJsonWithRetry(
        `${BASE_URL}/api/agent/find?@select=${AGENT_COMPACT_SELECT}&geoMunicipio_cod=EQ(${ibgeMatch.id})&@limit=5000`
      ).catch(() => [])
    );
  }
  for (const tok of tokenSearchPatterns) {
    const enc = encodeURIComponent(`*${tok}*`);
    for (const field of ["En_Municipio", "geoMunicipio", "En_Bairro", "endereco", "name"]) {
      liveAgentQueries.push(
        fetchJsonWithRetry(
          `${BASE_URL}/api/agent/find?@select=${AGENT_COMPACT_SELECT}&${field}=ILIKE(${enc})&@limit=5000`
        ).catch(() => [])
      );
    }
  }
  const [fullAgentIndex, ...liveAgentBatches] = await Promise.all([
    getGlobalAgentIndex(Boolean(options?.forceFullAgentScan)),
    ...liveAgentQueries
  ]);
  const agentById = /* @__PURE__ */ new Map();
  for (const a of fullAgentIndex) {
    agentById.set(Number(a.id), a);
  }
  for (const batch of liveAgentBatches) {
    if (Array.isArray(batch)) {
      for (const a of batch) {
        agentById.set(Number(a.id), a);
      }
    }
  }
  for (const cat of ["espacos", "agentes"]) {
    const prevPath = path.join(EXPORTS_DIR, `${cat}-${ufLower}-${citySlug}.json`);
    if (fs.existsSync(prevPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(prevPath, "utf-8"));
        if (Array.isArray(parsed.registros)) {
          for (const rec of parsed.registros) {
            const id = Number(rec.id);
            if (cat === "agentes" && !agentById.has(id)) {
              agentById.set(id, { id, En_Municipio: rec.endereco.municipio, En_Estado: rec.endereco.estado });
            }
          }
        }
      } catch {
      }
    }
  }
  const cepCounts = /* @__PURE__ */ new Map();
  const recordStrictCeps = (rec) => {
    if (matcher.isStateCompatible(rec) && (matcher.isCityTextMatch(rec.En_Municipio, false) || matcher.isCityTextMatch(rec.geoMunicipio, false) || ibgeMatch?.id && String(rec.geoMunicipio_cod || "") === String(ibgeMatch.id))) {
      const cep = String(rec.En_CEP || "").replace(/\D/g, "");
      if (cep.length === 8) {
        cepCounts.set(cep, (cepCounts.get(cep) || 0) + 1);
      }
    }
  };
  for (const s of allSpaces) recordStrictCeps(s);
  for (const a of agentById.values()) recordStrictCeps(a);
  const knownCeps = /* @__PURE__ */ new Set();
  for (const [cep, cnt] of cepCounts.entries()) {
    if (cnt >= 2) knownCeps.add(cep);
  }
  if (knownCeps.size > 0) {
    const cepPrefixes = Array.from(
      new Set(Array.from(knownCeps).map((c) => c.slice(0, 5)))
    ).slice(0, 8);
    const cepBatches = await Promise.all(
      cepPrefixes.map(
        (pref) => fetchJsonWithRetry(
          `${BASE_URL}/api/agent/find?@select=${AGENT_COMPACT_SELECT}&En_CEP=ILIKE(${encodeURIComponent(
            `${pref}*`
          )})&@limit=5000`
        ).catch(() => [])
      )
    );
    for (const batch of cepBatches) {
      if (Array.isArray(batch)) {
        for (const a of batch) {
          agentById.set(Number(a.id), a);
        }
      }
    }
  }
  const spaceIdSet = /* @__PURE__ */ new Set();
  const agentIdSet = /* @__PURE__ */ new Set();
  for (const s of allSpaces) {
    if (matcher.matchesCoreEntity(s, knownCeps)) {
      spaceIdSet.add(Number(s.id));
    }
  }
  for (const a of agentById.values()) {
    if (matcher.matchesCoreEntity(a, knownCeps)) {
      agentIdSet.add(Number(a.id));
    }
  }
  let changed = true;
  for (let iter = 0; iter < 3 && changed; iter++) {
    changed = false;
    for (const s of allSpaces) {
      const sid = Number(s.id);
      if (spaceIdSet.has(sid)) {
        const ownerId2 = extractOwnerId(s);
        if (ownerId2 && !agentIdSet.has(ownerId2)) {
          const ownerRec = agentById.get(ownerId2);
          if (ownerRec && !matcher.isExplicitlyOtherCity(ownerRec)) {
            agentIdSet.add(ownerId2);
            changed = true;
          }
        }
        continue;
      }
      const ownerId = extractOwnerId(s);
      const parentId = extractParentId(s);
      if ((ownerId && agentIdSet.has(ownerId) || parentId && spaceIdSet.has(parentId)) && !matcher.isExplicitlyOtherCity(s)) {
        spaceIdSet.add(sid);
        changed = true;
      }
    }
    for (const a of agentById.values()) {
      const aid = Number(a.id);
      if (agentIdSet.has(aid)) continue;
      const parentId = extractParentId(a);
      if (parentId && agentIdSet.has(parentId) && !matcher.isExplicitlyOtherCity(a)) {
        agentIdSet.add(aid);
        changed = true;
      }
    }
  }
  const [hydratedSpacesRaw, hydratedAgentsRaw] = await Promise.all([
    fetchByIdChunks("space", SPACE_SELECT, Array.from(spaceIdSet)),
    fetchByIdChunks("agent", AGENT_SELECT, Array.from(agentIdSet))
  ]);
  const matchedSpaceOwnerIds = /* @__PURE__ */ new Set();
  const rawSpaces = dedupeById(hydratedSpacesRaw).filter((s) => {
    if (matcher.isExplicitlyOtherCity(s)) return false;
    const oid = extractOwnerId(s);
    if (oid) matchedSpaceOwnerIds.add(oid);
    return true;
  });
  const rawAgents = dedupeById(hydratedAgentsRaw).filter((a) => {
    if (matcher.isExplicitlyOtherCity(a)) return false;
    return matcher.matchesCoreEntity(a, knownCeps) || matchedSpaceOwnerIds.has(Number(a.id)) || extractParentId(a) !== null && agentIdSet.has(extractParentId(a));
  });
  spaceIdSet.clear();
  for (const s of rawSpaces) spaceIdSet.add(Number(s.id));
  agentIdSet.clear();
  for (const a of rawAgents) agentIdSet.add(Number(a.id));
  const espacos = rawSpaces.map((r) => normalizeRecord("espacos", r));
  counts.espacos = espacos.length;
  const agentes = rawAgents.map((r) => normalizeRecord("agentes", r));
  counts.agentes = agentes.length;
  const eventIdsFromSpaces = /* @__PURE__ */ new Set();
  for (const s of rawSpaces) {
    if (Array.isArray(s.eventOccurrences)) {
      for (const occ of s.eventOccurrences) {
        if (occ?.eventId) eventIdsFromSpaces.add(Number(occ.eventId));
      }
    }
  }
  onProgress?.({
    step: "eventos",
    message: `Varrendo TODOS os eventos ligados a espa\xE7os, agentes e ocorr\xEAncias de ${cityName}...`,
    percent: 55,
    counts
  });
  const allEvents = await fetchAllCompactPages(
    "event",
    "id,name,subTitle,shortDescription,owner,project,occurrences.{spaceId,space.{id,En_Municipio,En_Estado,geoMunicipio,En_Bairro,En_CEP,endereco,location}}",
    4
  );
  const matchedEventIds = new Set(eventIdsFromSpaces);
  for (const ev of allEvents) {
    const eid = Number(ev.id);
    const ownerId = extractOwnerId(ev);
    let occursInCitySpace = false;
    let occursOnlyInOtherCity = false;
    if (Array.isArray(ev.occurrences) && ev.occurrences.length > 0) {
      let hasOtherCityOcc = false;
      for (const occ of ev.occurrences) {
        const sid = Number(occ.spaceId ?? occ.space?.id);
        if (sid && spaceIdSet.has(sid)) {
          occursInCitySpace = true;
          break;
        }
        if (occ.space) {
          if (matcher.matchesCoreEntity(occ.space, knownCeps)) {
            occursInCitySpace = true;
            break;
          }
          if (matcher.isExplicitlyOtherCity(occ.space)) {
            hasOtherCityOcc = true;
          }
        } else if (sid && spaceById.has(sid)) {
          const sp = spaceById.get(sid);
          if (matcher.isExplicitlyOtherCity(sp)) hasOtherCityOcc = true;
        }
      }
      if (!occursInCitySpace && hasOtherCityOcc) {
        occursOnlyInOtherCity = true;
      }
    }
    const titleMatchesCity = matcher.isCityTextMatch(ev.name, true) || matcher.isCityTextMatch(ev.subTitle, true);
    const descMatchesCity = matcher.isCityTextMatch(ev.shortDescription, true);
    if (occursInCitySpace || ownerId && agentIdSet.has(ownerId) || titleMatchesCity && !occursOnlyInOtherCity || descMatchesCity && !occursOnlyInOtherCity) {
      matchedEventIds.add(eid);
    }
  }
  const rawEvents = dedupeById(
    await fetchByIdChunks("event", EVENT_SELECT, Array.from(matchedEventIds))
  );
  const eventos = rawEvents.map((r) => normalizeRecord("eventos", r));
  counts.eventos = eventos.length;
  const eventIdSet = /* @__PURE__ */ new Set();
  const projectIdsFromEvents = /* @__PURE__ */ new Set();
  for (const ev of rawEvents) {
    eventIdSet.add(Number(ev.id));
    if (ev.project && typeof ev.project === "object" && "id" in ev.project) {
      projectIdsFromEvents.add(Number(ev.project.id));
    } else if (typeof ev.project === "number") {
      projectIdsFromEvents.add(ev.project);
    }
  }
  onProgress?.({
    step: "projetos",
    message: `Varrendo TODOS os projetos ligados a ${cityName}...`,
    percent: 74,
    counts
  });
  const allProjects = await fetchAllCompactPages(
    "project",
    "id,name,shortDescription,owner,parent",
    4
  );
  const matchedProjectIds = new Set(projectIdsFromEvents);
  for (const pr of allProjects) {
    const pid = Number(pr.id);
    const ownerId = extractOwnerId(pr);
    const ownerRec = ownerId ? agentById.get(ownerId) : void 0;
    const ownerElsewhere = ownerRec ? matcher.isExplicitlyOtherCity(ownerRec) : false;
    if (ownerId && agentIdSet.has(ownerId) || matcher.isCityTextMatch(pr.name, true) || matcher.isCityTextMatch(pr.shortDescription, true) && !ownerElsewhere) {
      matchedProjectIds.add(pid);
    }
  }
  let projAdded = true;
  while (projAdded) {
    projAdded = false;
    for (const pr of allProjects) {
      const pid = Number(pr.id);
      const parentId = extractParentId(pr);
      if (!matchedProjectIds.has(pid) && parentId && matchedProjectIds.has(parentId)) {
        matchedProjectIds.add(pid);
        projAdded = true;
      }
    }
  }
  const rawProjects = dedupeById(
    await fetchByIdChunks("project", PROJECT_SELECT, Array.from(matchedProjectIds))
  );
  const projetos = rawProjects.map((r) => normalizeRecord("projetos", r));
  counts.projetos = projetos.length;
  const projectIdSet = new Set(
    rawProjects.map((p) => Number(p.id)).filter((n) => !Number.isNaN(n))
  );
  onProgress?.({
    step: "oportunidades",
    message: `Varrendo TODAS as oportunidades e editais ligados a ${cityName}...`,
    percent: 88,
    counts
  });
  const allOpps = await fetchAllCompactPages(
    "opportunity",
    "id,name,projectName,shortDescription,owner,objectType,objectId,parent",
    4
  );
  const matchedOppIds = /* @__PURE__ */ new Set();
  for (const op of allOpps) {
    const oid = Number(op.id);
    const ownerId = extractOwnerId(op);
    const ownerRec = ownerId ? agentById.get(ownerId) : void 0;
    const ownerElsewhere = ownerRec ? matcher.isExplicitlyOtherCity(ownerRec) : false;
    if (ownerId && agentIdSet.has(ownerId)) {
      matchedOppIds.add(oid);
      continue;
    }
    if (op.objectId && op.objectType) {
      const objId = Number(op.objectId);
      const t = op.objectType.toLowerCase();
      if (t.includes("agent") && agentIdSet.has(objId) || t.includes("space") && spaceIdSet.has(objId) || t.includes("event") && eventIdSet.has(objId) || t.includes("project") && projectIdSet.has(objId)) {
        matchedOppIds.add(oid);
        continue;
      }
    }
    if (matcher.isCityTextMatch(op.name, true) || matcher.isCityTextMatch(op.projectName, true) || matcher.isCityTextMatch(op.shortDescription, true) && !ownerElsewhere) {
      matchedOppIds.add(oid);
    }
  }
  let oppAdded = true;
  while (oppAdded) {
    oppAdded = false;
    for (const op of allOpps) {
      const oid = Number(op.id);
      const parentId = extractParentId(op);
      if (!matchedOppIds.has(oid) && parentId && matchedOppIds.has(parentId)) {
        matchedOppIds.add(oid);
        oppAdded = true;
      }
    }
  }
  const rawOpps = dedupeById(
    await fetchByIdChunks("opportunity", OPPORTUNITY_SELECT, Array.from(matchedOppIds))
  );
  const oportunidades = rawOpps.map((r) => normalizeRecord("oportunidades", r));
  counts.oportunidades = oportunidades.length;
  onProgress?.({
    step: "saving",
    message: `Capturando galerias, v\xEDdeos, anexos, respons\xE1veis e agenda (${citySlug})...`,
    percent: 93,
    counts
  });
  const datasets = {
    eventos,
    espacos,
    agentes,
    projetos,
    oportunidades
  };
  await enrichCityDatasetsMediaAndAgenda(datasets);
  onProgress?.({
    step: "saving",
    message: `Salvando os 5 arquivos JSON (${citySlug})...`,
    percent: 96,
    counts
  });
  if (!fs.existsSync(EXPORTS_DIR)) {
    fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  }
  const extraidoEm = (/* @__PURE__ */ new Date()).toISOString();
  const arquivos = [];
  const byCategory = {
    eventos: { added: 0, updated: 0, removed: 0 },
    espacos: { added: 0, updated: 0, removed: 0 },
    agentes: { added: 0, updated: 0, removed: 0 },
    projetos: { added: 0, updated: 0, removed: 0 },
    oportunidades: { added: 0, updated: 0, removed: 0 }
  };
  let totalAdded = 0;
  let totalUpdated = 0;
  let totalRemoved = 0;
  for (const cat of [
    "eventos",
    "espacos",
    "agentes",
    "projetos",
    "oportunidades"
  ]) {
    const filename = `${cat}-${ufLower}-${citySlug}.json`;
    const filePath = path.join(EXPORTS_DIR, filename);
    const meta = CATEGORY_META[cat];
    const registros = datasets[cat];
    if (fs.existsSync(filePath)) {
      try {
        const prev = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        const prevRecords = Array.isArray(prev.registros) ? prev.registros : [];
        const diff = computeCategoryDiff(prevRecords, registros);
        byCategory[cat] = diff;
        totalAdded += diff.added;
        totalUpdated += diff.updated;
        totalRemoved += diff.removed;
      } catch {
      }
    } else {
      byCategory[cat] = { added: registros.length, updated: 0, removed: 0 };
      totalAdded += registros.length;
    }
    const payload = {
      metadata: {
        fonte: BASE_URL,
        categoria: cat,
        categoriaTitulo: meta.titulo,
        entidadeApi: meta.entidadeApi,
        uf,
        ufNome,
        cidade: cityName,
        arquivo: filename,
        extraidoEm,
        totalRegistros: registros.length
      },
      registros
    };
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), "utf-8");
    arquivos.push({
      categoria: cat,
      titulo: meta.titulo,
      filename,
      downloadUrl: `/api/download/${encodeURIComponent(filename)}`,
      total: registros.length,
      registros
    });
  }
  const totalGeral = arquivos.reduce((acc, f) => acc + f.total, 0);
  const syncInfo = {
    syncedAt: extraidoEm,
    fromCache: false,
    added: totalAdded,
    updated: totalUpdated,
    removed: totalRemoved,
    byCategory
  };
  onProgress?.({
    step: "saving",
    message: "Extra\xE7\xE3o conclu\xEDda com sucesso!",
    percent: 100,
    counts
  });
  const result = {
    uf,
    ufNome,
    cidade: cityName,
    cidadeSlug: citySlug,
    extraidoEm,
    totalGeral,
    arquivos,
    syncInfo
  };
  cachedCityResultsMemory.set(`${ufLower}:${citySlug}`, {
    oldestMtime: Date.now(),
    result
  });
  return result;
}
async function loadCachedOrExtractCity(rawUf, rawCity, options) {
  const { uf, ufNome } = validateUF(rawUf);
  const ufLower = uf.toLowerCase();
  const force = Boolean(options?.force);
  const deep = Boolean(options?.deep);
  const explicitMaxAgeMs = options?.maxAgeMs;
  const categories = [
    "eventos",
    "espacos",
    "agentes",
    "projetos",
    "oportunidades"
  ];
  const readCachedFiles = (slugToCheck, fallbackCityName) => {
    const filePaths = categories.map((cat) => ({
      cat,
      filename: `${cat}-${ufLower}-${slugToCheck}.json`,
      filePath: path.join(EXPORTS_DIR, `${cat}-${ufLower}-${slugToCheck}.json`)
    }));
    if (!filePaths.every((f) => fs.existsSync(f.filePath))) {
      return null;
    }
    const oldestMtime = Math.min(
      ...filePaths.map((f) => fs.statSync(f.filePath).mtimeMs)
    );
    if (explicitMaxAgeMs !== void 0 && Date.now() - oldestMtime > explicitMaxAgeMs) {
      return null;
    }
    const memKey = `${ufLower}:${slugToCheck}`;
    const memEntry = cachedCityResultsMemory.get(memKey);
    if (memEntry && memEntry.oldestMtime === oldestMtime) {
      return memEntry.result;
    }
    let extraidoEm = (/* @__PURE__ */ new Date()).toISOString();
    let cidadeResolved = fallbackCityName;
    const arquivos = filePaths.map(({ cat, filename, filePath }) => {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      if (parsed.metadata?.extraidoEm) extraidoEm = parsed.metadata.extraidoEm;
      if (parsed.metadata?.cidade) cidadeResolved = parsed.metadata.cidade;
      const registros = Array.isArray(parsed.registros) ? parsed.registros : [];
      return {
        categoria: cat,
        titulo: CATEGORY_META[cat].titulo,
        filename,
        downloadUrl: `/api/download/${encodeURIComponent(filename)}`,
        total: registros.length,
        registros
      };
    });
    const totalGeral = arquivos.reduce((acc, f) => acc + f.total, 0);
    const result = {
      uf,
      ufNome,
      cidade: cidadeResolved,
      cidadeSlug: slugToCheck,
      extraidoEm,
      totalGeral,
      arquivos,
      syncInfo: {
        syncedAt: extraidoEm,
        fromCache: true,
        added: 0,
        updated: 0,
        removed: 0,
        byCategory: {
          eventos: { added: 0, updated: 0, removed: 0 },
          espacos: { added: 0, updated: 0, removed: 0 },
          agentes: { added: 0, updated: 0, removed: 0 },
          projetos: { added: 0, updated: 0, removed: 0 },
          oportunidades: { added: 0, updated: 0, removed: 0 }
        }
      }
    };
    cachedCityResultsMemory.set(memKey, { oldestMtime, result });
    return result;
  };
  if (!force && !deep) {
    const directSlug = slugify(rawCity);
    if (directSlug) {
      const directCached = readCachedFiles(directSlug, rawCity.trim());
      if (directCached) {
        return directCached;
      }
    }
  }
  const { cities } = await listCitiesByUF(uf);
  const cityItem = resolveCityChoice(cities, rawCity);
  const citySlug = cityItem.slug;
  if (!force && !deep) {
    const resolvedCached = readCachedFiles(citySlug, cityItem.name);
    if (resolvedCached) {
      return resolvedCached;
    }
  }
  const syncKey = `${ufLower}:${citySlug}:${deep ? "deep" : "std"}`;
  const existingFlight = inFlightCitySync.get(syncKey);
  if (existingFlight) {
    return existingFlight;
  }
  const promise = extractAllForCity(uf, ufNome, cityItem.name, void 0, {
    forceFullAgentScan: deep
  }).finally(() => {
    inFlightCitySync.delete(syncKey);
  });
  inFlightCitySync.set(syncKey, promise);
  return promise;
}
async function getCityBoundaryGeoJson(rawUf, rawCity) {
  const { uf, ufNome } = validateUF(rawUf);
  const key = normalizeTextKey(rawCity);
  if (!key) {
    throw new Error("Nome da cidade n\xE3o informado.");
  }
  const allIbge = await getAllBrazilMunicipalities();
  const ufIbge = allIbge.filter((m) => m.uf === uf);
  let matchedIbge = ufIbge.find((m) => m.normalizedKey === key);
  if (!matchedIbge) {
    const prefix = ufIbge.filter((m) => m.normalizedKey.startsWith(key));
    if (prefix.length === 1) matchedIbge = prefix[0];
  }
  let cidadeNome = matchedIbge?.nome ?? rawCity.trim();
  let ibgeId = matchedIbge?.id;
  if (!ibgeId) {
    const { cities } = await listCitiesByUF(uf);
    const cityItem = resolveCityChoice(cities, rawCity);
    cidadeNome = cityItem.name;
    ibgeId = cityItem.ibgeId;
  }
  const geometry = await getCityPolygon(ibgeId);
  return {
    uf,
    ufNome,
    cidade: cidadeNome,
    ibgeId: ibgeId ?? null,
    geometry
  };
}
const COMPACT_CACHE_TTL_MS = 5 * 60 * 1e3;
let cachedSpacesCompact = null;
let cachedEventsCompact = null;
let cachedProjectsCompact = null;
let cachedOppsCompact = null;
async function getCachedCompactEntities() {
  const now = Date.now();
  const [spaces, agents, events, projects, opps] = await Promise.all([
    cachedSpacesCompact && now - cachedSpacesCompact.loadedAt <= COMPACT_CACHE_TTL_MS ? Promise.resolve(cachedSpacesCompact.records) : fetchAllCompactPages(
      "space",
      "id,name,En_Estado,En_Municipio,geoEstado,geoMunicipio,location,owner,parent",
      4
    ).then((records) => {
      cachedSpacesCompact = { loadedAt: Date.now(), records };
      return records;
    }),
    getGlobalAgentIndex(false),
    cachedEventsCompact && now - cachedEventsCompact.loadedAt <= COMPACT_CACHE_TTL_MS ? Promise.resolve(cachedEventsCompact.records) : fetchAllCompactPages(
      "event",
      "id,name,owner,project,occurrences.{spaceId,space.{id,location}}",
      4
    ).then((records) => {
      cachedEventsCompact = { loadedAt: Date.now(), records };
      return records;
    }),
    cachedProjectsCompact && now - cachedProjectsCompact.loadedAt <= COMPACT_CACHE_TTL_MS ? Promise.resolve(cachedProjectsCompact.records) : fetchAllCompactPages("project", "id,name,owner,parent", 4).then((records) => {
      cachedProjectsCompact = { loadedAt: Date.now(), records };
      return records;
    }),
    cachedOppsCompact && now - cachedOppsCompact.loadedAt <= COMPACT_CACHE_TTL_MS ? Promise.resolve(cachedOppsCompact.records) : fetchAllCompactPages(
      "opportunity",
      "id,name,owner,objectType,objectId,parent",
      4
    ).then((records) => {
      cachedOppsCompact = { loadedAt: Date.now(), records };
      return records;
    })
  ]);
  return { spaces, agents, events, projects, opps };
}
async function extractElementsInPolygon(polygonOrPolygons) {
  const rawPolygons = Array.isArray(polygonOrPolygons[0]) ? polygonOrPolygons : [polygonOrPolygons];
  const ringsWithBBox = [];
  for (const poly of rawPolygons) {
    if (!Array.isArray(poly)) continue;
    const validPolygon = poly.filter(
      (p) => p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Math.abs(Number(p.lat)) <= 90 && Math.abs(Number(p.lng)) <= 180
    );
    if (validPolygon.length < 3) continue;
    const ring = validPolygon.map((p) => [Number(p.lng), Number(p.lat)]);
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const [lng, lat] of ring) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
    ringsWithBBox.push({ ring, minLat, maxLat, minLng, maxLng });
  }
  if (ringsWithBBox.length === 0) {
    throw new Error("Pol\xEDgono inv\xE1lido: s\xE3o necess\xE1rios pelo menos 3 v\xE9rtices.");
  }
  const isInside = (lat, lng) => {
    for (const item of ringsWithBBox) {
      if (lat >= item.minLat && lat <= item.maxLat && lng >= item.minLng && lng <= item.maxLng && pointInRing([lng, lat], item.ring)) {
        return true;
      }
    }
    return false;
  };
  const { spaces, agents, events, projects, opps } = await getCachedCompactEntities();
  const spaceIds = /* @__PURE__ */ new Set();
  for (const s of spaces) {
    const c = parseRawLatLng(s.location);
    if (c && isInside(c.lat, c.lng)) {
      spaceIds.add(Number(s.id));
    }
  }
  const agentIds = /* @__PURE__ */ new Set();
  for (const a of agents) {
    const c = parseRawLatLng(a.location);
    if (c && isInside(c.lat, c.lng)) {
      agentIds.add(Number(a.id));
    }
  }
  const eventIds = /* @__PURE__ */ new Set();
  for (const ev of events) {
    const eid = Number(ev.id);
    const ownerId = extractOwnerId(ev);
    if (ownerId && agentIds.has(ownerId)) {
      eventIds.add(eid);
      continue;
    }
    if (Array.isArray(ev.occurrences)) {
      for (const occ of ev.occurrences) {
        const sid = Number(occ.spaceId ?? occ.space?.id);
        if (sid && spaceIds.has(sid)) {
          eventIds.add(eid);
          break;
        }
        const occCoords = occ.space ? parseRawLatLng(occ.space.location) : null;
        if (occCoords && isInside(occCoords.lat, occCoords.lng)) {
          eventIds.add(eid);
          break;
        }
      }
    }
  }
  const projectIds = /* @__PURE__ */ new Set();
  for (const pr of projects) {
    const ownerId = extractOwnerId(pr);
    if (ownerId && agentIds.has(ownerId)) {
      projectIds.add(Number(pr.id));
    }
  }
  const oppIds = /* @__PURE__ */ new Set();
  for (const op of opps) {
    const ownerId = extractOwnerId(op);
    if (ownerId && agentIds.has(ownerId)) {
      oppIds.add(Number(op.id));
      continue;
    }
    if (op.objectId && op.objectType) {
      const objId = Number(op.objectId);
      const t = op.objectType.toLowerCase();
      if (t.includes("agent") && agentIds.has(objId) || t.includes("space") && spaceIds.has(objId) || t.includes("event") && eventIds.has(objId) || t.includes("project") && projectIds.has(objId)) {
        oppIds.add(Number(op.id));
      }
    }
  }
  const [rawSpaces, rawAgents, rawEvents, rawProjects, rawOpps] = await Promise.all([
    fetchByIdChunks("space", SPACE_SELECT, Array.from(spaceIds)),
    fetchByIdChunks("agent", AGENT_SELECT, Array.from(agentIds)),
    fetchByIdChunks("event", EVENT_SELECT, Array.from(eventIds)),
    fetchByIdChunks("project", PROJECT_SELECT, Array.from(projectIds)),
    fetchByIdChunks("opportunity", OPPORTUNITY_SELECT, Array.from(oppIds))
  ]);
  const filterNormalizedInside = (records) => records.filter((rec) => {
    const lat = Number(rec.geolocalizacao.latitude);
    const lng = Number(rec.geolocalizacao.longitude);
    return rec.geolocalizacao.latitude !== null && rec.geolocalizacao.longitude !== null && Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0) && isInside(lat, lng);
  });
  const espacos = filterNormalizedInside(
    dedupeById(rawSpaces).map((r) => normalizeRecord("espacos", r))
  );
  const agentes = filterNormalizedInside(
    dedupeById(rawAgents).map((r) => normalizeRecord("agentes", r))
  );
  const eventos = filterNormalizedInside(
    dedupeById(rawEvents).map((r) => normalizeRecord("eventos", r))
  );
  const projetos = filterNormalizedInside(
    dedupeById(rawProjects).map((r) => normalizeRecord("projetos", r))
  );
  const oportunidades = filterNormalizedInside(
    dedupeById(rawOpps).map((r) => normalizeRecord("oportunidades", r))
  );
  const registrosPorCategoria = {
    eventos,
    espacos,
    agentes,
    projetos,
    oportunidades
  };
  const registros = [
    ...eventos,
    ...espacos,
    ...agentes,
    ...projetos,
    ...oportunidades
  ];
  return {
    total: registros.length,
    registrosPorCategoria,
    registros
  };
}
export {
  ALL_UFS,
  BASE_URL,
  CATEGORY_META,
  EXPORTS_DIR,
  UF_MAP,
  buildVideoItem,
  extractAllForCity,
  extractElementsInPolygon,
  getCityBoundaryGeoJson,
  listCitiesByUF,
  loadCachedOrExtractCity,
  normalizeTextKey,
  resolveCityChoice,
  slugify,
  validateUF
};
