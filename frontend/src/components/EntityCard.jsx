import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import McIcon from './McIcon';
import { SunMotif } from './DuneDecor';
import { ENTITY_META } from '../services/api';

function formatShortBrDate(raw) {
  if (!raw) return '';
  const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return String(raw);
}

export default function EntityCard({ entity, variant = 'default' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const entityType = entity['@entityType'] || entity.__objectType || 'agent';
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const singleUrl = `/${meta.singlePath}/${entity.id}`;
  const areas =
    entity.terms?.area?.length > 0
      ? entity.terms.area
      : entity.terms?.linguagens || [];
  const isFeatured = variant === 'featured';
  const typeObjName =
    typeof entity.type === 'object' && entity.type
      ? entity.type.name
      : String(entity.type || meta.label);
  const typeName = typeObjName.toLowerCase();
  const featuredIcon =
    typeName.includes('pr') && typeName.includes('mio') ? 'trophy' : 'document';
  const thumbSrc = entity.thumbUrl || entity.files?.avatar?.url || null;

  return (
    <article
      className={`entity-card ${
        isFeatured
          ? `entity-card--featured entity-card--${
              typeName.includes('pr') && typeName.includes('mio') ? 'award' : 'call'
            }`
          : ''
      }`}
    >
      {isFeatured && <SunMotif className="entity-card__motif" />}
      <div className="entity-card__header">
        <div className={`entity-card__avatar ${meta.colorClass}__background`}>
          {isFeatured ? (
            <McIcon name={featuredIcon} size={30} />
          ) : thumbSrc && !imgFailed ? (
            <img
              src={thumbSrc}
              alt={entity.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                borderRadius: 'inherit',
              }}
            />
          ) : entity.name ? (
            entity.name.charAt(0).toUpperCase()
          ) : (
            <McIcon name={entityType} />
          )}
        </div>

        <div className="entity-card__title-wrap">
          <span className={`entity-card__badge ${meta.colorClass}__background`}>
            {!isFeatured && <McIcon name={entityType} size={13} />}
            {typeObjName}
          </span>
          <h3 className="entity-card__title">
            <Link to={singleUrl} style={{ color: 'inherit' }}>
              {entity.name}
            </Link>
          </h3>
          {!isFeatured && <span className="entity-card__id">ID: #{entity.id}</span>}
        </div>
      </div>

      <div className="entity-card__body">
        {entity.shortDescription && (
          <p className="entity-card__description">{entity.shortDescription}</p>
        )}

        {entityType === 'opportunity' &&
          (entity.registrationFrom || entity.registrationTo) && (
            <div
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--mc-opportunities-500)',
              }}
            >
              Inscrições: {formatShortBrDate(entity.registrationFrom) || 'Abertas'} até{' '}
              {formatShortBrDate(entity.registrationTo) || 'Contínuo'}
            </div>
          )}

        {entity.endereco && (
          <div style={{ fontSize: '0.8rem', color: 'var(--mc-gray-700)' }}>
            📍 {entity.endereco}
          </div>
        )}

        {areas.length > 0 && (
          <div className="entity-card__terms">
            {areas.slice(0, 4).map((term) => (
              <span key={term} className="mc-tag">
                {term}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="entity-card__footer">
        <span
          style={{ fontSize: '0.78rem', fontWeight: 700 }}
          className={`${meta.colorClass}__color`}
        >
          {entity.seals?.[0]?.name ? `✔ ${entity.seals[0].name}` : meta.label}
        </span>

        <Link
          to={singleUrl}
          className={`button button--sm ${meta.colorClass}__background`}
        >
          Acessar
          <McIcon name="access" size={15} />
        </Link>
      </div>
    </article>
  );
}
