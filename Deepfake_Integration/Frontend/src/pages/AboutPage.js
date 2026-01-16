import React from "react";
import { ShieldAlert, FileImage, FileAudio, FileVideo, Info } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-gray-200 flex flex-col items-center px-6 py-16">
      {/* Header */}
      <div className="text-center max-w-3xl mb-14">
        <h1 className="text-5xl font-bold mb-4 text-white">
          About <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">DeepLock</span>
        </h1>
        <p className="text-gray-400 text-lg leading-relaxed">
          DeepLock is an AI-powered verification platform designed to detect deepfakes and digital forgeries
          in various media types. By combining advanced deep learning with blockchain-based record-keeping,
          DeepLock ensures that truth can always be verified.
        </p>
      </div>

      {/* Supported File Types */}
      <section className="w-full max-w-5xl bg-[#111111] border border-gray-800 rounded-2xl p-8 mb-12">
        <h2 className="text-2xl font-semibold mb-6 text-purple-400 flex items-center gap-2">
          <Info size={22} /> Supported File Types
        </h2>
        <div className="grid md:grid-cols-3 sm:grid-cols-2 gap-6 text-center">
          <div className="bg-[#1a1a1f] rounded-xl p-6 border border-purple-700/30">
            <FileImage className="mx-auto text-purple-400 mb-3" size={36} />
            <h3 className="font-semibold text-white text-lg mb-1">Images</h3>
            <p className="text-gray-400 text-sm">Formats: JPG, PNG, JPEG</p>
          </div>
          <div className="bg-[#1a1a1f] rounded-xl p-6 border border-purple-700/30">
            <FileAudio className="mx-auto text-pink-400 mb-3" size={36} />
            <h3 className="font-semibold text-white text-lg mb-1">Audio</h3>
            <p className="text-gray-400 text-sm">Formats: WAV, MP3</p>
          </div>
          <div className="bg-[#1a1a1f] rounded-xl p-6 border border-purple-700/30">
            <FileVideo className="mx-auto text-purple-400 mb-3" size={36} />
            <h3 className="font-semibold text-white text-lg mb-1">Videos</h3>
            <p className="text-gray-400 text-sm">Formats: MP4, MOV, AVI</p>
          </div>
        </div>
      </section>

      {/* Upload Guidelines */}
      <section className="w-full max-w-5xl bg-[#111111] border border-gray-800 rounded-2xl p-8 mb-12">
        <h2 className="text-2xl font-semibold mb-6 text-purple-400 flex items-center gap-2">
          <ShieldAlert size={22} /> Upload Guidelines
        </h2>
        <ul className="list-disc pl-6 space-y-3 text-gray-300">
          <li>
            Ensure the file is <span className="text-purple-400 font-semibold">authentic</span> and unaltered before upload.
          </li>
          <li>
            File size should not exceed <span className="text-purple-400 font-semibold">50MB</span> for best processing speed.
          </li>
          <li>
            Avoid uploading compressed or blurred media — it can affect detection accuracy.
          </li>
          <li>
            For videos, upload short clips (10–20 seconds) for faster and more accurate analysis.
          </li>
          <li>
            Audio clips should contain clear human speech without background noise for reliable verification.
          </li>
          <li>
            All uploads are securely processed and stored temporarily; blockchain stores only verification results.
          </li>
        </ul>
      </section>

      {/* How It Works */}
      <section className="w-full max-w-5xl bg-[#111111] border border-gray-800 rounded-2xl p-8">
        <h2 className="text-2xl font-semibold mb-6 text-purple-400 flex items-center gap-2">
          <Info size={22} /> How It Works
        </h2>
        <ol className="list-decimal pl-6 space-y-3 text-gray-300">
          <li>Upload your media file using the detection portal.</li>
          <li>Our AI model analyzes the content for manipulation, forgery, or synthetic patterns.</li>
          <li>The detection result, along with a unique transaction ID, is stored securely on the blockchain.</li>
          <li>You can reverify past uploads anytime using the transaction hash.</li>
        </ol>
      </section>

      {/* Footer */}
      <footer className="text-center py-6 mt-16 text-gray-500 text-sm border-t border-gray-800 w-full">
        © {new Date().getFullYear()} DeepLock. All rights reserved.
      </footer>
    </div>
  );
}
