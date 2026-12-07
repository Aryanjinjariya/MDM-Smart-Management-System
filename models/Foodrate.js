const mongoose = require('mongoose')

const foodRateSchema = new mongoose.Schema(
	{
		school: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'School',
			required: true,
			index: true
		},

		group: {
			type: String,
			enum: ['balvatika_1_5', '6_8'],
			required: true,
			trim: true
		},

		item: {
			type: String,
			enum: ['wheat', 'rice', 'dal', 'oil', 'chana'],
			required: true,
			trim: true,
			lowercase: true
		},

		// Grams required per beneficiary student
		gram_per_student: {
			type: Number,
			required: true,
			min: 0,
			validate: {
				validator: value =>
					Number.isFinite(value) &&
					Math.abs(value * 1000 - Math.round(value * 1000)) < 0.000001,
				message: 'Maximum 3 decimal places are allowed'
			}
		}
	},
	{ timestamps: true }
)

foodRateSchema.index({ school: 1, group: 1, item: 1 }, { unique: true })

module.exports = mongoose.model('Foodrate', foodRateSchema)
