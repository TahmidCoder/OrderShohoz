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
  paymentDetails: {
    trxId: String,
    phoneNumber: String
  },
  isEdited: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
