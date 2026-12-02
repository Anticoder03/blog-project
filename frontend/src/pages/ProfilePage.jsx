import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Bookmark, Camera, NotebookPen, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, errorMessage } from '../lib/api.js';
import { formatDate } from '../utils/format.js';
import Avatar from '../components/Avatar.jsx';
import { BlogCard } from '../components/BlogCard.jsx';
import { EmptyState, ErrorState, SkeletonGrid } from '../components/States.jsx';

export default function ProfilePage() {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const { success, error: notifyError } = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'saved' && !id ? 'saved' : 'posts';

  const [profile, setProfile] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const isOwn = !id || id === user?.id;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const profileRequest = id
      ? api.get(`/users/${id}`)
      : api.get('/users/me');

    profileRequest
      .then((response) => {
        if (!active) return null;
        const loaded = response.data.user;
        setProfile(loaded);
        setForm({ name: loaded.name || '', bio: loaded.bio || '' });
        return loaded;
      })
      .then(() => {
        if (!active) return null;
        if (tab === 'saved') return api.get('/users/me/bookmarks');
        if (isOwn) return api.get('/users/me/blogs');
        return api.get('/blogs', { params: { author: id, limit: 50 } });
      })
      .then((response) => {
        if (active && response) setBlogs(response.data.blogs);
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
  }, [id, tab, isOwn]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      let updated = null;
      if (avatarFile) {
        const payload = new FormData();
        payload.append('avatar', avatarFile);
        updated = (await api.post('/users/me/avatar', payload)).data.user;
      }
      const response = await api.patch('/users/me', {
        name: form.name,
        bio: form.bio,
      });
      const finalUser = response.data.user || updated;
      setProfile(finalUser);
      setUser(finalUser);
      setAvatarFile(null);
      setEditing(false);
      success('Profile updated');
    } catch (requestError) {
      notifyError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const changeTab = useCallback(
    (next) => {
      const updated = new URLSearchParams(params);
      if (next === 'posts') updated.delete('tab');
      else updated.set('tab', next);
      setParams(updated);
    },
    [params, setParams],
  );

  if (loading) {
    return (
      <div className="shell page-pad">
        <SkeletonGrid count={3} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="shell page-pad">
        <ErrorState message={error || 'This writer could not be found.'} />
      </div>
    );
  }

  return (
    <section className="profile-page shell">
      <header className="profile-header">
        <Avatar user={profile} size={96} />
        <div className="profile-header__info">
          <p className="eyebrow">{isOwn ? 'Your library' : 'Writer'}</p>
          <h1>{profile.name}</h1>
          <p className="profile-header__bio">
            {profile.bio || 'No bio yet — a story is probably coming.'}
          </p>
          <p className="profile-header__joined">
            Joined {formatDate(profile.joinedAt, { month: 'long', year: 'numeric' })}
            <span aria-hidden="true">·</span>
            {blogs.length} {tab === 'saved' ? 'saved' : 'published'} stories
          </p>
        </div>
        {isOwn && (
          <div className="profile-header__actions">
            {!editing && (
              <button
                className="button button--outline button--small"
                type="button"
                onClick={() => setEditing(true)}
              >
                Edit profile
              </button>
            )}
            <Link className="button button--primary button--small" to="/write">
              <NotebookPen size={15} aria-hidden="true" />
              Write a story
            </Link>
          </div>
        )}
      </header>

      {isOwn && editing && (
        <form className="profile-editor" onSubmit={saveProfile}>
          <div className="profile-editor__avatar">
            <Avatar
              user={{ ...profile, avatar: avatarPreview || profile.avatar }}
              size={64}
            />
            <label className="button button--outline button--small">
              <Camera size={15} aria-hidden="true" />
              Change photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => setAvatarFile(event.target.files?.[0] || null)}
              />
            </label>
          </div>
          <div className="profile-editor__fields">
            <div className="field">
              <label htmlFor="profile-name">Name</label>
              <input
                id="profile-name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>
            <div className="field">
              <label htmlFor="profile-bio">Bio</label>
              <textarea
                id="profile-bio"
                rows={3}
                value={form.bio}
                maxLength={300}
                onChange={(event) =>
                  setForm((current) => ({ ...current, bio: event.target.value }))
                }
              />
            </div>
            <div className="profile-editor__actions">
              <button
                className="button button--ghost button--small"
                type="button"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button className="button button--primary button--small" disabled={busy}>
                <Save size={15} aria-hidden="true" />
                {busy ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </div>
        </form>
      )}

      {isOwn && (
        <div className="profile-tabs" role="tablist" aria-label="Library sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'posts'}
            className={tab === 'posts' ? 'is-active' : ''}
            onClick={() => changeTab('posts')}
          >
            <NotebookPen size={16} aria-hidden="true" />
            My stories
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'saved'}
            className={tab === 'saved' ? 'is-active' : ''}
            onClick={() => changeTab('saved')}
          >
            <Bookmark size={16} aria-hidden="true" />
            Saved
          </button>
        </div>
      )}

      {blogs.length === 0 ? (
        <EmptyState
          title={tab === 'saved' ? 'Nothing saved yet' : 'No stories published'}
          description={
            tab === 'saved'
              ? 'Tap the bookmark on any story to keep it here for later.'
              : isOwn
                ? 'Your first story is only a blank page away.'
                : 'This writer has not published anything yet.'
          }
          actionLabel={isOwn && tab === 'posts' ? 'Write your first story' : undefined}
          actionTo={isOwn && tab === 'posts' ? '/write' : undefined}
        />
      ) : (
        <div className="post-grid">
          {blogs.map((blog) => (
            <BlogCard key={blog.id} blog={blog} />
          ))}
        </div>
      )}
    </section>
  );
}
