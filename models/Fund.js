const mongoose = require('mongoose')

const FundSchema = new mongoose.Schema(
	{
		school: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'School',
			required: true
		},

		date: {
			type: Date,
			required: true,
			default: Date.now
		},

		balvatika_1_5_students: {
			type: Number,
			required: true,
			default: 0
		},

		sixToEight_students: {
			type: Number,
			required: true,
			default: 0
		},

		balvatika_1_5_fund: {
			type: Number,
			required: true,
			default: 0
		},

		sixToEight_fund: {
			type: Number,
			required: true,
			default: 0
		},

		totalFund: {
			type: Number,
			required: true,
			default: 0
		}
	},
	{ timestamps: true }
)

module.exports = mongoose.model('Fund', FundSchema)
