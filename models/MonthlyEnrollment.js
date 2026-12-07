const mongoose = require('mongoose')

const CategorySchema = new mongoose.Schema(
	{
		sc_boy: { type: Number, default: 0, min: 0 },
		sc_girl: { type: Number, default: 0, min: 0 },
		st_boy: { type: Number, default: 0, min: 0 },
		st_girl: { type: Number, default: 0, min: 0 },
		obc_boy: { type: Number, default: 0, min: 0 },
		obc_girl: { type: Number, default: 0, min: 0 },
		other_boy: { type: Number, default: 0, min: 0 },
		other_girl: { type: Number, default: 0, min: 0 },
		total_boy: { type: Number, default: 0, min: 0 },
		total_girl: { type: Number, default: 0, min: 0 },
		total: { type: Number, default: 0, min: 0 }
	},
	{ _id: false }
)

const MonthlyEnrollmentSchema = new mongoose.Schema(
	{
		school: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'School',
			required: true
		},

		month: {
			type: String,
			required: true,
			match: /^\d{4}-(0[1-9]|1[0-2])$/
		},

		balvatika_total: {
			type: CategorySchema,
			default: () => ({})
		},

		class1_5_total: {
			type: CategorySchema,
			default: () => ({})
		},

		class6_8_total: {
			type: CategorySchema,
			default: () => ({})
		}
	},
	{ timestamps: true }
)

const calculateTotals = category => {
	const boyFields = ['sc_boy', 'st_boy', 'obc_boy', 'other_boy']
	const girlFields = ['sc_girl', 'st_girl', 'obc_girl', 'other_girl']

	category.total_boy = boyFields.reduce(
		(sum, field) => sum + Number(category[field] || 0),
		0
	)

	category.total_girl = girlFields.reduce(
		(sum, field) => sum + Number(category[field] || 0),
		0
	)

	category.total = category.total_boy + category.total_girl
}

MonthlyEnrollmentSchema.pre('validate', function () {
	;['balvatika_total', 'class1_5_total', 'class6_8_total'].forEach(field => {
		if (this[field]) calculateTotals(this[field])
	})
})

MonthlyEnrollmentSchema.index({ school: 1, month: 1 }, { unique: true })

module.exports = mongoose.model('MonthlyEnrollment', MonthlyEnrollmentSchema)
