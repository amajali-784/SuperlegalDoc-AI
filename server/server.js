const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const documentRoutes = require('./routes/documents');
const caseRoutes = require('./routes/cases');
const adminRoutes = require('./routes/admin');
const advocateRoutes = require('./routes/advocates');
const summarizeRoutes = require('./routes/summarize');

const { authMiddleware } = require('./middleware/auth');
const { initGridFS } = require('./controllers/documentController');

const app = express();
const PORT = process.env.PORT || 5000;

/* =======================
   GLOBAL POLYFILLS
======================= */
if (!global.AbortController) {
  global.AbortController = require('abort-controller').AbortController;
}

/* =======================
   DATABASE CONNECTION
======================= */
connectDB()
  .then(() => {
    console.log('MongoDB connected');

    try {
      initGridFS(mongoose.connection.db);
      console.log('GridFS initialized');
    } catch (err) {
      console.error('GridFS init error:', err);
    }
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err);
  });

/* =======================
   MIDDLEWARES
======================= */
app.use(cors({
  origin: '*', // later restrict to your Vercel URL
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

/* =======================
   STATIC FILES
======================= */
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/pictograms', express.static(path.join(__dirname, 'public/pictograms')));
app.use('/audio', express.static(path.join(__dirname, 'public/audio')));
app.use('/images', express.static(path.join(__dirname, 'docs')));

/* =======================
   API ROUTES
======================= */
app.use('/api/auth', authRoutes);
app.use('/api/user', authMiddleware, userRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/summarize', summarizeRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/advocates', advocateRoutes);

/* =======================
   HEALTH CHECK
======================= */
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'SuperLegalDoc AI API running' });
});

/* =======================
   ERROR HANDLING
======================= */
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal Server Error' });
});

process.on('uncaughtException', err => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', err => {
  console.error('Unhandled Rejection:', err);
});

/* =======================
   START SERVER
======================= */
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
