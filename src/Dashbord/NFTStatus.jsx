import React, { useState, useEffect } from 'react';
import { FaInfoCircle, FaCoins, FaChartLine, FaRocket } from 'react-icons/fa';
import api from '../services/api';

const NFTStatus = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNFTStatus();
  }, []);

  const fetchNFTStatus = async () => {
    try {
      const response = await api.get('/nft/status');
      setStatus(response.data);
    } catch (error) {
      console.error('Error fetching NFT status:', error);
    }
    setLoading(false);
  };

  const initializeSystem = async () => {
    try {
      const response = await api.post('/nft/initialize');
      alert('NFT System initialized successfully!');
      fetchNFTStatus();
    } catch (error) {
      alert('Error initializing NFT system: ' + error.response?.data?.message);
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">NFT System Status</h2>
        <FaInfoCircle className="text-[#0f7a4a]" size={20} />
      </div>

      {status && (
        <>
          {/* Current Phase */}
          <div className="bg-white p-4 rounded-lg border">
            <h3 className="font-semibold mb-2">Current Phase: {status.currentPhase}</h3>
            
            {status.preLaunch && (
              <div className="bg-blue-50 p-3 rounded border border-blue-200">
                <h4 className="font-medium text-blue-800 mb-2">Pre-Launch Phase</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Total NFTs: {status.preLaunch.totalNFTs}</div>
                  <div>Sold NFTs: {status.preLaunch.soldNFTs}</div>
                  <div>Price: ${status.preLaunch.pricePerNFT}</div>
                  <div>Max per User: {status.preLaunch.maxPerUser}</div>
                </div>
              </div>
            )}

            {status.trading && (
              <div className="bg-green-50 p-3 rounded border border-green-200 mt-2">
                <h4 className="font-medium text-green-800 mb-2">Trading Phase</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Total NFTs: {status.trading.totalNFTs}</div>
                  <div>Trading Price: ${status.trading.tradingPrice}</div>
                  <div>Buy One Get One: {status.trading.buyOneGetOneFree ? 'Yes' : 'No'}</div>
                  <div>Active: {status.trading.isActive ? 'Yes' : 'No'}</div>
                </div>
              </div>
            )}
          </div>

          {/* Initialize Button */}
          {status.currentPhase === 'pre-launch' && (
            <button
              onClick={initializeSystem}
              className="w-full bg-[#0f7a4a] text-white py-3 rounded-lg font-medium hover:bg-green-700"
            >
              Initialize NFT System
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default NFTStatus;