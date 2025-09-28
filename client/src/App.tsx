import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./components/ui/card";

const products = [
  { id: 'prod-101', name: 'Laptop Pro', price: 75000, image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=2000&auto=format&fit=crop' },
  { id: 'prod-102', name: 'Mechanical Keyboard', price: 5000, image: 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?q=80&w=2000&auto=format&fit=crop' },
  { id: 'prod-103', name: 'Webcam 4K', price: 8000, image: 'https://imgs.search.brave.com/xsHDLBVdGfDtqtmsi-cG_nl9Tz0eQegSSBJ2_Q3n1EA/rs:fit:500:0:1:0/g:ce/aHR0cHM6Ly9tZWRp/YS5nZXR0eWltYWdl/cy5jb20vaWQvMTE4/Njg1NDE4NS9waG90/by93ZWJjYW0tb24t/dGhlLWNvbXB1dGVy/LW1vbml0b3IuanBn/P3M9NjEyeDYxMiZ3/PTAmaz0yMCZjPWIt/cDFTc2s2LWJDVndR/U2ZyUUpYcV9HVldr/UW9vcXk3V2pZYU9s/UjNWbFU9' },
];

declare global {
  interface Window {
    Razorpay: any;
  }
}

function App() {
  const [payingProductId, setPayingProductId] = useState<string | null>(null);

  const handlePayment = async (prodId: string) => {
    setPayingProductId(prodId);
    const toastId = toast.loading("Initializing payment...");

    try {
      //Create order on backend
      const orderRes = await fetch("http://localhost:3000/create-order", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prodId })
      });

      if (!orderRes.ok) {
        throw new Error("Failed to create order.");
      }

      const orderData = await orderRes.json();
      
      toast.dismiss(toastId);

      //Open Razorpay Checkout
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "My Store",
        description: "Test transaction",
        order_id: orderData.id,
        handler: async function (response: any) {
          const verificationToast = toast.loading("Verifying payment...");
          //Verify Payment on the backend
          const verifyRes = await fetch("http://localhost:3000/verify-payment", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            })
          });

          const verifyData = await verifyRes.json();
          toast.dismiss(verificationToast);

          if (verifyData.status === "success") {
            toast.success("Payment Successful!");
          } else {
            toast.error("Payment Verification Failed. Please contact support.");
          }
        },
        prefill: {
          name: "Test User",
          email: "test.user@example.com",
          contact: "9999999999"
        },
        notes: {
          address: "Test Corporate Office"
        },
        theme: {
          color: "#3399cc"
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response: any){
        toast.error(`Payment Failed: ${response.error.description}`);
      });
      rzp.open();

    } catch (error) {
      console.error("Payment process error:", error);
      toast.dismiss(toastId);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPayingProductId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 dark:text-white w-full flex flex-col items-center py-12">
      <div className="container mx-auto px-4">
        <h1 className="text-4xl font-bold text-center mb-2 text-gray-800 dark:text-white">Our Products</h1>
        <p className="text-center text-gray-600 dark:text-gray-300 mb-12">Select a product to purchase</p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.map((product) => (
            <Card key={product.id} className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="p-0">
                <img src={product.image} alt={product.name} className="w-full h-56 object-cover" />
              </CardHeader>
              <CardContent className="p-6">
                <CardTitle className="text-xl font-semibold mb-2">{product.name}</CardTitle>
                <p className="text-2xl font-bold text-gray-800 dark:text-white">
                  ₹{product.price.toLocaleString('en-IN')}
                </p>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full dark:border" 
                  onClick={() => handlePayment(product.id)}
                  disabled={payingProductId === product.id}
                >
                  {payingProductId === product.id ? 'Processing...' : 'Buy Now'}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

export default App;