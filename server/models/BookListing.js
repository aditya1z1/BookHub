import mongoose from 'mongoose'
import { bookConditions } from '../../src/data/categories.js'

const listingSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  author: { type: String, required: true, trim: true, maxlength: 120 },
  isbn: { type: String, trim: true, maxlength: 32, default: '' },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  className: { type: String, trim: true, maxlength: 40, default: '' },
  subject: { type: String, trim: true, maxlength: 100, default: '' },
  board: { type: String, trim: true, maxlength: 60, default: '' },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  coverImage: { type: String, required: true, trim: true, maxlength: 1000 },
  originalPrice: { type: Number, required: true, min: 0.01 },
  sellingPrice: { type: Number, required: true, min: 0.01 },
  condition: { type: String, enum: bookConditions, required: true },
  language: { type: String, required: true, trim: true, maxlength: 50 },
  quantity: { type: Number, required: true, min: 0, max: 10000, validate: Number.isInteger },
  publicationName: { type: String, trim: true, maxlength: 160, default: '' },
  availability: { type: String, enum: ['active', 'unavailable'], default: 'active', index: true },
  ratingAverage: { type: Number, min: 0, max: 5, default: 0 },
  reviewCount: { type: Number, min: 0, default: 0 },
}, { timestamps: true })

export const BookListing = mongoose.model('BookListing', listingSchema)
