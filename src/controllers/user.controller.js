import { Types } from 'mongoose';
import { Blog } from '../models/Blog.js';
import { User } from '../models/User.js';
import { badRequest, notFound } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeBlog, serializeUser } from '../utils/serializers.js';
import { publicImagePath, removeUploadedImage } from '../middlewares/upload.js';

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: serializeUser(req.user) } });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = req.user;
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.bio !== undefined) user.bio = req.body.bio;
  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: { user: serializeUser(user) },
  });
});

export const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('Please upload an image in the "avatar" field');

  const previousAvatar = req.user.avatar;
  req.user.avatar = publicImagePath(req.file);
  await req.user.save();
  await removeUploadedImage(previousAvatar);

  res.json({
    success: true,
    message: 'Avatar updated successfully',
    data: { user: serializeUser(req.user) },
  });
});

export const getPublicProfile = asyncHandler(async (req, res) => {
  if (!Types.ObjectId.isValid(req.params.id)) throw badRequest('Invalid user id');

  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found');

  const [blogCount, blogs] = await Promise.all([
    Blog.countDocuments({ author: user._id, published: true }),
    Blog.find({ author: user._id, published: true })
      .populate('author', 'name avatar bio')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      user: serializeUser(user),
      blogCount,
      recentBlogs: blogs.map((blog) => serializeBlog(blog, { viewerId: req.user?._id })),
    },
  });
});
