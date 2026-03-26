const jwt = require('jsonwebtoken');

const requireAuth = (req, res, next) => {
  const token = req.cookies.jwt;

  if (token) {
    jwt.verify(token, process.env.JWT_SECRET || 'supersecret', (err, decodedToken) => {
      if (err) {
        return res.status(401).json({ error: 'Unauthorized, invalid token' });
      } else {
        req.user = decodedToken;
        next();
      }
    });
  } else {
    return res.status(401).json({ error: 'Unauthorized, no token provided' });
  }
};

module.exports = { requireAuth };
