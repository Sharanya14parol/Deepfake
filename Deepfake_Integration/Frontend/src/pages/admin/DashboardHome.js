// DashboardHome.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

const DashboardHome = () => {
  const [stats, setStats] = useState({
    totalUploads: 0,
    realCount: 0,
    fakeCount: 0,
    topModel: "None",
    modelUsageCount: 0,
    todayCount: 0,
  });
  const [weeklyActivity, setWeeklyActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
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
        calculateStats(dataArray);
      } else {
        setError("Unable to fetch data");
      }
    } catch (err) {
      setError(`Failed to fetch data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    const realCount = data.filter((e) =>
      e.prediction?.toLowerCase().includes("real")
    ).length;
    const fakeCount = data.filter(
      (e) =>
        e.prediction?.toLowerCase().includes("fake") ||
        e.prediction?.toLowerCase().includes("forged")
    ).length;

    // Model usage
    const modelCounts = {};
    data.forEach((e) => {
      const model = getModelFromTask(e.task);
      modelCounts[model] = (modelCounts[model] || 0) + 1;
    });
    const topModel = Object.entries(modelCounts).sort((a, b) => b[1] - a[1])[0] || [
      "None",
      0,
    ];

    // Today's count
    const today = new Date();
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const todayCount = data.filter((e) => {
      try {
        let evidenceDate;
        if (e.created_at) {
          evidenceDate = new Date(e.created_at);
        } else if (e.timestamp) {
          const [day, month, yearTime] = e.timestamp.split("-");
          const [year, time] = yearTime.split(" ");
          evidenceDate = new Date(`${month}-${day}-${year} ${time}`);
        } else {
          return false;
        }
        return evidenceDate >= todayStart;
      } catch (error) {
        return false;
      }
    }).length;

    // Weekly activity
    const weeklyData = generateWeeklyActivity(data);

    setStats({
      totalUploads: data.length,
      realCount,
      fakeCount,
      topModel: topModel[0],
      modelUsageCount: topModel[1],
      todayCount,
    });

    setWeeklyActivity(weeklyData);
  };

  const generateWeeklyActivity = (data) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const weeklyData = days.map((day) => ({ day, uploads: 0 }));

    data.forEach((item) => {
      try {
        let uploadDate;
        if (item.created_at) {
          uploadDate = new Date(item.created_at);
        } else if (item.timestamp) {
          const [day, month, yearTime] = item.timestamp.split("-");
          const [year, time] = yearTime.split(" ");
          uploadDate = new Date(`${month}-${day}-${year} ${time}`);
        } else {
          return;
        }

        const dayName = days[uploadDate.getDay()];
        const weeklyEntry = weeklyData.find((d) => d.day === dayName);
        if (weeklyEntry) {
          weeklyEntry.uploads++;
        }
      } catch (error) {
        console.log("Error parsing date for weekly activity:", error);
      }
    });

    return weeklyData;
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
          Loading dashboard data...
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-purple-400 mb-8">
        Dashboard Overview
      </h1>

      {error && (
        <div className="bg-red-900 border border-red-700 text-white p-4 rounded-lg mb-6">
          <p className="font-bold">Error: {error}</p>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 p-6 rounded-2xl border border-purple-700/40 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Uploads</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats.totalUploads}
              </p>
            </div>
            <div className="bg-purple-600 p-3 rounded-full">
              <span className="text-white text-xl">📊</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-2xl border border-blue-700/40 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Detection Ratio</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats.realCount}:{stats.fakeCount}
              </p>
            </div>
            <div className="bg-blue-600 p-3 rounded-full">
              <span className="text-white text-xl">⚖️</span>
            </div>
          </div>
          <p className="text-gray-400 text-sm mt-2">Real : Fake</p>
        </div>

        <div className="bg-gray-800 p-6 rounded-2xl border border-green-700/40 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Top Model</p>
              <p className="text-xl font-bold text-white mt-2 truncate">
                {stats.topModel}
              </p>
            </div>
            <div className="bg-green-600 p-3 rounded-full">
              <span className="text-white text-xl">🤖</span>
            </div>
          </div>
          <p className="text-gray-400 text-sm mt-2">{stats.modelUsageCount} uses</p>
        </div>

        <div className="bg-gray-800 p-6 rounded-2xl border border-yellow-700/40 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Today's Uploads</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats.todayCount}
              </p>
            </div>
            <div className="bg-yellow-600 p-3 rounded-full">
              <span className="text-white text-xl">🕒</span>
            </div>
          </div>
          <p className="text-gray-400 text-sm mt-2">Last 24 hours</p>
        </div>
      </div>

      {/* Upload Activity Timeline */}
      <div className="bg-gray-800 p-6 rounded-2xl shadow-2xl mb-8 border border-orange-700/40">
        <h2 className="text-2xl font-semibold mb-4 text-orange-300">
          Upload Activity (Last 7 Days)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyActivity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="day" stroke="#ccc" />
              <YAxis stroke="#ccc" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1f1f1f",
                  border: "1px solid #f59e0b",
                  color: "#fff",
                }}
              />
              <Area
                type="monotone"
                dataKey="uploads"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 text-center text-gray-400 text-sm">
          Total uploads this week:{" "}
          {weeklyActivity.reduce((sum, day) => sum + day.uploads, 0)}
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;