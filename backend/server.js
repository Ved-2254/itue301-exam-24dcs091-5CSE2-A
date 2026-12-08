require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// Register event listeners once, at start-up.
require('./listeners/notificationListener');

const app = express();
const PORT = process.env.PORT || 5000;

// Order matters: logger -> body parser -> routers -> 404 -> error handler.
app.use(requestLogger);
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', exposedHeaders: ['X-Cache'] }));
app.use(express.json());

app.get('/api/v1/health', (req, res) => res.json({ success: true, status: 'ok' }));
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/hubs', require('./routes/hubRoutes'));
app.use('/api/v1/parcels', require('./routes/parcelRoutes'));
app.use('/api/v1/customers', require('./routes/customerRoutes'));

app.use(notFound);
app.use(errorHandler);

connectDB().then(() => {
  app.listen(PORT, () => console.log(`SwiftParcel API running on http://localhost:${PORT}`));
});

module.exports = app;
