import React from "react";
import { 
  Home, 
  Users, 
  BarChart3, 
  FileText, 
  Shield,
  LogOut
} from 'lucide-react';
import { useNavigate } from "react-router-dom";

const Sidebar = ({ activePage, setActivePage }) => {
  const navigate = useNavigate();

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "evidence", label: "Evidence Table", icon: FileText },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "users", label: "User Management", icon: Users },
    { id: "logout", label: "Logout", icon: LogOut }, // Added logout here
  ];

  const handleLogout = async () => {
    try {
      const response = await fetch("http://localhost:5000/logout", {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        navigate("/login");
      } else {
        console.error("Logout failed");
      }
    } catch (err) {
      console.error("Logout error:", err);
      navigate("/login");
    }
  };

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-gradient-to-b from-[#0f0f17] to-[#1a1a24] border-r border-purple-700/40 shadow-2xl backdrop-blur-lg">
      
      {/* Header */}
      <div className="p-6 border-b border-purple-700/40">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-lg">
            <Shield className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Admin Panel
            </h1>
            <p className="text-gray-400 text-xs mt-1">DeepLock System</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="p-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <li key={item.id}>
                <button
                  onClick={() => {
                    if (item.id === "logout") {
                      handleLogout();
                    } else {
                      setActivePage(item.id);
                    }
                  }}
                  className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 group ${
                    activePage === item.id
                      ? "bg-gradient-to-r from-purple-600/20 to-pink-600/20 text-purple-400 border border-purple-500/30 shadow-lg"
                      : item.id === "logout"
                      ? "text-red-500 hover:bg-red-600/20 hover:text-red-400"
                      : "text-gray-400 hover:bg-gray-800/50 hover:text-white hover:border hover:border-gray-700/50"
                  }`}
                >
                  <IconComponent 
                    size={20} 
                    className={
                      activePage === item.id 
                        ? "text-purple-400" 
                        : item.id === "logout"
                        ? "text-red-500 group-hover:text-red-400"
                        : "text-gray-400 group-hover:text-white"
                    } 
                  />
                  <span className={`font-medium text-sm ${item.id === "logout" ? "text-red-500 group-hover:text-red-400" : ""}`}>
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default Sidebar;
