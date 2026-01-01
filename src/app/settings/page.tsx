"use client";

import { useState, useEffect } from "react";
import { api, YouTubeStatus } from "@/lib/api";

export default function SettingsPage() {
  const [youtubeStatus, setYoutubeStatus] = useState<YouTubeStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [rssUrl, setRssUrl] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const status = await api.getYouTubeStatus().catch(() => ({ connected: false }));
      setYoutubeStatus(status);
      setRssUrl(api.getRSSFeedUrl());
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectYouTube = () => {
    window.location.href = api.getYouTubeAuthUrl(window.location.href);
  };

  const handleDisconnectYouTube = async () => {
    if (!confirm("Are you sure you want to disconnect YouTube?")) return;
    try {
      await api.disconnectYouTube();
      setYoutubeStatus({ connected: false });
    } catch (err) {
      alert("Failed to disconnect YouTube");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-espresso-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your podcast connections and preferences</p>
      </div>

      {/* Platform Connections */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Platform Connections</h2>
          <p className="text-sm text-gray-500 mt-1">Connect your podcast platforms for direct publishing</p>
        </div>

        <div className="divide-y divide-gray-200">
          {/* YouTube */}
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                <svg className="w-7 h-7 text-red-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </div>
              <div>
                <div className="font-medium text-gray-900">YouTube</div>
                <div className="text-sm text-gray-500">
                  {youtubeStatus?.connected
                    ? `Connected as ${youtubeStatus.channel_name || "Unknown Channel"}`
                    : "Not connected"}
                </div>
              </div>
            </div>
            {youtubeStatus?.connected ? (
              <button onClick={handleDisconnectYouTube} className="btn btn-outline btn-sm text-red-600 border-red-300 hover:bg-red-50">
                Disconnect
              </button>
            ) : (
              <button onClick={handleConnectYouTube} className="btn btn-primary btn-sm">
                Connect
              </button>
            )}
          </div>

          {/* Spotify & Apple */}
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 5c7.18 0 13 5.82 13 13M6 11a7 7 0 017 7m-6 0a1 1 0 11-2 0 1 1 0 012 0z" />
                </svg>
              </div>
              <div>
                <div className="font-medium text-gray-900">Spotify & Apple Podcasts</div>
                <div className="text-sm text-gray-500">Auto-sync via RSS feed</div>
              </div>
            </div>
            <span className="badge badge-success">Active</span>
          </div>
        </div>
      </div>

      {/* RSS Feed */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4">RSS Feed</h2>
        <p className="text-sm text-gray-500 mb-4">
          Use this URL to submit your podcast to Spotify for Podcasters and Apple Podcasts Connect.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={rssUrl}
            className="input flex-1 bg-gray-50"
          />
          <button
            onClick={() => copyToClipboard(rssUrl)}
            className="btn btn-outline"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Copy
          </button>
          <a
            href={rssUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Open
          </a>
        </div>
      </div>

      {/* Podcast Info */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4">Podcast Information</h2>
        <div className="grid gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Podcast Name</label>
            <input
              type="text"
              defaultValue="Energy Debates"
              disabled
              className="input bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Author</label>
            <input
              type="text"
              defaultValue="Espresso Consulting"
              disabled
              className="input bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              defaultValue="just@askespresso.com"
              disabled
              className="input bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
            <input
              type="url"
              defaultValue="https://askespresso.com"
              disabled
              className="input bg-gray-50"
            />
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-4">
          To update podcast information, please modify the backend environment variables.
        </p>
      </div>

      {/* Character Voices */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4">Character Voices</h2>
        <p className="text-sm text-gray-500 mb-4">
          Audio is generated using ElevenLabs with custom voices for Doug and Claire.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <span className="text-blue-600 font-semibold">D</span>
              </div>
              <div>
                <div className="font-medium">Doug Morrison</div>
                <div className="text-xs text-gray-500">Host</div>
              </div>
            </div>
            <p className="text-sm text-gray-600">
              Retired FERC lawyer, conservative, dry wit. Loves regulatory history and market mechanisms.
            </p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                <span className="text-purple-600 font-semibold">C</span>
              </div>
              <div>
                <div className="font-medium">Claire Nakamura</div>
                <div className="text-xs text-gray-500">Commentator</div>
              </div>
            </div>
            <p className="text-sm text-gray-600">
              Ex-McKinsey, now at Espresso Consulting. Progressive but pragmatic, data-driven.
            </p>
          </div>
        </div>
      </div>

      {/* API Status */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4">API Status</h2>
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
          <span className="text-gray-700">Backend API is connected</span>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}
        </p>
      </div>
    </div>
  );
}
