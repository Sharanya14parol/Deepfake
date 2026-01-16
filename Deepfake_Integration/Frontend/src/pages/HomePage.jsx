import React from "react";
import { Link } from "react-router-dom";
import { Shield, ImageIcon, Mic, Video, PenTool } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-gray-200 flex flex-col">
      {/* Navbar */}
      <nav className="flex justify-between items-center px-10 py-5 bg-[#111111]/80 backdrop-blur-md border-b border-gray-800">
        <div className="flex items-center space-x-2">
          <Shield className="text-purple-500" size={28} />
          <h1 className="text-2xl font-bold text-white">
            Deep<span className="text-purple-500">Lock</span>
          </h1>
        </div>
        <div className="flex space-x-8 text-lg">
          <Link to="/" className="hover:text-purple-400">Home</Link>
          <Link to="/about" className="hover:text-purple-400">About</Link>
          <Link to="/contact" className="hover:text-purple-400">Contact</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center text-center flex-1 px-6 mt-16">
        <h2 className="text-4xl md:text-5xl font-bold mb-4 text-white">
          Verifying Reality, <span className="text-purple-500">Unmasking Deception</span>
        </h2>
        <p className="text-gray-400 text-lg max-w-2xl mb-8">
          DeepLock uses cutting-edge AI and blockchain technology to detect deepfakes
          in images, audio, videos, and even digital signatures — ensuring truth in a synthetic world.
        </p>
        <Link
          to="/login"
          className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl font-semibold text-white shadow-lg hover:scale-105 transition-transform"
        >
          Get Started
        </Link>
      </section>

      {/* Features Section */}
      <section className="bg-[#111111] py-16">
        <h3 className="text-center text-3xl font-semibold mb-10 text-white">
          What We Detect
        </h3>
        <div className="grid md:grid-cols-4 sm:grid-cols-2 gap-10 max-w-6xl mx-auto px-6">
          {[
            { icon: <ImageIcon size={40} />, label: "Image Deepfake" },
            { icon: <Mic size={40} />, label: "Audio Deepfake" },
            { icon: <Video size={40} />, label: "Video Deepfake" },
            { icon: <PenTool size={40} />, label: "Signature Forgery" },
          ].map((item, index) => (
            <div
              key={index}
              className="bg-[#1a1a1f] rounded-2xl p-8 flex flex-col items-center text-center border border-gray-800 hover:border-purple-500 transition"
            >
              <div className="text-purple-400 mb-4">{item.icon}</div>
              <h4 className="font-semibold text-xl text-white">{item.label}</h4>
            </div>
          ))}
        </div>
      </section>

      {/* Info Section */}
      <section className="bg-[#0b0b0f] py-16 px-6 text-center border-t border-gray-800">
        <h3 className="text-3xl font-semibold mb-6 text-white">
          What is a Deepfake?
        </h3>
        <p className="max-w-4xl mx-auto text-gray-400 text-lg leading-relaxed">
          A deepfake is a synthetic media in which a person’s likeness, voice, or behavior is
          manipulated using AI. DeepLock combats this digital deception by analyzing subtle
          inconsistencies and verifying authenticity through blockchain-backed validation.
        </p>
      </section>

      {/* Footer */}
      <footer className="text-center py-6 text-gray-500 text-sm border-t border-gray-800">
        © {new Date().getFullYear()} DeepLock. All rights reserved.
      </footer>
    </div>
  );
}
