"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import {
  Check,
  CloudUpload,
  Image as ImageIcon,
  Loader2,
  Search,
  Upload,
  X,
} from "lucide-react";
import type { MediaAsset } from "@/lib/types";

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: MediaAsset[];
  currentImageUrl?: string;
  defaultCategory?: MediaAsset["category"];
  onSelect: (asset: MediaAsset) => void;
  onAssetUploaded: (asset: MediaAsset) => void;
}

const CATEGORIES: { value: string; label: string }[] = [
  { value: "all", label: "All Media" },
  { value: "tiffin", label: "Tiffin Dishes" },
  { value: "catering", label: "Catering" },
  { value: "review", label: "Reviews" },
  { value: "flyer", label: "Original Flyers" },
  { value: "general", label: "Uploads & General" },
  { value: "hero", label: "Hero" },
  { value: "brand", label: "Brand" },
];

export function MediaPickerModal({
  isOpen,
  onClose,
  assets,
  currentImageUrl,
  defaultCategory = "tiffin",
  onSelect,
  onAssetUploaded,
}: MediaPickerModalProps) {
  const [activeTab, setActiveTab] = useState<"library" | "upload">("library");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadLabel, setUploadLabel] = useState("");
  const [uploadCategory, setUploadCategory] =
    useState<MediaAsset["category"]>(defaultCategory);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((asset) => {
      if (asset.mime_type.startsWith("video/")) return false;
      if (categoryFilter !== "all" && asset.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.storage_path.toLowerCase().includes(q) ||
        asset.category.toLowerCase().includes(q)
      );
    });
  }, [assets, search, categoryFilter]);

  if (!isOpen) return null;

  function handleFilePicked(file: File | null) {
    setUploadError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File exceeds 10 MB limit.");
      return;
    }
    setSelectedFile(file);
    setUploadLabel(
      file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    );
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select or drop an image first.");
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("label", uploadLabel.trim() || selectedFile.name);
      formData.append("category", uploadCategory);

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
        throw new Error(data.error || "Upload failed.");
      }

      // Immediately update parent media library AND assign the new URL to the item!
      onAssetUploaded(data.asset);
      onSelect(data.asset);

      // Reset upload state
      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadLabel("");
      setActiveTab("library");
      onClose();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload image."
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Dual-Action Media Picker"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-6 py-4">
          <div>
            <h3 className="font-serif text-xl font-bold text-navy-900">
              Media Picker &amp; Upload
            </h3>
            <p className="text-xs text-neutral-500">
              Select a photo from your seeded Royal Bawarchi library or upload a
              new food image directly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-cream-100 text-neutral-600 transition hover:bg-neutral-200"
            aria-label="Close media picker"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dual-Action Mode Switcher */}
        <div className="border-b border-neutral-100 bg-cream-50 px-6 py-3">
          <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-black/8">
            <button
              type="button"
              onClick={() => setActiveTab("library")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === "library"
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-neutral-600 hover:text-navy-900"
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              <span>Option 1: Select from Library ({assets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === "upload"
                  ? "bg-uber-500 text-white shadow-sm"
                  : "text-neutral-600 hover:text-navy-900"
              }`}
            >
              <CloudUpload className="h-4 w-4" />
              <span>Option 2: Upload New Photo</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "library" ? (
            <div className="space-y-4">
              {/* Search + Category Filters */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search dishes, flyers, uploads..."
                    className="w-full rounded-xl border border-neutral-200 bg-cream-50/50 py-2 pr-4 pl-10 text-sm outline-none focus:border-navy-900 focus:bg-white"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategoryFilter(cat.value)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        categoryFilter === cat.value
                          ? "bg-navy-900 text-white"
                          : "bg-cream-100 text-neutral-600 hover:bg-cream-200"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Inline Upload Shortcut Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-gold-500/40 bg-gold-100/50 px-4 py-2.5 text-xs">
                <span className="font-medium text-navy-900">
                  Don&apos;t see the dish photo you need?
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("upload")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3.5 py-1.5 font-bold text-white transition hover:bg-navy-800"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload &amp; Assign New Image
                </button>
              </div>

              {/* Media Grid */}
              {filteredAssets.length > 0 ? (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
                  {filteredAssets.map((asset) => {
                    const isSelected = currentImageUrl === asset.url;
                    const isLocalUpload =
                      asset.url.startsWith("/uploads/") ||
                      asset.url.startsWith("/api/uploads/");
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          onSelect(asset);
                          onClose();
                        }}
                        className={`group relative flex flex-col overflow-hidden rounded-2xl bg-cream-50 text-left transition-all ${
                          isSelected
                            ? "ring-2 ring-uber-500 shadow-md"
                            : "ring-1 ring-black/8 hover:ring-navy-900/40 hover:shadow-sm"
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-100">
                          <Image
                            src={asset.url}
                            alt={asset.name}
                            fill
                            unoptimized={isLocalUpload}
                            sizes="(max-width: 640px) 50vw, 25vw"
                            className="object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          {isSelected && (
                            <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-uber-500 text-white shadow">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <span className="absolute bottom-2 left-2 rounded-full bg-navy-950/75 px-2 py-0.5 text-[10px] font-semibold text-white capitalize backdrop-blur-xs">
                            {asset.category}
                          </span>
                        </div>
                        <div className="p-2.5">
                          <p className="truncate text-xs font-bold text-navy-900">
                            {asset.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-neutral-300 py-12 text-center text-sm text-neutral-500">
                  No images match your search. Switch to &ldquo;Upload New
                  Photo&rdquo; to add one!
                </div>
              )}
            </div>
          ) : (
            /* Option 2: Direct Drag-and-Drop / File Upload */
            <form
              onSubmit={handleUploadSubmit}
              className="mx-auto max-w-xl space-y-5"
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  handleFilePicked(dropped);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-8 text-center transition ${
                  dragActive
                    ? "border-uber-500 bg-uber-100/50"
                    : "border-neutral-300 bg-cream-50 hover:border-navy-900/50 hover:bg-cream-100/70"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) =>
                    handleFilePicked(e.target.files?.[0] ?? null)
                  }
                />

                {previewUrl ? (
                  <div className="space-y-3">
                    <div className="relative mx-auto h-44 w-60 overflow-hidden rounded-2xl shadow-md ring-1 ring-black/10">
                      {/* Using img tag solely for client-side FileReader data URL preview before upload */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Upload preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="text-xs font-semibold text-navy-900">
                      {selectedFile?.name} (
                      {Math.round((selectedFile?.size || 0) / 1024)} KB)
                    </p>
                    <span className="inline-block text-xs font-semibold text-gold-600 underline">
                      Click or drag another photo to replace
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-white shadow-sm">
                      <CloudUpload className="h-7 w-7" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-navy-900">
                      Drag &amp; drop food photography here, or click to browse
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Supports JPG, PNG, WebP, or GIF up to 10 MB. Stored in
                      cloud bucket &amp; assigned immediately.
                    </p>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Photo Title
                  </label>
                  <input
                    type="text"
                    value={uploadLabel}
                    onChange={(e) => setUploadLabel(e.target.value)}
                    placeholder="e.g. Hyderabadi Mutton Korma"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    Library Category
                  </label>
                  <select
                    value={uploadCategory}
                    onChange={(e) =>
                      setUploadCategory(
                        e.target.value as MediaAsset["category"]
                      )
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  >
                    <option value="tiffin">Tiffin Dishes</option>
                    <option value="catering">Catering</option>
                    <option value="review">Customer Review</option>
                    <option value="general">General</option>
                    <option value="hero">Hero</option>
                  </select>
                </div>
              </div>

              {uploadError && (
                <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                  {uploadError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("library")}
                  className="rounded-full border border-neutral-200 px-5 py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                >
                  Back to Library
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || isUploading}
                  className="inline-flex items-center gap-2 rounded-full bg-uber-500 px-6 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-uber-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Uploading &amp; Assigning…</span>
                    </>
                  ) : (
                    <>
                      <CloudUpload className="h-4 w-4" />
                      <span>Upload &amp; Assign Photo</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
