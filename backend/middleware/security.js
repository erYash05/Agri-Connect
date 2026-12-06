function optionalMiddleware(name, factory, fallback = (req, res, next) => next()) {
  try {
    const dependency = require(name);
    return factory(dependency);
  } catch {
    return fallback;
  }
}

const helmetMiddleware = optionalMiddleware("helmet", (helmet) =>
  helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false })
);
const rateLimitMiddleware = optionalMiddleware("express-rate-limit", (rateLimit) =>
  rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false })
);
const xssMiddleware = optionalMiddleware("xss-clean", (xss) => xss());
const mongoSanitizeMiddleware = optionalMiddleware("express-mongo-sanitize", (mongoSanitize) => mongoSanitize());

module.exports = {
  helmetMiddleware,
  rateLimitMiddleware,
  xssMiddleware,
  mongoSanitizeMiddleware,
};
