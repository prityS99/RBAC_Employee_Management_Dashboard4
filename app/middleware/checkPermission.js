const roles = require("../config/roles.json");

const checkPermission = (permission) => {
  return (req, res, next) => {
    try {
      const user = req.user;

      if (!user || !user.role) {
        return res.status(403).json({
          success: false,
          message: "No role assigned",
        });
      }

      const roleData = roles.roles[user.role];

      if (!roleData || !roleData.permissions.includes(permission)) {
        return res.status(403).json({
          success: false,
          message: "Permission denied",
        });
      }

      next();
    } catch (err) {
      console.log("Permission Error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  };
};

module.exports = checkPermission;