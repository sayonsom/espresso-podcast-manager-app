/**
 * Podcast Generator API Client
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Blog {
  id: string;
  title: string;
  content: string;
  summary?: string;
  tags: string[];
  key_facts: string[];
  created_at: string;
}

export interface Insights {
  utilities: string[];
  consumers: string[];
  startups: string[];
  regulatory: string[];
  expert_questions: string[];
}

export interface Episode {
  id: string;
  blog_id: string;
  title: string;
  script: string;
  duration_estimate: number;
  humor_level: number;
  focus_areas: string[];
  summary: string;
  insights: Insights;
  created_at: string;
  updated_at: string;
}

export interface GenerationSettings {
  duration: "short" | "medium" | "long";
  humor_level: number;
  focus_areas: string[];
  custom_talking_points: string[];
}

export interface AudioJob {
  id: string;
  episode_id: string;
  status: "pending" | "generating" | "processing" | "complete" | "failed";
  progress: number;
  message: string;
  output_path?: string;
  duration_seconds?: number;
  segment_count?: number;
}

export interface Chapter {
  title: string;
  start_time: string;
  description?: string;
}

export interface SEOMetadata {
  id: string;
  episode_id: string;
  title: string;
  description: string;
  short_description: string;
  keywords: string[];
  search_terms: string[];
  chapters: Chapter[];
  youtube_title: string;
  youtube_description: string;
  youtube_tags: string[];
  spotify_title: string;
  spotify_description: string;
  apple_title: string;
  apple_description: string;
  apple_episode_type: "full" | "trailer" | "bonus";
  created_at: string;
}

export interface PublishStatus {
  episode_id: string;
  ready_to_publish: {
    audio: boolean;
    metadata: boolean;
    thumbnail: boolean;
    all_ready: boolean;
  };
  published: {
    youtube: boolean;
    youtube_url: string | null;
    rss_available: boolean;
    rss_feed_url: string;
  };
  platforms_via_rss: string[];
  published_at: string | null;
}

export interface YouTubeStatus {
  connected: boolean;
  channel_name?: string;
  authenticated_at?: string;
  has_refresh_token?: boolean;
  message?: string;
}

class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: res.statusText }));
      throw new ApiError(error.detail || "API request failed", res.status);
    }

    return res.json();
  }

  // Health
  async health(): Promise<{ status: string; service: string }> {
    return this.request("/health");
  }

  // Blogs
  async uploadBlog(file: File): Promise<Blog> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${this.baseUrl}/api/blogs/upload`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new ApiError("Upload failed", res.status);
    return res.json();
  }

  async createBlog(title: string, content: string): Promise<Blog> {
    const res = await fetch(
      `${this.baseUrl}/api/blogs/?title=${encodeURIComponent(title)}&content=${encodeURIComponent(content)}`,
      { method: "POST" }
    );
    if (!res.ok) throw new ApiError("Create blog failed", res.status);
    return res.json();
  }

  async listBlogs(): Promise<Blog[]> {
    return this.request("/api/blogs/");
  }

  async getBlog(id: string): Promise<Blog> {
    return this.request(`/api/blogs/${id}`);
  }

  async deleteBlog(id: string): Promise<void> {
    await this.request(`/api/blogs/${id}`, { method: "DELETE" });
  }

  // Episodes
  async generateEpisode(blogId: string, settings?: Partial<GenerationSettings>): Promise<Episode> {
    const res = await fetch(`${this.baseUrl}/api/episodes/generate?blog_id=${blogId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: settings ? JSON.stringify(settings) : undefined,
    });
    if (!res.ok) throw new ApiError("Generate episode failed", res.status);
    return res.json();
  }

  async listEpisodes(): Promise<Episode[]> {
    return this.request("/api/episodes/");
  }

  async getEpisode(id: string): Promise<Episode> {
    return this.request(`/api/episodes/${id}`);
  }

  async deleteEpisode(id: string): Promise<void> {
    await this.request(`/api/episodes/${id}`, { method: "DELETE" });
  }

  async exportEpisode(id: string, format: "txt" | "teleprompter" = "txt"): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/episodes/${id}/export?format=${format}`);
    if (!res.ok) throw new ApiError("Export failed", res.status);
    return res.text();
  }

  // Audio
  async generateAudio(episodeId: string): Promise<AudioJob> {
    return this.request(`/api/audio/generate/${episodeId}`, { method: "POST" });
  }

  async getAudioStatus(jobId: string): Promise<AudioJob> {
    return this.request(`/api/audio/status/${jobId}`);
  }

  async getEpisodeAudioStatus(episodeId: string): Promise<AudioJob | null> {
    const res = await fetch(`${this.baseUrl}/api/audio/episode/${episodeId}/status`);
    if (res.status === 404) return null;
    if (!res.ok) throw new ApiError("Failed to get audio status", res.status);
    return res.json();
  }

  getAudioDownloadUrl(episodeId: string): string {
    return `${this.baseUrl}/api/audio/${episodeId}/download`;
  }

  // Publishing
  async generateSEOMetadata(episodeId: string): Promise<SEOMetadata> {
    return this.request(`/api/publish/metadata/${episodeId}`, { method: "POST" });
  }

  async getSEOMetadata(episodeId: string): Promise<SEOMetadata | null> {
    const res = await fetch(`${this.baseUrl}/api/publish/metadata/${episodeId}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new ApiError("Failed to get metadata", res.status);
    return res.json();
  }

  async generateThumbnail(episodeId: string): Promise<{ thumbnail_url: string; size: string }> {
    return this.request(`/api/publish/thumbnail/${episodeId}`, { method: "POST" });
  }

  async getThumbnail(episodeId: string): Promise<{ thumbnail_url: string } | null> {
    const res = await fetch(`${this.baseUrl}/api/publish/thumbnail/${episodeId}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new ApiError("Failed to get thumbnail", res.status);
    return res.json();
  }

  async getPublishStatus(episodeId: string): Promise<PublishStatus> {
    return this.request(`/api/publish/status/${episodeId}`);
  }

  async getYouTubeStatus(): Promise<YouTubeStatus> {
    return this.request("/api/publish/youtube/status");
  }

  getYouTubeAuthUrl(redirectUrl?: string): string {
    const params = redirectUrl ? `?redirect_url=${encodeURIComponent(redirectUrl)}` : "";
    return `${this.baseUrl}/api/publish/youtube/auth${params}`;
  }

  async publishToYouTube(episodeId: string): Promise<{
    status: string;
    platform: string;
    video_id: string;
    url: string;
  }> {
    return this.request(`/api/publish/youtube/${episodeId}`, { method: "POST" });
  }

  async publishToAllPlatforms(episodeId: string): Promise<{
    episode_id: string;
    results: Record<string, unknown>;
  }> {
    return this.request(`/api/publish/publish-all/${episodeId}`, { method: "POST" });
  }

  getRSSFeedUrl(): string {
    return `${this.baseUrl}/api/publish/rss/feed.xml`;
  }

  async disconnectYouTube(): Promise<void> {
    await this.request("/api/publish/youtube/disconnect", { method: "POST" });
  }
}

export const api = new ApiClient(API_URL);
