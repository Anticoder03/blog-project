import { z } from 'zod';

const tagsInput = z.preprocess((value) => {
  if (value === undefined || value === null || value === '') return [];
  const entries = Array.isArray(value) ? value : [value];
  return entries
    .flatMap((entry) => String(entry).split(','))
    .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, '-'))
    .filter(Boolean)
    .slice(0, 10);
}, z.array(z.string().min(1).max(30)).max(10));

const booleanInput = z.preprocess(
  (value) => {
    if (value === undefined || value === null || value === '') return undefined;
    return typeof value === 'string'
      ? value === 'true' || value === '1'
      : Boolean(value);
  },
  z.boolean().optional(),
);

const title = z.string().trim().min(3).max(150);
const content = z.string().trim().min(10).max(100000);
const excerpt = z.string().trim().max(300);

export const createBlogSchema = z.object({
  title,
  content,
  excerpt: excerpt.optional(),
  tags: tagsInput.optional(),
  published: booleanInput,
});

export const updateBlogSchema = z
  .object({
    title: title.optional(),
    content: content.optional(),
    excerpt: excerpt.optional(),
    tags: tagsInput.optional(),
    published: booleanInput,
    removeCover: booleanInput,
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });
