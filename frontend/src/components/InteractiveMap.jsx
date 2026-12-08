import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ENTITY_META,
  INITIAL_CONFIG,
  JIJOCA_TERRITORY,
  isInsideJijocaTerritory,
} from '../services/api';

const ENTITY_WHITE_ICON = {
  agent: `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="#ffffff">
      <circle cx="12" cy="8" r="4.2"/>
      <path d="M12 14c-4.4 0-7.5 2.4-7.5 5.2V20h15v-.8c0-2.8-3.1-5.2-7.5-5.2z"/>
    </svg>
  `,
  space: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff">
      <path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10z"/>
    </svg>
  `,
  event: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff">
      <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/>
    </svg>
  `,
  project: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff">
      <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
    </svg>
  `,
  opportunity: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff">
      <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
    </svg>
  `,
};

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildSecultPinHtml({
  isCluster,
  count,
  pinColor = '#09b4d0',
  entityType = 'agent',
  avatarUrl = null,
  entityName = '',
}) {
  const showAgentPhoto = !isCluster && entityType === 'agent' && Boolean(avatarUrl);
  const fallbackIcon = ENTITY_WHITE_ICON[entityType] || ENTITY_WHITE_ICON.agent;

  return `
    <div class="secult-pin-wrapper">
      <div class="secult-pin-shadow"></div>
      <div class="secult-pin-body">
        <div class="secult-pin-ring${showAgentPhoto ? ' secult-pin-ring--photo' : ''}" style="border-color: ${pinColor}; background-color: ${
    isCluster ? '#ffffff' : pinColor
  };">
          ${
            isCluster
              ? `<span class="secult-pin-count">${count}</span>`
              : showAgentPhoto
                ? `<img class="secult-pin-avatar" src="${escapeAttr(avatarUrl)}" alt="${escapeAttr(
                    entityName
                  )}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}" /><span class="secult-pin-icon" style="display:none;">${fallbackIcon}</span>`
                : `<span class="secult-pin-icon">${fallbackIcon}</span>`
          }
        </div>
      </div>
    </div>
  `;
}

function ensureLeafletAndClusterLoaded() {
  return new Promise((resolve) => {
    const checkReady = () => {
      if (typeof window !== 'undefined' && window.L && window.L.markerClusterGroup) {
        resolve(window.L);
        return true;
      }
      return false;
    };

    if (checkReady()) return;

    const loadClusterScript = () => {
      if (window.L && window.L.markerClusterGroup) {
        resolve(window.L);
        return;
      }
      const clusterScript = document.createElement('script');
      clusterScript.src =
        'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js';
      clusterScript.onload = () => resolve(window.L);
      document.body.appendChild(clusterScript);
    };

    if (typeof window !== 'undefined' && window.L) {
      loadClusterScript();
    } else {
      const leafletScript = document.createElement('script');
      leafletScript.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      leafletScript.onload = loadClusterScript;
      document.body.appendChild(leafletScript);
    }
  });
}

export default function InteractiveMap({ entities = [], height = 800 }) {
  const navigate = useNavigate();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const clusterGroupRef = useRef(null);

  const [openEntity, setOpenEntity] = useState(null);
  const [drawerImgFailed, setDrawerImgFailed] = useState(false);
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const [activeRegionId, setActiveRegionId] = useState('all');
  const regionDropdownRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (regionDropdownRef.current && !regionDropdownRef.current.contains(e.target)) {
        setRegionMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setRegionMenuOpen(false);
        setOpenEntity(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const validEntities = useMemo(() => {
    return entities.filter((item) => {
      const lat = Number(item.location?.lat ?? item.location?.latitude);
      const lng = Number(item.location?.lng ?? item.location?.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
    });
  }, [entities]);

  const localityCounts = useMemo(() => {
    let vila = 0;
    let sede = 0;
    let lagoaComunidades = 0;
    let entorno = 0;
    for (const item of validEntities) {
      const lat = Number(item.location?.lat ?? item.location?.latitude);
      const loc = `${item.locality || ''} ${item.endereco || ''} ${item.En_Municipio || ''}`.toLowerCase();
      if (!isInsideJijocaTerritory(item) || loc.includes('cruz')) {
        entorno += 1;
      } else if (loc.includes('vila') || lat > -2.825) {
        vila += 1;
      } else if (loc.includes('lagoa') || loc.includes('comunidade')) {
        lagoaComunidades += 1;
      } else {
        sede += 1;
      }
    }
    return { vila, sede, lagoaComunidades, entorno };
  }, [validEntities]);

  const regionOptions = useMemo(
    () => [
      {
        id: 'all',
        label: 'Visão Geral (Jijoca + Entorno)',
        shortLabel: 'Visão Geral',
        count: validEntities.length,
        lat: JIJOCA_TERRITORY.center.lat,
        lng: JIJOCA_TERRITORY.center.lng,
        zoom: 11,
      },
      {
        id: 'vila',
        label: 'Vila de Jericoacoara',
        shortLabel: 'Vila de Jericoacoara',
        count: localityCounts.vila,
        lat: -2.7955,
        lng: -40.5145,
        zoom: 15,
      },
      {
        id: 'sede',
        label: 'Sede Jijoca',
        shortLabel: 'Sede Jijoca',
        count: localityCounts.sede,
        lat: -2.895,
        lng: -40.456,
        zoom: 14,
      },
      {
        id: 'lagoa',
        label: 'Lagoa / Comunidades',
        shortLabel: 'Lagoa / Comunidades',
        count: localityCounts.lagoaComunidades,
        lat: -2.8515,
        lng: -40.4495,
        zoom: 13,
      },
      {
        id: 'entorno',
        label: 'Comunidades Próximas / Cruz',
        shortLabel: 'Cruz e Entorno',
        count: localityCounts.entorno,
        lat: -2.9219,
        lng: -40.1722,
        zoom: 12,
      },
    ],
    [validEntities.length, localityCounts]
  );

  const activeRegion =
    regionOptions.find((r) => r.id === activeRegionId) || regionOptions[0];

  useEffect(() => {
    let isMounted = true;

    ensureLeafletAndClusterLoaded().then((L) => {
      if (!isMounted || !mapContainerRef.current || mapInstanceRef.current) return;

      const mapCfg = INITIAL_CONFIG.map;
      const { swLat, swLng, neLat, neLng } = JIJOCA_TERRITORY.bounds;
      const jijocaBounds = L.latLngBounds([swLat, swLng], [neLat, neLng]);

      // Suporte a foco direto por URL (?lat=...&lng=...&zoom=16#home-map)
      const params = new URLSearchParams(window.location.search);
      const urlLat = Number(params.get('lat'));
      const urlLng = Number(params.get('lng'));
      const urlZoom = Number(params.get('zoom')) || 16;
      const hasUrlFocus =
        params.has('lat') &&
        params.has('lng') &&
        Number.isFinite(urlLat) &&
        Number.isFinite(urlLng);

      const map = L.map(mapContainerRef.current, {
        center: hasUrlFocus ? [urlLat, urlLng] : [mapCfg.center.lat, mapCfg.center.lng],
        zoom: hasUrlFocus ? urlZoom : mapCfg.defaultZoom,
        minZoom: 9,
        maxZoom: 18,
        maxBounds: jijocaBounds.pad(2.5),
        maxBoundsViscosity: 0.4,
        zoomControl: false,
      });

      L.control.zoom({ position: 'topright' }).addTo(map);
      map.on('click', () => setOpenEntity(null));

      L.tileLayer(mapCfg.tileServer, {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> • Jijoca de Jericoacoara e Entorno - CE',
      }).addTo(map);

      L.polygon(JIJOCA_TERRITORY.polygon, {
        color: '#09b4d0',
        weight: 2,
        dashArray: '6, 6',
        fillColor: '#09b4d0',
        fillOpacity: 0.04,
        interactive: false,
      }).addTo(map);

      const clusterGroup = L.markerClusterGroup({
        maxClusterRadius: 36,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        iconCreateFunction(cluster) {
          const childMarkers = cluster.getAllChildMarkers();
          const firstEntity = childMarkers[0]?.entity;
          const eType = firstEntity?.['@entityType'] || 'agent';
          const pinColor = (ENTITY_META[eType] || ENTITY_META.agent).pinColor;
          const count = cluster.getChildCount();

          return L.divIcon({
            className: 'secult-leaflet-icon',
            html: buildSecultPinHtml({
              isCluster: true,
              count,
              pinColor,
              entityType: eType,
            }),
            iconSize: [44, 52],
            iconAnchor: [22, 48],
          });
        },
      });

      map.addLayer(clusterGroup);
      mapInstanceRef.current = map;
      clusterGroupRef.current = clusterGroup;
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [navigate]);

  useEffect(() => {
    ensureLeafletAndClusterLoaded().then((L) => {
      const map = mapInstanceRef.current;
      const clusterGroup = clusterGroupRef.current;
      if (!map || !clusterGroup) return;

      clusterGroup.clearLayers();

      const markers = validEntities.map((entity) => {
        const type = entity['@entityType'] || entity.__objectType || 'agent';
        const meta = ENTITY_META[type] || ENTITY_META.agent;
        const lat = Number(entity.location.lat ?? entity.location.latitude);
        const lng = Number(entity.location.lng ?? entity.location.longitude);

        const avatarUrl =
          entity.thumbUrl ||
          entity.avatarUrl ||
          entity.files?.avatar?.url ||
          entity.files?.['avatar.avatarMedium']?.url ||
          entity.files?.['avatar.avatarSmall']?.url ||
          entity.files?.header?.url ||
          null;

        const divIcon = L.divIcon({
          className: 'secult-leaflet-icon',
          html: buildSecultPinHtml({
            isCluster: false,
            count: 1,
            pinColor: meta.pinColor,
            entityType: type,
            avatarUrl,
            entityName: entity.name || '',
          }),
          iconSize: [44, 52],
          iconAnchor: [22, 48],
        });

        const marker = L.marker([lat, lng], {
          icon: divIcon,
          title: entity.name,
        });

        marker.entity = entity;

        marker.on('click', () => {
          setDrawerImgFailed(false);
          setOpenEntity(entity);
        });

        return marker;
      });

      clusterGroup.addLayers(markers);
    });
  }, [validEntities]);

  const handleFocusLocation = (lat, lng, zoom = 12) => {
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([lat, lng], zoom, { duration: 0.7 });
    }
  };

  const openEntityMeta = openEntity
    ? ENTITY_META[openEntity['@entityType']] || ENTITY_META.agent
    : null;
  const openThumb =
    openEntity?.thumbUrl || openEntity?.files?.avatar?.url || null;

  return (
    <div className="mc-map-shell">
      <div className="mc-map-topbar">
        <div className="mc-map-region-filter" ref={regionDropdownRef}>
          <button
            type="button"
            className={`mc-map-region-btn ${regionMenuOpen ? 'is-open' : ''}`}
            aria-expanded={regionMenuOpen}
            aria-haspopup="listbox"
            onClick={() => setRegionMenuOpen((v) => !v)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Região: {activeRegion.shortLabel}</span>
            <svg
              className="mc-map-region-btn__chevron"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {regionMenuOpen && (
            <ul className="mc-map-region-menu" role="listbox" aria-label="Filtrar região no mapa">
              {regionOptions.map((opt) => (
                <li key={opt.id} role="option" aria-selected={opt.id === activeRegionId}>
                  <button
                    type="button"
                    className={`mc-map-region-menu__item ${
                      opt.id === activeRegionId ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      setActiveRegionId(opt.id);
                      setRegionMenuOpen(false);
                      handleFocusLocation(opt.lat, opt.lng, opt.zoom);
                    }}
                  >
                    <span className="mc-map-region-menu__label">{opt.label}</span>
                    <span className="mc-map-region-menu__count">{opt.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mc-map" style={{ height: `${height}px`, position: 'relative' }}>

      {openEntity && openEntityMeta && (
        <aside className="secult-open-entity-drawer" aria-label="Detalhes do registro selecionado">
          <div className="secult-open-entity-drawer__header">
            <div
              className="secult-open-entity-drawer__avatar"
              style={{
                backgroundColor: openEntityMeta.pinColor,
                overflow: 'hidden',
              }}
            >
              {openThumb && !drawerImgFailed ? (
                <img
                  src={openThumb}
                  alt={openEntity.name}
                  referrerPolicy="no-referrer"
                  onError={() => setDrawerImgFailed(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                openEntity.name.charAt(0).toUpperCase()
              )}
            </div>
            <div style={{ flex: 1 }}>
              <span
                className="entity-card__badge"
                style={{ backgroundColor: openEntityMeta.pinColor, color: '#fff' }}
              >
                {openEntityMeta.label} • #{openEntity.id}
              </span>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.25 }}>
                {openEntity.name}
              </h4>
            </div>
            <button
              type="button"
              className="button button--sm secult-open-entity-drawer__close"
              onClick={() => setOpenEntity(null)}
              aria-label="Fechar detalhes"
            >
              ✕
            </button>
          </div>

          <div className="secult-open-entity-drawer__body">
            <p style={{ fontSize: '0.82rem', marginBottom: '0.4rem' }}>
              <strong>TIPO:</strong> {openEntity.type?.name || openEntityMeta.label}
            </p>
            <p style={{ fontSize: '0.82rem', marginBottom: '0.4rem' }}>
              <strong>ONDE:</strong> {openEntity.endereco || 'Jijoca de Jericoacoara - CE'}
            </p>
            {(openEntity.terms?.area || []).length > 0 && (
              <p style={{ fontSize: '0.82rem', marginBottom: '0.6rem' }}>
                <strong>ÁREAS DE ATUAÇÃO ({openEntity.terms.area.length}):</strong>{' '}
                {openEntity.terms.area.join(', ')}
              </p>
            )}
            <p style={{ fontSize: '0.86rem', color: 'var(--mc-gray-700)', marginBottom: '1rem' }}>
              {openEntity.shortDescription}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Link
                to={`/${openEntityMeta.singlePath}/${openEntity.id}`}
                className="button button--sm"
                style={{ backgroundColor: openEntityMeta.pinColor, color: '#fff' }}
              >
                Mais detalhes ➔
              </Link>
            </div>
          </div>
        </aside>
      )}

      <div
        ref={mapContainerRef}
        style={{ width: '100%', height: '100%' }}
        aria-label="Mapa Cultural de Jijoca de Jericoacoara e Entorno - CE"
      />
      </div>
    </div>
  );
}
