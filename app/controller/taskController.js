const mongoose = require("mongoose");
const Task = require("../models/task");
const rolesConfig = require("../config/roles.json");
const User = require("../models/user");

function can(user, permission) {
  const roleCfg = rolesConfig.roles?.[user.role] || {};
  const perms = roleCfg.permissions || [];
  return perms.includes(permission);
}

class TaskController {
  // CREATE TASK //

  async createTask(req, res) {
    if (!can(req.user, "create_task")) {
      return res
        .status(403)
        .json({ message: "Not authorized to create tasks" });
    }

    const { title, description, priority, assignedTo, dueDate } = req.body;

    const task = new Task({
      title,
      description,
      priority,
      dueDate,
      assignedBy: req.user.id,
      // assignedTo:
      //   req.user.role === "admin" ||
      //   req.user.role === "super_admin" ||
      //   req.user.role === "manager"
      //     ? null
      //     : assignedTo,
      assignedTo: assignedTo || null,
      status: "Pending",
    });

    await task.save();
    res.status(201).json(task);
  }

  // ASSIGN TASKS //

  async assignTask(req, res) {
    try {
      const user = req.user;

      if (!can(user, "assign_task")) {
        return res.status(403).json({
          success: false,
          message: "Not authorized to assign tasks",
        });
      }

      const { id } = req.params;
      const { assignedTo } = req.body;

      // Validate task id
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID",
        });
      }

      const task = await Task.findById(id);
      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      // Manager restriction
      if (user.role === "manager" && task.assignedBy.toString() !== user.id) {
        return res.status(403).json({
          success: false,
          message: "Not authorized to assign this task",
        });
      }

      // Validate assignedTo
      if (!assignedTo || !mongoose.Types.ObjectId.isValid(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Valid assignedTo user ID is required",
        });
      }

      const assignedUser = await User.findById(assignedTo);
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          message: "Assigned user not found",
        });
      }

      // Optional: restrict assignment to employees only
      if (assignedUser.role !== "employee") {
        return res.status(403).json({
          success: false,
          message: "Tasks can only be assigned to employees",
        });
      }

      task.assignedTo = assignedTo;
      await task.save();

      res.status(200).json({
        success: true,
        message: "Task assigned successfully",
        task,
      });
    } catch (err) {
      console.log("Assign Task Error:", err);
      res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }


  // GET ALL TASKS //
  async getTasks(req, res) {
    const { role, id } = req.user;
    let query = {};

    if (role === "super_admin" || role === "admin") {
      if (!can(req.user, "view_all_tasks")) {
        return res
          .status(403)
          .json({ message: "Not authorized to view tasks" });
      }
      query = {};
    } else if (role === "manager") {
      if (!can(req.user, "view_own_created_tasks")) {
        return res
          .status(403)
          .json({ message: "Not authorized to view tasks" });
      }
      query = { assignedBy: id };
    } else if (role === "employee") {
      if (!can(req.user, "view_my_tasks")) {
        return res
          .status(403)
          .json({ message: "Not authorized to view tasks" });
      }
      query = { assignedTo: id };
    }

    const tasks = await Task.find(query).populate(
      "assignedTo assignedBy",
      "name email",
    );

   
  const totalTasks = await Task.countDocuments(query);

  res.json({
    success: true,
    totalTasks,
    tasks,
  }); res.json(tasks);
  }

  // GET TASK STATS BY EMPLOYEE //
  async getTaskStatsByEmployee(req, res) {
    const user = req.user;

    if (!["super_admin", "admin", "manager"].includes(user.role)) {
      return res.status(403).json({ message: "Not authorized to view stats" });
    }

    let match = {};
    if (user.role === "super_admin" || user.role === "admin") {
      match = {};
    } else if (user.role === "manager") {
      match = { assignedBy: user.id };
    }

    const stats = await Task.aggregate([
      // scope by role
      { $match: match },

      // LOOKUP //
      {
        $lookup: {
          from: "user",
          localField: "assignedTo",
          foreignField: "_id",
          as: "employee",
        },
      },
      {
        $unwind: {
          path: "$employee",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $group: {
          _id: "$employee._id",
          name: { $first: "$employee.name" },
          email: { $first: "$employee.email" },
          totalTasks: { $sum: 1 },
          pending: {
            $sum: {
              $cond: [{ $eq: ["$status", "Pending"] }, 1, 0],
            },
          },
          inProgress: {
            $sum: {
              $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0],
            },
          },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "Completed"] }, 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          employeeId: "$_id",
          name: 1,
          email: 1,
          totalTasks: 1,
          pending: 1,
          inProgress: 1,
          completed: 1,
        },
      },
    ]);

    res.json(stats);
  }

  // UPDATE TASK //
  async updateTask(req, res) {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const user = req.user;

    if (user.role === "employee") {
      if (!can(user, "update_task_status")) {
        return res
          .status(403)
          .json({ message: "Not authorized to update task" });
      }
      if (task.assignedTo?.toString() !== user.id) {
        return res.status(403).json({ message: "Not your task" });
      }
      task.status = req.body.status;
    } else if (user.role === "manager") {
      if (!can(user, "update_own_created_tasks")) {
        return res
          .status(403)
          .json({ message: "Not authorized to update task" });
      }
      if (task.assignedBy?.toString() !== user.id) {
        return res.status(403).json({ message: "Not your created task" });
      }
      Object.assign(task, req.body);
    } else if (user.role === "admin" || user.role === "super_admin") {
      if (!can(user, "update_any_task")) {
        return res
          .status(403)
          .json({ message: "Not authorized to update task" });
      }
      Object.assign(task, req.body);
    } else {
      return res.status(403).json({ message: "Not authorized to update task" });
    }

    await task.save();
    res.json(task);
  }

  // DELETE TASK //
  async deleteTask(req, res) {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const user = req.user;

    if (user.role === "admin" || user.role === "super_admin") {
      if (!can(user, "delete_any_task")) {
        return res
          .status(403)
          .json({ message: "Not authorized to delete tasks" });
      }
    } else if (user.role === "manager") {
      if (!can(user, "delete_own_created_tasks")) {
        return res
          .status(403)
          .json({ message: "Not authorized to delete tasks" });
      }
      if (task.assignedBy?.toString() !== user.id) {
        return res
          .status(403)
          .json({ message: "Not authorized to delete this task" });
      }
    } else {
      return res
        .status(403)
        .json({ message: "Not authorized to delete tasks" });
    }

    await task.remove();
    res.json({ message: "Task removed" });
  }
}
module.exports = new TaskController();
