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

function buildSecultPinHtml({ isCluster, count, pinColor = '#09b4d0', entityType = 'agent' }) {
  return `
    <div class="secult-pin-wrapper">
      <div class="secult-pin-shadow"></div>
      <div class="secult-pin-body">
        <div class="secult-pin-ring" style="border-color: ${pinColor}; background-color: ${
    isCluster ? '#ffffff' : pinColor
  };">
          ${
            isCluster
              ? `<span class="secult-pin-count">${count}</span>`
              : `<span class="secult-pin-icon">${
                  ENTITY_WHITE_ICON[entityType] || ENTITY_WHITE_ICON.agent
                }</span>`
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

  const validEntities = useMemo(() => {
    return entities
      .filter(isInsideJijocaTerritory)
      .filter((item) => {
        const lat = Number(item.location?.lat ?? item.location?.latitude);
        const lng = Number(item.location?.lng ?? item.location?.longitude);
        return !Number.isNaN(lat) && !Number.isNaN(lng) && (lat !== 0 || lng !== 0);
      });
  }, [entities]);

  const localityCounts = useMemo(() => {
    let vila = 0;
    let sede = 0;
    let lagoaComunidades = 0;
    for (const item of validEntities) {
      const lat = Number(item.location?.lat ?? item.location?.latitude);
      const loc = (item.locality || '').toLowerCase();
      if (loc.includes('vila') || lat > -2.825) {
        vila += 1;
      } else if (loc.includes('lagoa') || loc.includes('comunidade')) {
        lagoaComunidades += 1;
      } else {
        sede += 1;
      }
    }
    return { vila, sede, lagoaComunidades };
  }, [validEntities]);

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
        minZoom: 11,
        maxZoom: 18,
        maxBounds: jijocaBounds.pad(0.32),
        maxBoundsViscosity: 0.9,
        zoomControl: true,
      });

      L.tileLayer(mapCfg.tileServer, {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> • Recorte Municipal: Jijoca de Jericoacoara - CE',
      }).addTo(map);

      const worldOuter = [
        [-90, -180],
        [-90, 180],
        [90, 180],
        [90, -180],
      ];
      L.polygon([worldOuter, JIJOCA_TERRITORY.polygon], {
        color: '#09b4d0',
        weight: 2,
        dashArray: '5, 5',
        fillColor: '#000000',
        fillOpacity: 0.08,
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

        const divIcon = L.divIcon({
          className: 'secult-leaflet-icon',
          html: buildSecultPinHtml({
            isCluster: false,
            count: 1,
            pinColor: meta.pinColor,
            entityType: type,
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
    <div className="mc-map" style={{ height: `${height}px`, position: 'relative' }}>
      <div className="mc-map__crop-toolbar">
        <span className="mc-map__crop-toggle">
          📍 Recorte Municipal: <strong>Jijoca de Jericoacoara - CE</strong> (
          {validEntities.length} geolocalizados)
        </span>
        <button
          type="button"
          className="button button--sm button--bg"
          onClick={() =>
            handleFocusLocation(
              JIJOCA_TERRITORY.center.lat,
              JIJOCA_TERRITORY.center.lng,
              12
            )
          }
        >
          Visão Geral Jijoca
        </button>
        <button
          type="button"
          className="button button--sm button--bg"
          onClick={() => handleFocusLocation(-2.7955, -40.5145, 15)}
        >
          Vila de Jericoacoara ({localityCounts.vila})
        </button>
        <button
          type="button"
          className="button button--sm button--bg"
          onClick={() => handleFocusLocation(-2.895, -40.456, 14)}
        >
          Sede Jijoca ({localityCounts.sede})
        </button>
        <button
          type="button"
          className="button button--sm button--bg"
          onClick={() => handleFocusLocation(-2.8515, -40.4495, 13)}
        >
          Lagoa / Comunidades ({localityCounts.lagoaComunidades})
        </button>
      </div>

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
              className="button button--sm"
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
        aria-label="Mapa Cultural de Jijoca de Jericoacoara - CE"
      />
    </div>
  );
}
