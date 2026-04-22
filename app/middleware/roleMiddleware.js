const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      const userRole = req.user.role;

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: "Access denied: You do not have permission",
        });
      }

      next();
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Authorization error",
      });
    }
  };
};

module.exports = authorizeRoles;