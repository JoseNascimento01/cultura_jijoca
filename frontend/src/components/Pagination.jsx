import React from 'react';

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];

  if (currentPage <= 3) {
    pages.push(2, 3, 4, 'ellipsis-end', totalPages);
  } else if (currentPage >= totalPages - 2) {
    pages.push('ellipsis-start', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
  } else {
    pages.push(
      'ellipsis-start',
      currentPage - 1,
      currentPage,
      currentPage + 1,
      'ellipsis-end',
      totalPages
    );
  }

  return pages;
}

export default function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  disabled = false,
}) {
  if (totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);
  const pages = buildPageNumbers(safePage, totalPages);

  const handleSelect = (page) => {
    if (disabled || page < 1 || page > totalPages || page === safePage) return;
    onPageChange?.(page);
  };

  return (
    <nav className="opp-pagination" aria-label="Paginação da listagem">
      <div className="opp-pagination__summary">
        Mostrando <strong>{startItem}–{endItem}</strong> de{' '}
        <strong>{totalItems}</strong>{' '}
        {totalItems === 1 ? 'resultado' : 'resultados'}
      </div>

      {totalPages > 1 && (
        <div className="opp-pagination__controls">
          <button
            type="button"
            className="opp-pagination__btn opp-pagination__btn--nav"
            onClick={() => handleSelect(safePage - 1)}
            disabled={disabled || safePage <= 1}
            aria-label="Página anterior"
          >
            <span aria-hidden="true">‹</span>
            <span>Anterior</span>
          </button>

          <div className="opp-pagination__pages" role="list">
            {pages.map((item) =>
              typeof item === 'string' ? (
                <span
                  key={item}
                  className="opp-pagination__ellipsis"
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`opp-pagination__btn opp-pagination__btn--page ${
                    item === safePage ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelect(item)}
                  disabled={disabled}
                  aria-current={item === safePage ? 'page' : undefined}
                  aria-label={`Ir para página ${item}`}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <span className="opp-pagination__mobile-status" aria-live="polite">
            Página {safePage} de {totalPages}
          </span>

          <button
            type="button"
            className="opp-pagination__btn opp-pagination__btn--nav"
            onClick={() => handleSelect(safePage + 1)}
            disabled={disabled || safePage >= totalPages}
            aria-label="Próxima página"
          >
            <span>Próximo</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}
    </nav>
  );
}
