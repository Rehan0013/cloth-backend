const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    image_url: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    sizes: [{ type: String }],     // e.g. ["S","M","L","XL"]
    color: { type: String },       // simple text for now
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
