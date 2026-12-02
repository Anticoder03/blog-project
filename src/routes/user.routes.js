import { Router } from 'express';
import {
  getMe,
  getPublicProfile,
  updateAvatar,
  updateMe,
} from '../controllers/user.controller.js';
import {
  getBookmarkedBlogs,
  getMyBlogs,
} from '../controllers/blog.controller.js';
import { optionalAuth, protect } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { updateProfileSchema } from '../validators/auth.validator.js';

const router = Router();

router.use('/me', protect);
router.get('/me', getMe);
router.patch('/me', validate(updateProfileSchema), updateMe);
router.post('/me/avatar', uploadImage('avatar'), updateAvatar);
router.get('/me/blogs', getMyBlogs);
router.get('/me/bookmarks', getBookmarkedBlogs);

router.get('/:id', optionalAuth, getPublicProfile);

export default router;
