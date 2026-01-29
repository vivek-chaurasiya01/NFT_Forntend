import React, { useState, useEffect } from 'react';
import { FaCoins, FaDollarSign, FaChartLine, FaGift, FaFire, FaLock, FaStore, FaClock, FaCheckCircle } from 'react-icons/fa';
import Swal from 'sweetalert2';
import api, { nftAPI } from '../services/api';

const MyNFTs = () => {
  const [myNFTs, setMyNFTs] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [selling, setSelling] = useState(null);

  useEffect(() => {
    fetchMyNFTs();
  }, []);

  const fetchMyNFTs = async () => {
    try {
      const response = await nftAPI.getMyNFTs();
      const nfts = response.data.nfts || [];
      const apiStats = response.data.stats || {};
      
      console.log('📦 API NFTs received:', nfts);
      
      // Calculate profit for each NFT if not provided
      const nftsWithProfit = nfts.map(nft => {
        console.log('🔄 Processing NFT:', nft.nftId, 'Status:', nft.status);
        return {
          ...nft,
          profit: nft.profit || (nft.status === 'sold' ? (nft.sellPrice * 0.4) : 0)
        };
      });
      
      // Calculate stats from actual NFT data
      const calculatedStats = {
        total: nftsWithProfit.length,
        holding: nftsWithProfit.filter(nft => nft.status === 'hold').length,
        listed: nftsWithProfit.filter(nft => nft.status === 'listed').length,
        locked: nftsWithProfit.filter(nft => nft.status === 'locked').length,
        sold: nftsWithProfit.filter(nft => nft.status === 'sold').length,
        totalProfit: nftsWithProfit
          .filter(nft => nft.status === 'sold')
          .reduce((sum, nft) => sum + (nft.profit || 0), 0)
      };
      
      // Use API stats if available, otherwise use calculated stats
      const finalStats = {
        total: apiStats.total || calculatedStats.total,
        holding: apiStats.holding || calculatedStats.holding,
        listed: apiStats.listed || calculatedStats.listed,
        locked: apiStats.locked || calculatedStats.locked,
        sold: apiStats.sold || calculatedStats.sold,
        totalProfit: apiStats.totalProfit || calculatedStats.totalProfit
      };
      
      console.log('📊 Final stats:', finalStats);
      setMyNFTs(nftsWithProfit);
      setStats(finalStats);
    } catch (error) {
      console.error('❌ Error fetching NFTs:', error);
      
      // Fallback to demo NFTs if API fails
      const demoNFTs = [
        {
          nftId: 'NFT-B001-001',
          generation: 1,
          buyPrice: 10,
          sellPrice: 14,
          status: 'hold', // ✅ Sellable status
          profit: 0,
          createdAt: new Date().toISOString()
        },
        {
          nftId: 'NFT-B001-002',
          generation: 1,
          buyPrice: 10,
          sellPrice: 14,
          status: 'hold', // ✅ Sellable status  
          profit: 0,
          createdAt: new Date().toISOString()
        }
      ];
      
      const demoStats = {
        total: 2,
        holding: 2, // Both NFTs are in hold status
        listed: 0,
        locked: 0,
        sold: 0,
        totalProfit: 0
      };
      
      setMyNFTs(demoNFTs);
      setStats(demoStats);
      
      // Show demo mode notification
      Swal.fire({
        icon: 'info',
        title: 'Demo Mode',
        text: 'Backend unavailable - showing demo NFTs ($10 each)',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    }
    setLoading(false);
  };

  const checkSellConditions = (nft) => {
    console.log('🔍 Checking sell conditions for NFT:', nft.nftId, 'Status:', nft.status);
    
    // Check if NFT status allows selling
    if (nft.status === 'locked') {
      return {
        allowed: false,
        reason: 'NFT is currently locked',
        suggestion: 'Locked NFTs cannot be sold. Wait for unlock or check with admin.'
      };
    }
    
    if (nft.status === 'sold') {
      return {
        allowed: false,
        reason: 'NFT already sold',
        suggestion: 'This NFT has already been sold and is no longer in your possession.'
      };
    }
    
    if (nft.status === 'listed') {
      return {
        allowed: false,
        reason: 'NFT is listed in marketplace',
        suggestion: 'Remove from marketplace first, then try selling.'
      };
    }
    
    // Check if NFT is in hold status (sellable)
    if (nft.status !== 'hold') {
      return {
        allowed: false,
        reason: `NFT status is '${nft.status}' - only 'hold' status can be sold`,
        suggestion: 'Only NFTs with \'hold\' status can be sold.'
      };
    }
    
    console.log('✅ NFT can be sold:', nft.nftId);
    return {
      allowed: true,
      reason: 'All conditions met',
      suggestion: 'NFT is ready to be sold'
    };
  };

  const sellNFT = async (nftId) => {
    const nft = myNFTs.find(n => n.nftId === nftId);
    if (!nft) return;

    // Check sell conditions
    const canSell = checkSellConditions(nft);
    if (!canSell.allowed) {
      Swal.fire({
        icon: 'warning',
        title: 'Cannot Sell NFT',
        html: `
          <div class="text-left space-y-2">
            <p><strong>NFT:</strong> ${nft.nftId}</p>
            <p><strong>Status:</strong> ${nft.status}</p>
            <hr class="my-3">
            <p class="text-red-600">⚠️ <strong>Reason:</strong> ${canSell.reason}</p>
            <p class="text-sm text-gray-600">${canSell.suggestion}</p>
          </div>
        `,
        confirmButtonColor: '#0f7a4a'
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Sell NFT',
      html: `
        <div class="text-left space-y-3">
          <div class="bg-gray-50 p-3 rounded-lg">
            <p><strong>NFT ID:</strong> ${nft.nftId}</p>
            <p><strong>Buy Price:</strong> $${nft.buyPrice}</p>
            <p><strong>Sell Price:</strong> $${nft.sellPrice}</p>
          </div>
          <hr class="my-3">
          <div class="bg-green-50 p-3 rounded-lg">
            <p><strong>Profit Distribution:</strong></p>
            <p>• Your Share (40%): <span class="font-bold text-green-600">$${(nft.sellPrice * 0.4).toFixed(2)}</span></p>
            <p>• Company Share (40%): $${(nft.sellPrice * 0.4).toFixed(2)}</p>
            <p>• Parent Bonus (20%): $${(nft.sellPrice * 0.2).toFixed(2)}</p>
          </div>
          <div class="bg-blue-50 p-3 rounded-lg">
            <p><strong>You will receive 2 new NFTs:</strong></p>
            <p>• 1 Locked NFT ($${(nft.sellPrice / 2).toFixed(2)})</p>
            <p>• 1 Listed NFT ($${(nft.sellPrice / 2).toFixed(2)})</p>
          </div>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0f7a4a',
      confirmButtonText: 'Sell NFT',
      cancelButtonText: 'Cancel',
      width: '500px'
    });

    if (!result.isConfirmed) return;

    setSelling(nftId);
    try {
      const response = await nftAPI.sellNFT(nftId);
      
      Swal.fire({
        icon: 'success',
        title: 'NFT Sold Successfully!',
        html: `
          <div class="text-left space-y-2">
            <p><strong>Sold Price:</strong> $${response.data.soldPrice}</p>
            <p><strong>Your Share:</strong> <span class="font-bold text-green-600">$${response.data.userShare}</span></p>
            <p><strong>Company Share:</strong> $${response.data.companyShare}</p>
            <p><strong>Parent Bonus:</strong> $${response.data.parentShare || 0}</p>
            <p><strong>New Balance:</strong> $${response.data.newBalance}</p>
            <hr class="my-3">
            <p><strong>New NFTs Created:</strong> ${response.data.newNFTs?.length || 0}</p>
            <p class="text-sm text-gray-600">🎉 Check your NFT collection for new assets!</p>
          </div>
        `,
        confirmButtonColor: '#0f7a4a'
      });
      
      // Update local balance after sell
      const sellProfit = nft.sellPrice * 0.4; // 40% user share
      const currentBalance = parseFloat(localStorage.getItem('demoBalance') || localStorage.getItem('userBalance') || '0');
      const newBalance = currentBalance + sellProfit;
      
      // Update localStorage
      localStorage.setItem('demoBalance', newBalance.toString());
      localStorage.setItem('userBalance', newBalance.toString());
      
      // Create sell transaction
      const transaction = {
        _id: Date.now().toString(),
        type: 'credit',
        amount: sellProfit,
        description: `NFT Sold - ${nftId} (40% Share)`,
        createdAt: new Date().toISOString(),
        status: 'completed',
        nftId: nftId
      };
      
      // Add to transaction history
      const existingTransactions = JSON.parse(localStorage.getItem('userTransactions') || '[]');
      existingTransactions.unshift(transaction);
      localStorage.setItem('userTransactions', JSON.stringify(existingTransactions));
      
      // Dispatch balance update events
      window.dispatchEvent(new CustomEvent('balanceUpdate', {
        detail: { balance: newBalance }
      }));
      
      window.dispatchEvent(new CustomEvent('walletBalanceUpdate', {
        detail: { balance: newBalance }
      }));
      
      // Refresh marketplace NFT count
      window.dispatchEvent(new CustomEvent('nftCountUpdate'));
      
      fetchMyNFTs();
      
      console.log('✅ NFT sold, profit added:', sellProfit, 'New balance:', newBalance);
      
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Sale failed';
      Swal.fire('Error', errorMsg, 'error');
    }
    setSelling(null);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'hold': return <FaCheckCircle className="text-green-600" />;
      case 'listed': return <FaStore className="text-blue-600" />;
      case 'locked': return <FaLock className="text-yellow-600" />;
      case 'sold': return <FaCoins className="text-gray-600" />;
      default: return <FaClock className="text-gray-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'hold': return 'bg-green-100 text-green-800';
      case 'listed': return 'bg-blue-100 text-blue-800';
      case 'locked': return 'bg-yellow-100 text-yellow-800';
      case 'sold': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0f7a4a]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 space-y-4 sm:space-y-6 p-2 sm:p-4">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2 sm:gap-3">
              <div className="bg-[#0f7a4a] p-1.5 sm:p-2 rounded-lg sm:rounded-xl">
                <FaCoins className="text-white" size={16} />
              </div>
              My NFTs
            </h2>
            <p className="text-gray-600 mt-1 text-sm">Manage and sell your NFT collection</p>
          </div>
          <div className="text-right">
            <p className="text-xs sm:text-sm text-gray-500">Total</p>
            <p className="text-lg sm:text-2xl font-bold text-[#0f7a4a]">{stats.total || 0}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3 sm:p-4 rounded-lg sm:rounded-xl shadow-sm border">
          <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
            <div className="bg-green-100 p-1.5 sm:p-2 rounded-md sm:rounded-lg">
              <FaCheckCircle className="text-green-600" size={12} />
            </div>
            <span className="text-xs sm:text-sm font-medium text-gray-600">Ready</span>
          </div>
          <p className="text-lg sm:text-2xl font-bold text-green-600">{stats.holding || 0}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-4 rounded-lg sm:rounded-xl shadow-sm border">
          <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
            <div className="bg-blue-100 p-1.5 sm:p-2 rounded-md sm:rounded-lg">
              <FaStore className="text-blue-600" size={12} />
            </div>
            <span className="text-xs sm:text-sm font-medium text-gray-600">Listed</span>
          </div>
          <p className="text-lg sm:text-2xl font-bold text-blue-600">{stats.listed || 0}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-4 rounded-lg sm:rounded-xl shadow-sm border">
          <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
            <div className="bg-yellow-100 p-1.5 sm:p-2 rounded-md sm:rounded-lg">
              <FaLock className="text-yellow-600" size={12} />
            </div>
            <span className="text-xs sm:text-sm font-medium text-gray-600">Locked</span>
          </div>
          <p className="text-lg sm:text-2xl font-bold text-yellow-600">{stats.locked || 0}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-4 rounded-lg sm:rounded-xl shadow-sm border">
          <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
            <div className="bg-green-100 p-1.5 sm:p-2 rounded-md sm:rounded-lg">
              <FaDollarSign className="text-green-600" size={12} />
            </div>
            <span className="text-xs sm:text-sm font-medium text-gray-600">Profit</span>
          </div>
          <p className={`text-lg sm:text-2xl font-bold ${
            (stats.totalProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            ${stats.totalProfit || 0}
          </p>
        </div>
      </div>

      {/* NFTs List */}
      {myNFTs.length > 0 ? (
        <div className="space-y-3 sm:space-y-4">
          {myNFTs.map((nft) => {
            const canSell = checkSellConditions(nft);
            return (
              <div key={nft.nftId} className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm border hover:shadow-md transition-all duration-300">
                {/* NFT Header */}
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-[#0f7a4a] to-green-600 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg">
                      <FaCoins className="text-white text-lg sm:text-xl" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm sm:text-lg text-gray-800" title={nft.nftId}>
                        {nft.nftId}
                      </h3>
                      <p className="text-gray-500 text-xs sm:text-sm">Generation {nft.generation}</p>
                      <p className="text-xs text-gray-400">{new Date(nft.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    {getStatusIcon(nft.status)}
                    <span className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${getStatusColor(nft.status)}`}>
                      {nft.status}
                    </span>
                  </div>
                </div>

                {/* NFT Details */}
                <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-3 sm:mb-4">
                  <div className="text-center p-2 sm:p-4 bg-gray-50 rounded-lg sm:rounded-xl">
                    <p className="text-gray-600 text-xs sm:text-sm mb-1">Buy Price</p>
                    <p className="font-bold text-sm sm:text-lg text-gray-800">${nft.buyPrice}</p>
                  </div>
                  <div className="text-center p-2 sm:p-4 bg-blue-50 rounded-lg sm:rounded-xl">
                    <p className="text-gray-600 text-xs sm:text-sm mb-1">Sell Price</p>
                    <p className="font-bold text-sm sm:text-lg text-blue-600">${nft.sellPrice}</p>
                  </div>
                  <div className="text-center p-2 sm:p-4 bg-green-50 rounded-lg sm:rounded-xl">
                    <p className="text-gray-600 text-xs sm:text-sm mb-1">Profit</p>
                    <p className={`font-bold text-sm sm:text-lg ${
                      (nft.profit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      ${(nft.sellPrice * 0.4).toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Sell Benefits Preview */}
                <div className="bg-gradient-to-r from-green-50 to-blue-50 p-3 sm:p-4 rounded-lg sm:rounded-xl border mb-3 sm:mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FaDollarSign className="text-green-600" size={14} />
                    <span className="font-medium text-gray-800 text-sm">Sell Benefits</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:gap-4 text-xs sm:text-sm">
                    <div>
                      <p className="text-gray-600">Your Share (40%)</p>
                      <p className="font-bold text-green-600">${(nft.sellPrice * 0.4).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">New NFTs</p>
                      <p className="font-bold text-blue-600">2 NFTs</p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons - Always Show */}
                {canSell.allowed ? (
                  <button
                    onClick={() => sellNFT(nft.nftId)}
                    disabled={selling === nft.nftId}
                    className="w-full bg-gradient-to-r from-[#0f7a4a] to-green-600 text-white py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-bold hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2 shadow-lg text-sm sm:text-base"
                  >
                    {selling === nft.nftId ? (
                      <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <FaDollarSign size={14} />
                        <span>Sell for ${nft.sellPrice}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      disabled
                      className="w-full bg-gray-400 text-white py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-bold cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                    >
                      <FaLock size={14} />
                      <span>Cannot Sell</span>
                    </button>
                    <div className="bg-red-50 border border-red-200 p-2 sm:p-3 rounded-lg sm:rounded-xl">
                      <div className="flex items-center gap-2 mb-1">
                        <FaLock className="text-red-600" size={12} />
                        <span className="font-medium text-red-800 text-xs sm:text-sm">Reason</span>
                      </div>
                      <p className="text-red-700 text-xs sm:text-sm">{canSell.reason}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8 sm:py-12">
          <div className="bg-white rounded-xl sm:rounded-2xl p-6 sm:p-8 shadow-sm border">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <FaCoins className="text-gray-400 text-xl sm:text-2xl" />
            </div>
            <h3 className="font-bold text-lg sm:text-xl text-gray-800 mb-2">No NFTs Yet</h3>
            <p className="text-gray-600 mb-3 sm:mb-4 text-sm sm:text-base">
              Buy your first NFT from the marketplace to start earning!
            </p>
            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg sm:rounded-xl text-blue-800 border border-blue-200">
              <div className="flex items-center justify-center gap-2 mb-2">
                <FaStore size={14} />
                <span className="font-medium text-sm">Get Started</span>
              </div>
              <p className="text-xs sm:text-sm">Visit NFT Marketplace to purchase your first NFT</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyNFTs;