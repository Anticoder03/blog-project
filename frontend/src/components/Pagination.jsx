import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;

  const { page, totalPages, hasPreviousPage, hasNextPage } = meta;
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) =>
      number === 1 ||
      number === totalPages ||
      Math.abs(number - page) <= 1,
  );

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="pagination__arrow"
        disabled={!hasPreviousPage}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft size={17} />
      </button>

      {pages.map((number, index) => (
        <span key={number} className="pagination__item">
          {index > 0 && number - pages[index - 1] > 1 && (
            <span className="pagination__ellipsis">…</span>
          )}
          <button
            type="button"
            className={`pagination__page ${number === page ? 'is-active' : ''}`}
            onClick={() => onPageChange(number)}
            aria-current={number === page ? 'page' : undefined}
          >
            {number}
          </button>
        </span>
      ))}

      <button
        type="button"
        className="pagination__arrow"
        disabled={!hasNextPage}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight size={17} />
      </button>
    </nav>
  );
}
