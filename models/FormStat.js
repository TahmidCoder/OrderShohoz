import mongoose from 'mongoose';

const FormStatSchema = new mongoose.Schema({
  formId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Form',
    required: true
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true
  },
  views: {
    type: Number,
    default: 0
  },
  uniqueViews: {
    type: Number,
    default: 0
  },
  clicks: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound index for efficient searching
FormStatSchema.index({ formId: 1, date: 1 }, { unique: true });

export default mongoose.models.FormStat || mongoose.model('FormStat', FormStatSchema);
