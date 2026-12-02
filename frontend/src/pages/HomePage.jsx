import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api, { errorMessage } from '../lib/api.js';
import { BlogCard, FeaturedPost, TagChip } from '../components/BlogCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { EmptyState, ErrorState, SkeletonGrid } from '../components/States.jsx';

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const tag = params.get('tag') || '';
  const sort = params.get('sort') || 'latest';
  const page = Math.max(Number(params.get('page')) || 1, 1);

  const [term, setTerm] = useState(q);
  const [topics, setTopics] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => setTerm(q), [q]);

  useEffect(() => {
    if (term === q) return undefined;
    const timer = window.setTimeout(() => {
      updateParams({ q: term.trim() || null, page: null });
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, q]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api
      .get('/blogs', {
        params: { q, tag, sort, page, limit: 9 },
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;
        setData(response.data);
      })
      .catch((requestError) => {
        if (controller.signal.aborted || requestError?.code === 'ERR_CANCELED') {
          return;
        }
        setError(errorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [q, tag, sort, page]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/blogs', { params: { limit: 50 }, signal: controller.signal })
      .then((response) => {
        const counts = {};
        response.data.blogs.forEach((blog) =>
          (blog.tags || []).forEach((item) => {
            counts[item] = (counts[item] || 0) + 1;
          }),
        );
        setTopics(
          Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([name]) => name),
        );
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function updateParams(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === null || value === '') next.delete(key);
      else next.set(key, String(value));
    });
    setParams(next, { replace: true });
  }

  const unfiltered = !q && !tag && page === 1;
  const featured = unfiltered ? data?.blogs?.[0] : null;
  const blogs = featured ? data.blogs.slice(1) : data?.blogs || [];

  return (
    <>
      <section className="home-intro shell">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            The journal
          </p>
          <h1>Ideas worth keeping.</h1>
        </div>
        <p className="home-intro__lede">
          Thoughtful writing on code, craft and the work in between. Pull up a
          chair and stay a while.
        </p>
      </section>

      {unfiltered && !loading && !error && featured && (
        <section className="shell page-pad">
          <FeaturedPost blog={featured} />
        </section>
      )}

      <section className="shell page-pad" aria-labelledby="latest-heading">
        <div className="section-heading section-heading--split">
          <div>
            <p className="eyebrow">Browse the archive</p>
            <h2 id="latest-heading">{tag ? `#${tag}` : 'Latest stories'}</h2>
          </div>
          <div className="filter-tools">
            <label className="filter-search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search stories</span>
              <input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search by title or tag"
              />
              {term && (
                <button
                  type="button"
                  onClick={() => setTerm('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            <label className="filter-sort">
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span className="sr-only">Sort stories</span>
              <select
                value={sort}
                onChange={(event) =>
                  updateParams({ sort: event.target.value, page: null })
                }
              >
                <option value="latest">Newest first</option>
                <option value="popular">Most liked</option>
                <option value="viewed">Most read</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          </div>
        </div>

        {topics.length > 0 && (
          <div className="topic-row" aria-label="Popular topics">
            <TagChip
              tag="all"
              label="All stories"
              active={!tag}
              onClick={() => updateParams({ tag: null, page: null })}
            />
            {topics.map((topic) => (
              <TagChip
                key={topic}
                tag={topic}
                active={tag === topic}
                onClick={() =>
                  updateParams({ tag: tag === topic ? null : topic, page: null })
                }
              />
            ))}
          </div>
        )}

        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <SkeletonGrid />
        ) : blogs.length === 0 ? (
          unfiltered && featured ? (
            <p className="feed-end">
              You’re all caught up — more stories will land here as they’re
              published.
            </p>
          ) : (
            <EmptyState
              title={q || tag ? 'No stories match that search' : 'The journal is still empty'}
              description={
                q || tag
                  ? 'Try another phrase or clear the filters to see everything.'
                  : 'Be the first to publish something worth keeping.'
              }
              actionLabel={q || tag ? 'Clear filters' : 'Write the first story'}
              actionTo={q || tag ? '/' : '/write'}
            />
          )
        ) : (
          <>
            <div className="post-grid">
              {blogs.map((blog) => (
                <BlogCard key={blog.id} blog={blog} />
              ))}
            </div>
            <Pagination
              meta={data?.meta}
              onPageChange={(next) => {
                updateParams({ page: next === 1 ? null : next });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </section>
    </>
  );
}
