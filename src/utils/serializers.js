const toPlain = (document, options) =>
  document && typeof document.toObject === 'function'
    ? document.toObject(options)
    : document;

const idOf = (value) =>
  value && typeof value === 'object' && value._id ? value._id : value;

export function serializeUser(user) {
  if (!user) return null;

  const value = toPlain(user);
  return {
    id: value._id ? String(value._id) : String(value.id),
    name: value.name,
    email: value.email,
    avatar: value.avatar || null,
    bio: value.bio || '',
    joinedAt: value.createdAt,
  };
}

function serializeAuthor(author) {
  if (!author) return null;
  if (author.name) return serializeUser(author);
  return { id: String(idOf(author)) };
}

export function serializeBlog(blog, { viewerId, bookmarkedIds } = {}) {
  const value = toPlain(blog, { virtuals: true });
  const likes = value.likes || [];
  const liked = viewerId
    ? likes.some((entry) => String(idOf(entry)) === String(viewerId))
    : false;

  return {
    id: String(value._id),
    slug: value.slug,
    title: value.title,
    excerpt: value.excerpt || '',
    content: value.content,
    coverImage: value.coverImage || null,
    tags: value.tags || [],
    author: serializeAuthor(value.author),
    likeCount: value.likeCount ?? likes.length,
    commentCount: value.commentCount || 0,
    views: value.views || 0,
    published: value.published !== false,
    isLiked: liked,
    isBookmarked: bookmarkedIds ? bookmarkedIds.has(String(value._id)) : false,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export function serializeComment(comment, viewerId) {
  const value = toPlain(comment);
  const author = value.author;
  const serializedAuthor =
    author && author.name
      ? serializeUser(author)
      : { id: String(idOf(author)) };

  return {
    id: String(value._id),
    content: value.content,
    author: serializedAuthor,
    blogId: String(idOf(value.blog)),
    isOwner: viewerId ? String(idOf(author)) === String(viewerId) : false,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}
