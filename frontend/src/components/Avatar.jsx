import { mediaUrl } from '../lib/api.js';
import { initials } from '../utils/format.js';

export default function Avatar({ user, size = 36, className = '' }) {
  const image = mediaUrl(user?.avatar);
  const name = user?.name || 'Anonymous';

  return (
    <span
      className={`avatar ${className}`}
      style={{ '--avatar-size': `${size}px` }}
      aria-label={name}
      title={name}
    >
      {image ? (
        <img src={image} alt="" loading="lazy" />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}
