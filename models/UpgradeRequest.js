import mongoose from 'mongoose';

const UpgradeRequestSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  trxId: {
    type: String,
    required: true
  },
  refCode: {
    type: String,
    required: true
  },

  amount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminNote: {
    type: String,
    default: ''
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  processedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for faster queries
UpgradeRequestSchema.index(
  { userId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'pending' }
  }
);
UpgradeRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.UpgradeRequest || mongoose.model('UpgradeRequest', UpgradeRequestSchema);
