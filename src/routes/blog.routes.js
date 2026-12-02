import { Router } from 'express';
import {
  createBlog,
  deleteBlog,
  getBlog,
  getBookmarkedBlogs,
  listBlogs,
  toggleBookmark,
  toggleLike,
  updateBlog,
} from '../controllers/blog.controller.js';
import { optionalAuth, protect } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { nestedCommentRouter } from './comment.routes.js';
import {
  createBlogSchema,
  updateBlogSchema,
} from '../validators/blog.validator.js';

const router = Router();

router.use(optionalAuth);

router.get('/', listBlogs);
router.post(
  '/',
  protect,
  uploadImage('coverImage'),
  validate(createBlogSchema),
  createBlog,
);

router.get('/bookmarks', protect, getBookmarkedBlogs);
router.get('/:id', getBlog);
router.patch(
  '/:id',
  protect,
  uploadImage('coverImage'),
  validate(updateBlogSchema),
  updateBlog,
);
router.delete('/:id', protect, deleteBlog);

router.post('/:id/like', protect, toggleLike);
router.post('/:id/bookmark', protect, toggleBookmark);

router.use('/:id/comments', nestedCommentRouter);

export default router;
