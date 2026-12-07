import React, { useState } from 'react';
import { ENTITY_META, INITIAL_CONFIG, createEntity } from '../services/api';

export default function CreateEntityModal({ entityType = 'agent', isOpen, onClose, onCreated }) {
  const meta = ENTITY_META[entityType] || ENTITY_META.agent;
  const areas = INITIAL_CONFIG.taxonomies?.area?.terms || [];

  const [name, setName] = useState('');
  const [type, setType] = useState(meta.types[0]?.id || 1);
  const [area, setArea] = useState(areas[0] || 'Cultura Popular');
  const [shortDescription, setShortDescription] = useState('');
  const [endereco, setEndereco] = useState('');
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e, status = 1) => {
    if (e) e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const created = await createEntity(entityType, {
        name: name.trim(),
        type,
        area,
        shortDescription: shortDescription.trim(),
        endereco: endereco.trim(),
        tags,
        status,
      });
      setName('');
      setShortDescription('');
      setEndereco('');
      setTags('');
      if (onCreated) onCreated(created);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mc-modal-backdrop" role="dialog" aria-modal="true">
      <div className={`mc-modal mc-modal--${entityType}`}>
        <header className="mc-modal__header">
          <h2 className="mc-modal__title">Criar {meta.label}</h2>
          <button type="button" className="button button--sm" onClick={onClose}>
            ✕
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="mc-modal__body">
            <div className="search-filter__group">
              <label htmlFor="create-name">Nome / Título *</label>
              <input
                id="create-name"
                className="search-filter__input"
                type="text"
                required
                placeholder={`Digite o nome d${entityType === 'opportunity' ? 'a oportunidade' : 'o cadastro'}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="search-filter__group">
              <label htmlFor="create-type">Tipo *</label>
              <select
                id="create-type"
                className="search-filter__select"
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

            <div className="search-filter__group">
              <label htmlFor="create-area">Área de Atuação Principal</label>
              <select
                id="create-area"
                className="search-filter__select"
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

            <div className="search-filter__group">
              <label htmlFor="create-desc">Descrição Curta *</label>
              <textarea
                id="create-desc"
                className="search-filter__input"
                rows={3}
                required
                placeholder="Apresente um resumo das atividades ou objetivos (até 400 caracteres)"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
            </div>

            <div className="search-filter__group">
              <label htmlFor="create-endereco">Localidade / Endereço em Jijoca de Jericoacoara</label>
              <input
                id="create-endereco"
                className="search-filter__input"
                type="text"
                placeholder="Ex: Centro (Sede), Vila de Jericoacoara, Lagoa do Paraíso, Córrego do Urubu..."
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
              />
            </div>

            <div className="search-filter__group">
              <label htmlFor="create-tags">Tags (separadas por vírgula)</label>
              <input
                id="create-tags"
                className="search-filter__input"
                type="text"
                placeholder="Ex: CulturaViva, PontoDeCultura, Música"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>

          <footer className="mc-modal__footer">
            <button type="button" className="button" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving || !name.trim()}
              className="button button--primary-outline"
              onClick={() => handleSubmit(null, 0)}
            >
              Salvar Rascunho
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`button ${meta.colorClass}__background`}
            >
              {saving ? 'Salvando...' : `Criar e Publicar ${meta.label}`}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

