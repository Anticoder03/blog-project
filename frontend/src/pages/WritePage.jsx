import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Eye, ImagePlus, PenLine, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, errorMessage, mediaUrl } from '../lib/api.js';
import BlogContent from '../components/BlogContent.jsx';
import { ErrorState, Spinner } from '../components/States.jsx';

const emptyForm = {
  title: '',
  excerpt: '',
  tags: '',
  content: '',
  published: true,
};

export default function WritePage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const { success, error: notifyError } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    api
      .get(`/blogs/${id}`)
      .then((response) => {
        if (!active) return;
        const blog = response.data.blog;
        if (user && blog.author?.id !== user.id) {
          setLoadError('You can only edit your own stories.');
          return;
        }
        setForm({
          title: blog.title,
          excerpt: blog.excerpt || '',
          tags: (blog.tags || []).join(', '),
          content: blog.content,
          published: blog.published,
        });
        setExistingImage(mediaUrl(blog.coverImage));
      })
      .catch((requestError) => {
        if (active) setLoadError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, user]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const setField = (field) => (event) => {
    const value =
      field === 'published' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.title.trim().length < 3) nextErrors.title = 'Use at least 3 characters.';
    if (form.content.trim().length < 10) {
      nextErrors.content = 'Tell us a little more — at least 10 characters.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = new FormData();
    payload.append('title', form.title.trim());
    payload.append('excerpt', form.excerpt.trim());
    payload.append('tags', form.tags);
    payload.append('content', form.content);
    payload.append('published', String(form.published));
    if (file) payload.append('coverImage', file);
    else if (removeCover) payload.append('removeCover', 'true');

    setBusy(true);
    try {
      const response = isEdit
        ? await api.patch(`/blogs/${id}`, payload)
        : await api.post('/blogs', payload);
      success(isEdit ? 'Story updated' : 'Story published');
      navigate(`/blogs/${response.data.blog.slug}`);
    } catch (requestError) {
      setErrors(requestError.details?.fieldErrors || {});
      notifyError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const cover = previewUrl || existingImage;

  if (loading) {
    return (
      <div className="shell page-pad">
        <Spinner label="Opening your draft" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="shell page-pad">
        <ErrorState message={loadError} />
      </div>
    );
  }

  return (
    <section className="write-page shell">
      <header className="write-header">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            {isEdit ? 'Refine your story' : 'A blank page'}
          </p>
          <h1>{isEdit ? 'Edit your story' : 'Write something worth keeping.'}</h1>
        </div>
        <div className="write-header__actions">
          <button
            type="button"
            className="button button--outline button--small"
            onClick={() => setShowPreview((value) => !value)}
          >
            <Eye size={15} aria-hidden="true" />
            {showPreview ? 'Back to editing' : 'Preview'}
          </button>
          <Link className="button button--ghost button--small" to="/me">
            Your library
          </Link>
        </div>
      </header>

      {showPreview ? (
        <div className="write-preview">
          <p className="eyebrow">Preview</p>
          <h2>{form.title || 'Untitled story'}</h2>
          {form.excerpt && <p className="write-preview__dek">{form.excerpt}</p>}
          <BlogContent content={form.content || 'Your story will appear here.'} />
        </div>
      ) : (
        <form className="write-layout" onSubmit={submit}>
          <div className="write-main">
            <div className="field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                className="input-hero"
                value={form.title}
                onChange={setField('title')}
                placeholder="Give your idea a name"
                maxLength={150}
              />
              {errors.title && <small className="field__error">{errors.title[0] || errors.title}</small>}
            </div>

            <div className="field">
              <label htmlFor="excerpt">Short summary</label>
              <input
                id="excerpt"
                value={form.excerpt}
                onChange={setField('excerpt')}
                placeholder="One sentence that makes someone want to read on"
                maxLength={300}
              />
            </div>

            <div className="field">
              <div className="field__label-row">
                <label htmlFor="content">Your story</label>
                <span className="hint">Plain text with # headings, - lists and **bold**</span>
              </div>
              <textarea
                id="content"
                className="editor"
                value={form.content}
                onChange={setField('content')}
                placeholder={'Start with your first idea…\n\nUse # for a heading, - for a list, > for a quote.'}
                rows={22}
              />
              {errors.content && <small className="field__error">{errors.content[0] || errors.content}</small>}
            </div>
          </div>

          <aside className="write-side">
            <div className="side-panel">
              <h2>Cover image</h2>
              <label className={`upload-zone ${cover ? 'has-image' : ''}`}>
                {cover ? (
                  <img src={cover} alt="Selected cover preview" />
                ) : (
                  <span className="upload-zone__icon">
                    <ImagePlus size={24} aria-hidden="true" />
                  </span>
                )}
                <span>{cover ? 'Change image' : 'Add an image'}</span>
                <small>JPG, PNG, WEBP or GIF · up to 5 MB</small>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] || null);
                    setRemoveCover(false);
                  }}
                />
              </label>
              {cover && (
                <button
                  type="button"
                  className="remove-image"
                  onClick={() => {
                    setFile(null);
                    setExistingImage(null);
                    setRemoveCover(isEdit);
                  }}
                >
                  <X size={14} aria-hidden="true" /> Remove image
                </button>
              )}
            </div>

            <div className="side-panel">
              <h2>Details</h2>
              <div className="field">
                <label htmlFor="tags">Topics</label>
                <input
                  id="tags"
                  value={form.tags}
                  onChange={setField('tags')}
                  placeholder="react, javascript, design"
                />
                <small className="hint">Separate topics with commas</small>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={setField('published')}
                />
                <span className="switch__track" aria-hidden="true" />
                <span>
                  <strong>Publish now</strong>
                  <small>{form.published ? 'Visible to everyone' : 'Keep it as a private draft'}</small>
                </span>
              </label>
            </div>

            <button
              className="button button--primary button--full"
              type="submit"
              disabled={busy}
            >
              <PenLine size={16} aria-hidden="true" />
              {busy
                ? 'Saving…'
                : isEdit
                  ? 'Save changes'
                  : form.published
                    ? 'Publish story'
                    : 'Save draft'}
            </button>
          </aside>
        </form>
      )}
    </section>
  );
}
