"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Clapperboard,
  CloudUpload,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  Rocket,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type {
  CustomerReview,
  MediaAsset,
  PreparationVideo,
} from "@/lib/types";

interface ShowcaseManagerTabProps {
  videos: PreparationVideo[];
  reviews: CustomerReview[];
  onChangeVideos: (next: PreparationVideo[]) => void;
  onChangeReviews: (next: CustomerReview[]) => void;
  onAssetUploaded: (asset: MediaAsset) => void;
  onOpenReviewImagePicker: (onPicked: (asset: MediaAsset) => void) => void;
  isDirty: boolean;
  isPublishing: boolean;
  onPublish: () => Promise<void>;
  onNotify: (type: "success" | "error", message: string) => void;
}

export function ShowcaseManagerTab({
  videos,
  reviews,
  onChangeVideos,
  onChangeReviews,
  onAssetUploaded,
  onOpenReviewImagePicker,
  isDirty,
  isPublishing,
  onPublish,
  onNotify,
}: ShowcaseManagerTabProps) {
  // Add / Edit Video Modal
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoCaption, setVideoCaption] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoPosterUrl, setVideoPosterUrl] = useState("");
  const [videoDurationLabel, setVideoDurationLabel] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoFileRef = useRef<HTMLInputElement | null>(null);

  // Quick Direct Review Screenshot Upload
  const [uploadingReview, setUploadingReview] = useState(false);
  const reviewFileRef = useRef<HTMLInputElement | null>(null);

  function openNewVideoModal() {
    setEditingVideoId(null);
    setVideoTitle("");
    setVideoCaption("");
    setVideoUrl("");
    setVideoPosterUrl("");
    setVideoDurationLabel("");
    setVideoModalOpen(true);
  }

  function openEditVideoModal(v: PreparationVideo) {
    setEditingVideoId(v.id);
    setVideoTitle(v.title);
    setVideoCaption(v.caption);
    setVideoUrl(v.video_url);
    setVideoPosterUrl(v.poster_url || "");
    setVideoDurationLabel(v.duration_label || "");
    setVideoModalOpen(true);
  }

  async function handleVideoFileUpload(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      onNotify("error", "Please select an MP4, WebM, or MOV video file.");
      return;
    }
    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("label", videoTitle.trim() || file.name);
      formData.append("category", "video");

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        asset?: MediaAsset;
        error?: string;
      };
      if (!res.ok || !data.asset) {
        throw new Error(
          data.error ||
            "Video upload failed (note: clips over 4 MB on Vercel should use a direct URL or Supabase upload)."
        );
      }

      onAssetUploaded(data.asset);
      setVideoUrl(data.asset.url);
      if (!videoTitle.trim()) {
        setVideoTitle(data.asset.name);
      }
      onNotify("success", `Video "${data.asset.name}" uploaded & ready!`);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Could not upload video."
      );
    } finally {
      setUploadingVideo(false);
    }
  }

  function handleSaveVideoDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!videoTitle.trim() || !videoUrl.trim()) {
      onNotify("error", "Please provide both a video title and video file/URL.");
      return;
    }

    if (editingVideoId) {
      onChangeVideos(
        videos.map((v) =>
          v.id === editingVideoId
            ? {
                ...v,
                title: videoTitle.trim(),
                caption: videoCaption.trim(),
                video_url: videoUrl.trim(),
                poster_url: videoPosterUrl.trim(),
                duration_label: videoDurationLabel.trim(),
              }
            : v
        )
      );
    } else {
      const created: PreparationVideo = {
        id: `vid-${Date.now().toString(36)}`,
        title: videoTitle.trim(),
        caption: videoCaption.trim(),
        video_url: videoUrl.trim(),
        poster_url: videoPosterUrl.trim(),
        duration_label: videoDurationLabel.trim(),
        is_active: true,
        sort_order: videos.length + 1,
        created_at: new Date().toISOString(),
      };
      onChangeVideos([...videos, created]);
    }

    setVideoModalOpen(false);
  }

  function moveVideo(idx: number, dir: -1 | 1) {
    const swap = idx + dir;
    if (swap < 0 || swap >= videos.length) return;
    const next = [...videos];
    const tmp = next[idx];
    next[idx] = next[swap];
    next[swap] = tmp;
    onChangeVideos(next.map((v, i) => ({ ...v, sort_order: i + 1 })));
  }

  async function handleDirectReviewScreenshotUpload(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("error", "Please select a JPG, PNG, or WebP review screenshot.");
      return;
    }
    setUploadingReview(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("label", `Review - ${file.name}`);
      formData.append("category", "review");

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        asset?: MediaAsset;
        error?: string;
      };
      if (!res.ok || !data.asset) {
        throw new Error(data.error || "Screenshot upload failed.");
      }

      onAssetUploaded(data.asset);
      const newReview: CustomerReview = {
        id: `rev-${Date.now().toString(36)}`,
        customer_name: "",
        caption: "",
        image_url: data.asset.url,
        media_asset_id: data.asset.id,
        rating: 5,
        is_active: true,
        sort_order: reviews.length + 1,
        created_at: new Date().toISOString(),
      };
      onChangeReviews([newReview, ...reviews]);
      onNotify(
        "success",
        "Review screenshot added! Click Publish Videos & Reviews to show it live."
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Could not upload screenshot."
      );
    } finally {
      setUploadingReview(false);
      if (reviewFileRef.current) reviewFileRef.current.value = "";
    }
  }

  function handlePickExistingReviewImage() {
    onOpenReviewImagePicker((asset) => {
      const newReview: CustomerReview = {
        id: `rev-${Date.now().toString(36)}`,
        customer_name: "",
        caption: "",
        image_url: asset.url,
        media_asset_id: asset.id,
        rating: 5,
        is_active: true,
        sort_order: reviews.length + 1,
        created_at: new Date().toISOString(),
      };
      onChangeReviews([newReview, ...reviews]);
    });
  }

  function moveReview(idx: number, dir: -1 | 1) {
    const swap = idx + dir;
    if (swap < 0 || swap >= reviews.length) return;
    const next = [...reviews];
    const tmp = next[idx];
    next[idx] = next[swap];
    next[swap] = tmp;
    onChangeReviews(next.map((r, i) => ({ ...r, sort_order: i + 1 })));
  }

  return (
    <div className="space-y-8">
      {/* Publish Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6">
        <div>
          <h2 className="font-serif text-xl font-bold text-navy-900">
            Preparation Videos &amp; Customer Review Screenshots
          </h2>
          <p className="text-xs text-neutral-500">
            Manage the kitchen preparation reels and WhatsApp/Google review
            screenshots displayed right below the Master Chef section.
          </p>
        </div>

        <button
          type="button"
          onClick={onPublish}
          disabled={isPublishing}
          className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-uber-500/25 transition hover:bg-uber-600 disabled:opacity-60"
        >
          {isPublishing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Rocket className="h-4 w-4" />
          )}
          <span>
            {isDirty
              ? "Publish Videos & Reviews *"
              : "Publish Videos & Reviews"}
          </span>
        </button>
      </div>

      {/* ================= PANEL 1: PREPARATION VIDEOS ================= */}
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
              <Clapperboard className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-bold text-navy-900">
                Preparation Videos ({videos.length})
              </h3>
              <p className="text-xs text-neutral-500">
                Upload new kitchen reels, replace videos, reorder, or hide any
                clip.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewVideoModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
          >
            <Plus className="h-4 w-4" />
            Add Preparation Video
          </button>
        </div>

        {videos.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((v, idx) => (
              <div
                key={v.id}
                className={`flex flex-col overflow-hidden rounded-2xl bg-cream-50 ring-1 transition ${
                  v.is_active
                    ? "ring-black/8"
                    : "opacity-60 ring-dashed ring-neutral-300"
                }`}
              >
                <div className="relative aspect-[3/4] max-h-72 w-full bg-black">
                  <video
                    src={v.video_url}
                    poster={v.poster_url || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                      v.is_active ? "bg-uber-500" : "bg-neutral-700"
                    }`}
                  >
                    {v.is_active ? "Live" : "Hidden"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h4 className="text-sm font-bold text-navy-900">{v.title}</h4>
                  <p className="mt-1 line-clamp-2 text-xs text-neutral-600">
                    {v.caption || "No caption"}
                  </p>
                  <p className="mt-1.5 truncate font-mono text-[10px] text-neutral-400">
                    {v.video_url}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-black/5 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditVideoModal(v)}
                      className="rounded-lg bg-navy-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-navy-800"
                    >
                      Edit / Replace
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeVideos(
                          videos.map((item) =>
                            item.id === v.id
                              ? { ...item, is_active: !item.is_active }
                              : item
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-navy-900 ring-1 ring-black/10"
                    >
                      {v.is_active ? (
                        <>
                          <EyeOff className="h-3 w-3" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" />
                          Show
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveVideo(idx, -1)}
                      className="rounded-lg bg-white p-1.5 text-neutral-600 ring-1 ring-black/10 disabled:opacity-30"
                      title="Move earlier"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === videos.length - 1}
                      onClick={() => moveVideo(idx, 1)}
                      className="rounded-lg bg-white p-1.5 text-neutral-600 ring-1 ring-black/10 disabled:opacity-30"
                      title="Move later"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeVideos(videos.filter((item) => item.id !== v.id))
                      }
                      className="ml-auto rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      title="Remove video"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-neutral-300 py-10 text-center text-xs text-neutral-500">
            No preparation videos yet. Click &ldquo;Add Preparation Video&rdquo;
            to upload or link one.
          </div>
        )}
      </section>

      {/* ================= PANEL 2: CUSTOMER REVIEW SCREENSHOTS ================= */}
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/6 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500 text-white">
              <Star className="h-4 w-4 fill-white" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-bold text-navy-900">
                Customer Reviews &amp; Screenshots ({reviews.length})
              </h3>
              <p className="text-xs text-neutral-500">
                Manage direct website customer reviews and uploaded review
                screenshots displayed live beside your Preparation Videos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={reviewFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) =>
                handleDirectReviewScreenshotUpload(e.target.files?.[0] ?? null)
              }
            />
            <button
              type="button"
              disabled={uploadingReview}
              onClick={() => reviewFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-uber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-uber-600 disabled:opacity-60"
            >
              {uploadingReview ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              <span>Upload Review Screenshot</span>
            </button>
            <button
              type="button"
              onClick={handlePickExistingReviewImage}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-cream-50 px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-cream-100"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Pick from Media Library</span>
            </button>
          </div>
        </div>

        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review, idx) => (
              <div
                key={review.id}
                className={`flex flex-col overflow-hidden rounded-2xl bg-cream-50 ring-1 transition ${
                  review.is_active
                    ? "ring-black/8"
                    : "opacity-60 ring-dashed ring-neutral-300"
                }`}
              >
                {review.image_url?.trim() ? (
                  <div className="relative aspect-[4/5] max-h-64 w-full bg-cream-200">
                    <Image
                      src={review.image_url}
                      alt={review.customer_name || "Customer review screenshot"}
                      fill
                      unoptimized={
                        review.image_url.startsWith("/uploads/") ||
                        review.image_url.startsWith("/api/uploads/")
                      }
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <span
                      className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                        review.is_active ? "bg-uber-500" : "bg-neutral-700"
                      }`}
                    >
                      {review.is_active ? "Visible" : "Hidden"}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between border-b border-black/5 bg-navy-900 px-3.5 py-2.5 text-white">
                    <span className="text-[11px] font-bold text-gold-400">
                      Website Review • {review.service_type || "Tiffin & Catering"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                        review.is_active ? "bg-uber-500" : "bg-neutral-700"
                      }`}
                    >
                      {review.is_active ? "Visible" : "Hidden"}
                    </span>
                  </div>
                )}

                <div className="space-y-2.5 p-3.5">
                  <input
                    type="text"
                    value={review.customer_name}
                    onChange={(e) =>
                      onChangeReviews(
                        reviews.map((r) =>
                          r.id === review.id
                            ? { ...r, customer_name: e.target.value }
                            : r
                        )
                      )
                    }
                    placeholder="Customer Name (optional, e.g. Fatima S.)"
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-navy-900"
                  />
                  <input
                    type="text"
                    value={review.caption}
                    onChange={(e) =>
                      onChangeReviews(
                        reviews.map((r) =>
                          r.id === review.id
                            ? { ...r, caption: e.target.value }
                            : r
                        )
                      )
                    }
                    placeholder="Short caption (optional, e.g. Weekly Tiffin Family)"
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-navy-900"
                  />

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      value={review.rating || 5}
                      onChange={(e) =>
                        onChangeReviews(
                          reviews.map((r) =>
                            r.id === review.id
                              ? { ...r, rating: Number(e.target.value) }
                              : r
                          )
                        )
                      }
                      className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-bold text-navy-900"
                    >
                      <option value={5}>★★★★★ (5)</option>
                      <option value={4}>★★★★ (4)</option>
                      <option value={3}>★★★ (3)</option>
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeReviews(
                            reviews.map((r) =>
                              r.id === review.id
                                ? { ...r, is_active: !r.is_active }
                                : r
                            )
                          )
                        }
                        className="rounded-lg bg-white p-1.5 text-navy-900 ring-1 ring-black/10"
                        title={review.is_active ? "Hide" : "Show"}
                      >
                        {review.is_active ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveReview(idx, -1)}
                        className="rounded-lg bg-white p-1.5 text-neutral-600 ring-1 ring-black/10 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === reviews.length - 1}
                        onClick={() => moveReview(idx, 1)}
                        className="rounded-lg bg-white p-1.5 text-neutral-600 ring-1 ring-black/10 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeReviews(
                            reviews.filter((r) => r.id !== review.id)
                          )
                        }
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        title="Delete review screenshot"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-neutral-200 bg-cream-50 p-10 text-center">
            <Star className="mx-auto h-8 w-8 text-gold-500" />
            <p className="mt-2 text-sm font-bold text-navy-900">
              No review screenshots uploaded yet
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Upload screenshots of WhatsApp customer messages or Google reviews
              above — they will automatically display right beside your
              Preparation Videos.
            </p>
          </div>
        )}
      </section>

      {/* ================= ADD / EDIT PREPARATION VIDEO MODAL ================= */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
              <h3 className="font-serif text-lg font-bold text-navy-900">
                {editingVideoId
                  ? "Edit Preparation Video"
                  : "Add Preparation Video"}
              </h3>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-neutral-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVideoDraft} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Video Title *
                </label>
                <input
                  type="text"
                  required
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="e.g. Slow-Simmered Hyderabadi Haleem"
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={videoCaption}
                  onChange={(e) => setVideoCaption(e.target.value)}
                  placeholder="Describe what's cooking in this clip..."
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              {/* Upload Video OR Paste URL */}
              <div className="space-y-3 rounded-2xl bg-cream-50 p-4 ring-1 ring-black/6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900">
                    Upload Video Clip (MP4 / WebM / MOV)
                  </span>
                  <input
                    ref={videoFileRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) =>
                      handleVideoFileUpload(e.target.files?.[0] ?? null)
                    }
                  />
                  <button
                    type="button"
                    disabled={uploadingVideo}
                    onClick={() => videoFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-navy-800 disabled:opacity-60"
                  >
                    {uploadingVideo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingVideo ? "Uploading…" : "Choose Video"}</span>
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-neutral-500">
                    Or Video URL (auto-filled after upload, or paste a Supabase
                    / MP4 URL) *
                  </label>
                  <input
                    type="text"
                    required
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="/videos/royal-curry-simmer.mp4 or https://..."
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-mono outline-none focus:border-navy-900"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-neutral-500">
                      Cover Poster Image (Optional)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={videoPosterUrl}
                        onChange={(e) => setVideoPosterUrl(e.target.value)}
                        placeholder="/images/videos/poster-curry-simmer.jpg"
                        className="w-full rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-[11px] font-mono outline-none focus:border-navy-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onOpenReviewImagePicker((asset) =>
                            setVideoPosterUrl(asset.url)
                          )
                        }
                        className="shrink-0 rounded-xl bg-white px-2.5 py-2 text-[11px] font-bold text-navy-900 ring-1 ring-black/10 hover:bg-navy-900 hover:text-white"
                      >
                        Pick
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-neutral-500">
                      Duration Tag
                    </label>
                    <input
                      type="text"
                      value={videoDurationLabel}
                      onChange={(e) => setVideoDurationLabel(e.target.value)}
                      placeholder="0:18"
                      className="w-full rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-navy-900"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(false)}
                  className="rounded-full border border-neutral-200 px-4 py-2 text-xs font-bold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingVideo}
                  className="rounded-full bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Save to Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
