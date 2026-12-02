import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    return next(
      new AppError('Invalid request data', 400, z.flattenError(result.error)),
    );
  }

  req[source] = result.data;
  next();
};
