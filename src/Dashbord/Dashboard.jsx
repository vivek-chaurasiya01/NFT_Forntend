import React, { useState, useEffect } from "react";
import {
  FaHome,
  FaChartLine,
  FaUsers,
  FaWallet,
  FaImage,
  FaRocket,
} from "react-icons/fa";
// import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { userAPI, walletAPI, nftAPI } from "../services/api";

const Dashboard = () => {
  // const navigate = useNavigate();
  const [stats, setStats] = useState({
    balance: 0,
    totalEarnings: 0,
    teamSize: 0,
    activeTeamMembers: 0,
    totalTransactions: 0,
    recentTransactions: [],
    nftCount: 0,
  });
  const [nftStats, setNftStats] = useState({
    total: 0,
    holding: 0,
    sold: 0,
    totalProfit: 0,
  });
  const [currentPackage, setCurrentPackage] = useState("basic");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    fetchNFTStats();
    fetchPackageInfo();

    const handleBalanceUpdate = (event) => {
      setStats((prev) => ({ ...prev, balance: event.detail.balance }));
    };

    window.addEventListener("balanceUpdate", handleBalanceUpdate);
    window.addEventListener("walletBalanceUpdate", handleBalanceUpdate);

    return () => {
      window.removeEventListener("balanceUpdate", handleBalanceUpdate);
      window.removeEventListener("walletBalanceUpdate", handleBalanceUpdate);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      const dashboardRes = await userAPI.getDashboard();
      const dashboardData = dashboardRes.data.stats || {};

      const localBalance =
        localStorage.getItem("demoBalance") ||
        localStorage.getItem("userBalance");
      const balance = localBalance
        ? parseFloat(localBalance)
        : dashboardData.balance || 0;

      let recentTransactions = [];
      try {
        const userTransRes = await userAPI.getTransactions();
        recentTransactions = (userTransRes.data.transactions || [])
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5);
      } catch {
        recentTransactions = [];
      }

      setStats({
        balance,
        teamSize: dashboardData.teamSize || 0,
        activeTeamMembers: dashboardData.activeTeamMembers || 0,
        recentTransactions,
        totalEarnings: dashboardData.totalEarnings || 0,
        nftCount: dashboardData.nftCount || 0,
        totalInvestment: dashboardData.totalInvestment || 0,
        currentPlan: dashboardData.currentPlan || "basic",
      });
    } catch {
      try {
        const localBalance =
          localStorage.getItem("demoBalance") ||
          localStorage.getItem("userBalance");
        let balance = localBalance ? parseFloat(localBalance) : 0;

        if (!localBalance) {
          const balanceRes = await walletAPI.getBalance();
          balance = balanceRes.data.balance || 0;
        }

        setStats((prev) => ({ ...prev, balance }));

        const teamRes = await userAPI.getTeam();
        const team = teamRes.data.team || [];

        setStats((prev) => ({
          ...prev,
          teamSize: team.length,
          activeTeamMembers: team.filter((m) => m.isActive).length,
          recentTransactions: [],
        }));
      } catch {}
    }
  };

  const fetchNFTStats = async () => {
    try {
      const response = await nftAPI.getMyNFTs();
      setNftStats(response.data.stats);
    } catch {}
  };

  const fetchPackageInfo = async () => {
    try {
      const response = await userAPI.getProfile();
      setCurrentPackage(response.data.user.currentPackage || "basic");
    } catch {}
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-[#f4f7f6]">
        <div className="animate-spin h-10 w-10 border-b-2 border-[#0f7a4a] rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f4f7f6]">
      {/* Header */}

      {/* Balance + Team */}
      <div className="grid grid-cols-1 gap-3 px-3 py-4">
        <div className="bg-gradient-to-r from-[#0f7a4a] to-green-600 p-4 rounded-xl text-white">
          <FaWallet size={22} />
          <p className="text-sm text-white/80 mt-2">Balance</p>
          <p className="text-2xl font-bold">${stats.balance}</p>
        </div>

        <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-4 rounded-xl text-white">
          <FaUsers size={22} />
          <p className="text-sm text-white/80 mt-2">Team Size</p>
          <p className="text-2xl font-bold">{stats.teamSize}</p>
        </div>
      </div>

      {/* NFT + Package */}
      <div className="grid grid-cols-2 gap-3 px-3">
        {[
          ["Total NFTs", nftStats.total, <FaImage />],
          ["Holding", nftStats.holding, <FaImage />],
          ["NFT Profit", `$${nftStats.totalProfit}`, <FaChartLine />],
          ["Package", currentPackage.toUpperCase(), <FaRocket />],
        ].map((item, i) => (
          <div key={i} className="bg-white p-3 rounded-xl shadow-sm">
            <div className="text-[#0f7a4a] mb-1">{item[2]}</div>
            <p className="text-xs text-gray-500">{item[0]}</p>
            <p className="font-bold text-lg text-gray-800">{item[1]}</p>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white mt-4 mx-3 rounded-xl">
        <div className="px-4 py-3 border-b font-semibold text-gray-800">
          Recent Activity
        </div>
        <div className="p-4 space-y-3">
          {stats.recentTransactions.length ? (
            stats.recentTransactions.map((t, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="truncate">{t.description || t.type}</span>
                <span className="font-semibold">${t.amount}</span>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-400 text-sm">No activity</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
