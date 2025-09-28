import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

const products = [
  { id: 'prod-101', name: 'Laptop Pro', price: 75000 },
  { id: 'prod-102', name: 'Mechanical Keyboard', price: 5000 },
  { id: 'prod-103', name: 'Webcam 4K', price: 8000 },
];

var instance = new Razorpay({key_id: process.env.RAZORPAY_KEY_ID,key_secret: process.env.RAZORPAY_KEY_SECRET,});

app.post("/create-order", async (req, res) => {
  const { prodId } = req.body;
  const product = products.find(p => p.id === prodId);

  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const options = {
    amount: product.price * 100, // amount should have 2 zeroes in the end
    currency: "INR",
    receipt: `rcpid_${crypto.randomBytes(4).toString('hex')}`
  };

  try {
    const order = await instance.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    res.status(500).send("Error creating order");
  }
});

app.post("/verify-payment", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const secret = process.env.RAZORPAY_KEY_SECRET;

  const shasum = crypto.createHmac('sha256', secret);
  shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
  const generated_signature = shasum.digest('hex');

  if (generated_signature === razorpay_signature) {
    console.log("Payment verified successfully");
    res.json({ status: "success", orderId: razorpay_order_id, paymentId: razorpay_payment_id });
  } else {
    res.status(400).json({ status: "failure", message: "Payment verification failed" });
  }
});

app.listen(3000, () => {
  console.log("Server listening on port 3000");
});