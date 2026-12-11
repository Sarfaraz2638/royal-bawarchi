"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Clapperboard,
  MessageCircle,
  Sparkles,
  Star,
  X,
  ZoomIn,
} from "lucide-react";
import type { CustomerReview, PreparationVideo } from "@/lib/types";
import { WHATSAPP_NUMBER } from "@/lib/whatsapp";

interface KitchenShowcaseSectionProps {
  videos: PreparationVideo[];
  reviews: CustomerReview[];
}

export function KitchenShowcaseSection({
  videos,
  reviews,
}: KitchenShowcaseSectionProps) {
  const activeVideos = videos.filter((v) => v.is_active && v.video_url.trim());
  const activeReviews = reviews.filter((r) => r.is_active && r.image_url.trim());
  const [lightboxReview, setLightboxReview] = useState<CustomerReview | null>(
    null
  );

  if (activeVideos.length === 0 && activeReviews.length === 0) {
    return null;
  }

  const shareReviewUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hi Royal Bawarchi! Here is my review of your Tiffin / Catering food:"
  )}`;

  return (
    <section
      id="kitchen-preparation"
      aria-labelledby="preparation-videos-heading"
      className="scroll-mt-24 pt-12"
    >
      <div className="overflow-hidden rounded-[2rem] border border-black/6 bg-white p-5 shadow-sm sm:p-8 lg:p-10">
        {/* Top Section Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-neutral-100 pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3.5 py-1 text-xs font-bold tracking-wider text-gold-600 uppercase">
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Inside the Royal Kitchen • Preparation Videos</span>
            </span>
            <h2
              id="preparation-videos-heading"
              className="mt-2.5 font-serif text-2xl font-bold text-navy-900 sm:text-3xl"
            >
              Preparation Videos &amp; Family Reviews
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-neutral-600">
              See our chefs slow-simmer rich Nawabi curries, layer steaming Dum
              Biryani, and seal every fresh tiffin container — alongside real
              feedback shared by families we serve.
            </p>
          </div>

          <a
            href={shareReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-neutral-200 bg-cream-50 px-4 py-2.5 text-xs font-bold text-navy-900 transition hover:border-uber-500 hover:bg-uber-100/60 hover:text-uber-600"
          >
            <MessageCircle className="h-4 w-4 text-uber-500" />
            <span>Share Your Review</span>
          </a>
        </div>

        {/* Side-by-Side Split: Preparation Videos (Left) + Customer Reviews Screenshots (Right) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Preparation Videos */}
          <div
            className={
              activeReviews.length > 0 ? "lg:col-span-7" : "lg:col-span-8"
            }
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <Clapperboard className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    Preparation Videos
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Fresh small-batch cooking straight from our kitchen
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 text-[11px] font-bold text-navy-900">
                {activeVideos.length}{" "}
                {activeVideos.length === 1 ? "Reel" : "Reels"}
              </span>
            </div>

            {activeVideos.length > 0 ? (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  activeVideos.length === 1
                    ? "sm:grid-cols-1 max-w-sm"
                    : activeVideos.length === 2
                      ? "sm:grid-cols-2"
                      : "sm:grid-cols-3"
                }`}
              >
                {activeVideos.map((video) => (
                  <article
                    key={video.id}
                    className="flex flex-col overflow-hidden rounded-2xl bg-navy-950 text-white shadow-md ring-1 ring-gold-500/25"
                  >
                    <div className="relative aspect-[9/16] w-full bg-black">
                      <video
                        src={video.video_url}
                        controls
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <h4 className="text-xs font-bold leading-snug text-white sm:text-sm">
                        {video.title}
                      </h4>
                      {video.caption && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-neutral-300">
                          {video.caption}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-cream-50 p-10 text-center text-xs text-neutral-500">
                New kitchen preparation videos are coming soon.
              </div>
            )}
          </div>

          {/* RIGHT: Customer Reviews Screenshots (Right Beside the Preparation Videos) */}
          <div
            className={
              activeReviews.length > 0 ? "lg:col-span-5" : "lg:col-span-4"
            }
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-500 text-white">
                  <Star className="h-4 w-4 fill-white" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    Customer Reviews
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Real screenshots &amp; love from our families
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-1 text-[11px] font-bold text-gold-600">
                <Star className="h-3 w-3 fill-gold-500 text-gold-500" />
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
                      className="group flex flex-col overflow-hidden rounded-2xl bg-cream-50 text-left ring-1 ring-black/8 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md hover:ring-gold-500/60"
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-cream-100">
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
                        <span className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full bg-navy-950/75 text-white opacity-90 backdrop-blur-xs transition group-hover:bg-navy-900">
                          <ZoomIn className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <div className="p-2.5">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: review.rating || 5 }).map(
                            (_, i) => (
                              <Star
                                key={i}
                                className="h-3 w-3 fill-gold-500 text-gold-500"
                              />
                            )
                          )}
                        </div>
                        {review.customer_name && (
                          <p className="mt-1 truncate text-xs font-bold text-navy-900">
                            {review.customer_name}
                          </p>
                        )}
                        {review.caption && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-neutral-600">
                            {review.caption}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Balanced High-Trust Reviews Card Until Admin Uploads Review Screenshots */
              <div className="flex flex-col justify-between rounded-2xl border border-gold-500/25 bg-gradient-to-b from-cream-50 via-gold-100/40 to-white p-5 shadow-xs">
                <div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-navy-900 ring-1 ring-black/6">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-3.5 w-3.5 fill-gold-500 text-gold-500"
                      />
                    ))}
                    <span className="ml-1">4.9 / 5</span>
                  </div>

                  <h4 className="mt-4 font-serif text-xl font-bold text-navy-900">
                    Trusted by 400+ Families Across the GTA
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                    Customers love our piping-hot Tuesday &amp; Friday tiffin
                    drops, authentic slow-cooked Haleem, and aromatic Dum
                    Biryani catering trays.
                  </p>

                  <div className="mt-4 space-y-2.5 text-xs">
                    {[
                      "“Best authentic Hyderabadi taste — every weekly menu feels like a weekend dawat.”",
                      "“Generous portions, spotless packaging, and always delivered fresh on Tuesday & Friday.”",
                    ].map((quote) => (
                      <div
                        key={quote}
                        className="rounded-xl bg-white p-3 text-neutral-700 ring-1 ring-black/5"
                      >
                        <p className="italic leading-relaxed">{quote}</p>
                        <p className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-gold-600 uppercase">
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
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-uber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-uber-600"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Send Your Review on WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Review Screenshot Zoom Lightbox Modal */}
      {lightboxReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/85 p-4 backdrop-blur-sm"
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
