import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    priceAtPurchase: { type: Number, required: true, min: 0.01 },
  }],
  totalAmount: { type: Number, required: true, min: 0.01 },
  stripePaymentIntentId: { type: String, required: true, unique: true, index: true },
  checkoutKey: { type: String, default: undefined },
  status: { type: String, enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'], default: 'pending', index: true },
}, { timestamps: true });

orderSchema.index({ user: 1, checkoutKey: 1 }, {
  unique: true,
  partialFilterExpression: { checkoutKey: { $type: 'string' } },
});

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
