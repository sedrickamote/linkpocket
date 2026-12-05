import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    navigate("/dashboard");
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{
        background:
          "radial-gradient(ellipse 80% 60% at 50% 0%, #FFFFFF 0%, #F5F5F7 70%)",
      }}
    >
      <div className="w-full max-w-[410px] bg-white/95 backdrop-blur-xl rounded-3xl border border-[#E5E5EA]/90 shadow-[0_24px_64px_rgba(0,0,0,0.06)] p-8 sm:p-9">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-b from-white to-[#F5F5F7] border border-[#E5E5EA] shadow-[0_2px_8px_rgba(0,0,0,0.04)] mb-4">
            <svg
              className="w-5 h-5 text-[#0071E3]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
            LinkPocket
          </h1>
          <p className="text-sm text-[#6E6E73] mt-1">
            Your personal library, cleanly organized.
          </p>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-2 bg-[#F5F5F7] p-1 rounded-xl mb-6 border border-[#E5E5EA]/60">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`py-1.5 text-sm font-medium rounded-[9px] transition-all cursor-pointer ${
              mode === "login"
                ? "bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            className={`py-1.5 text-sm font-medium rounded-[9px] transition-all cursor-pointer ${
              mode === "signup"
                ? "bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBFD] border border-[#E5E5EA] rounded-xl text-[#1D1D1F] placeholder-[#6E6E73]/55 focus:bg-white focus:outline-none focus:border-[#0071E3] focus:ring-3 focus:ring-[#0071E3]/15 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 pr-14 text-sm bg-[#FBFBFD] border border-[#E5E5EA] rounded-xl text-[#1D1D1F] placeholder-[#6E6E73]/55 focus:bg-white focus:outline-none focus:border-[#0071E3] focus:ring-3 focus:ring-[#0071E3]/15 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {mode === "signup" && (
            <div>
              <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">
                Confirm Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBFD] border border-[#E5E5EA] rounded-xl text-[#1D1D1F] placeholder-[#6E6E73]/55 focus:bg-white focus:outline-none focus:border-[#0071E3] focus:ring-3 focus:ring-[#0071E3]/15 transition"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.99] text-white text-sm font-medium rounded-xl shadow-[0_2px_10px_rgba(0,113,227,0.25)] transition-all cursor-pointer mt-2"
          >
            {mode === "login" ? "Log In" : "Create Account"}
          </button>
        </form>
      </div>

      <p className="text-xs text-[#6E6E73] mt-6">
        Simple, private link management.
      </p>
    </div>
  );
}
