import React, { useState, useEffect } from 'react';
import { FaShoppingCart, FaEye, FaCoins, FaFire, FaStore, FaDollarSign } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { nftAPI, walletAPI } from '../services/api';

const NFTMarketplace = () => {
  const [nfts, setNfts] = useState([]);
  const [userBalance, setUserBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(null);

  useEffect(() => {
    fetchMarketplace();
    fetchBalance();
    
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

  const fetchBalance = async () => {
    try {
      // Check localStorage balance first (for trading)
      const localBalance = localStorage.getItem('demoBalance') || localStorage.getItem('userBalance');
      if (localBalance) {
        setUserBalance(parseFloat(localBalance));
        console.log('💰 Using trading balance:', localBalance);
        return;
      }
      
      // ✅ Using API #9 - Wallet Balance
      const response = await walletAPI.getBalance();
      setUserBalance(response.data.balance || 0);
    } catch (error) {
      console.error('Error fetching balance:', error);
      const localBalance = localStorage.getItem('demoBalance') || localStorage.getItem('userBalance');
      setUserBalance(localBalance ? parseFloat(localBalance) : 0);
    }
  };

  const fetchMarketplace = async () => {
    try {
      // ✅ Using API #20 - NFT Marketplace (Only real NFTs from admin)
      const response = await nftAPI.getMarketplace();
      const nftData = response.data.nfts || response.data || [];
      
      // Only use real NFTs from API - no fake/demo NFTs
      setNfts(nftData);
      console.log('✅ Real NFTs loaded from admin:', nftData.length);
      
    } catch (error) {
      console.error('❌ Error fetching marketplace:', error);
      
      // No fallback demo NFTs - show empty if API fails
      setNfts([]);
      console.log('⚠️ API failed, no NFTs available');
    }
    setLoading(false);
  };

  const buyNFT = async (nftId, price) => {
    if (userBalance < price) {
      Swal.fire('Error', `Insufficient balance. Need $${price} to buy NFT.`, 'error');
      return;
    }

    setBuying(nftId);
    try {
      // Use real API to buy NFT
      let response;
      try {
        // ✅ Using API #21 - Buy Pre-Launch NFT
        response = await nftAPI.buyPreLaunchNFT();
      } catch (error) {
        if (error.response?.status === 400) {
          // ✅ Using API #22 - Buy Trading NFT
          response = await nftAPI.buyTradingNFT();
        } else {
          throw error;
        }
      }
      
      Swal.fire({
        icon: 'success',
        title: 'NFT Purchased Successfully!',
        text: response.data.message || 'NFT added to your collection',
        confirmButtonColor: '#0f7a4a'
      });
      
      // Update balance after purchase
      const newBalance = userBalance - price;
      setUserBalance(newBalance);
      
      // Update localStorage balance
      localStorage.setItem('demoBalance', newBalance.toString());
      localStorage.setItem('userBalance', newBalance.toString());
      
      // Create transaction record
      const transaction = {
        _id: Date.now().toString(),
        type: 'debit',
        amount: price,
        description: `NFT Purchase - ${nftId}`,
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
      
      fetchMarketplace();
      fetchBalance();
      
      console.log('✅ Real NFT purchased via API, balance updated:', newBalance);
    } catch (error) {
      console.error('Buy error:', error);
      Swal.fire('Error', error.response?.data?.message || 'Purchase failed', 'error');
    }
    setBuying(null);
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">NFT Marketplace</h2>
          <p className="text-sm text-gray-600">Balance: <span className="font-bold text-green-600">${userBalance.toFixed(2)}</span></p>
        </div>
        <FaStore className="text-[#0f7a4a]" size={20} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white p-3 rounded-lg border">
          <div className="flex items-center gap-2 mb-1">
            <FaCoins className="text-blue-600 text-sm" />
            <span className="text-xs text-gray-600">Available</span>
          </div>
          <p className="text-lg font-bold text-blue-600">{nfts.length}</p>
        </div>
        
        <div className="bg-white p-3 rounded-lg border">
          <div className="flex items-center gap-2 mb-1">
            <FaFire className="text-green-600 text-sm" />
            <span className="text-xs text-gray-600">Admin NFTs</span>
          </div>
          <p className="text-lg font-bold text-green-600">Real Only</p>
        </div>
      </div>

      {nfts.length > 0 ? (
        <div className="space-y-4">

          <div className="space-y-3">
            {nfts.map((nft) => (
              <div key={nft._id || nft.nftId} className="bg-white rounded-lg p-4 border hover:shadow-md transition-shadow">
                {/* NFT Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-[#0f7a4a] to-green-600 rounded-lg flex items-center justify-center">
                      <FaCoins className="text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-gray-800 truncate max-w-[150px]" title={nft.nftId}>
                        {nft.nftId}
                      </h3>
                      <p className="text-xs text-gray-500">
                        Gen {nft.generation} • Batch {nft.batchId}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {nft.status}
                  </span>
                </div>

                {/* NFT Details */}
                <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600">Buy Price</p>
                    <p className="font-bold text-green-600">${nft.buyPrice}</p>
                  </div>
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600">Sell Price</p>
                    <p className="font-bold text-blue-600">${nft.sellPrice}</p>
                  </div>
                </div>

                {/* Profit Preview */}
                <div className="bg-blue-50 p-2 rounded mb-3 text-xs">
                  <p className="font-medium text-blue-800">💰 Potential Profit: ${(nft.sellPrice * 0.4).toFixed(2)} (40%)</p>
                  <p className="text-blue-700">+ 2 new NFTs worth ${nft.sellPrice}</p>
                </div>

                {/* Buy Button */}
                <button
                  onClick={() => buyNFT(nft.nftId, nft.buyPrice)}
                  className="w-full py-2 rounded-lg font-medium flex items-center justify-center gap-2 bg-[#0f7a4a] text-white hover:bg-green-700 transition-colors"
                >
                  {buying === nft.nftId ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : userBalance >= nft.buyPrice ? (
                    <>
                      <FaShoppingCart className="text-sm" />
                      <span>Buy ${nft.buyPrice}</span>
                    </>
                  ) : (
                    <>
                      <FaDollarSign className="text-sm" />
                      <span>Need ${(nft.buyPrice - userBalance).toFixed(2)} More</span>
                    </>
                  )}
                </button>
                
                {/* Status Message */}
                {userBalance < nft.buyPrice && (
                  <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-700 text-center">
                    ⚠️ Insufficient Balance: Need ${nft.buyPrice}, Have ${userBalance.toFixed(2)}
                  </div>
                )}
                
                {nft.status !== 'listed' && (
                  <div className="mt-2 p-2 bg-yellow-50 rounded text-xs text-yellow-700 text-center">
                    ⚠️ NFT Status: {nft.status} (Only 'listed' NFTs can be purchased)
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="bg-white rounded-lg p-6 border">
            <FaStore className="mx-auto text-gray-400 mb-3" size={32} />
            <h3 className="font-bold text-gray-800 mb-2">No NFTs Available</h3>
            <p className="text-gray-600 text-sm mb-3">
              Admin hasn't created any NFTs yet
            </p>
            <div className="bg-blue-50 p-3 rounded text-sm text-blue-800">
              💡 Only admin-created NFTs will appear here
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NFTMarketplace;