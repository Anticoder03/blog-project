import { z } from 'zod';

const content = z.string().trim().min(1).max(1000);

export const createCommentSchema = z.object({ content });
export const updateCommentSchema = z.object({ content });
