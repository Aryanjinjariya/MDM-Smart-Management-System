const jwt = require('jsonwebtoken')
const config = require('config')

const User = require('../models/User')

module.exports = async function (req, res, next) {
	const token = req.header('x-auth-token')

	if (!token) {
		return res.status(401).json({ msg: 'No token, authorization denied' })
	}

	try {
		const jwtSecret =
			process.env.JWT_SECRET || require('config').get('jwtSecret')

		const decoded = jwt.verify(token, jwtSecret)

		// 🔥 Fetch full user from DB
		const user = await User.findById(decoded.user.id)

		if (!user) {
			return res.status(401).json({ msg: 'User not found' })
		}

		// 🔥 Attach school also
		req.user = {
			id: user._id,
			school: user.school
		}

		next()
	} catch (err) {
		res.status(401).json({ msg: 'Token is not valid' })
	}
}
