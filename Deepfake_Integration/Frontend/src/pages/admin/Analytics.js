// Analytics.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

const COLORS = {
  Audio: "#a78bfa",
  Video: "#60a5fa",
  Image: "#f472b6",
  Signature: "#34d399",
  Unknown: "#fcd34d",
};

const Analytics = () => {
  const [chartData, setChartData] = useState([]);
  const [modelData, setModelData] = useState([]);
  const [userActivity, setUserActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      setError(null);
      const endpoints = [
        "http://localhost:5000/evidences",
        "http://127.0.0.1:5000/evidences",
      ];

      let response = null;
      for (const endpoint of endpoints) {
        try {
          response = await axios.get(endpoint, {
            timeout: 10000,
            withCredentials: true,
          });
          break;
        } catch (err) {
          continue;
        }
      }

      if (response && response.data) {
        const dataArray = Array.isArray(response.data) ? response.data : [];
        processAnalyticsData(dataArray);
      } else {
        setError("Unable to fetch analytics data");
      }
    } catch (err) {
      setError(`Failed to fetch analytics: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (data) => {
    // Media type distribution
    const typeCounts = { Audio: 0, Video: 0, Image: 0, Signature: 0, Unknown: 0 };
    const modelCounts = {};
    const userCounts = {};

    data.forEach((item) => {
      const mediaType = getMediaTypeFromTask(item.task);
      const modelUsed = getModelFromTask(item.task);
      const username = item.user_name || "Anonymous";

      typeCounts[mediaType] = (typeCounts[mediaType] || 0) + 1;
      modelCounts[modelUsed] = (modelCounts[modelUsed] || 0) + 1;
      userCounts[username] = (userCounts[username] || 0) + 1;
    });

    setChartData(
      Object.entries(typeCounts)
        .filter(([_, v]) => v > 0)
        .map(([key, val]) => ({ name: key, value: val }))
    );

    setModelData(
      Object.entries(modelCounts)
        .filter(([_, v]) => v > 0)
        .map(([key, val]) => ({ model: key, count: val }))
        .sort((a, b) => b.count - a.count)
    );

    setUserActivity(
      Object.entries(userCounts)
        .filter(([_, v]) => v > 0)
        .map(([key, val]) => ({ user: key, uploads: val }))
        .sort((a, b) => b.uploads - a.uploads)
        .slice(0, 10) // Top 10 users
    );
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-300 text-lg animate-pulse">
          Loading analytics...
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-purple-400 mb-8">
        Analytics & Insights
      </h1>

      {error && (
        <div className="bg-red-900 border border-red-700 text-white p-4 rounded-lg mb-6">
          <p className="font-bold">Error: {error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Media Type Distribution */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-2xl border border-purple-700/40">
          <h2 className="text-2xl font-semibold mb-4 text-purple-300">
            Media Type Distribution
          </h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  label={({ name, percent }) =>
                    `${name}: ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={100}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[entry.name] || "#ddd"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f1f1f",
                    border: "1px solid #a855f7",
                    color: "#fff",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Usage */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-2xl border border-green-700/40">
          <h2 className="text-2xl font-semibold mb-4 text-green-300">
            Model Usage
          </h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                <XAxis dataKey="model" stroke="#ccc" angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#ccc" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f1f1f",
                    border: "1px solid #10b981",
                    color: "#fff",
                  }}
                />
                <Bar dataKey="count" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* User Activity */}
      <div className="bg-gray-800 p-6 rounded-2xl shadow-2xl border border-blue-700/40">
        <h2 className="text-2xl font-semibold mb-4 text-blue-300">
          Top Users by Upload Activity
        </h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={userActivity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="user" stroke="#ccc" angle={-45} textAnchor="end" height={80} />
              <YAxis stroke="#ccc" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1f1f1f",
                  border: "1px solid #3b82f6",
                  color: "#fff",
                }}
              />
              <Bar dataKey="uploads" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Analytics;