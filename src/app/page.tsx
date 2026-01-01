"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api, Episode, YouTubeStatus } from "@/lib/api";

export default function Dashboard() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [youtubeStatus, setYoutubeStatus] = useState<YouTubeStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [episodesData, ytStatus] = await Promise.all([
        api.listEpisodes(),
        api.getYouTubeStatus().catch(() => ({ connected: false })),
      ]);
      setEpisodes(episodesData);
      setYoutubeStatus(ytStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to backend");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectYouTube = () => {
    window.location.href = api.getYouTubeAuthUrl(window.location.href);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-espresso-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <div className="text-red-500 text-lg mb-2">Connection Error</div>
        <p className="text-gray-600 mb-4">{error}</p>
        <button onClick={loadData} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Manage your Energy Debates podcast</p>
        </div>
        <Link href="/create" className="btn btn-primary">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create Episode
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-6">
          <div className="text-3xl font-bold text-gray-900">{episodes.length}</div>
          <div className="text-sm text-gray-500 mt-1">Total Episodes</div>
        </div>
        <div className="card p-6">
          <div className="text-3xl font-bold text-green-600">
            {episodes.filter((e) => e.script).length}
          </div>
          <div className="text-sm text-gray-500 mt-1">Scripts Ready</div>
        </div>
        <div className="card p-6">
          <div className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full ${
                youtubeStatus?.connected ? "bg-green-500" : "bg-gray-300"
              }`}
            />
            <span className="text-lg font-medium">
              {youtubeStatus?.connected ? "Connected" : "Not Connected"}
            </span>
          </div>
          <div className="text-sm text-gray-500 mt-1">YouTube</div>
        </div>
        <div className="card p-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-lg font-medium">Active</span>
          </div>
          <div className="text-sm text-gray-500 mt-1">RSS Feed</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/create"
            className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:border-espresso-300 hover:bg-espresso-50 transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-espresso-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-espresso-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <div className="font-medium text-gray-900">Create Episode</div>
              <div className="text-sm text-gray-500">From blog post</div>
            </div>
          </Link>

          {!youtubeStatus?.connected && (
            <button
              onClick={handleConnectYouTube}
              className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:border-red-300 hover:bg-red-50 transition-all text-left"
            >
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </div>
              <div>
                <div className="font-medium text-gray-900">Connect YouTube</div>
                <div className="text-sm text-gray-500">Enable direct uploads</div>
              </div>
            </button>
          )}

          <a
            href={api.getRSSFeedUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:border-orange-300 hover:bg-orange-50 transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 5c7.18 0 13 5.82 13 13M6 11a7 7 0 017 7m-6 0a1 1 0 11-2 0 1 1 0 012 0z" />
              </svg>
            </div>
            <div>
              <div className="font-medium text-gray-900">View RSS Feed</div>
              <div className="text-sm text-gray-500">For Spotify & Apple</div>
            </div>
          </a>
        </div>
      </div>

      {/* Recent Episodes */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Episodes</h2>
            <Link href="/episodes" className="text-sm text-espresso-600 hover:text-espresso-700">
              View all →
            </Link>
          </div>
        </div>
        {episodes.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <p className="text-gray-500 mb-4">No episodes yet</p>
            <Link href="/create" className="btn btn-primary">
              Create Your First Episode
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {episodes.slice(0, 5).map((episode) => (
              <Link
                key={episode.id}
                href={`/episodes/${episode.id}`}
                className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{episode.title}</div>
                  <div className="text-sm text-gray-500 mt-1">
                    {new Date(episode.created_at).toLocaleDateString()} • {episode.duration_estimate} min
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <span className="badge badge-success">Script Ready</span>
                  <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
