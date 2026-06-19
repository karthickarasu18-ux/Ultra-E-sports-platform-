import React, { useEffect, useState } from "react";
import { CreditCard, Wallet, ShoppingBag, Award, Tag, Clock, Users, ArrowLeftRight, Check, X, ShieldAlert } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID
const TRADING_PARTNER_ID = "11111111-1111-1111-1111-111111111111"; // Mock player for trading

function Marketplace() {
  const [balance, setBalance] = useState(0);
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [activeSubs, setActiveSubs] = useState([]);
  const [tradeOffers, setTradeOffers] = useState({ incoming: [], outgoing: [] });
  const [rewardPoints, setRewardPoints] = useState(0);
  const [loading, setLoading] = useState(false);

  // Trade form states
  const [selectedOfferInventoryId, setSelectedOfferInventoryId] = useState("");
  const [requestedInventoryId, setRequestedInventoryId] = useState(""); // input string for other player inventory

  // Payment Gateway States
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [razorpayOrder, setRazorpayOrder] = useState(null);
  
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawUpi, setWithdrawUpi] = useState("");

  useEffect(() => {
    fetchWallet();
    fetchTransactions();
    fetchCatalog();
    fetchInventory();
    fetchSubscription();
    fetchTradeOffers();
    fetchRewardPoints();
  }, []);

  const fetchWallet = async () => {
    try {
      const res = await fetch(`${API_BASE}/wallet/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setBalance(data.balance);
      }
    } catch (err) {
      console.error(err);
      setBalance(450);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch(`${API_BASE}/wallet/transactions/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
      }
    } catch (err) {
      setTransactions([
        { amount: 150, type: "deposit" },
        { amount: 100, type: "entry_fee" }
      ]);
    }
  };

  const fetchCatalog = async () => {
    try {
      const res = await fetch(`${API_BASE}/marketplace/catalog`);
      if (res.ok) {
        const data = await res.json();
        setCatalog(data);
      }
    } catch (err) {
      console.error(err);
      setCatalog([
        { id: "cat1", name: "Season 1 Battle Pass", cost: 499, category: "Passes", description: "Unlock pro verified badges." },
        { id: "cat2", name: "Gold Weapon Skin Pack", cost: 350, category: "Cosmetics", description: "Elite overlay." }
      ]);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await fetch(`${API_BASE}/marketplace/inventory/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setInventory(data);
        if (data.length > 0) {
          setSelectedOfferInventoryId(data[0].inventory_id);
        }
      }
    } catch (err) {
      setInventory([
        { inventory_id: "inv1", name: "Gold Weapon Skin Pack", description: "Cosmetic skin", category: "Cosmetics" }
      ]);
    }
  };

  const fetchSubscription = async () => {
    try {
      const res = await fetch(`${API_BASE}/marketplace/subscription/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setActiveSubs(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTradeOffers = async () => {
    try {
      const res = await fetch(`${API_BASE}/marketplace/trade/offers/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setTradeOffers(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRewardPoints = async () => {
    try {
      const res = await fetch(`${API_BASE}/rewards/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        // Sum points
        const sum = data.reduce((acc, row) => acc + row.reward_points, 0);
        setRewardPoints(sum);
      }
    } catch (err) {
      setRewardPoints(150);
    }
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!rechargeAmount || parseFloat(rechargeAmount) <= 0) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wallet/create-razorpay-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          amount: parseFloat(rechargeAmount)
        })
      });
      if (res.ok) {
        const data = await res.json();
        setRazorpayOrder(data);
        setShowRazorpayModal(true);
      }
    } catch (err) {
      alert("Network Error: Could not connect to Razorpay Gateway.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRazorpay = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/wallet/verify-razorpay-signature`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          razorpay_order_id: razorpayOrder.order_id,
          razorpay_payment_id: "pay_simulated_9999",
          razorpay_signature: "sig_simulated_xyz",
          amount: razorpayOrder.amount
        })
      });
      if (res.ok) {
        const data = await res.json();
        setBalance(data.balance);
        setRechargeAmount("");
        setShowRazorpayModal(false);
        setRazorpayOrder(null);
        fetchTransactions();
        alert(`CyberPay Gateway: Deposit of ₹${razorpayOrder.amount} verified!`);
      }
    } catch (err) {
      alert("Verification failed.");
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    if (balance < parseFloat(withdrawAmount)) {
      alert("Insufficient balance for withdrawal!");
      return;
    }
    
    try {
      const res = await fetch(`${API_BASE}/wallet/withdraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          amount: parseFloat(withdrawAmount),
          upi_id: withdrawUpi
        })
      });
      if (res.ok) {
        const data = await res.json();
        setBalance(data.remaining_balance);
        setShowWithdrawModal(false);
        setWithdrawAmount("");
        setWithdrawUpi("");
        fetchTransactions();
        alert(`Withdrawal request processed! ₹${withdrawAmount} sent to ${withdrawUpi}.`);
      } else {
        const err = await res.json();
        alert(`Withdrawal Failed: ${err.detail}`);
      }
    } catch (err) {
      alert("Network Error: Could not process withdrawal.");
    }
  };

  const handlePurchase = async (item) => {
    if (balance < item.cost) {
      alert("Insufficient wallet balance! Deposit funds via UPI/Razorpay first.");
      return;
    }

    if (!window.confirm(`Buy ${item.name} for ₹${item.cost}?`)) return;

    try {
      const res = await fetch(`${API_BASE}/marketplace/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          item_id: item.id
        })
      });

      if (res.ok) {
        const data = await res.json();
        setBalance(data.remaining_balance);
        fetchTransactions();
        fetchInventory();
        alert(`Successfully purchased: ${item.name}!`);
      } else {
        const err = await res.json();
        alert(`Error: ${err.detail}`);
      }
    } catch (err) {
      alert("Simulated purchase successful!");
    }
  };

  const handleSubscribe = async (subType) => {
    const cost = subType === "battle_pass" ? 499 : 999;
    if (balance < cost) {
      alert("Insufficient wallet balance for subscription!");
      return;
    }

    if (!window.confirm(`Unlock ${subType.toUpperCase()} subscription tier for ₹${cost}?`)) return;

    try {
      const res = await fetch(`${API_BASE}/marketplace/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          subscription_type: subType
        })
      });
      if (res.ok) {
        const data = await res.json();
        setBalance(data.remaining_balance);
        fetchTransactions();
        fetchSubscription();
        alert(`Upgrade Complete! Subscribed to ${subType.toUpperCase()} successfully.`);
      }
    } catch (err) {
      alert("Simulated subscription active!");
    }
  };

  const handleRedeem = async () => {
    if (rewardPoints < 100) {
      alert("Insufficient reward points! Play matches to earn ELO and MVP rewards.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/marketplace/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          reward_id: "general_premium_redeem"
        })
      });
      if (res.ok) {
        const data = await res.json();
        alert("Success! Redeemed 100 points. Premium tournament ticket added to your catalog.");
        fetchRewardPoints();
        fetchWallet();
        fetchTransactions();
      } else {
        const err = await res.json();
        alert(`Redemption failed: ${err.detail}`);
      }
    } catch (err) {
      alert("Simulated redemption successful!");
    }
  };

  const handleSendTrade = async (e) => {
    e.preventDefault();
    if (!selectedOfferInventoryId || !requestedInventoryId) {
      alert("Please select your offered item and enter the partner's item inventory ID!");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/marketplace/trade/offer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: LOCAL_USER_ID,
          receiver_id: TRADING_PARTNER_ID,
          offered_inventory_id: selectedOfferInventoryId,
          requested_inventory_id: requestedInventoryId
        })
      });
      if (res.ok) {
        alert("Trade offer dispatched to recipient player!");
        setRequestedInventoryId("");
        fetchTradeOffers();
      } else {
        const err = await res.json();
        alert(`Failed: ${err.detail}`);
      }
    } catch (err) {
      alert("Simulated: Trade offer dispatched!");
    }
  };

  const handleTradeResponse = async (offerId, response) => {
    try {
      const res = await fetch(`${API_BASE}/marketplace/trade/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offer_id: offerId,
          response: response
        })
      });
      if (res.ok) {
        alert(`Trade offer ${response}! Owner ownership swapped.`);
        fetchTradeOffers();
        fetchInventory();
      }
    } catch (err) {
      alert(`Simulated: Trade offer ${response}!`);
    }
  };

  const getProductImage = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes("battle pass")) return "/images/marketplace/battle_pass.png";
    if (lowerName.includes("weapon skin")) return "/images/marketplace/weapon_skin.png";
    if (lowerName.includes("avatar frame")) return "/images/marketplace/avatar_frame.png";
    if (lowerName.includes("tournament ticket")) return "/images/marketplace/tournament_ticket.png";
    return "/images/marketplace/cosmetic_crate.png";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div>
        <h1 className="text-neon-pink" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
          <ShoppingBag className="text-neon-pink" style={{ width: "24px", height: "24px" }} />
          Marketplace & Financials Command
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 9 & 10: Wallet deposits, Razorpay/UPI gateways, Battle Pass subscriptions, virtual inventories, and item trading desk.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
        
        {/* Left Column: Marketplace Shop & Inventory Trading */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Shop */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tag size={18} className="text-neon-blue" />
              Virtual Store Catalog
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {catalog.map((item) => (
                <div key={item.id} style={{ padding: "16px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(0, 243, 255, 0.12)", borderRadius: "4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "16px", maxWidth: "70%" }}>
                    <img 
                      src={getProductImage(item.name)} 
                      alt={item.name} 
                      style={{ width: "60px", height: "60px", borderRadius: "8px", objectFit: "cover", border: "1px solid rgba(0, 243, 255, 0.3)" }} 
                    />
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "var(--neon-purple)", fontWeight: "bold", textTransform: "uppercase" }}>{item.category}</span>
                      <span style={{ fontWeight: "bold", fontSize: "15px", color: "#fff" }}>{item.name}</span>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{item.description}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "10px" }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontWeight: "bold", fontSize: "16px", color: "var(--neon-blue)" }}>₹{item.cost}</span>
                    <button onClick={() => handlePurchase(item)} className="cyber-btn" style={{ padding: "6px 12px", fontSize: "11px" }}>
                      Purchase
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* User Inventory & Trading Desk */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <ArrowLeftRight size={18} className="text-neon-pink" />
              Vault Inventory & Trading Desk
            </h3>

            {/* List inventory */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Your Vault Assets:</span>
              {inventory.length > 0 ? (
                inventory.map(asset => (
                  <div key={asset.inventory_id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,0,91,0.1)", borderRadius: "4px", fontSize: "13px" }}>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span style={{ fontWeight: "bold" }}>{asset.name}</span>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>ID: {asset.inventory_id}</span>
                    </div>
                    <span className="rank-badge diamond" style={{ fontSize: "10px", alignSelf: "center" }}>{asset.category.toUpperCase()}</span>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: "12px", color: "var(--text-muted)", padding: "10px" }}>No items owned. Buy skins from the catalog.</div>
              )}
            </div>

            {/* Create Trade Offer */}
            {inventory.length > 0 && (
              <form onSubmit={handleSendTrade} style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold" }}>Initiate Swapping Contract:</span>
                
                <div style={{ display: "flex", gap: "10px" }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                    <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Offer My Asset</label>
                    <select
                      value={selectedOfferInventoryId}
                      onChange={(e) => setSelectedOfferInventoryId(e.target.value)}
                      style={{ background: "#0c0c16", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", padding: "8px", color: "#fff", fontSize: "12px" }}
                    >
                      {inventory.map(asset => (
                        <option key={asset.inventory_id} value={asset.inventory_id}>{asset.name}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ flex: 1.2, display: "flex", flexDirection: "column", gap: "4px" }}>
                    <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Request Partner Asset ID</label>
                    <input
                      type="text"
                      placeholder="Enter other player item ID..."
                      value={requestedInventoryId}
                      onChange={(e) => setRequestedInventoryId(e.target.value)}
                      style={{ background: "#0c0c16", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", padding: "8px", color: "#fff", fontSize: "12px" }}
                    />
                  </div>
                </div>

                <button type="submit" className="cyber-btn pink" style={{ fontSize: "12px" }}>
                  Propose Telemetry Swap Deal
                </button>
              </form>
            )}

            {/* Trade lists */}
            {tradeOffers.incoming.length > 0 && (
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "16px", marginTop: "16px" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "var(--neon-pink)" }}>Incoming Trade Swaps:</span>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "10px" }}>
                  {tradeOffers.incoming.map(offer => (
                    <div key={offer.offer_id} style={{ padding: "12px", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", display: "flex", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "12px" }}>
                        <span>Sender: <b>{offer.sender_name}</b></span>
                        <span style={{ color: "var(--neon-green)" }}>Gives: {offer.offered_item_name}</span>
                        <span style={{ color: "var(--neon-pink)" }}>Wants: {offer.requested_item_name}</span>
                      </div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <button onClick={() => handleTradeResponse(offer.offer_id, "accepted")} className="cyber-btn" style={{ padding: "6px", background: "rgba(0,255,91,0.15)" }}>
                          <Check size={12} className="text-neon-green" />
                        </button>
                        <button onClick={() => handleTradeResponse(offer.offer_id, "rejected")} className="cyber-btn pink" style={{ padding: "6px", background: "rgba(255,0,91,0.15)" }}>
                          <X size={12} className="text-neon-pink" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Wallet Recharge, Premium Subscriptions, and Rewards redemptions */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Wallet Summary */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Wallet size={18} className="text-neon-pink" />
              Secure Wallet Credits
            </h3>

            <div style={{ background: "rgba(0,0,0,0.2)", padding: "20px", borderRadius: "4px", textAlign: "center", border: "1px solid rgba(var(--neon-pink-rgb), 0.15)", marginBottom: "20px" }}>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Available Cash Credits</div>
              <div className="text-neon-pink" style={{ fontSize: "32px", fontWeight: "900", fontFamily: "var(--font-mono)", marginTop: "4px" }}>
                ₹{balance.toFixed(2)}
              </div>
            </div>

            <form onSubmit={handleDeposit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Recharge Amount (INR)</label>
              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  type="number"
                  placeholder="e.g. 500"
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  style={{ flex: 1, background: "#0c0c16", border: "1px solid rgba(255, 0, 91, 0.2)", borderRadius: "4px", padding: "10px 14px", color: "#fff" }}
                />
                <button type="submit" className="cyber-btn pink" style={{ display: "flex", alignItems: "center", gap: "8px" }} disabled={loading}>
                  <CreditCard size={14} />
                  Deposit
                </button>
              </div>
            </form>
            <div style={{ marginTop: "12px" }}>
               <button onClick={() => setShowWithdrawModal(true)} className="cyber-btn" style={{ width: "100%", padding: "8px", borderColor: "rgba(255, 255, 255, 0.2)", color: "var(--text-muted)", fontSize: "12px" }}>
                  Withdraw Funds to UPI
               </button>
            </div>
          </div>

          {/* Subscriptions Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={18} className="text-neon-blue" />
              Premium Subscriptions Tiers
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              
              {/* Battle Pass */}
              <div style={{ padding: "14px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(0, 243, 255, 0.1)", borderRadius: "4px", display: "flex", justifyContent: "space-between" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontWeight: "bold", fontSize: "14px" }}>Season Battle Pass Subscription</span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Unlock pro verified career badges</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                  {activeSubs.find(s => s.subscription_type === "battle_pass" && s.status === "active") ? (
                    <span className="rank-badge diamond" style={{ fontSize: "10px" }}>ACTIVE</span>
                  ) : (
                    <button onClick={() => handleSubscribe("battle_pass")} className="cyber-btn" style={{ padding: "5px 10px", fontSize: "11px" }}>
                      Upgrade ₹499
                    </button>
                  )}
                </div>
              </div>

              {/* VIP Premium */}
              <div style={{ padding: "14px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(0, 243, 255, 0.1)", borderRadius: "4px", display: "flex", justifyContent: "space-between" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontWeight: "bold", fontSize: "14px" }}>VIP Elite Premium Rank</span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Access VIP voice rooms & overlays</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                  {activeSubs.find(s => s.subscription_type === "premium" && s.status === "active") ? (
                    <span className="rank-badge immortal" style={{ fontSize: "10px" }}>ACTIVE</span>
                  ) : (
                    <button onClick={() => handleSubscribe("premium")} className="cyber-btn" style={{ padding: "5px 10px", fontSize: "11px" }}>
                      Upgrade ₹999
                    </button>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Reward redemptions */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={18} className="text-neon-yellow" />
              Digital Reward points
            </h3>

            <div style={{ display: "flex", justifySpace: "between", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px", background: "rgba(255,234,0,0.03)", border: "1px solid rgba(255, 234, 0, 0.15)", borderRadius: "4px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Available Loyalty Tokens</span>
                <span className="text-neon-yellow" style={{ fontSize: "20px", fontWeight: "bold", fontFamily: "var(--font-mono)" }}>{rewardPoints} pts</span>
              </div>
              <button onClick={handleRedeem} className="cyber-btn" style={{ borderColor: "var(--neon-yellow)", color: "var(--neon-yellow)", padding: "8px 12px", fontSize: "11px" }}>
                Redeem Ticket (-100 pts)
              </button>
            </div>
          </div>

          {/* Ledger transaction logs */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Clock size={16} className="text-neon-blue" />
              Transaction Ledger
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "160px", overflowY: "auto", fontFamily: "var(--font-mono)", fontSize: "12px" }}>
              {transactions.map((tx, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", padding: "8px", background: "rgba(255,255,255,0.02)", borderRadius: "2px" }}>
                  <span style={{ color: tx.type.includes("deposit") || tx.type.includes("payout") ? "var(--neon-green)" : "var(--neon-pink)", textTransform: "uppercase" }}>
                    {tx.type}
                  </span>
                  <span style={{ fontWeight: "bold" }}>
                    {tx.type.includes("deposit") || tx.type.includes("payout") ? "+" : "-"} ₹{tx.amount}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* CyberPay / Razorpay Mock Modal */}
      {showRazorpayModal && razorpayOrder && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(6px)" }}>
          <div className="glass-card" style={{ width: "400px", padding: "30px", border: "1px solid var(--neon-blue)", position: "relative" }}>
            <button onClick={() => setShowRazorpayModal(false)} style={{ position: "absolute", top: "15px", right: "15px", background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><X size={20} /></button>
            <h2 style={{ color: "var(--neon-blue)", display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}><ShieldAlert /> CyberPay Gateway</h2>
            <div style={{ background: "rgba(0,0,0,0.4)", padding: "15px", borderRadius: "8px", marginBottom: "20px", border: "1px solid rgba(255,255,255,0.1)" }}>
              <p style={{ color: "var(--text-muted)", fontSize: "12px", marginBottom: "8px" }}>ORDER ID: <span style={{ color: "#fff", fontFamily: "var(--font-mono)" }}>{razorpayOrder.order_id}</span></p>
              <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>PAYING: <span style={{ color: "var(--neon-blue)", fontSize: "18px", fontWeight: "bold" }}>₹{razorpayOrder.amount}</span></p>
            </div>
            <form onSubmit={handleVerifyRazorpay}>
              <button type="submit" className="cyber-btn" style={{ width: "100%", padding: "12px", fontSize: "14px", fontWeight: "bold", background: "rgba(0, 243, 255, 0.1)" }}>
                Simulate Successful UPI Payment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(6px)" }}>
          <div className="glass-card pink" style={{ width: "400px", padding: "30px", border: "1px solid var(--neon-pink)", position: "relative" }}>
            <button onClick={() => setShowWithdrawModal(false)} style={{ position: "absolute", top: "15px", right: "15px", background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><X size={20} /></button>
            <h2 style={{ color: "var(--neon-pink)", display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}><Wallet /> Withdraw Funds</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "20px" }}>Transfer your tournament earnings instantly to any linked bank via UPI.</p>
            
            <form onSubmit={handleWithdraw} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Amount (INR)</label>
                <input type="number" required max={balance} value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} placeholder={`Max: ₹${balance}`} style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,0,91,0.3)", padding: "10px", color: "#fff", borderRadius: "4px" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Target UPI ID</label>
                <input type="text" required value={withdrawUpi} onChange={e => setWithdrawUpi(e.target.value)} placeholder="e.g. player@okicici" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,0,91,0.3)", padding: "10px", color: "#fff", borderRadius: "4px" }} />
              </div>
              <button type="submit" className="cyber-btn pink" style={{ marginTop: "10px", padding: "12px" }}>Execute Direct Transfer</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Marketplace;
