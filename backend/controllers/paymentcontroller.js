const crypto   = require('crypto');
const { v4: uuidv4 } = require('uuid');
const razorpay = require('../config/razorpay');
const Order    = require('../models/order');
const Payment  = require('../models/payment');
const User     = require('../models/user');

// POST /api/payments/create-order
exports.createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', customerName, customerEmail, customerPhone, description } = req.body;
    if (!amount || amount < 1)
      return res.status(400).json({ success: false, message: 'Amount must be ≥ ₹1.' });

    const amountPaise = Math.round(amount * 100);
    const receipt     = `rcpt_${uuidv4().replace(/-/g,'').slice(0,16)}`;

    const rzpOrder = await razorpay.orders.create({ amount: amountPaise, currency, receipt });

    const order = await Order.create({
      merchant: req.user._id,
      razorpayOrderId: rzpOrder.id,
      amount: amountPaise,
      amountInRupees: amount,
      currency,
      receipt,
      customerName:  customerName  || '',
      customerEmail: customerEmail || '',
      customerPhone: customerPhone || '',
      description:   description   || '',
    });

    res.status(201).json({
      success: true,
      order:   { id: rzpOrder.id, amount: rzpOrder.amount, currency, receipt, dbId: order._id },
      key:     process.env.RAZORPAY_KEY_ID,
      prefill: { name: customerName || '', email: customerEmail || '', contact: customerPhone || '' },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/verify
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expected !== razorpay_signature)
      return res.status(400).json({ success: false, message: 'Signature verification failed!' });

    const rzpPay = await razorpay.payments.fetch(razorpay_payment_id);

    const order = await Order.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      { status: 'paid', paymentId: razorpay_payment_id, paymentMethod: rzpPay.method, paidAt: new Date() },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    const payment = await Payment.create({
      merchant:          order.merchant,
      order:             order._id,
      razorpayPaymentId: razorpay_payment_id,
      razorpayOrderId:   razorpay_order_id,
      razorpaySignature: razorpay_signature,
      amount:            rzpPay.amount,
      amountInRupees:    rzpPay.amount / 100,
      currency:          rzpPay.currency,
      method:            rzpPay.method,
      bank:              rzpPay.bank   || null,
      wallet:            rzpPay.wallet || null,
      vpa:               rzpPay.vpa    || null,
      email:             rzpPay.email  || '',
      contact:           rzpPay.contact|| '',
      fee:               rzpPay.fee    || 0,
      tax:               rzpPay.tax    || 0,
    });

    await User.findByIdAndUpdate(order.merchant, {
      $inc: { totalRevenue: order.amountInRupees, totalTransactions: 1 },
    });

    res.json({ success: true, message: 'Payment verified!', payment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/refund/:paymentId
exports.refundPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { amount, reason } = req.body;

    const payment = await Payment.findOne({ razorpayPaymentId: paymentId, merchant: req.user._id });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found.' });
    if (payment.status === 'refunded') return res.status(400).json({ success: false, message: 'Already refunded.' });

    const refundAmt = amount ? Math.round(amount * 100) : payment.amount;
    const refund    = await razorpay.payments.refund(paymentId, { amount: refundAmt, notes: { reason: reason || 'Merchant refund' } });

    payment.status = 'refunded';
    await payment.save();
    await Order.findOneAndUpdate({ razorpayOrderId: payment.razorpayOrderId }, { status: 'refunded', refundId: refund.id, refundedAt: new Date() });
    await User.findByIdAndUpdate(req.user._id, { $inc: { totalRevenue: -(refundAmt / 100) } });

    res.json({ success: true, message: 'Refund initiated!', refund: { id: refund.id, amount: refund.amount / 100, status: refund.status } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/
exports.getPayments = async (req, res) => {
  try {
    const page  = +req.query.page  || 1;
    const limit = +req.query.limit || 10;
    const skip  = (page - 1) * limit;
    const filter = { merchant: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.method) filter.method = req.query.method;

    const [payments, total] = await Promise.all([
      Payment.find(filter).populate('order', 'customerName customerEmail description').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Payment.countDocuments(filter),
    ]);
    res.json({ success: true, payments, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/orders
exports.getOrders = async (req, res) => {
  try {
    const page  = +req.query.page  || 1;
    const limit = +req.query.limit || 10;
    const skip  = (page - 1) * limit;
    const filter = { merchant: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const mid           = req.user._id;
    const now           = new Date();
    const startOfMonth  = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLast   = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLast     = new Date(now.getFullYear(), now.getMonth(), 0);
    const last30        = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [all, thisMonth, lastMonth, methods, daily, recent] = await Promise.all([
      Payment.aggregate([{ $match: { merchant: mid, status: 'captured' } }, { $group: { _id: null, total: { $sum: '$amountInRupees' }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $match: { merchant: mid, status: 'captured', createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$amountInRupees' }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $match: { merchant: mid, status: 'captured', createdAt: { $gte: startOfLast, $lte: endOfLast } } }, { $group: { _id: null, total: { $sum: '$amountInRupees' }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $match: { merchant: mid, status: 'captured' } }, { $group: { _id: '$method', total: { $sum: '$amountInRupees' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
      Payment.aggregate([{ $match: { merchant: mid, status: 'captured', createdAt: { $gte: last30 } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$amountInRupees' }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Payment.find({ merchant: mid }).populate('order', 'customerName customerEmail description').sort({ createdAt: -1 }).limit(5),
    ]);

    const thisRev  = thisMonth[0]?.total || 0;
    const lastRev  = lastMonth[0]?.total || 0;
    const growth   = lastRev > 0 ? +(((thisRev - lastRev) / lastRev) * 100).toFixed(1) : 100;

    res.json({
      success: true,
      analytics: {
        totalRevenue:          all[0]?.total || 0,
        totalTransactions:     all[0]?.count || 0,
        thisMonthRevenue:      thisRev,
        thisMonthTransactions: thisMonth[0]?.count || 0,
        lastMonthRevenue:      lastRev,
        growth,
        methodBreakdown:       methods,
        dailyRevenue:          daily,
        recentPayments:        recent,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/webhook  (no auth — Razorpay calls this)
exports.webhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (secret) {
      const sig      = req.headers['x-razorpay-signature'];
      const expected = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body)).digest('hex');
      if (expected !== sig) return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const { event, payload } = req.body;
    const entity = payload?.payment?.entity;
    console.log(`📡 Webhook: ${event}`);

    if (event === 'payment.captured' && entity)
      await Order.findOneAndUpdate({ razorpayOrderId: entity.order_id }, { status: 'paid', paymentId: entity.id, paidAt: new Date() });

    if (event === 'payment.failed' && entity)
      await Order.findOneAndUpdate({ razorpayOrderId: entity.order_id }, { status: 'failed' });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};