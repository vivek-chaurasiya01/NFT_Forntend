import React, { useState, useEffect } from 'react';
import { FaRocket, FaStar, FaCrown, FaGem, FaFire, FaCheck, FaDollarSign } from 'react-icons/fa';
import Swal from 'sweetalert2';
import axios from 'axios';

const PackageUpgrade = () => {
  const [packages, setPackages] = useState({});
  const [currentPackage, setCurrentPackage] = useState('basic');
  const [userBalance, setUserBalance] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPackages();
    
    // Listen for balance updates
    const handleBalanceUpdate = (event) => {
      setUserBalance(event.detail.balance);
    };
    
    window.addEventListener('balanceUpdate', handleBalanceUpdate);
    window.addEventListener('walletBalanceUpdate', handleBalanceUpdate);
    
    return () => {
      window.removeEventListener('balanceUpdate', handleBalanceUpdate);
      window.removeEventListener('walletBalanceUpdate', handleBalanceUpdate);
    };
  }, []);

  const fetchPackages = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const plansRes = await axios.get('http://localhost:5000/api/package/plans', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Handle the correct API response structure
      const data = plansRes.data;
      setPackages({
        basic: data.plans?.basic || { amount: 10, purchaseLimit: 500, unlimited: false },
        premium: data.plans?.premium || { amount: 20, purchaseLimit: null, unlimited: true }
      });
      setCurrentPackage(data.currentPlan || 'basic');
      setUserBalance(data.userBalance || 0);
      
    } catch (error) {
      console.error('Error fetching packages:', error);
      
      // Set fallback data
      setPackages({
        basic: { amount: 10, purchaseLimit: 500, unlimited: false },
        premium: { amount: 20, purchaseLimit: null, unlimited: true }
      });
      setCurrentPackage('basic');
      setUserBalance(0);
      
      Swal.fire({
        icon: 'warning',
        title: 'Connection Error',
        text: 'Failed to load package data.',
        timer: 3000,
        showConfirmButton: false
      });
    }
  };

  const upgradePackage = async (packageType) => {
    const packageInfo = packages[packageType];
    
    if (userBalance < packageInfo.amount) {
      Swal.fire({
        icon: 'error',
        title: 'Insufficient Balance',
        text: `You need $${packageInfo.amount} to upgrade. Current balance: $${userBalance}`
      });
      return;
    }

    const result = await Swal.fire({
      title: `Upgrade to ${packageType.toUpperCase()}`,
      text: `Cost: $${packageInfo.amount} | Unlimited purchases`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0f7a4a',
      confirmButtonText: 'Upgrade Now'
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        await axios.post('http://localhost:5000/api/package/upgrade', {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        Swal.fire({
          icon: 'success',
          title: 'Upgrade Successful!',
          text: `You are now on ${packageType.toUpperCase()} plan`,
          confirmButtonColor: '#0f7a4a'
        });
        
        // Update balance locally after upgrade
        const newBalance = userBalance - packageInfo.amount;
        setUserBalance(newBalance);
        
        // Dispatch balance update event
        window.dispatchEvent(new CustomEvent('balanceUpdate', {
          detail: { balance: newBalance }
        }));
        
        fetchPackages();
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Upgrade Failed',
          text: error.response?.data?.message || 'Something went wrong'
        });
      }
      setLoading(false);
    }
  };

  const getPackageIcon = (type) => {
    if (type.includes('5')) return <FaCrown className="text-yellow-400" />;
    if (type.includes('4')) return <FaGem className="text-purple-400" />;
    if (type.includes('3')) return <FaStar className="text-blue-400" />;
    if (type.includes('2')) return <FaFire className="text-orange-400" />;
    return <FaRocket className="text-green-400" />;
  };

  const getPackageGradient = (type) => {
    if (type.includes('5')) return 'from-yellow-400 via-orange-500 to-red-500';
    if (type.includes('4')) return 'from-purple-400 via-pink-500 to-red-500';
    if (type.includes('3')) return 'from-blue-400 via-purple-500 to-pink-500';
    if (type.includes('2')) return 'from-green-400 via-blue-500 to-purple-500';
    if (type.includes('1')) return 'from-gray-400 via-gray-500 to-gray-600';
    return 'from-[#0f7a4a] via-green-500 to-emerald-600';
  };

  const getPackageBadge = (type) => {
    if (type.includes('5')) return { text: 'PREMIUM', color: 'bg-yellow-500' };
    if (type.includes('4')) return { text: 'ADVANCED', color: 'bg-purple-500' };
    if (type.includes('3')) return { text: 'PRO', color: 'bg-blue-500' };
    if (type.includes('2')) return { text: 'STANDARD', color: 'bg-green-500' };
    return { text: 'BASIC', color: 'bg-gray-500' };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0f7a4a]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-gray-800 mb-2">Package Upgrades</h2>
        <div className="flex items-center justify-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <FaDollarSign className="text-green-600 text-xs" />
            <span className="text-gray-600">Balance: <span className="font-bold text-green-600">${userBalance}</span></span>
          </div>
          <div className="flex items-center gap-1">
            <FaCheck className="text-blue-600 text-xs" />
            <span className="text-gray-600">Current: <span className="font-bold text-blue-600">{currentPackage.toUpperCase()}</span></span>
          </div>
        </div>
      </div>

      {/* Packages Grid - Mobile Optimized */}
      <div className="space-y-3">
        {Object.entries(packages).map(([type, info]) => {
          const badge = getPackageBadge(type);
          const isActive = currentPackage === type;
          const canAfford = userBalance >= info.amount;
          
          return (
            <div key={type} className={`relative bg-white rounded-lg border-2 overflow-hidden ${
              isActive ? 'border-[#0f7a4a] shadow-lg' : 'border-gray-200'
            }`}>
              {/* Package Header */}
              <div className={`bg-gradient-to-r ${getPackageGradient(type)} p-4 text-white relative`}>
                {isActive && (
                  <div className="absolute top-2 right-2 bg-white text-green-600 px-2 py-1 rounded-full text-xs font-bold">
                    ACTIVE
                  </div>
                )}
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">
                      {getPackageIcon(type)}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{type.toUpperCase()}</h3>
                      <span className={`${badge.color} px-2 py-1 rounded-full text-xs font-medium`}>
                        {badge.text}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">${info.amount}</div>
                    <div className="text-sm opacity-90">{info.unlimited ? 'Unlimited' : `$${info.purchaseLimit} limit`}</div>
                  </div>
                </div>
              </div>

              {/* Package Content */}
              <div className="p-4">
                {/* Features */}
                <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                  <div className="flex items-center gap-1">
                    <FaCheck className="text-green-500 text-xs" />
                    <span>{info.unlimited ? 'Unlimited' : `$${info.purchaseLimit} limit`}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <FaCheck className="text-green-500 text-xs" />
                    <span>GTN Tokens</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <FaCheck className="text-green-500 text-xs" />
                    <span>NFT Trading</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <FaCheck className="text-green-500 text-xs" />
                    <span>{type === 'premium' ? 'Priority' : 'Standard'} Support</span>
                  </div>
                </div>

                {/* Action Button */}
                {!isActive ? (
                  <button
                    onClick={() => upgradePackage(type)}
                    disabled={loading || !canAfford}
                    className={`w-full py-2 rounded-lg font-medium text-sm transition-all ${
                      canAfford 
                        ? 'bg-[#0f7a4a] text-white hover:bg-green-700' 
                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {loading ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Upgrading...
                      </div>
                    ) : canAfford ? (
                      `Upgrade for $${info.amount}`
                    ) : (
                      'Insufficient Balance'
                    )}
                  </button>
                ) : (
                  <div className="w-full bg-green-100 text-green-800 py-2 rounded-lg font-medium text-sm text-center">
                    ✓ Current Package
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Level System Info */}
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
        <h4 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
          <FaRocket className="text-sm" />
          Level Unlock System
        </h4>
        <div className="grid grid-cols-1 gap-1 text-xs text-blue-700">
          <p>• 1 Direct Member = 2 Levels Unlocked</p>
          <p>• 2 Direct Members = 4 Levels Unlocked</p>
          <p>• 3 Direct Members = 6 Levels Unlocked</p>
          <p>• 4 Direct Members = 8 Levels Unlocked</p>
          <p>• 5+ Direct Members = 10 Levels Unlocked</p>
        </div>
      </div>

      {/* Benefits */}
      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
        <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
          <FaGem className="text-sm" />
          Upgrade Benefits
        </h4>
        <div className="grid grid-cols-1 gap-1 text-xs text-green-700">
          <p>• Higher packages unlock more MLM levels</p>
          <p>• Increased earning potential from team</p>
          <p>• Access to premium features & support</p>
          <p>• VIP status and exclusive benefits</p>
        </div>
      </div>
    </div>
  );
};

export default PackageUpgrade;