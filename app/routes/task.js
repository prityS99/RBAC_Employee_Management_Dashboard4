const mongoose = require("mongoose");
const express = require("express");
const authCheck = require("../middleware/auth");
const checkPermission = require("../middleware/checkPermission");
const router = express.Router();
const taskController = require("../controller/taskController");

router.post(
  "/createtask",
  authCheck,
  checkPermission("create_task"),
  taskController.createTask,
);
router.patch(
  "/tasks/:id/assign",
  authCheck, checkPermission("assign_task"),
  taskController.assignTask,
);
router.get(
  "/alltask",
  authCheck,
  checkPermission("view_all_tasks"),
  taskController.getTasks,
);

router.get(
  "/lookup/alltask",
  authCheck,
  checkPermission("view_all_tasks"),
  taskController.getTaskStatsByEmployee,
);

router.put(
  "/updatetask",
  authCheck,
  checkPermission("update_any_task"),
  taskController.updateTask,
);
router.delete(
  "/deletetask",
  authCheck,
  checkPermission("delete_any_task"),
  taskController.deleteTask,
);

module.exports = router;
