import React, { useState } from 'react';
import { FaCreditCard, FaWallet, FaCheckCircle } from 'react-icons/fa';
import Swal from 'sweetalert2';

const Payment = () => {
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    if (!amount || amount <= 0) {
      Swal.fire('Error', 'Please enter valid amount', 'error');
      return;
    }

    setLoading(true);
    
    // Demo payment simulation
    setTimeout(() => {
      const success = Math.random() > 0.1; // 90% success rate
      
      if (success) {
        Swal.fire({
          icon: 'success',
          title: 'Payment Successful!',
          text: `₹${amount} has been added to your wallet`,
          confirmButtonColor: '#0f7a4a'
        });
        
        // Update local balance (demo)
        const currentBalance = parseFloat(localStorage.getItem('demoBalance') || '0');
        localStorage.setItem('demoBalance', (currentBalance + parseFloat(amount)).toString());
        
        setAmount('');
      } else {
        Swal.fire('Payment Failed', 'Please try again', 'error');
      }
      setLoading(false);
    }, 2000);
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-xl shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Add Money</h2>
        <p className="text-gray-600">Demo Payment System</p>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Payment Method
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setPaymentMethod('card')}
            className={`p-3 rounded-lg border-2 flex items-center justify-center gap-2 ${
              paymentMethod === 'card' 
                ? 'border-[#0f7a4a] bg-green-50' 
                : 'border-gray-200'
            }`}
          >
            <FaCreditCard />
            <span>Card</span>
          </button>
          <button
            onClick={() => setPaymentMethod('wallet')}
            className={`p-3 rounded-lg border-2 flex items-center justify-center gap-2 ${
              paymentMethod === 'wallet' 
                ? 'border-[#0f7a4a] bg-green-50' 
                : 'border-gray-200'
            }`}
          >
            <FaWallet />
            <span>Wallet</span>
          </button>
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Amount (₹)
        </label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Enter amount"
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0f7a4a] focus:border-transparent"
        />
      </div>

      <div className="mb-6">
        <div className="grid grid-cols-4 gap-2">
          {[100, 500, 1000, 2000].map((preset) => (
            <button
              key={preset}
              onClick={() => setAmount(preset.toString())}
              className="p-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              ₹{preset}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={handlePayment}
        disabled={loading || !amount}
        className="w-full bg-[#0f7a4a] text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
        ) : (
          <>
            <FaCheckCircle />
            Pay ₹{amount || '0'}
          </>
        )}
      </button>

      <div className="mt-4 text-center text-sm text-gray-500">
        <p>🔒 This is a demo payment system</p>
        <p>No real money will be charged</p>
      </div>
    </div>
  );
};

export default Payment;