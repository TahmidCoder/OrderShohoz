import mongoose from 'mongoose';

const FormSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a form title'],
    trim: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    default: null
  },
  productName: {
    type: String,
    trim: true
  },
  productDescription: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    default: 0
  },
  slug: {
    type: String,
    unique: true,
    trim: true,
    lowercase: true
  },
  fields: [{
    type: {
      type: String,
      enum: ['text', 'textarea', 'number', 'email', 'name', 'phone', 'address', 'title', 'dropdown', 'checkbox', 'quantity','product'],
      required: true
    },
    label: {
      type: String,
      required: true
    },
    placeholder: {
      type: String,
      default: ''
    },
    options: [{
      type: String
    }],
    required: {
      type: Boolean,
      default: true
    },
    order: {
      type: Number,
      required: true
    },

  }],
  deliveryCharges: {
    insideCity: {
      type: Number,
      default: 0
    },
    outsideCity: {
      type: Number,
      default: 0
    }
  },
  images: [{
    type: String
  }],
  settings: {
    paymentMethods: {
      cod: {
        enabled: { type: Boolean, default: true },
        description: { type: String, default: '' }
      }
    },
    whatsapp: {
      enabled: { type: Boolean, default: false },
      number: String
    },
    invoice: {
      enabled: { type: Boolean, default: false }
    },
    initialStock: {
      type: Number,
      default: null
    },
    stockLimit: {
      type: Number,
      default: null
    },
    flashSale: {
      enabled: { type: Boolean, default: false },
      endDate: Date
    },
    customMessage: String,
    importantNote: {
      type: String,
      default: 'Our representative will call you within 24 hours to confirm your order. Please ensure to pick up the call, or the order may be cancelled.'
    }
  },
  views: {
    type: Number,
    default: 0
  },
  viewVisitors: [{
    visitorId: { type: String, required: true },
    lastViewedAt: { type: Date, required: true }
  }],
  isEnabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Generate slug from title
FormSchema.pre('save', async function() {
  if (!this.isModified('title')) {
    return;
  }
  
  const baseSlug = this.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  
  let slug = baseSlug;
  let counter = 1;
  
  while (await this.constructor.findOne({ slug, _id: { $ne: this._id } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  
  this.slug = slug;
});

export default mongoose.models.Form || mongoose.model('Form', FormSchema);
