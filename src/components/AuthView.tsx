import React, { useState } from "react";
import { useNexus } from "../context/NexusContext.js";

export const AuthView: React.FC = () => {
  const { login, register, error } = useNexus();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    setLoading(true);

    try {
      if (isLogin) {
        const success = await login(email, password);
        if (!success) {
          setLocalErr("Invalid credentials. Please verify your secure email ID and password.");
        } else {
          setRegistrationSuccess(false);
        }
      } else {
        const success = await register(name, email, password, currency);
        if (success) {
          setRegistrationSuccess(true);
          setIsLogin(true); // Switch to login form immediately
          setPassword(""); // Clear password input for security, but keep email populated
          setLocalErr(null);
        } else {
          setLocalErr("Registration failed. Email might already be taken.");
        }
      }
    } catch (err: any) {
      setLocalErr(err.message || "An unexpected security incident occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-[#e5e1e4] flex items-center justify-center p-4 relative overflow-hidden">
      
      {/* Dynamic Background decor gradients matching screenshots */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#d2bbff]/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-[#89ceff]/5 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-md bg-gradient-to-b from-[#18181b] to-[#121214] border border-white/10 rounded-2xl p-8 shadow-2xl relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Core logo representation */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#7c3aed] flex items-center justify-center mx-auto mb-4 border border-[#d2bbff]/20">
            <span className="material-symbols-outlined text-white text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>dataset</span>
          </div>
          <h2 className="font-display font-bold text-2xl text-white">LifeOS Hub</h2>
          <p className="text-xs text-[#ccc3d8]/60 mt-1.5 uppercase font-mono tracking-widest">Personal Encrypted Digital Ecosystem</p>
        </div>

        {/* Dynamic header toggles */}
        <div className="flex border-b border-white/5 mb-6 text-center text-xs">
          <button 
            onClick={() => { setIsLogin(true); setLocalErr(null); }}
            className={`flex-1 pb-3 font-semibold transition-all cursor-pointer ${isLogin ? "text-[#d2bbff] border-b-2 border-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
          >
            SIGN IN
          </button>
          <button 
            onClick={() => { setIsLogin(false); setLocalErr(null); setRegistrationSuccess(false); }}
            className={`flex-1 pb-3 font-semibold transition-all cursor-pointer ${!isLogin ? "text-[#d2bbff] border-b-2 border-[#d2bbff]" : "text-[#ccc3d8]/40"}`}
          >
            CREATE ID
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {registrationSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3.5 rounded-lg leading-relaxed flex items-start gap-2.5">
              <span className="material-symbols-outlined text-sm text-emerald-400 mt-0.5">check_circle</span>
              <div>
                <p className="font-semibold text-emerald-300">Account Created Securely</p>
                <p className="text-[#ccc3d8]/70 mt-0.5">Please verify your credentials below to decrypt and load your life-ledger.</p>
              </div>
            </div>
          )}
          
          {!isLogin && (
            <>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/60 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Carter"
                  className="w-full bg-[#201f22] border border-white/10 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/60 mb-1">Account Currency (Cannot be changed later)</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50 cursor-pointer transition-colors"
                >
                  <option value="USD">US Dollar ($)</option>
                  <option value="INR">Indian Rupee (₹)</option>
                  <option value="EUR">Euro (€)</option>
                  <option value="GBP">British Pound (£)</option>
                  <option value="JPY">Japanese Yen (¥)</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/60 mb-1">Secure Email ID</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. user@domain.com"
              className="w-full bg-[#201f22] border border-white/10 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/60 mb-1">E2E Verification Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#201f22] border border-white/10 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50"
            />
          </div>

          {/* Validation outputs */}
          {(localErr || error) && (
            <div className="bg-[#93000a]/20 border border-[#93000a]/40 text-[#ffb4ab] text-xs p-3 rounded-lg leading-relaxed">
              {localErr || error}
            </div>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-[#7c3aed] text-white py-3 rounded-lg text-xs font-semibold hover:bg-opacity-95 disabled:opacity-50 transition-all font-mono tracking-wider cursor-pointer"
          >
            {loading ? "INITIALIZING LEDGER..." : isLogin ? "DECRYPT LEDGER" : "SEED NEW PORTFOLIO"}
          </button>
        </form>

        <div className="mt-8 text-center text-[10px] text-[#ccc3d8]/30 font-mono space-y-1">
          <p>PROTECTED BY AES-256 BANK-GRADE ENCRYPTION</p>
          <p>SYSTEM ACCESS ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
        </div>

      </div>
    </div>
  );
};
