const express = require('express');
const cors = require('cors');
const { connectDB } = require('./db/db');
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/products.routes');
const initAdmin = require('./scripts/initAdmin');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

connectDB().then(initAdmin).catch(console.error);

app.get('/', (_, res) => res.json({ ok: true, service: 'cloth-backend' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

app.use((err, req, res, next) => {
  console.error('Error:', err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: true, message: err.message || 'Server error' });
});

module.exports = app;
