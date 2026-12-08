const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'],
    },
    // select:false keeps the hash out of every query unless asked for with .select('+password')
    password: { type: String, required: [true, 'Password is required'], select: false },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: { values: ['customer', 'agent', 'admin'], message: 'Role {VALUE} is not allowed' },
      default: 'customer',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Customer', customerSchema);
