import React, { useState, useEffect } from "react";
import {
  FaWallet,
  FaPlus,
  FaMinus,
  FaHistory,
  FaCoins,
  FaArrowUp,
  FaArrowDown,
} from "react-icons/fa";
import Swal from "sweetalert2";
import { walletAPI, userAPI, demoAPI } from "../services/api";

const Wallet = () => {
  const [balance, setBalance] = useState(0);
  const [profit, setProfit] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBalance();
    fetchProfit();
    fetchTransactions();

    // Listen for balance updates from other components
    const handleBalanceUpdate = (event) => {
      setBalance(event.detail.balance);
    };

    window.addEventListener("balanceUpdate", handleBalanceUpdate);

    return () => {
      window.removeEventListener("balanceUpdate", handleBalanceUpdate);
    };
  }, []);

  const fetchBalance = async () => {
    try {
      // ✅ Real API First - Using API #8
      const response = await walletAPI.getBalance();
      const realBalance = response.data.balance || 0;

      console.log("🔍 Real API Balance:", realBalance);

      // Use real balance if available
      if (realBalance > 0) {
        setBalance(realBalance);
        console.log("✅ Using real balance:", realBalance);
        return;
      }

      // Fallback to demo balance only if real balance is 0
      const demoBalance =
        localStorage.getItem("demoBalance") ||
        localStorage.getItem("userBalance");
      if (demoBalance) {
        setBalance(parseFloat(demoBalance));
        console.log("⚠️ Using demo balance:", demoBalance);
      } else {
        setBalance(0);
        console.log("❌ No balance found");
      }
    } catch (error) {
      console.error("❌ Real API failed:", error);
      // Only use demo on API failure
      const demoBalance =
        localStorage.getItem("demoBalance") ||
        localStorage.getItem("userBalance");
      setBalance(demoBalance ? parseFloat(demoBalance) : 0);
      console.log("⚠️ API failed, using demo:", demoBalance || 0);
    }
  };

  const fetchProfit = async () => {
    try {
      const response = await walletAPI.getBalance();
      setProfit(response.data.profit || 0);
    } catch (error) {
      console.error("Error fetching profit:", error);
      setProfit(0);
    }
  };

  const fetchTransactions = async () => {
    try {
      let transactions = [];

      try {
        // ✅ Real API First - Using API #12
        const response = await userAPI.getTransactions();
        const apiTransactions = response.data.transactions || [];
        console.log("✅ Real transactions loaded:", apiTransactions.length);

        // Add demo transactions as additional
        const localTransactions = JSON.parse(
          localStorage.getItem("userTransactions") || "[]",
        );
        transactions = [...apiTransactions, ...localTransactions];
      } catch (error) {
        console.error("❌ Real transactions failed:", error);
        // Fallback to demo only
        const localTransactions = JSON.parse(
          localStorage.getItem("userTransactions") || "[]",
        );
        transactions = localTransactions;
        console.log("⚠️ Using demo transactions only:", transactions.length);
      }

      // Sort by date (newest first)
      transactions.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      );
      setTransactions(transactions);
    } catch (error) {
      console.error("❌ Error fetching transactions:", error);
      setTransactions([]);
    }
  };

  const handleAddBalance = async () => {
    const { value: amount } = await Swal.fire({
      title: "Add Balance",
      input: "number",
      inputLabel: "Enter Amount ($)",
      inputPlaceholder: "Enter amount to add",
      inputAttributes: {
        min: 1,
        max: 10000,
        step: 1,
      },
      showCancelButton: true,
      confirmButtonColor: "#0f7a4a",
      confirmButtonText: "Add Balance",
      html: '<p class="text-sm text-gray-600 mb-3">💰 Real backend integration - works like real money!</p>',
      inputValidator: (value) => {
        if (!value || value <= 0) {
          return "Please enter a valid amount!";
        }
        if (value > 10000) {
          return "Maximum amount is $10,000!";
        }
      },
    });

    if (amount) {
      setLoading(true);
      try {
        const addAmount = parseFloat(amount);

        // ✅ Using API #11 - Add Demo Balance (Real Backend)
        const response = await demoAPI.addDemoBalance(addAmount);

        if (response.data.success) {
          const newBalance = response.data.newBalance;
          setBalance(newBalance);

          // Notify other components
          window.dispatchEvent(
            new CustomEvent("balanceUpdate", {
              detail: { balance: newBalance },
            }),
          );

          window.dispatchEvent(
            new CustomEvent("walletBalanceUpdate", {
              detail: { balance: newBalance },
            }),
          );

          Swal.fire({
            icon: "success",
            title: "Balance Added Successfully!",
            html: `
              <div class="text-left space-y-2">
                <p><strong>Amount Added:</strong> $${addAmount}</p>
                <p><strong>New Balance:</strong> $${newBalance}</p>
                <p><strong>Transaction ID:</strong> ${response.data.transaction?.id || "N/A"}</p>
                <p class="text-sm text-green-600">✅ Real backend integration!</p>
              </div>
            `,
            confirmButtonColor: "#0f7a4a",
          });

          console.log("✅ Real API balance added:", response.data);
        } else {
          throw new Error(response.data.message || "Failed to add balance");
        }

        // Refresh data
        fetchBalance();
        fetchTransactions();
      } catch (error) {
        console.error("❌ Real API failed:", error);

        // Fallback to demo mode (no localStorage save)
        try {
          const addAmount = parseFloat(amount);
          const newBalance = balance + addAmount;
          setBalance(newBalance);

          // Only notify components, don't save to localStorage
          window.dispatchEvent(
            new CustomEvent("balanceUpdate", {
              detail: { balance: newBalance },
            }),
          );

          Swal.fire({
            icon: "warning",
            title: "Demo Mode Active",
            html: `
              <div class="text-left space-y-2">
                <p><strong>Amount Added:</strong> $${addAmount}</p>
                <p><strong>New Balance:</strong> $${newBalance}</p>
                <p class="text-sm text-yellow-600">⚠️ Backend unavailable - using demo mode</p>
              </div>
            `,
            confirmButtonColor: "#0f7a4a",
          });

          console.log("⚠️ Fallback to demo mode:", newBalance);
        } catch (fallbackError) {
          Swal.fire(
            "Error",
            "Failed to add balance. Please try again.",
            "error",
          );
        }
      }
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const { value: formValues } = await Swal.fire({
      title: "Withdraw Funds",
      html:
        '<input id="amount" class="swal2-input" placeholder="Amount" type="number">' +
        '<input id="wallet" class="swal2-input" placeholder="Wallet Address">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: "#0f7a4a",
      preConfirm: () => {
        return [
          document.getElementById("amount").value,
          document.getElementById("wallet").value,
        ];
      },
    });

    if (formValues) {
      const [amount, walletAddress] = formValues;
      if (!amount || !walletAddress) {
        Swal.fire("Error", "Please fill all fields", "error");
        return;
      }

      setLoading(true);
      try {
        await walletAPI.withdraw(parseFloat(amount), walletAddress);
        Swal.fire({
          icon: "success",
          title: "Withdrawal Requested",
          text: "Your request is pending admin approval",
          confirmButtonColor: "#0f7a4a",
        });
        fetchBalance();
        fetchProfit();
        fetchTransactions();
      } catch (error) {
        Swal.fire(
          "Error",
          error.response?.data?.message || "Withdrawal failed",
          "error",
        );
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
            My Wallet
          </h2>
          <p className="text-gray-500 text-sm">Manage your funds securely</p>
        </div>
        <div className="bg-gradient-to-r from-[#0f7a4a] to-green-600 p-3 rounded-full">
          <FaWallet className="text-white" size={24} />
        </div>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-[#0f7a4a] via-green-600 to-emerald-700 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-white/20 p-2 rounded-full">
              <FaWallet className="text-white" size={16} />
            </div>
            <span className="text-green-100 text-sm font-medium">
              Total Balance
            </span>
          </div>
          <p className="text-4xl md:text-5xl font-bold mb-1">
            ${balance.toFixed(2)}
          </p>
          <div className="flex items-center gap-4 mt-2">
            <p className="text-green-100 text-sm">USDT • Available</p>
            <div className="bg-white/20 px-3 py-1 rounded-full">
              <span className="text-xs font-medium">
                Profit: ${profit.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={handleAddBalance}
          disabled={loading}
          className="group bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 hover:border-green-200 disabled:opacity-50"
        >
          <div className="bg-green-50 group-hover:bg-green-100 p-4 rounded-2xl w-fit mx-auto mb-4 transition-colors">
            {loading ? (
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
            ) : (
              <FaCoins className="text-green-600" size={24} />
            )}
          </div>
          <h3 className="font-semibold text-gray-800 mb-1">Add Balance</h3>
          <p className="text-gray-500 text-sm">Add money for NFT trading</p>
        </button>
        <button
          onClick={handleWithdraw}
          disabled={loading}
          className="group bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 hover:border-red-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="bg-red-50 group-hover:bg-red-100 p-4 rounded-2xl w-fit mx-auto mb-4 transition-colors">
            {loading ? (
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600"></div>
            ) : (
              <FaMinus className="text-red-600" size={24} />
            )}
          </div>
          <h3 className="font-semibold text-gray-800 mb-1">Withdraw</h3>
          <p className="text-gray-500 text-sm">Transfer to wallet</p>
        </button>

        <button className="group bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 hover:border-blue-200">
          <div className="bg-blue-50 group-hover:bg-blue-100 p-4 rounded-2xl w-fit mx-auto mb-4 transition-colors">
            <FaPlus className="text-blue-600" size={24} />
          </div>
          <h3 className="font-semibold text-gray-800 mb-1">Add Real</h3>
          <p className="text-gray-500 text-sm">Deposit real money</p>
        </button>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden -mx-4 sm:mx-0">
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 sm:p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="bg-[#0f7a4a] p-2 rounded-xl">
              <FaHistory className="text-white" size={16} />
            </div>
            <div>
              <h4 className="font-bold text-lg text-gray-800">
                Recent Transactions
              </h4>
              <p className="text-gray-500 text-sm">
                Your latest financial activity
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {transactions.length > 0 ? (
            <div className="space-y-4">
              {transactions.slice(0, 5).map((transaction, index) => {
                // Determine if money is added to wallet (credit) or withdrawn from company (debit)
                const isMoneyAdded = transaction.type === "credit" || transaction.type === "add" || transaction.description?.toLowerCase().includes("added") || transaction.description?.toLowerCase().includes("deposit");
                const isMoneyWithdrawn = transaction.type === "debit" || transaction.type === "withdraw" || transaction.description?.toLowerCase().includes("withdraw") || transaction.description?.toLowerCase().includes("sent");
                
                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isMoneyAdded
                            ? "bg-green-100 border border-green-200"
                            : "bg-red-100 border border-red-200"
                        }`}
                      >
                        {isMoneyAdded ? (
                          <FaPlus className="text-green-600" size={14} />
                        ) : (
                          <FaMinus className="text-red-600" size={14} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 truncate">
                          {transaction.description}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(transaction.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0 ml-3">
                      <p
                        className={`font-bold text-lg ${
                          isMoneyAdded
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {isMoneyAdded ? "+" : "-"}$
                        {transaction.amount}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <FaHistory className="mx-auto text-gray-300 mb-3" size={32} />
              <p className="text-gray-500 font-medium">No transactions yet</p>
              <p className="text-gray-400 text-sm">
                Your transactions will appear here
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wallet;
