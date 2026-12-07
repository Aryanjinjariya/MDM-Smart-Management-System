const mongoose = require('mongoose')

const stockSchema = new mongoose.Schema(
	{
		school: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'School',
			required: true
		},

		// Month for which stock is maintained
		month: {
			type: String,
			required: true,
			match: /^\d{4}-(0[1-9]|1[0-2])$/
		},

		// Group
		group: {
			type: String,
			enum: ['balvatika_1_5', '6_8'],
			required: true
		},

		// Food item
		item: {
			type: String,
			enum: ['wheat', 'rice', 'dal', 'oil', 'chana'],
			required: true
		},

		// All quantity is stored in grams
		opening: {
			type: Number,
			default: 0,
			min: 0
		},

		received: {
			type: Number,
			default: 0,
			min: 0
		},

		// opening + received
		total: {
			type: Number,
			default: 0,
			min: 0
		},

		// Automatically increased from daily entries
		used: {
			type: Number,
			default: 0,
			min: 0
		},

		// total - used
		closing: {
			type: Number,
			default: 0,
			min: 0
		}
	},
	{
		timestamps: true
	}
)

// One stock record for each school + month + group + item
stockSchema.index({ school: 1, month: 1, item: 1, group: 1 }, { unique: true })

module.exports = mongoose.model('Stock', stockSchema)
