const mongoose = require("mongoose");

const users = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    fullName: {
        type: String,
        required: true,
        trim: true
    },
    phoneNumber: {
        type: String,
        required: false
    },
    companyName: {
        type: String,
        required: false
    },
    role: {
        type: String,
        required: false,
        default: 'user'
    },
    comments: {
        type: String,
        required: false
    },
    authProvider: {
        type: String,
        required: false,
        default: 'local'
    },
    googleId: {
        type: String,
        required: false
    },
    avatar: {
        type: String,
        required: false
    },
    lastLogin: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
})

module.exports = mongoose.model("Users", users)