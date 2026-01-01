"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, Episode, AudioJob, PublishStatus, SEOMetadata } from "@/lib/api";

export default function EpisodeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const episodeId = params.id as string;

  const [episode, setEpisode] = useState<Episode | null>(null);
  const [audioJob, setAudioJob] = useState<AudioJob | null>(null);
  const [publishStatus, setPublishStatus] = useState<PublishStatus | null>(null);
  const [metadata, setMetadata] = useState<SEOMetadata | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"script" | "audio" | "publish">("script");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (episodeId) loadData();
  }, [episodeId]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [ep, audio, status, meta, thumb] = await Promise.all([
        api.getEpisode(episodeId),
        api.getEpisodeAudioStatus(episodeId),
        api.getPublishStatus(episodeId).catch(() => null),
        api.getSEOMetadata(episodeId),
        api.getThumbnail(episodeId),
      ]);
      setEpisode(ep);
      setAudioJob(audio);
      setPublishStatus(status);
      setMetadata(meta);
      setThumbnail(thumb?.thumbnail_url || null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateAudio = async () => {
    setActionLoading("audio");
    try {
      const job = await api.generateAudio(episodeId);
      setAudioJob(job);
      // Poll for completion
      let current = job;
      while (current.status !== "complete" && current.status !== "failed") {
        await new Promise((r) => setTimeout(r, 3000));
        current = await api.getAudioStatus(current.id);
        setAudioJob(current);
      }
    } catch (err) {
      alert("Failed to generate audio");
    } finally {
      setActionLoading(null);
    }
  };

  const handleGenerateMetadata = async () => {
    setActionLoading("metadata");
    try {
      const meta = await api.generateSEOMetadata(episodeId);
      setMetadata(meta);
      await loadData();
    } catch (err) {
      alert("Failed to generate metadata");
    } finally {
      setActionLoading(null);
    }
  };

  const handleGenerateThumbnail = async () => {
    setActionLoading("thumbnail");
    try {
      const result = await api.generateThumbnail(episodeId);
      setThumbnail(result.thumbnail_url);
      await loadData();
    } catch (err) {
      alert("Failed to generate thumbnail");
    } finally {
      setActionLoading(null);
    }
  };

  const handlePublishYouTube = async () => {
    setActionLoading("youtube");
    try {
      const result = await api.publishToYouTube(episodeId);
      window.open(result.url, "_blank");
      await loadData();
    } catch (err) {
      alert("Failed to publish to YouTube");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this episode?")) return;
    try {
      await api.deleteEpisode(episodeId);
      router.push("/episodes");
    } catch (err) {
      alert("Failed to delete episode");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-espresso-600 border-t-transparent" />
      </div>
    );
  }

  if (!episode) {
    return (
      <div className="card p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Episode Not Found</h2>
        <Link href="/episodes" className="btn btn-primary">
          Back to Episodes
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/episodes"
            className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-flex items-center gap-1"
          >
            ← Back to Episodes
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{episode.title}</h1>
          <p className="text-gray-500 mt-1">
            {new Date(episode.created_at).toLocaleDateString()} • {episode.duration_estimate} min
          </p>
        </div>
        <button onClick={handleDelete} className="btn btn-danger btn-sm">
          Delete
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-8">
          {(["script", "audio", "publish"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 border-b-2 font-medium text-sm capitalize transition-colors ${
                activeTab === tab
                  ? "border-espresso-600 text-espresso-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Script Tab */}
      {activeTab === "script" && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Script</h2>
            <a
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(episode.script)}`}
              download={`${episode.title}.txt`}
              className="btn btn-sm btn-outline"
            >
              Download
            </a>
          </div>
          <div className="prose max-w-none">
            <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg overflow-auto max-h-[600px]">
              {episode.script}
            </pre>
          </div>
        </div>
      )}

      {/* Audio Tab */}
      {activeTab === "audio" && (
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Audio Generation</h2>
            {!audioJob ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No audio generated yet</p>
                <button
                  onClick={handleGenerateAudio}
                  disabled={actionLoading === "audio"}
                  className="btn btn-primary"
                >
                  {actionLoading === "audio" ? "Generating..." : "Generate Audio"}
                </button>
              </div>
            ) : audioJob.status === "complete" ? (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="badge badge-success">Complete</span>
                  <span className="text-sm text-gray-500">
                    {audioJob.segment_count} segments • {Math.round((audioJob.duration_seconds || 0) / 60)} min
                  </span>
                </div>
                <audio controls className="w-full" src={api.getAudioDownloadUrl(episodeId)}>
                  Your browser does not support audio.
                </audio>
                <div className="mt-4">
                  <a
                    href={api.getAudioDownloadUrl(episodeId)}
                    download
                    className="btn btn-outline"
                  >
                    Download MP3
                  </a>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-espresso-600 border-t-transparent mx-auto mb-4" />
                <p className="text-gray-500">{audioJob.message || audioJob.status}</p>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
                  <div
                    className="bg-espresso-600 h-2 rounded-full transition-all"
                    style={{ width: `${audioJob.progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Publish Tab */}
      {activeTab === "publish" && (
        <div className="space-y-6">
          {/* Checklist */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Publishing Checklist</h2>
            <div className="space-y-3">
              <ChecklistItem
                label="Audio Generated"
                checked={publishStatus?.ready_to_publish.audio || false}
                action={
                  !publishStatus?.ready_to_publish.audio && (
                    <button
                      onClick={handleGenerateAudio}
                      disabled={actionLoading === "audio"}
                      className="btn btn-sm btn-primary"
                    >
                      Generate
                    </button>
                  )
                }
              />
              <ChecklistItem
                label="SEO Metadata"
                checked={publishStatus?.ready_to_publish.metadata || false}
                action={
                  !publishStatus?.ready_to_publish.metadata && (
                    <button
                      onClick={handleGenerateMetadata}
                      disabled={actionLoading === "metadata"}
                      className="btn btn-sm btn-primary"
                    >
                      {actionLoading === "metadata" ? "..." : "Generate"}
                    </button>
                  )
                }
              />
              <ChecklistItem
                label="Thumbnail"
                checked={publishStatus?.ready_to_publish.thumbnail || false}
                action={
                  !publishStatus?.ready_to_publish.thumbnail && (
                    <button
                      onClick={handleGenerateThumbnail}
                      disabled={actionLoading === "thumbnail"}
                      className="btn btn-sm btn-primary"
                    >
                      {actionLoading === "thumbnail" ? "..." : "Generate"}
                    </button>
                  )
                }
              />
            </div>
          </div>

          {/* Thumbnail Preview */}
          {thumbnail && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-4">Thumbnail</h2>
              <img
                src={thumbnail}
                alt="Episode thumbnail"
                className="w-64 h-64 object-cover rounded-lg"
              />
            </div>
          )}

          {/* Platforms */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Publish to Platforms</h2>
            <div className="space-y-4">
              {/* YouTube */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-red-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-600" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium">YouTube</div>
                    {publishStatus?.published.youtube_url && (
                      <a
                        href={publishStatus.published.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-espresso-600"
                      >
                        View on YouTube →
                      </a>
                    )}
                  </div>
                </div>
                {publishStatus?.published.youtube ? (
                  <span className="badge badge-success">Published</span>
                ) : (
                  <button
                    onClick={handlePublishYouTube}
                    disabled={!publishStatus?.ready_to_publish.all_ready || actionLoading === "youtube"}
                    className="btn btn-sm btn-primary"
                  >
                    {actionLoading === "youtube" ? "Publishing..." : "Publish"}
                  </button>
                )}
              </div>

              {/* RSS/Spotify/Apple */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-green-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 5c7.18 0 13 5.82 13 13M6 11a7 7 0 017 7m-6 0a1 1 0 11-2 0 1 1 0 012 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium">Spotify & Apple Podcasts</div>
                    <div className="text-sm text-gray-500">Via RSS feed (auto-sync)</div>
                  </div>
                </div>
                {publishStatus?.published.rss_available ? (
                  <span className="badge badge-success">In RSS Feed</span>
                ) : (
                  <span className="badge badge-warning">Pending Audio</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChecklistItem({
  label,
  checked,
  action,
}: {
  label: string;
  checked: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center ${
            checked ? "bg-green-500" : "bg-gray-200"
          }`}
        >
          {checked && (
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </div>
        <span className={checked ? "text-gray-900" : "text-gray-500"}>{label}</span>
      </div>
      {action}
    </div>
  );
}
