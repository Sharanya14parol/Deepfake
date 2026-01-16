import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDropzone } from "react-dropzone";

const UploadIcon = () => (
  <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-4-4V7a4 4 0 014-4h1.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293H13a4 4 0 014 4v5a4 4 0 01-4 4H7z" />
  </svg>
);

const LoadingSpinner = () => (
  <div className="border-4 border-gray-400 border-t-purple-500 rounded-full w-8 h-8 animate-spin"></div>
);

function Upload() {
  const [file, setFile] = useState(null);
  const [type, setType] = useState("deepfake");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const navigate = useNavigate();

  // Fetch user info with proper session handling
  useEffect(() => {
    const fetchUser = async () => {
      try {
        console.log("🔍 Checking authentication status...");
        const response = await fetch("http://localhost:5000/check-auth", {
          method: "GET",
          credentials: "include", // This sends cookies with the request
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log("🔍 Auth response:", data);

        if (data.authenticated) {
          setUser({
            id: data.user_id,
            email: data.email,
            name: data.name || data.email.split('@')[0],
            role: data.role
          });
          console.log("✅ User authenticated:", data.email);
        } else {
          setUser(null);
          console.log("❌ User not authenticated");
        }
      } catch (error) {
        console.error("❌ Error checking auth:", error);
        setUser(null);
      } finally {
        setAuthChecked(true);
      }
    };

    fetchUser();
  }, []);

  const handleTypeChange = (e) => setType(e.target.value);

  const handleLogout = async () => {
    try {
      console.log("🚪 Logging out...");
      const response = await fetch("http://localhost:5000/logout", {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        console.log("✅ Logout successful");
        setUser(null);
        setFile(null);
        setResult(null);
        navigate("/login");
      } else {
        throw new Error("Logout failed");
      }
    } catch (error) {
      console.error("❌ Logout error:", error);
      // Even if logout fails, clear local state
      setUser(null);
      setFile(null);
      setResult(null);
      navigate("/login");
    }
  };

  const handleSubmit = async () => {
    if (!file) {
      alert("Please select a file.");
      return;
    }

    // Check if user is authenticated
    if (!user) {
      alert("Please login first to upload files.");
      navigate("/login");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    setLoading(true);
    setResult(null);

    try {
      console.log("📤 Uploading file...");
      const response = await fetch("http://localhost:5000/predict", {
        method: "POST",
        credentials: "include", // Important for session
        body: formData,
        // Don't set Content-Type header for FormData, browser will set it automatically
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }

      console.log("✅ Upload successful:", data);
      
      // Add user info to result for display
      setResult({
        ...data,
        username: user.name,
        user_id: user.id
      });
    } catch (err) {
      console.error("❌ Upload error:", err);
      
      if (err.message.includes("Please login first")) {
        alert("Session expired. Please login again.");
        navigate("/login");
      } else {
        alert("Error: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setResult(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    disabled: !user // Disable dropzone if user not logged in
  });

  const getModelForTask = (task) => {
    const lowerTask = task?.toLowerCase() || "";
    if (lowerTask.includes("audio")) return "CRNN";
    if (lowerTask.includes("image")) return "InceptionV3";
    if (lowerTask.includes("video")) return "ResNet18";
    if (lowerTask.includes("signature")) return "ResNet18";
    return "Unknown Model";
  };

  // Show loading while checking auth
  if (!authChecked) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 to-slate-800">
        <div className="text-white text-center">
          <div className="border-4 border-gray-400 border-t-purple-500 rounded-full w-12 h-12 animate-spin mx-auto mb-4"></div>
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 to-slate-800 px-6">
      <main className="w-full max-w-2xl backdrop-blur-lg rounded-3xl p-8 md:p-10 shadow-2xl bg-slate-900/70 border border-gray-700">
        <div className="space-y-6">
          {/* User Info */}
          {user ? (
            <div className="text-gray-300 mb-4 p-3 bg-green-900/20 border border-green-700 rounded-lg">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span>✅ Logged in as:</span>
                    <span className="font-semibold text-green-300">{user.email}</span>
                    {user.role === "admin" && (
                      <span className="bg-purple-600 text-white px-2 py-1 rounded text-xs">ADMIN</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate("/login")}
                    className="text-sm bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded transition whitespace-nowrap"
                  >
                    Switch Account
                  </button>
                  <button
                    onClick={handleLogout}
                    className="text-sm bg-red-700 hover:bg-red-600 px-3 py-1 rounded transition whitespace-nowrap"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-gray-300 mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
              <div className="flex items-center justify-between">
                <div>❌ Please login to upload files</div>
                <button
                  onClick={() => navigate("/login")}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 text-white px-4 py-2 rounded transition"
                >
                  Login
                </button>
              </div>
            </div>
          )}

          {/* Dropdown */}
          <div>
            <label htmlFor="type-select" className="block text-sm font-medium text-gray-300 mb-2">
              Select Detection Type
            </label>
            <select
              id="type-select"
              value={type}
              onChange={handleTypeChange}
              disabled={!user}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition disabled:opacity-50"
            >
              <option value="deepfake">DeepFake Detection</option>
              <option value="forgery">Forgery Detection</option>
            </select>
          </div>

          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
              isDragActive ? "border-purple-500 bg-gray-700" : "border-gray-600 hover:border-gray-500"
            } ${!user ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <input {...getInputProps()} />
            <UploadIcon />
            {file ? (
              <p className="mt-2 text-green-400 text-sm md:text-base">{file.name}</p>
            ) : (
              <p className="mt-2 text-gray-400 text-sm md:text-base">
                {isDragActive ? "Drop the file here..." : "Drag & drop a file, or click to select"}
              </p>
            )}
            {!user && (
              <p className="mt-2 text-red-400 text-sm">Please login to upload files</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={!file || loading || !user}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold py-3 px-4 rounded-lg transition duration-300 ease-in-out hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <LoadingSpinner />
                <span className="ml-2">Analyzing...</span>
              </>
            ) : (
              "Analyze Now"
            )}
          </button>
        </div>

        {/* Result Box */}
        {result && (
          <div className={`mt-10 p-6 border rounded-lg text-left animate-fade-in-up ${
            result.label === "Fake" || result.label === "Forged"
              ? "border-red-500 bg-red-900/20"
              : "border-green-500 bg-green-900/20"
          }`}>
            <h2 className="text-xl font-semibold mb-4 text-white">Analysis Result</h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p>
                  <span className="font-semibold text-blue-300">Task:</span>{" "}
                  <span className="text-gray-100">{result.task}</span>
                </p>
                <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                  {result.source === "mongodb_cache" ? "💾 Blockchain verified" : "🤖 AI Analysis + Blockchain"}
                </span>
              </div>

              <p>
                <span className="font-semibold text-blue-300">Prediction:</span>
                <span className={`ml-2 font-bold text-lg ${
                  result.label === "Fake" || result.label === "Forged"
                    ? "text-red-400"
                    : "text-green-400"
                }`}>
                  {result.label}
                </span>
              </p>

              

              {/* Display username */}
              {result.user_name && (
                <p>
                  <span className="font-semibold text-blue-300">Uploaded by:</span>{" "}
                  <span className="text-gray-100">{result.user_name}</span>
                </p>
              )}

              {result.blockchain_tx && result.blockchain_tx !== "blockchain_unavailable" && (
                <div className="border-t border-gray-600 pt-4 mt-4">
                  <div className="bg-gray-800 rounded-lg p-4 space-y-2 text-sm">
                    <p>
                      <span className="font-semibold text-blue-300">Transaction ID:</span>{" "}
                      <span className="font-mono text-blue-300 break-all">{result.blockchain_tx}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-blue-300">Timestamp:</span>{" "}
                      <span className="text-gray-100">{result.timestamp}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-blue-300">Model Used:</span>{" "}
                      <span className="text-gray-100">{getModelForTask(result.task)}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Upload;