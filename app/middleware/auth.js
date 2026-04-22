const jwt = require("jsonwebtoken");
const User = require("../models/user");

const authCheck = async (req, res, next) => {
  try {
    let token;

    if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    } else if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    console.log("Decoded:", decoded); // debug once

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated.",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.log("Auth Error:", err);

    const message =
      err.name === "TokenExpiredError" ? "Token expired" : "Invalid token";

    return res.status(401).json({
      success: false,
      message,
    });
  }
};

module.exports = authCheck;

// const jwt = require("jsonwebtoken");
// const User = require("../models/user");

// const authCheck = async (req, res, next) => {
//   try {
//     let token =
//       req.cookies?.accessToken || req.headers["authorization"]?.split(" ")[1];

//     if (!token) {
//       return res.status(401).json({
//         success: false,
//         message: "Access denied. No token provided.",
//       });
//     }
//     const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

//     const user = await User.findById(decoded.userId).select("-password");

//     if (!user) {
//       return res
//         .status(401)
//         .json({ success: false, message: "User no longer exists." });
//     }

//     if (!user.isActive) {
//       return res
//         .status(403)
//         .json({ success: false, message: "Account is deactivated." });
//     }

//     req.user = user;
//     next();
//   } catch (err) {
//     const message =
//       err.name === "TokenExpiredError" ? "Token expired" : "Invalid token";
//     return res.status(401).json({
//       success: false,
//       message: message,
//     });
//   }
// };

// module.exports = authCheck;
