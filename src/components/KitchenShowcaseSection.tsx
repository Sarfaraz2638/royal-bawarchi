"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  MessageCircle,
  Pause,
  Play,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from "lucide-react";
import type { CustomerReview, PreparationVideo } from "@/lib/types";
import { WHATSAPP_NUMBER } from "@/lib/whatsapp";

interface KitchenShowcaseSectionProps {
  videos: PreparationVideo[];
  reviews: CustomerReview[];
}

function ReelPreviewCard({
  video,
  index,
  onOpen,
}: {
  video: PreparationVideo;
  index: number;
  onOpen: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = previewVideoRef.current;
    if (!el) return;
    if (isHovered) {
      el.currentTime = 0;
      const playPromise = el.play();
      if (playPromise) {
        playPromise.catch(() => {
          // Ignore autoplay restrictions cleanly
        });
      }
    } else {
      el.pause();
    }
  }, [isHovered]);

  const hasPoster = Boolean(video.poster_url?.trim());
  const isDynamicPoster =
    Boolean(video.poster_url?.startsWith("/uploads/")) ||
    Boolean(video.poster_url?.startsWith("/api/uploads/"));

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-gold-400/30 bg-navy-900 text-left shadow-xl shadow-black/30 transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/80 hover:shadow-2xl hover:shadow-gold-500/15 focus:outline-none focus:ring-2 focus:ring-gold-400"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-navy-950">
        {/* Bespoke Editorial Cover Poster */}
        {hasPoster ? (
          <Image
            src={video.poster_url!}
            alt={video.title}
            fill
            unoptimized={isDynamicPoster}
            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 30vw, 240px"
            className={`object-cover transition-all duration-500 ${
              isHovered ? "scale-105 opacity-25" : "scale-100 opacity-100"
            }`}
          />
        ) : null}

        {/* Smooth Muted Hover Video Preview (or Base Frame if Admin uploaded video without poster) */}
        <video
          ref={previewVideoRef}
          src={video.video_url}
          muted
          loop
          playsInline
          preload={hasPoster ? "none" : "metadata"}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            hasPoster
              ? isHovered
                ? "opacity-100"
                : "opacity-0"
              : "opacity-95 group-hover:scale-105"
          }`}
        />

        {/* Cinema Gradient Vignette */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/25 to-navy-950/45" />

        {/* Top Badges */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-gold-400/40 bg-navy-950/75 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-gold-400 backdrop-blur-md">
            0{index + 1}
          </span>
          {video.duration_label && (
            <span className="rounded-full border border-white/15 bg-navy-950/75 px-2.5 py-0.5 text-[10px] font-semibold text-neutral-200 backdrop-blur-md">
              {video.duration_label}
            </span>
          )}
        </div>

        {/* Center Burnished-Gold Glass Play Orb (Lifted slightly so bottom title breathes) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-14">
          <span className="flex h-13 w-13 items-center justify-center rounded-full border border-gold-400/75 bg-navy-950/55 text-white shadow-2xl backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-gold-300 group-hover:bg-gold-500">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>

        {/* Bottom Title & Poetic Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
          <h4 className="font-serif text-base font-bold leading-snug text-white">
            {video.title}
          </h4>
          {video.caption && (
            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-neutral-300">
              {video.caption}
            </p>
          )}
          <span className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-gold-400 uppercase">
            <span>Watch Kitchen Reel</span>
            <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </button>
  );
}

export function KitchenShowcaseSection({
  videos,
  reviews,
}: KitchenShowcaseSectionProps) {
  const activeVideos = videos.filter((v) => v.is_active && v.video_url.trim());
  const activeReviews = reviews.filter((r) => r.is_active && r.image_url.trim());

  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  const [lightboxReview, setLightboxReview] = useState<CustomerReview | null>(
    null
  );

  const currentVideo =
    activeVideoIndex !== null ? activeVideos[activeVideoIndex] ?? null : null;

  useEffect(() => {
    if (activeVideoIndex === null) return;
    setProgress(0);
    setIsPlaying(true);
    const el = modalVideoRef.current;
    if (el) {
      el.currentTime = 0;
      const p = el.play();
      if (p) {
        p.catch(() => {
          // If browser blocks unmuted autoplay, retry muted smoothly
          el.muted = true;
          setIsMuted(true);
          el.play().catch(() => {});
        });
      }
    }
  }, [activeVideoIndex]);

  useEffect(() => {
    if (activeVideoIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveVideoIndex(null);
      if (e.key === "ArrowRight") {
        setActiveVideoIndex((idx) =>
          idx === null ? null : (idx + 1) % activeVideos.length
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveVideoIndex((idx) =>
          idx === null
            ? null
            : (idx - 1 + activeVideos.length) % activeVideos.length
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideoIndex, activeVideos.length]);

  if (activeVideos.length === 0 && activeReviews.length === 0) {
    return null;
  }

  function togglePlayPause() {
    const el = modalVideoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    const el = modalVideoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  }

  const shareReviewUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hi Royal Bawarchi! Here is my review of your Tiffin / Catering food:"
  )}`;

  return (
    <section
      id="kitchen-preparation"
      aria-labelledby="preparation-videos-heading"
      className="scroll-mt-24 pt-10"
    >
      <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 text-white shadow-2xl shadow-navy-950/20 ring-1 ring-gold-500/30">
        {/* Subtle Warm Ambient Glow Accents */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-gold-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />

        {/* Gold Architectural Top Hairline */}
        <div className="relative h-1 w-full bg-gradient-to-r from-transparent via-gold-400/90 to-transparent" />

        <div className="relative p-5 sm:p-8 lg:p-10">
          {/* Header Row */}
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-500/15 px-3.5 py-1 text-xs font-bold tracking-wider text-gold-400 uppercase">
                <Clapperboard className="h-3.5 w-3.5" />
                <span>Inside the Royal Kitchen</span>
              </span>
              <h2
                id="preparation-videos-heading"
                className="mt-3 font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl"
              >
                Preparation Videos{" "}
                <span className="bg-gradient-to-r from-gold-400 to-amber-200 bg-clip-text text-transparent">
                  &amp; Customer Reviews
                </span>
              </h2>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-neutral-300 sm:text-sm">
                Tap any reel to step inside our kitchen — steaming Dum Biryani,
                slow-simmered Nawabi curries, and spotless fresh tiffin prep,
                paired with real love from families we serve.
              </p>
            </div>

            <a
              href={shareReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                try {
                  navigator.sendBeacon?.(
                    "/api/notify/whatsapp-event",
                    new Blob([JSON.stringify({ event: "share_review" })], {
                      type: "application/json",
                    })
                  );
                } catch {
                  // Non-blocking
                }
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-gold-400/40 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:border-uber-500 hover:bg-uber-500"
            >
              <MessageCircle className="h-4 w-4 text-uber-500" />
              <span>Share Your Review</span>
            </a>
          </div>

          {/* Side-by-Side Luxury Grid: Preparation Videos (Left) + Customer Reviews (Right) */}
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* LEFT: Editorial Preparation Video Reels */}
            <div
              className={
                activeReviews.length > 0 ? "lg:col-span-7" : "lg:col-span-8"
              }
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-gold-400/40 bg-gold-500/15 text-gold-400">
                    <Play className="h-4 w-4 fill-current" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white sm:text-base">
                      Preparation Videos
                    </h3>
                    <p className="text-[11px] text-neutral-400">
                      Tap a reel to watch full screen with sound
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-bold text-gold-300">
                  {activeVideos.length}{" "}
                  {activeVideos.length === 1 ? "Reel" : "Reels"}
                </span>
              </div>

              {activeVideos.length > 0 ? (
                <div
                  className={`grid grid-cols-1 gap-4 ${
                    activeVideos.length === 1
                      ? "sm:grid-cols-1 max-w-xs"
                      : activeVideos.length === 2
                        ? "sm:grid-cols-2"
                        : "sm:grid-cols-3"
                  }`}
                >
                  {activeVideos.map((video, idx) => (
                    <ReelPreviewCard
                      key={video.id}
                      video={video}
                      index={idx}
                      onOpen={() => setActiveVideoIndex(idx)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-10 text-center text-xs text-neutral-400">
                  New kitchen preparation videos coming soon.
                </div>
              )}
            </div>

            {/* RIGHT: Customer Reviews Screenshots (Right Beside the Videos) */}
            <div
              className={
                activeReviews.length > 0 ? "lg:col-span-5" : "lg:col-span-4"
              }
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-500 text-white shadow-sm">
                    <Star className="h-4 w-4 fill-white" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white sm:text-base">
                      Customer Reviews
                    </h3>
                    <p className="text-[11px] text-neutral-400">
                      Real screenshots &amp; feedback from our families
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/40 bg-gold-500/15 px-2.5 py-1 text-[11px] font-bold text-gold-300">
                  <Star className="h-3 w-3 fill-gold-400 text-gold-400" />
                  4.9
                </span>
              </div>

              {activeReviews.length > 0 ? (
                <div
                  className={`grid gap-3 ${
                    activeReviews.length === 1 ? "grid-cols-1" : "grid-cols-2"
                  }`}
                >
                  {activeReviews.map((review) => {
                    const isDynamic =
                      review.image_url.startsWith("/uploads/") ||
                      review.image_url.startsWith("/api/uploads/");
                    return (
                      <button
                        key={review.id}
                        type="button"
                        onClick={() => setLightboxReview(review)}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] text-left shadow-lg backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-gold-400/70"
                      >
                        <div className="relative aspect-[4/5] w-full overflow-hidden bg-navy-900">
                          <Image
                            src={review.image_url}
                            alt={
                              review.customer_name
                                ? `Review by ${review.customer_name}`
                                : "Royal Bawarchi customer review screenshot"
                            }
                            fill
                            unoptimized={isDynamic}
                            sizes="(max-width: 1024px) 50vw, 22vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-navy-950/80 text-white backdrop-blur-xs transition group-hover:bg-gold-500">
                            <ZoomIn className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <div className="p-2.5">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: review.rating || 5 }).map(
                              (_, i) => (
                                <Star
                                  key={i}
                                  className="h-3 w-3 fill-gold-400 text-gold-400"
                                />
                              )
                            )}
                          </div>
                          {review.customer_name && (
                            <p className="mt-1 truncate text-xs font-bold text-white">
                              {review.customer_name}
                            </p>
                          )}
                          {review.caption && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-neutral-300">
                              {review.caption}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* Harmonious Dark-Glass Review Spotlight Until Screenshots Are Uploaded */
                <div className="flex flex-col justify-between rounded-2xl border border-gold-400/25 bg-white/[0.05] p-5 backdrop-blur-md">
                  <div>
                    <div className="inline-flex items-center gap-1 rounded-full border border-gold-400/35 bg-navy-900/80 px-3 py-1 text-xs font-bold text-gold-300">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-3.5 w-3.5 fill-gold-400 text-gold-400"
                        />
                      ))}
                      <span className="ml-1 text-white">4.9 / 5</span>
                    </div>

                    <h4 className="mt-4 font-serif text-xl font-bold text-white">
                      Loved by 400+ Families
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                      Piping-hot Tuesday &amp; Friday tiffin drops, rich
                      slow-cooked Haleem, and aromatic Dum Biryani catering
                      trays.
                    </p>

                    <div className="mt-4 space-y-2.5 text-xs">
                      {[
                        "“Best authentic Hyderabadi taste — every weekly menu feels like a royal dawat.”",
                        "“Generous portions, spotless packaging, and always delivered fresh on Tuesday & Friday.”",
                      ].map((quote) => (
                        <div
                          key={quote}
                          className="rounded-xl border border-white/10 bg-navy-900/75 p-3 text-neutral-200"
                        >
                          <p className="italic leading-relaxed">{quote}</p>
                          <p className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-gold-400 uppercase">
                            <Sparkles className="h-3 w-3" />
                            Verified Tiffin &amp; Catering Family
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <a
                    href={shareReviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      try {
                        navigator.sendBeacon?.(
                          "/api/notify/whatsapp-event",
                          new Blob(
                            [JSON.stringify({ event: "share_review" })],
                            { type: "application/json" }
                          )
                        );
                      } catch {
                        // Non-blocking
                      }
                    }}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-uber-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-uber-500/20 transition hover:bg-uber-600"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Send Your Review on WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================= FULL-SCREEN CINEMA REEL PLAYER MODAL ================= */}
      {currentVideo && activeVideoIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={currentVideo.title}
        >
          <div
            className="absolute inset-0"
            onClick={() => setActiveVideoIndex(null)}
          />

          {/* Prev / Next Reel Arrows (Desktop) */}
          {activeVideos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveVideoIndex(
                    (activeVideoIndex - 1 + activeVideos.length) %
                      activeVideos.length
                  )
                }
                aria-label="Previous preparation video"
                className="relative z-20 mr-3 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-gold-500 sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Vertical Reel Frame */}
          <div className="relative z-20 flex max-h-[90vh] w-full max-w-[390px] flex-col overflow-hidden rounded-3xl border border-gold-400/40 bg-navy-950 shadow-2xl">
            {/* Top Cinema Controls */}
            <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent p-3.5">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-gold-400/50 bg-navy-950/75 px-2.5 py-0.5 text-[10px] font-bold text-gold-400">
                  Reel {activeVideoIndex + 1} / {activeVideos.length}
                </span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md hover:bg-white/20"
                  aria-label={isMuted ? "Unmute video" : "Mute video"}
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveVideoIndex(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md hover:bg-red-600"
                aria-label="Close video player"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Real Enhanced Kitchen Video */}
            <div
              onClick={togglePlayPause}
              className="relative aspect-[9/16] max-h-[75vh] w-full cursor-pointer bg-black"
            >
              <video
                ref={modalVideoRef}
                key={currentVideo.id}
                src={currentVideo.video_url}
                poster={currentVideo.poster_url || undefined}
                playsInline
                loop
                autoPlay
                muted={isMuted}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.duration > 0) {
                    setProgress((el.currentTime / el.duration) * 100);
                  }
                }}
                className="h-full w-full object-cover"
              />

              {!isPlaying && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/80 bg-navy-950/75 text-white shadow-xl backdrop-blur-md">
                    <Play className="ml-0.5 h-7 w-7 fill-current" />
                  </span>
                </div>
              )}
            </div>

            {/* Bottom Progress Bar + Info & Mobile Switcher */}
            <div className="bg-navy-950 p-4">
              {/* Thin Gold Progress Track */}
              <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold-500 to-amber-300 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-serif text-base font-bold text-white">
                    {currentVideo.title}
                  </h4>
                  {currentVideo.caption && (
                    <p className="mt-0.5 text-xs leading-relaxed text-neutral-300">
                      {currentVideo.caption}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-gold-500"
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>
              </div>

              {/* Mobile Reel Switcher */}
              {activeVideos.length > 1 && (
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 sm:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveVideoIndex(
                        (activeVideoIndex - 1 + activeVideos.length) %
                          activeVideos.length
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev Reel
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveVideoIndex(
                        (activeVideoIndex + 1) % activeVideos.length
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Next Reel
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {activeVideos.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setActiveVideoIndex(
                  (activeVideoIndex + 1) % activeVideos.length
                )
              }
              aria-label="Next preparation video"
              className="relative z-20 ml-3 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-gold-500 sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}

      {/* ================= REVIEW SCREENSHOT ZOOM LIGHTBOX ================= */}
      {lightboxReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Customer Review Screenshot"
        >
          <div
            className="absolute inset-0"
            onClick={() => setLightboxReview(null)}
          />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
              <div>
                <p className="text-sm font-bold text-navy-900">
                  {lightboxReview.customer_name || "Verified Customer Review"}
                </p>
                <div className="mt-0.5 flex items-center gap-0.5">
                  {Array.from({ length: lightboxReview.rating || 5 }).map(
                    (_, i) => (
                      <Star
                        key={i}
                        className="h-3 w-3 fill-gold-500 text-gold-500"
                      />
                    )
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxReview(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-neutral-700 hover:bg-neutral-200"
                aria-label="Close review preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative min-h-[360px] flex-1 bg-cream-100">
              <Image
                src={lightboxReview.image_url}
                alt={lightboxReview.customer_name || "Customer review"}
                fill
                unoptimized={
                  lightboxReview.image_url.startsWith("/uploads/") ||
                  lightboxReview.image_url.startsWith("/api/uploads/")
                }
                sizes="(max-width: 640px) 95vw, 512px"
                className="object-contain p-2"
              />
            </div>
            {lightboxReview.caption && (
              <div className="border-t border-neutral-100 px-5 py-3 text-xs text-neutral-700">
                {lightboxReview.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
