const jwt = require('jsonwebtoken');

const auth = async (req, res, next) => {
  // 1. Get token from Authorization header
  const authHeader = req.headers.authorization;
  
  // 2. Check if token exists in correct format
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'No token, authorization denied'
    });
  }

  // 3. Extract token
  const token = authHeader.split(' ')[1];

  try {
    // 4. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 5. Add user to request object
    req.user = decoded;
    
    // 6. Continue to protected route
    next();
  } catch (err) {
    console.error('Token verification error:', err);
    res.status(401).json({
      success: false,
      error: 'Token is not valid'
    });
  }
};

module.exports = auth;