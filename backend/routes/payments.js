const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    merchant:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order:              { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    razorpayPaymentId:  { type: String, required: true, unique: true },
    razorpayOrderId:    { type: String, required: true },
    razorpaySignature:  { type: String, required: true },
    amount:             { type: Number, required: true },   // paise
    amountInRupees:     { type: Number, required: true },
    currency:           { type: String, default: 'INR' },
    status:             { type: String, enum: ['captured','failed','refunded'], default: 'captured' },
    method:             { type: String, default: 'card' },
    bank:               { type: String, default: null },
    wallet:             { type: String, default: null },
    vpa:                { type: String, default: null },
    email:              { type: String, default: '' },
    contact:            { type: String, default: '' },
    fee:                { type: Number, default: 0 },
    tax:                { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);