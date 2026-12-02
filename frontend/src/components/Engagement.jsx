import { useEffect, useState } from 'react';
import { Bookmark, Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errorMessage, api } from '../lib/api.js';

function useGate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (action) => {
    if (user) return action();
    navigate('/login', {
      state: { from: `${location.pathname}${location.search}` },
    });
    return undefined;
  };
}

export function LikeButton({ blogId, initialLiked = false, initialCount = 0 }) {
  const gate = useGate();
  const { error } = useToast();
  const [liked, setLiked] = useState(Boolean(initialLiked));
  const [count, setCount] = useState(initialCount || 0);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setLiked(Boolean(initialLiked));
    setCount(initialCount || 0);
  }, [initialLiked, initialCount]);

  const toggle = () =>
    gate(async () => {
      if (pending) return;
      const previous = { liked, count };
      setLiked(!liked);
      setCount(count + (liked ? -1 : 1));
      setPending(true);
      try {
        const response = await api.post(`/blogs/${blogId}/like`);
        setLiked(response.data.liked);
        setCount(response.data.likeCount);
      } catch (requestError) {
        setLiked(previous.liked);
        setCount(previous.count);
        error(errorMessage(requestError));
      } finally {
        setPending(false);
      }
    });

  return (
    <button
      type="button"
      className={`engagement ${liked ? 'is-active' : ''}`}
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? 'Unlike this blog' : 'Like this blog'}
      disabled={pending}
    >
      <Heart size={17} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
      <span>{count}</span>
    </button>
  );
}

export function BookmarkButton({ blogId, initialBookmarked = false, compact = false }) {
  const gate = useGate();
  const { success, error } = useToast();
  const [bookmarked, setBookmarked] = useState(Boolean(initialBookmarked));
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setBookmarked(Boolean(initialBookmarked));
  }, [initialBookmarked]);

  const toggle = () =>
    gate(async () => {
      if (pending) return;
      const previous = bookmarked;
      setBookmarked(!bookmarked);
      setPending(true);
      try {
        const response = await api.post(`/blogs/${blogId}/bookmark`);
        setBookmarked(response.data.bookmarked);
        success(response.data.bookmarked ? 'Saved to your bookmarks' : 'Removed from bookmarks');
      } catch (requestError) {
        setBookmarked(previous);
        error(errorMessage(requestError));
      } finally {
        setPending(false);
      }
    });

  return (
    <button
      type="button"
      className={`engagement ${bookmarked ? 'is-active' : ''} ${compact ? 'engagement--compact' : ''}`}
      onClick={toggle}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this blog'}
      disabled={pending}
    >
      <Bookmark
        size={17}
        fill={bookmarked ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      {!compact && <span>{bookmarked ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
