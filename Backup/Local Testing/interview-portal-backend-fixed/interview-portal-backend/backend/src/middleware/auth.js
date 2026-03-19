const jwt = require('jsonwebtoken');
const User = require('../models/user'); // ✅ from inside routes/ or middleware/

const auth = (requiredRole = null) => {
  console.log('Creating auth middleware with requiredRole:', requiredRole);
  console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Defined' : 'Undefined');
  const middleware = async (req, res, next) => {
    try {
      console.log('Auth middleware executing for request:', req.url);
      const token = req.header('Authorization')?.replace('Bearer ', '');
      if (!token) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-passwordHash -__v');

      if (!user) {
        throw new Error('User not found');
      }
      if (requiredRole) {
        const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
        if (!roles.includes(user.role)) {
          throw new Error('Access denied. Insufficient permissions.');
        }
      }

      req.user = { userId: user._id, role: user.role };
      next();
    } catch (err) {
      console.error('Auth middleware error:', err.message);
      res.status(401).json({ success: false, message: err.message });
    }
  };
  console.log('Middleware function created:', typeof middleware);
  return middleware;
};

module.exports = auth;