const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    merchant:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    razorpayOrderId:{ type: String, required: true, unique: true },
    amount:         { type: Number, required: true },   // paise
    amountInRupees: { type: Number, required: true },
    currency:       { type: String, default: 'INR' },
    receipt:        { type: String, required: true },
    status:         { type: String, enum: ['created','attempted','paid','failed','refunded'], default: 'created' },
    customerName:   { type: String, default: '' },
    customerEmail:  { type: String, default: '' },
    customerPhone:  { type: String, default: '' },
    description:    { type: String, default: '' },
    notes:          { type: mongoose.Schema.Types.Mixed, default: {} },
    paymentId:      { type: String, default: null },
    paymentMethod:  { type: String, default: null },
    paidAt:         { type: Date,   default: null },
    refundId:       { type: String, default: null },
    refundedAt:     { type: Date,   default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);