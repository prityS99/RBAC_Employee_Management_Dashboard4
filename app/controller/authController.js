const mongoose = require("mongoose");
const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const UserValidation = require("../utils/joiValidation");
const Token = require("../models/token");
const sendEmailService = require("../services/emailServices");

const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  MANAGER: "manager",
  EMPLOYEE: "employee",
};

class AuthController {
  // REGISTER //
  async register(req, res) {
    try {
      const { error, value } = UserValidation.validate(req.body, {
        abortEarly: false,
      });

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details.map((d) => d.message).join(", "),
        });
      }

      const { name, email, password, role } = value;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "User already exists",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const normalizedRole = Object.values(ROLES).includes(role)
        ? role
        : ROLES.EMPLOYEE;

      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: normalizedRole,
        isVerified: false,
      });

      const verifyToken = jwt.sign(
        { userId: user._id },
        process.env.EMAIL_VERIFY_SECRET,
        { expiresIn: "1d" },
      );

      await sendEmailService.sendVerificationEmail(email, verifyToken);

      res.status(201).json({
        success: true,
        message: "Registered successfully. Verify your email.",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (err) {
      console.error("Register Error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }

  // SEND EMAIL //
  async sendVerificationEmail(email, token) {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const url = `${process.env.FRONTEND_URL}/verify/${token}`;

    await transporter.sendMail({
      to: email,
      subject: "Verify Your Account",
      html: `
        <h3>Welcome</h3>
        <p>Click below to verify:</p>
        <a href="${url}">${url}</a>
      `,
    });
  }

  // VERIFY EMAIL //
  async verifyEmail(req, res) {
    try {
      const { token } = req.params;

      const decoded = jwt.verify(token, process.env.EMAIL_VERIFY_SECRET);

      const user = await User.findByIdAndUpdate(
        decoded.userId,
        { isVerified: true },
        { new: true },
      );

      if (!user) {
        return res.status(404).send("User not found");
      }

      res.send("<h2>Email verified. You can login now.</h2>");
    } catch (err) {
      res.status(400).send("Invalid or expired token");
    }
  }

  // LOGIN //
  async login(req, res) {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      if (!user.isVerified) {
        return res.status(403).json({
          success: false,
          message: "Verify email first",
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Invalid password",
        });
      }

      const payload = {
        userId: user._id,
        role: user.role,
        name: user.name,
      };


      // Access Token (15 min)
      const accessToken = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET_KEY,
        { expiresIn: "15m" },
      );

      // Refresh Token (7 days)
      const refreshToken = jwt.sign(
        { userId: user._id },
        process.env.REFRESH_TOKEN_SECRET_KEY,
        { expiresIn: "7d" },
      );

      await Token.create({
        userId: user._id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      // Set cookies
      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        success: true,
        message: "Login successful",
        accessToken,
        user: {
          id: user._id,
          name: user.name,
          role: user.role,
        },
      });
    } catch (err) {
      console.error("Login Error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }

  // REFRESH TOKEN //
async refresh(req, res) {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ success: false, message: "No refresh token" });
    }

    // 1. Verify it exists in our Database
    const tokenDoc = await Token.findOne({ token: refreshToken });
    if (!tokenDoc) {
      return res.status(403).json({ success: false, message: "Invalid refresh token" });
    }

    // 2. Verify JWT signature and expiry
    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET_KEY
    );

    // 3. Get fresh user data (to ensure role is up to date)
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    // 4. Generate new Access Token
    const newAccessToken = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "15m" }
    );

    res.json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (err) {
    console.error("Refresh Error:", err);
    // Cleanup on failure
    res.clearCookie("refreshToken");
    res.status(403).json({
      success: false,
      message: "Invalid or expired session",
    });
  }
}

  // LOGOUT //
  async logout(req, res) {
    try {
      const refreshToken = req.cookies?.refreshToken;

      if (refreshToken) {
        await Token.deleteOne({ token: refreshToken });
      }

      res.clearCookie("refreshToken");

      res.json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (err) {
      console.error("Logout Error:", err);
      res.status(500).json({
        success: false,
        message: "Logout failed",
      });
    }
  }

  // GET ME //
  async getMe(req, res) {
    const user = await User.findById(req.user.id).select(
      "-password -refreshToken",
    );
    res.json({ success: true, data: user });
  }

  // DASHBOARD //
  async dashboard(req, res) {
    res.json({
      success: true,
      message: `Welcome to the dashboard, ${req.user.name}`,
      role: req.user.role,
    });
  }

  // EMPLOYEE DASHBOARD //
  async employeeDashboard(req, res) {
    res.json({
      success: true,
      message: `Welcome to Employee dashboard, ${req.user.name}`,
      role: req.user.role,

    });
  }

  // CREATE EMPLOYEE //
  async createEmployee(req, res) {
    if (![ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Not authorized to create employees" });
    }

    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: "User with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const employee = await User.create({
      name,
      email,
      password: hashedPassword,
      role: ROLES.EMPLOYEE,
      isVerified: true,
    });

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      data: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
      },
    });
  }

    // ALL EMPLOYEE //
  async getEmployee(req, res) {
    try {
      const data = await User.find();
      console.log("Usersfetched : ", data.length);

      return res.status(201).json({
        success: true,
        message: "Employee List",
        total: data.length,
        data: data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // UPDATE EMPLOYEE //
  async updateEmployee(req, res) {
    const { id } = req.params;

    if (![ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Not authorized to update users" });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }
    if (
      req.user.role === ROLES.ADMIN &&
      targetUser.role === ROLES.SUPER_ADMIN
    ) {
      return res.status(403).json({ message: "Hierarchy violation" });
    }

    const payload = { ...req.body };
    if (req.user.role === ROLES.ADMIN && payload.role === ROLES.SUPER_ADMIN) {
      return res
        .status(403)
        .json({ message: "Cannot assign SUPER_ADMIN role" });
    }

    const updatedUser = await User.findByIdAndUpdate(id, payload, {
      new: true,
    }).select("-password -refreshToken");

    res.json({
      success: true,
      message: "User updated successfully",
      data: updatedUser,
    });
  }

  // DELETE EMPLOYEE //
  async deleteEmployee(req, res) {
    const { id } = req.params;

    if (![ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete users" });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }
    if (
      req.user.role === ROLES.ADMIN &&
      targetUser.role === ROLES.SUPER_ADMIN
    ) {
      return res.status(403).json({ message: "Hierarchy violation" });
    }

    await User.findByIdAndDelete(id);

    res.json({ success: true, message: "User deleted successfully" });
  }
}

module.exports = new AuthController();
