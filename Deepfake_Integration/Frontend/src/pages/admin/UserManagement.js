import React, { useEffect, useState } from "react";
import axios from "axios";

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setError(null);
      setLoading(true);
      
      console.log("🔄 Fetching users from /api/users...");
      
      const response = await axios.get("http://localhost:5000/api/users", {
        timeout: 10000,
        withCredentials: true,
      });

      console.log("✅ Users API response:", response.data);

      if (response.data && Array.isArray(response.data)) {
        setUsers(response.data);
      } else {
        setError("Invalid response format from server");
      }
    } catch (err) {
      console.error("❌ Error fetching users:", err);
      setError(`Failed to fetch users: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const refreshUsers = () => {
    fetchUsers();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-300 text-lg">Loading user data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-purple-400">
          User Management
        </h1>
        <button
          onClick={refreshUsers}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          Refresh Users
        </button>
      </div>

      {error && (
        <div className="bg-red-900 border border-red-700 text-white p-4 rounded-lg mb-6">
          <div className="flex justify-between items-center">
            <p className="font-bold">Error: {error}</p>
            <button
              onClick={refreshUsers}
              className="bg-red-700 hover:bg-red-800 text-white px-3 py-1 rounded text-sm"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <div className="bg-gray-800 rounded-2xl shadow-2xl border border-purple-700/40 overflow-hidden">
        <div className="p-6 border-b border-purple-700/40">
          <h2 className="text-xl font-semibold text-white">
            Registered Users ({users.length} users)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-gray-100">
            <thead className="bg-purple-700 text-white text-base">
              <tr>
                <th className="p-4 text-left">User ID</th>
                <th className="p-4 text-left">Name</th>
                <th className="p-4 text-left">Email</th>
                <th className="p-4 text-left">Role</th>
                <th className="p-4 text-left">Uploads</th>
                <th className="p-4 text-left">Last Activity</th>
                <th className="p-4 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, idx) => (
                <tr
                  key={user._id}
                  className="border-t border-purple-600/40 hover:bg-purple-700/30 transition-colors"
                >
                  <td className="p-4 font-mono text-sm">
                    {user._id === "admin" ? "admin" : `${user._id.slice(0, 8)}...`}
                  </td>
                  <td className="p-4 font-semibold text-blue-300">
                    {user.name}
                  </td>
                  <td className="p-4 text-gray-300">{user.email}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        user.role === "admin"
                          ? "bg-red-600 text-white"
                          : "bg-green-600 text-white"
                      }`}
                    >
                      {user.role || "user"}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className="bg-purple-600 text-white px-2 py-1 rounded-full text-sm">
                      {user.upload_count || 0}
                    </span>
                  </td>
                  <td className="p-4 text-gray-300 text-sm">
                    {user.last_activity ? new Date(user.last_activity).toLocaleDateString() : "Never"}
                  </td>
                  <td className="p-4">
                    <span className="text-green-400 font-semibold">Active</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <div className="p-8 text-center text-gray-400">
            <div className="text-6xl mb-4">👥</div>
            <p className="text-lg mb-2">No users found.</p>
            <p className="text-sm">Users will appear here after they register.</p>
          </div>
        )}
      </div>

      

      {/* User Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div className="bg-gray-800 p-6 rounded-2xl border border-blue-700/40">
          <div className="text-center">
            <p className="text-gray-400 text-sm">Total Users</p>
            <p className="text-3xl font-bold text-white mt-2">{users.length}</p>
          </div>
        </div>
        <div className="bg-gray-800 p-6 rounded-2xl border border-green-700/40">
          <div className="text-center">
            <p className="text-gray-400 text-sm">Regular Users</p>
            <p className="text-3xl font-bold text-white mt-2">
              {users.filter(u => u.role !== "admin").length}
            </p>
          </div>
        </div>
        <div className="bg-gray-800 p-6 rounded-2xl border border-red-700/40">
          <div className="text-center">
            <p className="text-gray-400 text-sm">Admin Users</p>
            <p className="text-3xl font-bold text-white mt-2">
              {users.filter(u => u.role === "admin").length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;