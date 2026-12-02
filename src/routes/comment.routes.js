import { Router } from 'express';
import {
  createComment,
  listComments,
  updateComment,
  deleteComment,
} from '../controllers/comment.controller.js';
import { optionalAuth, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createCommentSchema,
  updateCommentSchema,
} from '../validators/comment.validator.js';

/** Mounted at /api/v1/blogs/:blogId/comments */
export const nestedCommentRouter = Router({ mergeParams: true });
nestedCommentRouter.get('/', optionalAuth, listComments);
nestedCommentRouter.post(
  '/',
  protect,
  validate(createCommentSchema),
  createComment,
);

/** Mounted at /api/v1/comments */
const router = Router();
router.patch('/:id', protect, validate(updateCommentSchema), updateComment);
router.delete('/:id', protect, deleteComment);

export default router;
