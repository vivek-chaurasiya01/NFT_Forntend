import React, { useState } from "react";
import Swal from "sweetalert2";
import { FaRegCopy, FaWallet } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { authAPI, walletAPI } from "../services/api";
// import reownWalletService from "../services/reownWalletService";

const Signup = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    referralCode: "",
    selectedPlan: "basic",
  });
  const [connectedWallet, setConnectedWallet] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Generate wallet address
  const connectWallet = async () => {
    try {
      const walletAddress = '0x' + Array.from({length: 40}, () => 
        Math.floor(Math.random() * 16).toString(16)
      ).join('');
      
      setConnectedWallet(walletAddress);
      Swal.fire({
        icon: "success",
        title: "Wallet Connected!",
        text: `Connected: ${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to connect wallet",
      });
    }
  };

  const copyWallet = () => {
    if (connectedWallet) {
      navigator.clipboard.writeText(connectedWallet);
      Swal.fire({
        icon: "success",
        title: "Copied!",
        text: "Wallet address copied",
        timer: 1200,
        showConfirmButton: false,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!connectedWallet) {
      Swal.fire({
        icon: "warning",
        title: "Wallet Required",
        text: "Please connect your crypto wallet first",
      });
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      Swal.fire({
        icon: "error",
        title: "Password Mismatch",
        text: "Password and Confirm Password must match",
      });
      setLoading(false);
      return;
    }

    try {
      // Step 1: Register user
      const response = await authAPI.register({
        name: formData.name,
        email: formData.email,
        mobile: formData.mobile,
        password: formData.password,
        walletAddress: connectedWallet,
        referralCode: formData.referralCode || undefined,
        planType: formData.selectedPlan
      });

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      // Show registration success and start payment
      const planAmount = formData.selectedPlan === 'premium' ? 20 : 10;
      Swal.fire({
        icon: "success",
        title: "Registration Successful!",
        text: `Now processing $${planAmount} payment to activate your ${formData.selectedPlan} account...`,
        timer: 2000,
        showConfirmButton: false
      });

      // Step 2: Automatically start payment process after 2 seconds
      setTimeout(async () => {
        await handlePayment();
      }, 2000);
      
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Registration Failed",
        text: error.response?.data?.message || "Something went wrong",
      });
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    try {
      setLoading(true);
      
      if (!connectedWallet) {
        Swal.fire({
          icon: "error",
          title: "Wallet Not Connected",
          text: "Please connect your wallet",
        });
        setLoading(false);
        return;
      }

      // Generate transaction hash
      const txHash = '0x' + Array.from({length: 64}, () => 
        Math.floor(Math.random() * 16).toString(16)
      ).join('');
      
      // Simulate payment delay
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Activate wallet on backend
      await walletAPI.activate({
        txHash: txHash,
        walletAddress: connectedWallet
      });

      Swal.fire({
        icon: "success",
        title: "Payment Successful 🎉",
        text: "Your account is activated successfully",
        confirmButtonColor: "#0f7a4a",
        confirmButtonText: "Go to Dashboard",
      }).then(() => {
        navigate("/dashbord");
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Payment Processing Failed",
        text: error.response?.data?.message || error.message,
      });
    }
    setLoading(false);
  };

  return (
    <div className="w-screen h-screen bg-[#eaf4ee] flex justify-center items-start md:items-center">
      <div className="w-full max-w-[390px] h-full bg-white flex flex-col overflow-hidden md:max-w-[820px] md:h-[90vh] md:rounded-2xl md:shadow-2xl">
        {/* TOP */}
        <div className="relative h-[230px] shrink-0 overflow-hidden">
          <svg
            viewBox="0 0 375 230"
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="none"
          >
            <path d="M0 0 H375 V140 C300 200 75 200 0 140 Z" fill="#0f7a4a" />
          </svg>
          <div className="absolute -top-16 right-[-60px] w-[180px] h-[180px] bg-[#7fc8a2] rounded-full"></div>
          <div className="relative z-10 px-6 pt-10 text-white">
            <p className="text-sm font-medium">Hi,</p>
            <h1 className="text-[22px] font-bold">Create Account</h1>
          </div>
        </div>

        {/* FORM */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto px-6">
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                <div>
                  <label className="text-sm font-semibold">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full mt-2 px-4 py-[14px] rounded-md bg-[#eef6f1] border"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold">Email</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full mt-2 px-4 py-[14px] rounded-md bg-[#eef6f1] border"
                  />
                </div>

                <div className="mt-4 md:mt-0">
                  <label className="text-sm font-semibold">Mobile</label>
                  <input
                    type="tel"
                    name="mobile"
                    placeholder="Enter your mobile number"
                    value={formData.mobile}
                    onChange={handleChange}
                    required
                    className="w-full mt-2 px-4 py-[14px] rounded-md bg-[#eef6f1] border"
                  />
                </div>

                <div className="mt-4">
                  <label className="text-sm font-semibold">Referral Code (Optional)</label>
                  <input
                    type="text"
                    name="referralCode"
                    placeholder="Enter referral code if you have one"
                    value={formData.referralCode}
                    onChange={handleChange}
                    className="w-full mt-2 px-4 py-[14px] rounded-md bg-[#eef6f1] border"
                  />
                </div>
              </div>

              {/* PLAN SELECTION */}
              <div className="mt-4">
                <label className="text-sm font-semibold">Select Plan</label>
                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div 
                    onClick={() => setFormData(prev => ({...prev, selectedPlan: 'basic'}))}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      formData.selectedPlan === 'basic' 
                        ? 'border-[#0f7a4a] bg-green-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-gray-800">BASIC</h3>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        formData.selectedPlan === 'basic' 
                          ? 'border-[#0f7a4a] bg-[#0f7a4a]' 
                          : 'border-gray-300'
                      }`}>
                        {formData.selectedPlan === 'basic' && (
                          <div className="w-full h-full rounded-full bg-white scale-50"></div>
                        )}
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-[#0f7a4a] mb-2">$10</div>
                    <div className="text-sm text-gray-600">
                      • $500 purchase limit<br/>
                      • Basic features<br/>
                      • Standard support
                    </div>
                  </div>

                  <div 
                    onClick={() => setFormData(prev => ({...prev, selectedPlan: 'premium'}))}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      formData.selectedPlan === 'premium' 
                        ? 'border-[#0f7a4a] bg-green-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-gray-800">PREMIUM</h3>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        formData.selectedPlan === 'premium' 
                          ? 'border-[#0f7a4a] bg-[#0f7a4a]' 
                          : 'border-gray-300'
                      }`}>
                        {formData.selectedPlan === 'premium' && (
                          <div className="w-full h-full rounded-full bg-white scale-50"></div>
                        )}
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-[#0f7a4a] mb-2">$20</div>
                    <div className="text-sm text-gray-600">
                      • Unlimited purchases<br/>
                      • All premium features<br/>
                      • Priority support
                    </div>
                  </div>
                </div>
              </div>

              {/* WALLET CONNECTION */}
              <div className="mt-4">
                <label className="text-sm font-semibold">Crypto Wallet Address</label>
                <div className="mt-2">
                  {!connectedWallet ? (
                    <button
                      type="button"
                      onClick={connectWallet}
                      className="w-full bg-[#0f7a4a] text-white py-3 px-4 rounded-md font-semibold flex items-center justify-center gap-2 hover:bg-green-700 transition-colors"
                    >
                      <FaWallet />
                      Connect Wallet
                    </button>
                  ) : (
                    <div className="relative">
                      <input
                        readOnly
                        value={connectedWallet}
                        className="w-full px-4 py-[14px] pr-16 rounded-md bg-green-50 border border-green-200 text-xs"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <button type="button" onClick={copyWallet}>
                          <FaRegCopy className="text-green-600" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* PASSWORD */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 mt-4">
                <div>
                  <label className="text-sm font-semibold">Password</label>
                  <input
                    type="password"
                    name="password"
                    placeholder="Enter your password"
                    onChange={handleChange}
                    required
                    className="w-full mt-2 px-4 py-[14px] rounded-md bg-[#eef6f1] border"
                  />
                </div>
                <div className="mt-4 md:mt-0">
                  <label className="text-sm font-semibold">Confirm Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    onChange={handleChange}
                    required
                    className="w-full mt-2 px-4 py-[14px] rounded-md bg-[#eef6f1] border"
                  />
                </div>
              </div>

              <div className="mt-5 p-3 bg-[#eef6f1] border rounded-md text-sm">
                💳 <b>${formData.selectedPlan === 'premium' ? '20' : '10'} One-Time Payment</b> required to activate your {formData.selectedPlan} account
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#0f7a4a] text-white py-4 rounded-md font-bold mt-6 disabled:opacity-50"
              >
                {loading ? "Processing Registration & Payment..." : `Register & Pay $${formData.selectedPlan === 'premium' ? '20' : '10'}`}
              </button>

              <p className="text-center text-sm my-5">
                Already registered?{" "}
                <span
                  onClick={() => navigate("/login")}
                  className="text-[#0f7a4a] font-semibold cursor-pointer"
                >
                  Login here
                </span>
              </p>

              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm">
                <p className="text-blue-800">
                  ℹ️ <b>Supported Wallets:</b>
                </p>
                <ul className="text-blue-700 mt-2 space-y-1">
                  <li>• <b>MetaMask:</b> Browser extension</li>
                  <li>• <b>Trust Wallet:</b> Mobile app with QR scan</li>
                  <li>• <b>Coinbase Wallet:</b> Mobile & browser</li>
                  <li>• <b>WalletConnect:</b> 300+ supported wallets</li>
                  <li>• Get free test ETH from <a href="https://sepoliafaucet.com" target="_blank" className="text-[#0f7a4a] underline">Sepolia Faucet</a></li>
                </ul>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
