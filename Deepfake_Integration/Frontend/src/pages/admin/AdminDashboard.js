import React, { useState } from "react";
import Sidebar from "./Sidebar";
import DashboardHome from "./DashboardHome";
import EvidenceTable from "./EvidenceTable";
import Analytics from "./Analytics";
import UserManagement from "./UserManagement";

const AdminDashboard = () => {
  const [activePage, setActivePage] = useState("dashboard");

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardHome />;
      case "evidence":
        return <EvidenceTable />;
      case "analytics":
        return <Analytics />;
      case "users":
        return <UserManagement />;
      default:
        return <DashboardHome />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b0b0f] via-black to-[#0f0f17] text-white flex">
      {/* Sidebar */}
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      
      {/* Main Content */}
      <div className="flex-1 p-8 ml-64">
        {renderPage()}
      </div>
    </div>
  );
};

export default AdminDashboard;