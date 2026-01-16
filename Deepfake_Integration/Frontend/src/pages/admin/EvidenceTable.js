import React, { useEffect, useState } from "react";
import axios from "axios";

const EvidenceTable = () => {
  const [evidences, setEvidences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setError(null);
      setLoading(true);
      
      // Fetch both evidences and users in parallel
      const [evidencesResponse, usersResponse] = await Promise.all([
        axios.get("http://localhost:5000/evidences", {
          timeout: 10000,
          withCredentials: true,
        }).catch(err => {
          console.error("Error fetching evidences:", err);
          return { data: [] };
        }),
        axios.get("http://localhost:5000/api/users", {
          timeout: 10000,
          withCredentials: true,
        }).catch(err => {
          console.error("Error fetching users:", err);
          return { data: [] };
        })
      ]);

      console.log("📊 Evidences data:", evidencesResponse.data);
      console.log("👥 Users data:", usersResponse.data);

      if (evidencesResponse.data && Array.isArray(evidencesResponse.data)) {
        setUsers(usersResponse.data || []);
        processData(evidencesResponse.data, usersResponse.data || []);
      } else {
        setError("No evidence data found");
      }
    } catch (err) {
      console.error("❌ Error fetching data:", err);
      setError(`Failed to fetch data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const processData = (evidenceData, userData) => {
    // Create a mapping of user_id to user name
    const userMap = {};
    userData.forEach(user => {
      userMap[user._id] = user.name;
    });

    console.log("🗺️ User mapping:", userMap);

    const processedData = evidenceData.map((item, index) => {
      const mediaType = getMediaTypeFromTask(item.task);
      const modelUsed = getModelFromTask(item.task);
      
      // Get username from userMap or use fallbacks
      let username = "Anonymous User";
      if (item.user_id) {
        if (item.user_id === "admin") {
          username = "Admin";
        } else if (userMap[item.user_id]) {
          username = userMap[item.user_id];
        } else if (item.user_name) {
          username = item.user_name;
        }
      }

      console.log(`🔍 Evidence ${index}: user_id=${item.user_id}, username=${username}`);

      return {
        uploadId: index + 1,
        mediaType,
        modelUsed,
        uploadedBy: username,
        userId: item.user_id,
        prediction: item.prediction,
        confidence: item.confidence || 0,
        timestamp: item.timestamp || (item.created_at ? new Date(item.created_at).toLocaleString() : "Unknown"),
        txHash: item.transactionHash,
        task: item.task,
        created_at: item.created_at,
        _raw: item // Keep raw data for debugging
      };
    });

    setEvidences(processedData);
  };

  const getMediaTypeFromTask = (task) => {
    if (!task) return "Unknown";
    const taskLower = task.toLowerCase().trim();
    if (taskLower.includes("audio")) return "Audio";
    if (taskLower.includes("video")) return "Video";
    if (taskLower.includes("image")) return "Image";
    if (taskLower.includes("signature")) return "Signature";
    return "Unknown";
  };

  const getModelFromTask = (task) => {
    if (!task) return "Unknown";
    const taskLower = task.toLowerCase().trim();
    if (taskLower.includes("audio")) return "CRNN";
    if (taskLower.includes("video")) return "ResNet-18";
    if (taskLower.includes("image")) return "Inception V3";
    if (taskLower.includes("signature")) return "ResNet-18";
    return "Unknown";
  };

  const refreshData = () => {
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-300 text-lg">Loading evidence data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-purple-400">
          Evidence Management
        </h1>
        <button
          onClick={refreshData}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="bg-red-900 border border-red-700 text-white p-4 rounded-lg mb-6">
          <div className="flex justify-between items-center">
            <p className="font-bold">Error: {error}</p>
            <button
              onClick={refreshData}
              className="bg-red-700 hover:bg-red-800 text-white px-3 py-1 rounded text-sm"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <div className="bg-gray-800 rounded-2xl shadow-2xl border border-purple-700/40 overflow-hidden">
        <div className="p-6 border-b border-purple-700/40">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-white">
              All Uploaded Evidence ({evidences.length} items)
            </h2>
            <div className="text-sm text-gray-400">
              {users.length} users in system
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-gray-100">
            <thead className="bg-purple-700 text-white text-base">
              <tr>
                <th className="p-4 text-left">ID</th>
                <th className="p-4 text-left">Media Type</th>
                <th className="p-4 text-left">Model</th>
                <th className="p-4 text-left">Uploaded By</th>
                <th className="p-4 text-left">Date & Time</th>
                <th className="p-4 text-left">Result</th>
              </tr>
            </thead>
            <tbody>
              {evidences.map((ev, idx) => (
                <tr
                  key={idx}
                  className="border-t border-purple-600/40 hover:bg-purple-700/30 transition-colors"
                >
                  <td className="p-4 font-mono text-sm">{ev.uploadId}</td>
                  <td className="p-4">
                    <span className={`font-medium ${
                      ev.mediaType === 'Audio' ? 'text-blue-300' :
                      ev.mediaType === 'Video' ? 'text-purple-300' :
                      ev.mediaType === 'Image' ? 'text-green-300' :
                      ev.mediaType === 'Signature' ? 'text-orange-300' :
                      'text-gray-300'
                    }`}>
                      {ev.mediaType}
                    </span>
                  </td>
                  <td className="p-4 text-purple-300 font-medium">
                    {ev.modelUsed}
                  </td>
                  <td className="p-4">
                    <span className={`font-medium ${
                      ev.uploadedBy === 'Admin' ? 'text-red-300' : 
                      ev.uploadedBy === 'Anonymous User' ? 'text-gray-300' : 'text-blue-300'
                    }`}>
                      {ev.uploadedBy}
                    </span>
                  </td>
                  <td className="p-4 text-gray-300 text-sm">
                    {ev.timestamp}
                  </td>
                  <td
                    className={`p-4 font-semibold ${
                      ev.prediction?.toLowerCase().includes("real")
                        ? "text-green-400"
                        : ev.prediction?.toLowerCase().includes("fake") ||
                          ev.prediction?.toLowerCase().includes("forged")
                        ? "text-red-400"
                        : "text-yellow-400"
                    }`}
                  >
                    {ev.prediction}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {evidences.length === 0 && !loading && (
          <div className="p-8 text-center text-gray-400">
            <div className="text-6xl mb-4">📊</div>
            <p className="text-lg mb-2">No evidence records found.</p>
            <p className="text-sm">Upload some files to see evidence data here.</p>
          </div>
        )}
      </div>

    
    </div>
  );
};

export default EvidenceTable;