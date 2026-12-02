import { ArrowUpRight, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { mediaUrl } from '../lib/api.js';
import { formatDate, plainExcerpt, readTime } from '../utils/format.js';
import Avatar from './Avatar.jsx';
import { BookmarkButton, LikeButton } from './Engagement.jsx';

const postUrl = (blog) => `/blogs/${blog.slug || blog.id}`;

export function TagChip({ tag, active = false, onClick, label }) {
  const content = label || `#${String(tag).replace(/^#/, '')}`;
  if (onClick) {
    return (
      <button
        type="button"
        className={`tag-chip ${active ? 'is-active' : ''}`}
        onClick={() => onClick(tag)}
      >
        {content}
      </button>
    );
  }
  return <span className="tag-chip">{content}</span>;
}

export function BlogCard({ blog }) {
  const image = mediaUrl(blog.coverImage);

  return (
    <article className="post-card">
      <Link className="post-card__media" to={postUrl(blog)} tabIndex={-1}>
        {image ? (
          <img src={image} alt="" loading="lazy" />
        ) : (
          <span className="post-card__placeholder" aria-hidden="true">
            m.
          </span>
        )}
      </Link>

      <div className="post-card__body">
        <div className="post-card__tags">
          {blog.tags?.slice(0, 2).map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </div>

        <h3 className="post-card__title">
          <Link to={postUrl(blog)}>{blog.title}</Link>
        </h3>
        <p className="post-card__excerpt">
          {blog.excerpt || plainExcerpt(blog.content)}
        </p>

        <div className="post-card__meta">
          <Link className="author-line" to={`/users/${blog.author?.id}`}>
            <Avatar user={blog.author} size={28} />
            <span>{blog.author?.name || 'Unknown author'}</span>
          </Link>
          <span className="post-card__dot" aria-hidden="true">·</span>
          <time dateTime={blog.createdAt}>{formatDate(blog.createdAt)}</time>
        </div>

        <div className="post-card__footer">
          <span className="read-time">
            <Clock3 size={14} aria-hidden="true" />
            {readTime(blog.content)} min read
          </span>
          <div className="post-card__actions">
            <LikeButton
              blogId={blog.id}
              initialLiked={blog.isLiked}
              initialCount={blog.likeCount}
            />
            <BookmarkButton
              blogId={blog.id}
              initialBookmarked={blog.isBookmarked}
              compact
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export function FeaturedPost({ blog }) {
  if (!blog) return null;
  const image = mediaUrl(blog.coverImage);

  return (
    <article className="featured">
      <div className="featured__content">
        <p className="eyebrow">
          <span className="eyebrow__mark" aria-hidden="true" />
          Featured story
        </p>
        <h1 className="featured__title">
          <Link to={postUrl(blog)}>{blog.title}</Link>
        </h1>
        <p className="featured__excerpt">
          {blog.excerpt || plainExcerpt(blog.content, 190)}
        </p>

        <div className="featured__meta">
          <Link className="author-line" to={`/users/${blog.author?.id}`}>
            <Avatar user={blog.author} size={34} />
            <span>
              <strong>{blog.author?.name || 'Unknown author'}</strong>
              <small>
                {formatDate(blog.createdAt)} · {readTime(blog.content)} min read
              </small>
            </span>
          </Link>
        </div>

        <Link className="button button--primary" to={postUrl(blog)}>
          Read the story
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <Link className="featured__media" to={postUrl(blog)} tabIndex={-1}>
        {image ? (
          <img src={image} alt="" />
        ) : (
          <span className="featured__placeholder" aria-hidden="true">
            m.
          </span>
        )}
      </Link>
    </article>
  );
}
