const jwt = require('jsonwebtoken');
const env = require('../config/env');

exports.signToken = (user) => jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
exports.verifyToken = (token) => jwt.verify(token, env.jwtSecret);
