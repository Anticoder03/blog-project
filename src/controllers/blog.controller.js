import { Types } from 'mongoose';
import { Blog } from '../models/Blog.js';
import { Comment } from '../models/Comment.js';
import { User } from '../models/User.js';
import { badRequest, forbidden, notFound, unauthorized } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';
import { randomSuffix, slugify } from '../utils/slug.js';
import { serializeBlog } from '../utils/serializers.js';
import {
  publicImagePath,
  removeUploadedImage,
} from '../middlewares/upload.js';

const { ObjectId } = Types;

const isValidId = (value) => ObjectId.isValid(String(value));

function findBlogByIdOrSlug(identifier) {
  const filter = isValidId(identifier)
    ? { _id: identifier }
    : { slug: String(identifier).toLowerCase() };
  return Blog.findOne(filter);
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function makeUniqueSlug(title) {
  const base = slugify(title);
  let slug = `${base}-${randomSuffix(2)}`;
  while (await Blog.exists({ slug })) {
    slug = `${base}-${randomSuffix(3)}`;
  }
  return slug;
}

function assertOwner(blog, user, action) {
  if (String(blog.author) !== String(user._id)) {
    throw forbidden(`You are not allowed to ${action} this blog`);
  }
}

function assertVisible(blog, user) {
  const authorId = blog.author?._id || blog.author;
  if (!blog.published && String(authorId) !== String(user?._id)) {
    throw notFound('Blog not found');
  }
}

function viewerOptions(user) {
  return {
    viewerId: user?._id,
    bookmarkedIds: new Set((user?.bookmarks || []).map(String)),
  };
}

const sortOptions = {
  latest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  popular: { likeCount: -1, createdAt: -1 },
  viewed: { views: -1, createdAt: -1 },
};

async function getBlogListData(req) {
  const pagination = getPagination(req.query, 10, 50);
  const filter = {};

  if (req.query.mine === 'true') {
    if (!req.user) throw unauthorized();
    filter.author = req.user._id;
  } else {
    filter.published = true;
  }

  if (req.query.author && req.query.mine !== 'true') {
    if (!isValidId(req.query.author)) throw badRequest('Invalid author id');
    filter.author = req.query.author;
  }

  if (req.query.tag) {
    filter.tags = String(req.query.tag).trim().toLowerCase();
  }

  if (req.query.q) {
    const pattern = escapeRegex(String(req.query.q).trim());
    filter.$or = [
      { title: { $regex: pattern, $options: 'i' } },
      { excerpt: { $regex: pattern, $options: 'i' } },
      { tags: { $regex: pattern, $options: 'i' } },
    ];
  }

  const sort = sortOptions[req.query.sort] || sortOptions.latest;

  const [blogs, total] = await Promise.all([
    Blog.find(filter)
      .populate('author', 'name avatar bio')
      .sort(sort)
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
    Blog.countDocuments(filter),
  ]);

  return {
    blogs: blogs.map((blog) => serializeBlog(blog, viewerOptions(req.user))),
    meta: paginationMeta(pagination, total),
  };
}

export const listBlogs = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getBlogListData(req) });
});

export const getMyBlogs = asyncHandler(async (req, res) => {
  req.query.mine = 'true';
  res.json({ success: true, data: await getBlogListData(req) });
});

export const getBlog = asyncHandler(async (req, res) => {
  const blog = await findBlogByIdOrSlug(req.params.id).populate(
    'author',
    'name avatar bio',
  );

  if (!blog) throw notFound('Blog not found');
  assertVisible(blog, req.user);

  await Blog.updateOne({ _id: blog._id }, { $inc: { views: 1 } });
  blog.views = (blog.views || 0) + 1;

  res.json({
    success: true,
    data: { blog: serializeBlog(blog, viewerOptions(req.user)) },
  });
});

export const createBlog = asyncHandler(async (req, res) => {
  const { title, content, excerpt, tags, published } = req.body;

  const blog = await Blog.create({
    title,
    content,
    excerpt: excerpt || '',
    tags: tags || [],
    published: published ?? true,
    slug: await makeUniqueSlug(title),
    coverImage: publicImagePath(req.file),
    author: req.user._id,
  });

  await blog.populate('author', 'name avatar bio');

  res.status(201).json({
    success: true,
    message: 'Blog created successfully',
    data: { blog: serializeBlog(blog, viewerOptions(req.user)) },
  });
});

export const updateBlog = asyncHandler(async (req, res) => {
  const blog = await findBlogByIdOrSlug(req.params.id);
  if (!blog) throw notFound('Blog not found');
  assertOwner(blog, req.user, 'update');

  const previousTitle = blog.title;
  const fields = ['title', 'content', 'excerpt', 'tags', 'published'];
  for (const field of fields) {
    if (req.body[field] !== undefined) blog[field] = req.body[field];
  }

  if (req.body.title && req.body.title !== previousTitle) {
    blog.slug = await makeUniqueSlug(req.body.title);
  }

  const previousImage = blog.coverImage;
  if (req.file) {
    blog.coverImage = publicImagePath(req.file);
  } else if (req.body.removeCover) {
    blog.coverImage = null;
  }

  await blog.save();
  if (req.file || (req.body.removeCover && previousImage)) {
    await removeUploadedImage(previousImage);
  }

  await blog.populate('author', 'name avatar bio');

  res.json({
    success: true,
    message: 'Blog updated successfully',
    data: { blog: serializeBlog(blog, viewerOptions(req.user)) },
  });
});

export const deleteBlog = asyncHandler(async (req, res) => {
  const blog = await findBlogByIdOrSlug(req.params.id);
  if (!blog) throw notFound('Blog not found');
  assertOwner(blog, req.user, 'delete');

  await Comment.deleteMany({ blog: blog._id });
  await removeUploadedImage(blog.coverImage);
  await blog.deleteOne();

  res.json({ success: true, message: 'Blog deleted successfully' });
});

export const toggleLike = asyncHandler(async (req, res) => {
  const blog = await findBlogByIdOrSlug(req.params.id);
  if (!blog) throw notFound('Blog not found');
  assertVisible(blog, req.user);

  const userId = req.user._id;
  const alreadyLiked = blog.likes.some(
    (id) => String(id) === String(userId),
  );

  const updated = await Blog.findByIdAndUpdate(
    blog._id,
    alreadyLiked
      ? { $pull: { likes: userId }, $inc: { likeCount: -1 } }
      : { $addToSet: { likes: userId }, $inc: { likeCount: 1 } },
    { new: true },
  ).select('likeCount');

  res.json({
    success: true,
    message: alreadyLiked ? 'Like removed' : 'Blog liked',
    data: {
      blogId: String(blog._id),
      liked: !alreadyLiked,
      likeCount: Math.max(updated?.likeCount || 0, 0),
    },
  });
});

export const toggleBookmark = asyncHandler(async (req, res) => {
  const blog = await findBlogByIdOrSlug(req.params.id);
  if (!blog) throw notFound('Blog not found');
  assertVisible(blog, req.user);

  const user = await User.findById(req.user._id);
  const alreadyBookmarked = user.bookmarks.some(
    (id) => String(id) === String(blog._id),
  );

  const updated = await User.findByIdAndUpdate(
    user._id,
    alreadyBookmarked
      ? { $pull: { bookmarks: blog._id } }
      : { $addToSet: { bookmarks: blog._id } },
    { new: true },
  ).select('bookmarks');

  res.json({
    success: true,
    message: alreadyBookmarked ? 'Bookmark removed' : 'Blog bookmarked',
    data: {
      blogId: String(blog._id),
      bookmarked: !alreadyBookmarked,
      bookmarkCount: updated.bookmarks.length,
    },
  });
});

export const getBookmarkedBlogs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('bookmarks');
  const pagination = getPagination(req.query, 10, 50);
  const filter = { _id: { $in: user.bookmarks }, published: true };

  const [blogs, total] = await Promise.all([
    Blog.find(filter)
      .populate('author', 'name avatar bio')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
    Blog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      blogs: blogs.map((blog) => serializeBlog(blog, viewerOptions(req.user))),
      meta: paginationMeta(pagination, total),
    },
  });
});
