import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const addressSchema = new mongoose.Schema({
  label: { type: String, trim: true, maxlength: 40, default: 'Home' },
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  phoneNumber: { type: String, required: true, trim: true, maxlength: 20 },
  line1: { type: String, required: true, trim: true, maxlength: 180 },
  line2: { type: String, trim: true, maxlength: 180, default: '' },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  state: { type: String, required: true, trim: true, maxlength: 100 },
  postalCode: { type: String, required: true, trim: true, maxlength: 20 },
  country: { type: String, required: true, trim: true, maxlength: 80, default: 'United States' },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true })

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  phoneNumber: { type: String, required: true, trim: true, maxlength: 20 },
  address: { type: String, trim: true, maxlength: 300, default: '' },
  savedAddresses: { type: [addressSchema], default: [] },
  password: { type: String, required: true, minlength: 10, select: false },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer', immutable: true },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
}, { timestamps: true })

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 12)
})

userSchema.methods.verifyPassword = function verifyPassword(candidate) {
  return bcrypt.compare(candidate, this.password)
}

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return { id: this._id.toString(), fullName: this.fullName, email: this.email, phoneNumber: this.phoneNumber, role: this.role }
}

export const User = mongoose.model('User', userSchema)
