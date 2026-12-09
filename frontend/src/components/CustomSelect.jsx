import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export default function CustomSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Selecione...',
  searchPlaceholder = 'Buscar opção...',
  searchable,
  ariaLabel,
  className = '',
}) {
  const autoId = useId();
  const listboxId = `${id || autoId}-listbox`;
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'object' && opt !== null
          ? { value: opt.value, label: String(opt.label ?? opt.value ?? '') }
          : { value: opt, label: String(opt ?? '') }
      ),
    [options]
  );

  const shouldSearch = searchable ?? normalizedOptions.length > 6;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [normalizedOptions, query]);

  const selectedOption = normalizedOptions.find((opt) => String(opt.value) === String(value));

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }

    const triggerEl = triggerRef.current;
    if (triggerEl) {
      const rect = triggerEl.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < 270 && spaceAbove > spaceBelow);
    }

    const idx = filteredOptions.findIndex((opt) => String(opt.value) === String(value));
    setHighlightedIndex(idx >= 0 ? idx : 0);

    if (shouldSearch) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }

    const onOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const handleSelect = (opt) => {
    onChange?.(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length
      );
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? -1
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
        handleSelect(filteredOptions[highlightedIndex]);
      }
    }
  };

  return (
    <div
      ref={rootRef}
      className={`mc-cselect ${open ? 'is-open' : ''} ${className}`.trim()}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel}
        className="mc-cselect__trigger"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="mc-cselect__value">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className="mc-cselect__chevron"
          width="18"
          height="18"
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

      {open && (
        <div
          className={`mc-cselect__menu ${openUpward ? 'mc-cselect__menu--up' : ''}`}
          role="presentation"
        >
          {shouldSearch && (
            <div className="mc-cselect__search-wrap">
              <input
                ref={searchInputRef}
                type="search"
                className="mc-cselect__search"
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
              />
            </div>
          )}

          <ul id={listboxId} className="mc-cselect__list" role="listbox">
            {filteredOptions.length === 0 ? (
              <li className="mc-cselect__empty">Nenhuma opção encontrada</li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li
                    key={`${opt.value}-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    className={`mc-cselect__option ${isSelected ? 'is-selected' : ''} ${
                      isHighlighted ? 'is-highlighted' : ''
                    }`}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(opt)}
                  >
                    <span className="mc-cselect__option-label">{opt.label}</span>
                    {isSelected && (
                      <svg
                        className="mc-cselect__check"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
