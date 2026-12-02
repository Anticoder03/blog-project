import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock3, Pencil, Share2, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, errorMessage, mediaUrl } from '../lib/api.js';
import { formatDate, readTime } from '../utils/format.js';
import Avatar from '../components/Avatar.jsx';
import BlogContent from '../components/BlogContent.jsx';
import Comments from '../components/Comments.jsx';
import { BookmarkButton, LikeButton } from '../components/Engagement.jsx';
import { TagChip } from '../components/BlogCard.jsx';
import { ErrorState, Spinner } from '../components/States.jsx';

export default function BlogDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { success, error: notifyError } = useToast();
  const navigate = useNavigate();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/blogs/${id}`)
      .then((response) => {
        if (active) setBlog(response.data.blog);
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      success('Link copied to clipboard');
    } catch {
      notifyError('Could not copy the link');
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/blogs/${blog.id}`);
      success('Story deleted');
      navigate('/');
    } catch (requestError) {
      notifyError(errorMessage(requestError));
    }
  };

  if (loading) {
    return (
      <div className="shell page-pad">
        <Spinner label="Opening the story" />
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="shell page-pad">
        <ErrorState message={error || 'This story could not be found.'} />
      </div>
    );
  }

  const cover = mediaUrl(blog.coverImage);
  const isAuthor = user?.id === blog.author?.id;

  return (
    <article className="article-page shell">
      <Link className="back-link" to="/">
        <ArrowLeft size={16} aria-hidden="true" /> All stories
      </Link>

      <header className="article-head">
        <div className="article-head__tags">
          {blog.tags?.map((tag) => <TagChip key={tag} tag={tag} />)}
        </div>
        <h1>{blog.title}</h1>
        {blog.excerpt && <p className="article-head__dek">{blog.excerpt}</p>}

        <div className="article-head__meta">
          <Link className="author-line" to={`/users/${blog.author?.id}`}>
            <Avatar user={blog.author} size={42} />
            <span>
              <strong>{blog.author?.name || 'Unknown author'}</strong>
              <small>{formatDate(blog.createdAt)}</small>
            </span>
          </Link>
          <span className="article-head__read">
            <Clock3 size={15} aria-hidden="true" />
            {readTime(blog.content)} min read
          </span>
        </div>

        <div className="article-actions">
          <LikeButton
            blogId={blog.id}
            initialLiked={blog.isLiked}
            initialCount={blog.likeCount}
          />
          <BookmarkButton
            blogId={blog.id}
            initialBookmarked={blog.isBookmarked}
          />
          <button type="button" className="engagement" onClick={share}>
            <Share2 size={17} aria-hidden="true" />
            <span>Share</span>
          </button>
          {isAuthor && (
            <>
              <Link className="engagement" to={`/edit/${blog.id}`}>
                <Pencil size={16} aria-hidden="true" />
                <span>Edit</span>
              </Link>
              {confirmDelete ? (
                <>
                  <button type="button" className="engagement is-danger" onClick={remove}>
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    className="engagement"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="engagement"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {cover && (
        <figure className="article-cover">
          <img src={cover} alt="" />
          <figcaption>{blog.title}</figcaption>
        </figure>
      )}

      <BlogContent content={blog.content} />

      <div className="article-signoff">
        <span aria-hidden="true">◆</span>
        <p>Thanks for reading.</p>
      </div>

      <section className="author-card">
        <Link to={`/users/${blog.author?.id}`}>
          <Avatar user={blog.author} size={58} />
        </Link>
        <div>
          <p className="eyebrow">Written by</p>
          <h2>
            <Link to={`/users/${blog.author?.id}`}>
              {blog.author?.name || 'Unknown author'}
            </Link>
          </h2>
          <p>{blog.author?.bio || 'More stories from this writer.'}</p>
        </div>
      </section>

      <Comments blogId={blog.id} blogAuthorId={blog.author?.id} />
    </article>
  );
}
