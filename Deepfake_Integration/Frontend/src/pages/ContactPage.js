import React, { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";

export default function ContactPage() {
  const [formData, setFormData] = useState({ 
    name: "", 
    email: "", 
    subject: "",  // Added subject field
    message: "" 
  });
  const [status, setStatus] = useState(""); // For showing success or error message

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("Sending...");

    try {
      const response = await fetch("http://localhost:5000/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setStatus("✅ Message sent successfully!");
        setFormData({ name: "", email: "", subject: "", message: "" });
      } else {
        setStatus("⚠️ Failed to send message. Please try again.");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setStatus("❌ Server error. Please try again later.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-gray-200 flex flex-col items-center py-16 px-6">
      {/* Heading */}
      <h1 className="text-4xl md:text-5xl font-extrabold text-center mb-10 bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
        Contact <span className="text-white">DeepLock</span>
      </h1>

      {/* Container */}
      <div className="grid md:grid-cols-2 gap-10 w-full max-w-5xl">
        {/* Left - Contact Info */}
        <div className="bg-gradient-to-br from-[#1a1a24] to-[#242433] p-8 rounded-3xl border border-gray-700/80 backdrop-blur-lg shadow-xl hover:border-purple-500 transition">
          <h2 className="text-2xl font-semibold mb-6 text-white">Get in Touch</h2>
          <p className="text-gray-400 mb-6 leading-relaxed">
            Have questions or feedback? We'd love to hear from you.
            Reach out anytime — the DeepLock team is here to help secure digital truth.
          </p>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Mail className="text-purple-400" />
              <p>support@deeplock.ai</p>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="text-purple-400" />
              <p>+91 98765 43210</p>
            </div>
            <div className="flex items-center space-x-3">
              <MapPin className="text-purple-400" />
              <p>Bengaluru, India</p>
            </div>
          </div>
        </div>

        {/* Right - Contact Form */}
        <form
          className="bg-[#111111]/80 p-8 rounded-3xl border border-gray-800 shadow-2xl backdrop-blur-md hover:border-pink-500 transition-all"
          onSubmit={handleSubmit}
        >
          <h2 className="text-2xl font-semibold mb-6 text-white">Send a Message</h2>

          <div className="space-y-4">
            <input
              type="text"
              name="name"
              placeholder="Your Name"
              value={formData.name}
              onChange={handleChange}
              className="w-full p-3 bg-[#1a1a1f] rounded-lg border border-gray-700 text-white focus:ring-2 focus:ring-purple-500 outline-none transition"
              required
            />
            <input
              type="email"
              name="email"
              placeholder="Your Email"
              value={formData.email}
              onChange={handleChange}
              className="w-full p-3 bg-[#1a1a1f] rounded-lg border border-gray-700 text-white focus:ring-2 focus:ring-purple-500 outline-none transition"
              required
            />
            <input
              type="text"
              name="subject"
              placeholder="Subject"
              value={formData.subject}
              onChange={handleChange}
              className="w-full p-3 bg-[#1a1a1f] rounded-lg border border-gray-700 text-white focus:ring-2 focus:ring-purple-500 outline-none transition"
              required
            />
            <textarea
              name="message"
              placeholder="Your Message"
              rows="5"
              value={formData.message}
              onChange={handleChange}
              className="w-full p-3 bg-[#1a1a1f] rounded-lg border border-gray-700 text-white focus:ring-2 focus:ring-pink-500 outline-none transition"
              required
            ></textarea>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-3 rounded-lg hover:scale-105 transition-transform shadow-lg"
            >
              Send Message
            </button>
          </div>

          {status && (
            <p className="text-center text-sm mt-4 text-gray-400">{status}</p>
          )}
        </form>
      </div>

      {/* Footer */}
      <p className="text-gray-500 text-sm mt-16 border-t border-gray-800 pt-6 text-center">
        © {new Date().getFullYear()} DeepLock. All rights reserved.
      </p>
    </div>
  );
}