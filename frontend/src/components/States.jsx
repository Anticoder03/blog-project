import { ArrowRight, FileQuestion, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="spinner" role="status">
      <LoaderCircle size={22} aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="post-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-card" key={index}>
          <div className="skeleton skeleton--image" />
          <div className="skeleton skeleton--line skeleton--short" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--medium" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  description = 'When there is something to show, it will appear here.',
  actionLabel,
  actionTo,
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">
        <FileQuestion size={26} aria-hidden="true" />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {actionLabel && actionTo && (
        <Link className="button button--primary" to={actionTo}>
          {actionLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function ErrorState({ message, to = '/' }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">
        <FileQuestion size={26} aria-hidden="true" />
      </span>
      <h2>We couldn’t load this page</h2>
      <p>{message}</p>
      <Link className="button button--outline" to={to}>
        Back to the journal
      </Link>
    </div>
  );
}
