import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import Upload from "./pages/UploadPage.jsx";
import ContactPage from "./pages/ContactPage.js";
import LoginPage from "./pages/LoginPage.js";
import AboutPage from "./pages/AboutPage.js";
import AdminDashboard from "./pages/admin/AdminDashboard.js";

function App() {
  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* <Route path="/adminDashboard" element={<AdminDashboard />} /> */}

        <Route path="/adminDashboard" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
