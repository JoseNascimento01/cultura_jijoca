import React from 'react';
import { Link } from 'react-router-dom';
import McIcon from './McIcon';
import { SunMotif } from './DuneDecor';
import { ENTITY_META } from '../services/api';

export default function EntityCard({ entity, variant = 'default' }) {
  const entityType = entity['@entityType'] || entity.__objectType || 'agent';
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const singleUrl = `/${meta.singlePath}/${entity.id}`;
  const areas = entity.terms?.area || [];
  const isFeatured = variant === 'featured';
  const typeName = (entity.type?.name || meta.label).toLowerCase();
  const featuredIcon = typeName.includes('pr') && typeName.includes('mio') ? 'trophy' : 'document';

  return (
    <article className={`entity-card ${isFeatured ? `entity-card--featured entity-card--${typeName.includes('pr') && typeName.includes('mio') ? 'award' : 'call'}` : ''}`}>
      {isFeatured && <SunMotif className="entity-card__motif" />}
      <div className="entity-card__header">
        <div className={`entity-card__avatar ${meta.colorClass}__background`}>
          {isFeatured ? (
            <McIcon name={featuredIcon} size={30} />
          ) : entity.name ? (
            entity.name.charAt(0).toUpperCase()
          ) : (
            <McIcon name={entityType} />
          )}
        </div>

        <div className="entity-card__title-wrap">
          <span className={`entity-card__badge ${meta.colorClass}__background`}>
            {!isFeatured && <McIcon name={entityType} size={13} />}
            {entity.type?.name || meta.label}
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

        {entityType === 'opportunity' && (entity.registrationFrom || entity.registrationTo) && (
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--mc-opportunities-500)' }}>
            Inscrições: {entity.registrationFrom || 'Abertas'} até {entity.registrationTo || 'Contínuo'}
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
        <span style={{ fontSize: '0.78rem', fontWeight: 700 }} className={`${meta.colorClass}__color`}>
          {entity.seals?.[0]?.name ? `✔ ${entity.seals[0].name}` : meta.label}
        </span>

        <Link to={singleUrl} className={`button button--sm ${meta.colorClass}__background`}>
          Acessar
          <McIcon name="access" size={15} />
        </Link>
      </div>
    </article>
  );
}

