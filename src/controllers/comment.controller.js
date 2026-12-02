import { Types } from 'mongoose';
import { Blog } from '../models/Blog.js';
import { Comment } from '../models/Comment.js';
import { badRequest, forbidden, notFound } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';
import { serializeComment } from '../utils/serializers.js';

const isValidId = (value) => Types.ObjectId.isValid(String(value));
const blogIdFrom = (req) => req.params.blogId || req.params.id;

async function requireVisibleBlog(blogId, user) {
  if (!isValidId(blogId)) throw badRequest('Invalid blog id');

  const blog = await Blog.findById(blogId).select('author published');
  if (!blog) throw notFound('Blog not found');

  const authorId = blog.author?._id || blog.author;
  if (!blog.published && String(authorId) !== String(user?._id)) {
    throw notFound('Blog not found');
  }
  return blog;
}

export const listComments = asyncHandler(async (req, res) => {
  const blogId = blogIdFrom(req);
  await requireVisibleBlog(blogId, req.user);

  const pagination = getPagination(req.query, 20, 100);
  const [comments, total] = await Promise.all([
    Comment.find({ blog: blogId })
      .populate('author', 'name avatar')
      .sort({ createdAt: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
    Comment.countDocuments({ blog: blogId }),
  ]);

  res.json({
    success: true,
    data: {
      comments: comments.map((comment) =>
        serializeComment(comment, req.user?._id),
      ),
      meta: paginationMeta(pagination, total),
    },
  });
});

export const createComment = asyncHandler(async (req, res) => {
  const blog = await requireVisibleBlog(blogIdFrom(req), req.user);

  const comment = await Comment.create({
    content: req.body.content,
    author: req.user._id,
    blog: blog._id,
  });
  await Blog.updateOne({ _id: blog._id }, { $inc: { commentCount: 1 } });
  await comment.populate('author', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Comment added successfully',
    data: { comment: serializeComment(comment, req.user._id) },
  });
});

export const updateComment = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw badRequest('Invalid comment id');

  const comment = await Comment.findById(req.params.id);
  if (!comment) throw notFound('Comment not found');
  if (String(comment.author) !== String(req.user._id)) {
    throw forbidden('You can only edit your own comments');
  }

  comment.content = req.body.content;
  await comment.save();
  await comment.populate('author', 'name avatar');

  res.json({
    success: true,
    message: 'Comment updated successfully',
    data: { comment: serializeComment(comment, req.user._id) },
  });
});

export const deleteComment = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw badRequest('Invalid comment id');

  const comment = await Comment.findById(req.params.id);
  if (!comment) throw notFound('Comment not found');

  const blog = await Blog.findById(comment.blog).select('author');
  const isCommentOwner = String(comment.author) === String(req.user._id);
  const isBlogOwner = blog && String(blog.author) === String(req.user._id);

  if (!isCommentOwner && !isBlogOwner) {
    throw forbidden('You cannot delete this comment');
  }

  await comment.deleteOne();
  await Blog.updateOne({ _id: comment.blog }, { $inc: { commentCount: -1 } });

  res.json({ success: true, message: 'Comment deleted successfully' });
});
