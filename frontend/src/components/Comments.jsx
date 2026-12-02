import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, errorMessage } from '../lib/api.js';
import { formatDate } from '../utils/format.js';
import Avatar from './Avatar.jsx';

export default function Comments({ blogId, blogAuthorId }) {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/blogs/${blogId}/comments`, {
        params: { limit: 50 },
      });
      setComments(response.data.comments);
    } catch (requestError) {
      error(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [blogId, error]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const response = await api.post(`/blogs/${blogId}/comments`, {
        content: content.trim(),
      });
      setComments((current) => [...current, response.data.comment]);
      setContent('');
      success('Comment posted');
    } catch (requestError) {
      error(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const saveEdit = async (id) => {
    if (!editContent.trim()) return;
    try {
      const response = await api.patch(`/comments/${id}`, {
        content: editContent.trim(),
      });
      setComments((current) =>
        current.map((comment) =>
          comment.id === id ? response.data.comment : comment,
        ),
      );
      setEditingId(null);
      success('Comment updated');
    } catch (requestError) {
      error(errorMessage(requestError));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/comments/${id}`);
      setComments((current) => current.filter((comment) => comment.id !== id));
      setConfirmId(null);
      success('Comment deleted');
    } catch (requestError) {
      error(errorMessage(requestError));
    }
  };

  return (
    <section className="comments" aria-labelledby="comments-heading">
      <div className="section-heading">
        <h2 id="comments-heading">
          <MessageCircle size={20} aria-hidden="true" />
          Conversation
          <span className="count-pill">{comments.length}</span>
        </h2>
      </div>

      {user ? (
        <form className="comment-form" onSubmit={submit}>
          <Avatar user={user} size={38} />
          <div className="comment-form__body">
            <label className="sr-only" htmlFor="new-comment">
              Write a comment
            </label>
            <textarea
              id="new-comment"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Add to the conversation…"
              rows={3}
              maxLength={1000}
            />
            <div className="comment-form__actions">
              <span className="hint">Be kind. Be specific.</span>
              <button
                className="button button--primary button--small"
                type="submit"
                disabled={submitting || !content.trim()}
              >
                {submitting ? 'Posting…' : 'Post comment'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="comment-signin">
          Want to join the conversation?{' '}
          <Link to="/login">Log in to comment</Link>
        </div>
      )}

      {loading ? (
        <p className="muted">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="comments__empty">
          No comments yet. Be the first to share a thought.
        </p>
      ) : (
        <ul className="comment-list">
          {comments.map((comment) => (
            <li className="comment" key={comment.id}>
              <Avatar user={comment.author} size={38} />
              <div className="comment__body">
                <div className="comment__header">
                  <strong>{comment.author?.name || 'Reader'}</strong>
                  <time dateTime={comment.createdAt}>
                    {formatDate(comment.createdAt, { day: 'numeric', month: 'short' })}
                  </time>
                </div>

                {editingId === comment.id ? (
                  <div className="comment__edit">
                    <textarea
                      value={editContent}
                      onChange={(event) => setEditContent(event.target.value)}
                      rows={3}
                      maxLength={1000}
                      aria-label="Edit comment"
                    />
                    <div className="comment__edit-actions">
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        className="button button--primary button--small"
                        type="button"
                        onClick={() => saveEdit(comment.id)}
                        disabled={!editContent.trim()}
                      >
                        Save changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="comment__content">{comment.content}</p>
                )}

                {(comment.isOwner || user?.id === blogAuthorId) && (
                  <div className="comment__actions">
                    {comment.isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(comment.id);
                          setEditContent(comment.content);
                        }}
                      >
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </button>
                    )}
                    {confirmId === comment.id ? (
                      <>
                        <button type="button" onClick={() => remove(comment.id)}>
                          Yes, delete
                        </button>
                        <button type="button" onClick={() => setConfirmId(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirmId(comment.id)}>
                        <Trash2 size={14} aria-hidden="true" /> Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
