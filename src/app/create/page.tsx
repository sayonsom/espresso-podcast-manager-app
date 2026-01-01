"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, GenerationSettings } from "@/lib/api";

export default function CreateEpisodePage() {
  const router = useRouter();
  const [step, setStep] = useState<"upload" | "settings" | "generating">("upload");
  const [blogContent, setBlogContent] = useState("");
  const [blogTitle, setBlogTitle] = useState("");
  const [blogId, setBlogId] = useState<string | null>(null);
  const [settings, setSettings] = useState<GenerationSettings>({
    duration: "medium",
    humor_level: 3,
    focus_areas: [],
    custom_talking_points: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState("");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    try {
      const blog = await api.uploadBlog(file);
      setBlogId(blog.id);
      setBlogTitle(blog.title);
      setBlogContent(blog.content);
      setStep("settings");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload file");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasteContent = async () => {
    if (!blogTitle.trim() || !blogContent.trim()) {
      setError("Please enter both title and content");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const blog = await api.createBlog(blogTitle, blogContent);
      setBlogId(blog.id);
      setStep("settings");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create blog");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!blogId) return;

    setStep("generating");
    setGenerationStatus("Analyzing blog content...");
    setError(null);

    try {
      // Generate script
      setGenerationStatus("Generating podcast script with Doug & Claire...");
      const episode = await api.generateEpisode(blogId, settings);

      // Generate audio
      setGenerationStatus("Generating audio with ElevenLabs voices...");
      const audioJob = await api.generateAudio(episode.id);

      // Poll for audio completion
      let audio = audioJob;
      while (audio.status !== "complete" && audio.status !== "failed") {
        await new Promise((r) => setTimeout(r, 3000));
        audio = await api.getAudioStatus(audio.id);
        setGenerationStatus(audio.message || `Audio: ${audio.status}...`);
      }

      if (audio.status === "failed") {
        throw new Error("Audio generation failed");
      }

      // Generate metadata
      setGenerationStatus("Generating SEO metadata...");
      await api.generateSEOMetadata(episode.id);

      // Generate thumbnail
      setGenerationStatus("Creating episode thumbnail...");
      await api.generateThumbnail(episode.id);

      setGenerationStatus("Complete! Redirecting...");
      router.push(`/episodes/${episode.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
      setStep("settings");
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create Episode</h1>
        <p className="text-gray-500 mt-1">
          Transform a blog post into a debate-style podcast episode
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-4 mb-8">
        {["Upload", "Settings", "Generate"].map((label, idx) => {
          const stepMap = ["upload", "settings", "generating"];
          const currentIdx = stepMap.indexOf(step);
          const isComplete = idx < currentIdx;
          const isCurrent = idx === currentIdx;

          return (
            <div key={label} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  isComplete
                    ? "bg-green-500 text-white"
                    : isCurrent
                    ? "bg-espresso-600 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {isComplete ? "✓" : idx + 1}
              </div>
              <span className={isCurrent ? "font-medium text-gray-900" : "text-gray-500"}>
                {label}
              </span>
              {idx < 2 && <div className="w-12 h-0.5 bg-gray-200" />}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Step 1: Upload */}
      {step === "upload" && (
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Upload Blog Post</h2>
            <label className="block">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-espresso-400 transition-colors cursor-pointer">
                <input
                  type="file"
                  accept=".md,.txt,.markdown"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={isLoading}
                />
                <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-gray-600 mb-2">
                  {isLoading ? "Uploading..." : "Drop a markdown file here or click to upload"}
                </p>
                <p className="text-sm text-gray-400">Supports .md and .txt files</p>
              </div>
            </label>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-gray-50 text-gray-500">or paste content</span>
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <div>
              <label className="label">Blog Title</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., The Future of Grid-Scale Storage"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Blog Content</label>
              <textarea
                className="input min-h-[200px]"
                placeholder="Paste your blog content here..."
                value={blogContent}
                onChange={(e) => setBlogContent(e.target.value)}
              />
            </div>
            <button
              onClick={handlePasteContent}
              disabled={isLoading || !blogTitle || !blogContent}
              className="btn btn-primary w-full"
            >
              {isLoading ? "Processing..." : "Continue"}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Settings */}
      {step === "settings" && (
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Episode Settings</h2>
              <span className="badge badge-success">{blogTitle}</span>
            </div>

            <div className="space-y-6">
              <div>
                <label className="label">Episode Duration</label>
                <div className="grid grid-cols-3 gap-3">
                  {(["short", "medium", "long"] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setSettings((s) => ({ ...s, duration: d }))}
                      className={`p-4 rounded-lg border text-center transition-all ${
                        settings.duration === d
                          ? "border-espresso-500 bg-espresso-50 text-espresso-700"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="font-medium capitalize">{d}</div>
                      <div className="text-sm text-gray-500">
                        {d === "short" ? "~10 min" : d === "medium" ? "~20 min" : "~30 min"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Humor Level: {settings.humor_level}/5</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={settings.humor_level}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, humor_level: parseInt(e.target.value) }))
                  }
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-espresso-600"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Serious</span>
                  <span>Very Funny</span>
                </div>
              </div>

              <div>
                <label className="label">Custom Talking Points (Optional)</label>
                <textarea
                  className="input"
                  placeholder="Add any specific points you want Doug and Claire to discuss..."
                  value={settings.custom_talking_points.join("\n")}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      custom_talking_points: e.target.value.split("\n").filter(Boolean),
                    }))
                  }
                  rows={3}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => setStep("upload")}
              className="btn btn-outline flex-1"
            >
              Back
            </button>
            <button
              onClick={handleGenerate}
              className="btn btn-primary flex-1"
            >
              Generate Episode
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Generating */}
      {step === "generating" && (
        <div className="card p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-6 relative">
            <div className="absolute inset-0 rounded-full border-4 border-espresso-200" />
            <div className="absolute inset-0 rounded-full border-4 border-espresso-600 border-t-transparent animate-spin" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Creating Your Episode
          </h2>
          <p className="text-gray-500 mb-4">{generationStatus}</p>
          <p className="text-sm text-gray-400">
            This may take a few minutes. Please don&apos;t close this page.
          </p>
        </div>
      )}
    </div>
  );
}
