import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config, isProduction } from './config/env.js';
import { errorHandler, routeNotFound } from './middlewares/error.js';
import routes from './routes/index.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.clientUrls, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!isProduction) app.use(morgan('dev'));

app.use('/uploads', express.static(config.uploadDir));
app.use('/api/v1', routes);

app.use(routeNotFound);
app.use(errorHandler);

export default app;
