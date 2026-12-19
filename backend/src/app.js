import cookieParser from 'cookie-parser';
import express, { Router } from 'express';
import helmet from 'helmet';
import { checkOrigin } from './middleware/checkOrigin.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { requireDatabase } from './middleware/requireDatabase.js';
import authRoutes from './routes/auth.routes.js';
import bookmarkRoutes from './routes/bookmark.routes.js';
import commentRoutes from './routes/comment.routes.js';
import communityRoutes from './routes/community.routes.js';
import conversationRoutes from './routes/conversation.routes.js';
import healthRoutes from './routes/health.routes.js';
import mediaRoutes from './routes/media.routes.js';
import postRoutes from './routes/post.routes.js';
import searchRoutes from './routes/search.routes.js';
import userRoutes from './routes/user.routes.js';

// All routes of version 1. A later version could run next to it.
function createApiRouter() {
  const api = Router();
  api.use('/health', healthRoutes);

  // Everything below needs the database
  api.use(requireDatabase);
  api.use('/auth', authRoutes);
  api.use('/users', userRoutes);
  api.use('/communities', communityRoutes);
  api.use('/posts', postRoutes);
  api.use('/comments', commentRoutes);
  api.use('/bookmarks', bookmarkRoutes);
  api.use('/conversations', conversationRoutes);
  api.use('/media', mediaRoutes);
  api.use(searchRoutes);
  return api;
}

// Builds the Express app without starting it, so tests can use it directly.
// Tests may pass their own router, for example one with a broken route.
export function createApp({ apiRouter = createApiRouter() } = {}) {
  const app = express();

  // Don't advertise that we use Express.
  app.disable('x-powered-by');

  // Requests reach us through Next.js on the same computer, so we believe what
  // it says about the visitor's IP address. Rate limits will need that.
  app.set('trust proxy', 'loopback');

  app.use(helmet());

  // Answers can contain private data, so browsers must not keep copies.
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Block requests from other websites before doing any work for them.
  app.use(checkOrigin);

  // Files are uploaded separately and not as JSON, so a small limit is enough.
  app.use(express.json({ limit: '100kb' }));

  // Makes cookies available as req.cookies
  app.use(cookieParser());

  app.use('/api/v1', apiRouter);

  // These two must stay last: unknown routes, then the error handler.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
