const express = require('express')
const router = express.Router()
const auth = require('../../middleware/auth')
const User = require('../../models/User')

router.post('/calculate-fund', auth, async (req, res) => {
	try {
		const { balvatika_1_5 = 0, students6_8 = 0 } = req.body

		const user = await User.findById(req.user.id)

		if (!user || !user.school) {
			return res.status(400).json({
				message: 'No school assigned'
			})
		}

		// Fixed Rates
		const RATE_BALVATIKA_1_5 = 3.93
		const RATE_6_8 = 5.88

		// Calculate
		const fundBalvatika = Number(
			(balvatika_1_5 * RATE_BALVATIKA_1_5).toFixed(2)
		)

		const fund6_8 = Number((students6_8 * RATE_6_8).toFixed(2))

		const totalFund = Number((fundBalvatika + fund6_8).toFixed(2))

		res.json({
			balvatika_1_5: {
				students: balvatika_1_5,
				rate: RATE_BALVATIKA_1_5,
				totalFund: fundBalvatika
			},
			'6_8': {
				students: students6_8,
				rate: RATE_6_8,
				totalFund: fund6_8
			},
			totalFundPerDay: totalFund
		})
	} catch (err) {
		res.status(500).json({ message: 'Server Error' })
	}
})

module.exports = router
