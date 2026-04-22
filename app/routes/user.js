const express = require("express");
const authCheck = require("../middleware/auth");
const authController = require("../controller/authController");
const checkPermission = require("../middleware/checkPermission");
const authorizeRoles = require("../middleware/roleMiddleware");
const router = express.Router();

// AUTH //
router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/verify/:token", authController.verifyEmail);
router.get("/dashboard", authCheck, authorizeRoles("super_admin", "admin", "manager"), authController.dashboard);
router.get("/employee/dashboard", authCheck, authorizeRoles("employee"), authController.employeeDashboard);
router.get("/getme", authCheck, authController.getMe);
router.post("/refresh", authController.refresh);
router.post("/logout", authCheck, authController.logout);

//  EMPLOYEE - ROLES //
router.post("/create/employees", authCheck, authController.createEmployee);
router.get("/employees", authController.getEmployee);
router.put("/employees/:id", authCheck, authController.updateEmployee);
router.delete("/employees/:id", authCheck, authController.deleteEmployee);


module.exports = router;
