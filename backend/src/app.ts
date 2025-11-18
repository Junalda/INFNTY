import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { registerRoutes } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000 });
app.use(limiter);
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    }
  })
);
app.use(morgan('dev'));
app.use((req, _res, next) => {
  req.headers['x-default-timezone'] = 'Europe/Amsterdam';
  next();
});

registerRoutes(app);

app.use(errorHandler);

export default app;
