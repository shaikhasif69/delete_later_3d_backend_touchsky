const userModel = require("../model/users.model")
const { generateTokens } = require('../controller/auth.controller')
const { generateHashedPassword, comparePassword } = require('../lib/auth')

module.exports = async (fastify) => {
    fastify.post("/register", async (req, reply) => {
        try {
            const { email, username, password, confirmPassword, fullName } = req.body

            if (!email || !username || !password || !confirmPassword || !fullName) {
                return reply.code(400).send({
                    success: false,
                    message: "All fields are required"
                })
            }

            if (password !== confirmPassword) {
                return reply.code(400).send({
                    success: false,
                    message: "Passwords do not match"
                })
            }

            if (password.length < 6) {
                return reply.code(400).send({
                    success: false,
                    message: "Password must be at least 6 characters long"
                })
            }

            const existingUser = await userModel.findOne({
                $or: [{ email }, { username: username.toLowerCase() }]
            })

            if (existingUser) {
                if (existingUser.email === email) {
                    return reply.code(400).send({
                        success: false,
                        message: "Email already exists. Please login instead."
                    })
                }
                if (existingUser.username === username.toLowerCase()) {
                    return reply.code(400).send({
                        success: false,
                        message: "Username already exists. Please choose a different username."
                    })
                }
            }

            const hashedPassword = await generateHashedPassword(password)

            const newUser = new userModel({
                email,
                username: username.toLowerCase(),
                password: hashedPassword,
                fullName: fullName.trim(),
                authProvider: 'local'
            })

            await newUser.save()

            const tokens = generateTokens(newUser)

            return reply.code(201).send({
                success: true,
                message: "Registration successful!",
                authorization: {
                    token: tokens.accessToken,
                    type: "Bearer",
                    expiresIn: "1d"
                },
                user: {
                    id: newUser._id,
                    email: newUser.email,
                    username: newUser.username,
                    fullName: newUser.fullName
                }
            })

        } catch (err) {
            console.error('Registration error:', err)
            return reply.code(500).send({
                success: false,
                message: "Registration failed. Please try again."
            })
        }
    })

    fastify.post("/login", async (req, reply) => {
        try {
            const { emailOrUsername, password } = req.body

            if (!emailOrUsername || !password) {
                return reply.code(400).send({
                    success: false,
                    message: "Email/Username and password are required"
                })
            }

            const user = await userModel.findOne({
                $or: [
                    { email: emailOrUsername },
                    { username: emailOrUsername.toLowerCase() }
                ]
            })

            if (!user) {
                return reply.code(400).send({
                    success: false,
                    message: "Invalid credentials"
                })
            }

            const isPasswordValid = await comparePassword(password, user.password)

            if (!isPasswordValid) {
                return reply.code(400).send({
                    success: false,
                    message: "Invalid credentials"
                })
            }

            user.lastLogin = new Date()
            await user.save()

            const tokens = generateTokens(user)

            return reply.code(200).send({
                success: true,
                message: "Login successful!",
                authorization: {
                    token: tokens.accessToken,
                    type: "Bearer",
                    expiresIn: "1d"
                },
                user: {
                    id: user._id,
                    email: user.email,
                    username: user.username,
                    fullName: user.fullName,
                    avatar: user.avatar
                }
            })

        } catch (err) {
            console.error('Login error:', err)
            return reply.code(500).send({
                success: false,
                message: "Login failed. Please try again."
            })
        }
    })

    fastify.get("/profile", {
        preHandler: async (request, reply) => {
            try {
                await request.jwtVerify()
            } catch (err) {
                reply.send(err)
            }
        }
    }, async (req, reply) => {
        try {
            const user = await userModel.findById(req.user.id).select('-password')
            
            if (!user) {
                return reply.code(404).send({
                    success: false,
                    message: "User not found"
                })
            }

            return reply.code(200).send({
                success: true,
                user: {
                    id: user._id,
                    email: user.email,
                    username: user.username,
                    fullName: user.fullName,
                    avatar: user.avatar,
                    phoneNumber: user.phoneNumber,
                    companyName: user.companyName,
                    lastLogin: user.lastLogin,
                    createdAt: user.createdAt
                }
            })

        } catch (err) {
            console.error('Profile error:', err)
            return reply.code(500).send({
                success: false,
                message: "Failed to fetch profile"
            })
        }
    })

    fastify.post("/logout", async (req, reply) => {
        return reply.code(200).send({
            success: true,
            message: "Logged out successfully"
        })
    })
}