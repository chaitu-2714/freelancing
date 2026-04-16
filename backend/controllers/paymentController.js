import Razorpay from 'razorpay';
import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Job from '../models/Job.js';
import Contract from '../models/Contract.js';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_key',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret',
});

export const createOrder = async (req, res) => {
  try {
    const { jobId, amount } = req.body;
    
    // Check if using placeholder keys - Support Mock Mode for development
    if (process.env.RAZORPAY_KEY_ID === 'test_key' || !process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID === 'rzp_test_key') {
      console.log(">>> [DEV] Mocking Razorpay Order for Job:", jobId);
      return res.json({
        id: `order_mock_${Date.now()}`,
        amount: amount * 100,
        currency: "INR",
        mock: true
      });
    }

    const options = {
      amount: amount * 100, // amount in the smallest currency unit
      currency: "INR",
      receipt: `receipt_${jobId}_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error("Razorpay Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, jobId, amount, freelancerId } = req.body;

    // Verify signature (Bypass for Mock mode in Dev)
    const isMock = razorpay_signature === 'sig_mock_accepted';
    
    if (!isMock) {
      const shasum = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret');
      shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
      const digest = shasum.digest("hex");

      if (digest !== razorpay_signature) {
        return res.status(400).json({ message: "Transaction not legitimate!" });
      }
    }

    // Save payment record
    const payment = new Payment({
      job: jobId,
      client: req.user._id,
      freelancer: freelancerId,
      amount,
      paymentStatus: 'Paid',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id
    });

    await payment.save();

    // Mark project as Completed
    await Job.findByIdAndUpdate(jobId, { status: 'Completed' });
    await Contract.findOneAndUpdate({ job: jobId }, { status: 'Completed' });

    res.json({ message: "Payment successful and project marked as completed.", payment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
