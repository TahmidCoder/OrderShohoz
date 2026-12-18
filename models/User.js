import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    trim: true
  },
  bkashNumber: {
    type: String,
    trim: true
  },
  shopName: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
    required: [true, 'Please provide a unique shop name']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false
  },
  plan: {
    type: String,
    enum: ['free', 'pro'],
    default: 'free'
  },
  planExpiresAt: {
    type: Date,
    default: null
  },
  planStartedAt: {
    type: Date,
    default: null
  },
  trialStartedAt: {
    type: Date,
    default: null
  },
  trialExpiresAt: {
    type: Date,
    default: null
  },

  branding: {
    businessName: String,
    logo: String,
    primaryColor: { type: String, default: '#2563eb' }
  },
  lowStockThreshold: {
    type: Number,
    default: 20
  }
}, {
  timestamps: true
});

// Hash password before saving
UserSchema.pre('save', async function() {
  if (!this.isModified('password')) {
    return;
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare password
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.models.User || mongoose.model('User', UserSchema);
