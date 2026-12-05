require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { connectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seed');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const villageRoutes = require('./routes/villageRoutes');
const issueRoutes = require('./routes/issueRoutes');
const fundRoutes = require('./routes/fundRoutes');
const expenditureRoutes = require('./routes/expenditureRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('CORS origin not allowed'));
      }
    },
    credentials: true
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.json({ success: true, service: 'Civic Issue Reporter API', health: '/api/health' });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/villages', villageRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/funds', fundRoutes);
app.use('/api/expenditures', expenditureRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  await connectDB();
  // Auto-seed sample data on empty DB in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    const seedRes = await seedDatabase({ force: false });
    if (seedRes.seeded) {
      console.log('Development database auto-seeded with sample villages, users, funds, and issues.');
    }
  }

  const PORT = process.env.PORT || 5000;
  return app.listen(PORT, () => {
    console.log(`Civic Issue Reporter API running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
