// Global logger. 'finish' fires after the response is sent, so the final status code is known.
const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${ms.toFixed(2)} ms]`);
  });
  next();
};

module.exports = requestLogger;
