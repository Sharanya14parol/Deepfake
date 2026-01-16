import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const LoginPage = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const navigate = useNavigate();

  // Check if user is already logged in
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      console.log("🔍 Checking if user needs to login...");
      const res = await fetch("http://localhost:5000/check-auth", {
        method: "GET",
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json();
        console.log("🔍 Auth check response:", data);
        
        if (data.authenticated) {
          console.log("✅ User is already logged in");
          // ✅ FIXED: Only redirect if user is NOT on login page
          // If user is already logged in and tries to access login page,
          // redirect them to appropriate dashboard
          if (data.role === "admin" || data.email === "admin@gmail.com") {
            console.log("🔄 Redirecting admin to admin dashboard");
            navigate("/adminDashboard");
          } else {
            console.log("🔄 Redirecting user to upload page");
            navigate("/upload");
          }
        } else {
          console.log("❌ User is not logged in, showing login form");
          // User is not logged in, show the login form (no redirect needed)
        }
      }
    } catch (err) {
      console.error("Auth check failed:", err);
    } finally {
      setAuthChecked(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Validation
    if (isRegister && !name.trim()) {
      setError("Please enter your full name");
      setLoading(false);
      return;
    }

    if (!email || !password) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }

    const url = isRegister
      ? "http://localhost:5000/register"
      : "http://localhost:5000/login";

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(
          isRegister ? { name: name.trim(), email, password } : { email, password }
        ),
      });

      const data = await res.json();

      if (res.ok) {
        // Store user info in localStorage for quick access
        localStorage.setItem("user", JSON.stringify({
          name: data.name || name,
          email: data.email || email,
          role: data.role || "user",
          user_id: data.user_id
        }));

        // Show success message
        alert(`${data.message}`);

        // Redirect based on role
        if (data.role === "admin") {
          navigate("/adminDashboard");
        } else {
          navigate("/upload");
        }
      } else {
        setError(data.error || "Authentication failed");
      }
    } catch (err) {
      console.error("Network error:", err);
      setError("Cannot connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setError("");
  };

  // Show loading while checking auth
  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] text-white">
        <div className="text-center">
          <div className="border-4 border-gray-400 border-t-purple-500 rounded-full w-12 h-12 animate-spin mx-auto mb-4"></div>
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] text-white p-4">
      <div className="bg-[#151018]/90 backdrop-blur-md border border-purple-700/30 shadow-[0_0_25px_-5px_rgba(168,85,247,0.3)] p-8 md:p-10 rounded-3xl w-full max-w-md transition-all duration-300 hover:shadow-[0_0_35px_-5px_rgba(168,85,247,0.5)]">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent mb-2">
            DeepGuard AI
          </h1>
          <h2 className="text-xl md:text-2xl font-semibold text-gray-300">
            {isRegister ? "Create Account" : "Welcome Back"}
          </h2>
          <p className="text-gray-400 text-sm mt-2">
            {isRegister ? "Join us to secure your digital content" : "Sign in to continue"}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Full Name
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 bg-[#1e1a26] border border-purple-700/40 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                required
                disabled={loading}
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 bg-[#1e1a26] border border-purple-700/40 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 bg-[#1e1a26] border border-purple-700/40 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all"
              required
              disabled={loading}
              minLength={isRegister ? 6 : 1}
            />
            {isRegister && (
              <p className="text-xs text-gray-400 mt-1">
                Password must be at least 6 characters long
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-3 rounded-lg shadow-lg hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                {isRegister ? "Creating Account..." : "Signing In..."}
              </>
            ) : (
              isRegister ? "Create Account" : "Sign In"
            )}
          </button>
        </form>

        

        {/* Toggle between Login/Register */}
        <div className="text-center mt-6 pt-4 border-t border-gray-700/50">
          <p className="text-gray-400">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                clearForm();
              }}
              disabled={loading}
              className="text-purple-400 hover:text-pink-400 font-medium transition-colors disabled:opacity-50"
            >
              {isRegister ? "Sign In" : "Create Account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;