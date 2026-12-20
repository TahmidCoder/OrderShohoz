import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema({
  formId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Form',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    default: null
  },
  customerData: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'delivered', 'cancelled'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    required: true
  },
  deliveryCharge: {
    type: Number,
    default: 0
  },
  invoiceUrl: {
    type: String,
    default: null
  },
  totalAmount: {
    type: Number,
    default: 0
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1
  },
  isEdited: {
    type: Boolean,
    default: false
  },
  stockDeducted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

OrderSchema.index({ userId: 1, formId: 1, createdAt: -1 });
OrderSchema.index({ userId: 1, status: 1, createdAt: -1 });
OrderSchema.index({ formId: 1, createdAt: -1 });

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
