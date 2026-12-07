const mongoose = require('mongoose')

const schoolSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
			trim: true,
			unique: true
		},
		kendraNo: {
			type: String,
			trim: true,
			default: ''
		},
		address: {
			type: String,
			trim: true,
			default: ''
		},
		city: {
			type: String,
			trim: true,
			default: ''
		},
		district: {
			type: String,
			trim: true,
			default: ''
		},
		state: {
			type: String,
			trim: true,
			default: 'Gujarat'
		},
		pincode: {
			type: String,
			trim: true,
			default: ''
		},
		createdBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true
		},
		isActive: {
			type: Boolean,
			default: true
		}
	},
	{ timestamps: true }
)

module.exports = mongoose.model('School', schoolSchema)
