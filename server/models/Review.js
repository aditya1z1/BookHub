import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'BookListing', required: true, index: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, trim: true, maxlength: 2000, default: '' },
}, { timestamps: true })

reviewSchema.index({ listing: 1, buyer: 1 }, { unique: true })

export const Review = mongoose.model('Review', reviewSchema)
