import { serveCovers } from './lib/book-covers';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env';
import { pool } from './db/pool';
import { asyncHandler } from './lib/async-handler';
import { HttpError } from './lib/errors';
import { errorHandler } from './middleware/error-handler';
import adminRoutes from './routes/admin';
import accountRoutes from './routes/account';
import authRoutes from './routes/auth';
import cartRoutes from './routes/cart';
import catalogRoutes from './routes/catalog';
import ordersRoutes from './routes/orders';
import paymentsRoutes, { razorpayWebhookHandler, webhookBodyParser } from './routes/payments';
import reviewsRoutes from './routes/reviews';
import { openApiSpec } from './openapi';

const app = express();
const basePath = env.API_BASE_PATH.replace(/\/+$/, '') || '/api/v1';

app.disable('x-powered-by');
app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
app.use(helmet());
app.use(cors({
  origin: env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()),
  credentials: true
}));
app.use(basePath + '/covers', serveCovers);
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

app.get('/health/live', (_req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', asyncHandler(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ready' });
}));

app.get('/api-docs.json', (_req, res) => res.json(openApiSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  explorer: true,
  customSiteTitle: 'Raga Books API Docs'
}));

app.post(
  `${basePath}/payments/razorpay/webhook`,
  webhookBodyParser,
  razorpayWebhookHandler
);
app.use(express.text({ type: 'text/csv', limit: '5mb' }));
app.use(express.json({ limit: '1mb' }));

app.use(`${basePath}/auth`, rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 500 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}), authRoutes);
app.use(basePath, catalogRoutes);
app.use(`${basePath}/account`, accountRoutes);
app.use(`${basePath}/cart`, cartRoutes);
app.use(`${basePath}/orders`, ordersRoutes);
app.use(`${basePath}/payments`, paymentsRoutes);
app.use(basePath, reviewsRoutes);
app.use(`${basePath}/admin`, adminRoutes);

app.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found', 'NOT_FOUND')));
app.use(errorHandler);

export default app;
