const Joi = require("joi");

const UserValidation = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid("super_admin", "admin", "manager", "employee")
});

module.exports = UserValidation;