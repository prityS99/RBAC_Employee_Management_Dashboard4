const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { 
        type: String, 
        enum: ['super_admin', 'admin', 'manager', 'employee'], 
        default: 'employee' 
    },
    isVerified: { type: Boolean, default: false },
    verificationToken: String,
    refreshToken: String, 
    isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('user', UserSchema);