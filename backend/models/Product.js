import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  price: { type: Number, required: true, min: 0.01 },
  category: { type: String, enum: ['PC', 'Tablette', 'Fourniture'], required: true },
  stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  imageUrl: { type: String, default: '' },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
