"use client";

import Image from "next/image";
import { useMemo } from "react";
import { Camera, Sparkles } from "lucide-react";
import type { CateringItem, TiffinItem } from "@/lib/types";

interface FoodCollageMarqueeProps {
  tiffinItems: TiffinItem[];
  cateringItems: CateringItem[];
}

interface GalleryPhoto {
  id: string;
  src: string;
  label: string;
  tag: string;
}

const CURATED_EXTRA_FOOD_PHOTOS: GalleryPhoto[] = [
  {
    id: "seed-hero-feast",
    src: "/images/seed/hero-feast.jpg",
    label: "Royal Nawabi Dawat Spread",
    tag: "Signature Feast",
  },
  {
    id: "seed-chicken-biryani",
    src: "/images/seed/chicken-dum-biryani.jpg",
    label: "Hyderabadi Chicken Dum Biryani",
    tag: "Catering Favorite",
  },
  {
    id: "seed-mutton-biryani",
    src: "/images/seed/mutton-dum-biryani.jpg",
    label: "Royal Mutton Dum Biryani",
    tag: "Slow-Sealed Dum",
  },
  {
    id: "seed-haleem",
    src: "/images/seed/chicken-haleem.jpg",
    label: "Velvety Hyderabadi Haleem",
    tag: "8-Hour Craft",
  },
  {
    id: "seed-marag",
    src: "/images/seed/mutton-marag.jpg",
    label: "Shahi Mutton Marag",
    tag: "Banquet Classic",
  },
  {
    id: "seed-tikka",
    src: "/images/seed/chicken-tikka-masala.jpg",
    label: "Chicken Tikka Masala",
    tag: "Weekly Tiffin",
  },
  {
    id: "seed-mehkhaliya",
    src: "/images/seed/chicken-mehkhaliya.jpg",
    label: "Chicken Mehkhaliya",
    tag: "Chef Specialty",
  },
  {
    id: "seed-fish-curry",
    src: "/images/seed/fish-curry.jpg",
    label: "Hyderabadi Fish Curry",
    tag: "Coastal Spice",
  },
  {
    id: "seed-palak-dal",
    src: "/images/seed/palak-dal.jpg",
    label: "Homestyle Palak Dal",
    tag: "Fresh Veg",
  },
  {
    id: "seed-dahi-kadi",
    src: "/images/seed/dahi-ki-kadi.jpg",
    label: "Dahi Ki Kadi",
    tag: "Comfort Classic",
  },
  {
    id: "seed-double-meetha",
    src: "/images/seed/double-ka-meetha.jpg",
    label: "Shahi Double Ka Meetha",
    tag: "Royal Dessert",
  },
  {
    id: "seed-healthy",
    src: "/images/seed/healthy-meals-preview.jpg",
    label: "Protein-Rich Gourmet Bowls",
    tag: "Healthy Craft",
  },
  {
    id: "poster-curry",
    src: "/images/videos/poster-curry-simmer.jpg",
    label: "Degchi Slow-Simmered Curry",
    tag: "Fresh Kitchen",
  },
  {
    id: "poster-biryani",
    src: "/images/videos/poster-biryani-dum.jpg",
    label: "Steaming Saffron Basmati",
    tag: "Live Dum Prep",
  },
  {
    id: "poster-tiffin",
    src: "/images/videos/poster-tiffin-lineup.jpg",
    label: "Fresh Tiffin Dispatch Lineup",
    tag: "Tue & Fri Drops",
  },
];

type CollageBlock =
  | { kind: "wide"; photo: GalleryPhoto }
  | { kind: "square"; photo: GalleryPhoto }
  | { kind: "stack"; top: GalleryPhoto; bottom: GalleryPhoto };

function buildCollageBlocks(
  photos: GalleryPhoto[],
  offsetPattern: boolean
): CollageBlock[] {
  if (photos.length === 0) return [];
  const blocks: CollageBlock[] = [];
  let cursor = 0;
  const pattern: Array<"wide" | "stack" | "square"> = offsetPattern
    ? ["square", "stack", "wide", "stack"]
    : ["wide", "stack", "square", "stack"];

  // Ensure at least 6 visual collage blocks per track so wide screens fill seamlessly
  const targetBlocks = Math.max(6, Math.ceil(photos.length * 0.8));

  for (let i = 0; i < targetBlocks; i++) {
    const mode = pattern[i % pattern.length];
    if (mode === "stack") {
      const top = photos[cursor % photos.length];
      cursor++;
      const bottom = photos[cursor % photos.length];
      cursor++;
      blocks.push({ kind: "stack", top, bottom });
    } else {
      const photo = photos[cursor % photos.length];
      cursor++;
      blocks.push({ kind: mode, photo });
    }
  }
  return blocks;
}

function CollageTile({
  photo,
  className,
  compact = false,
}: {
  photo: GalleryPhoto;
  className: string;
  compact?: boolean;
}) {
  const isDynamic =
    photo.src.startsWith("/uploads/") || photo.src.startsWith("/api/uploads/");

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl bg-navy-900 ring-1 ring-gold-400/25 shadow-md ${className}`}
    >
      <Image
        src={photo.src}
        alt={photo.label}
        fill
        loading="eager"
        unoptimized={isDynamic}
        sizes="(max-width: 640px) 240px, 320px"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/15 to-transparent" />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 ${
          compact ? "p-2" : "p-3"
        }`}
      >
        {!compact && (
          <span className="inline-block rounded-full border border-gold-400/35 bg-navy-950/70 px-2 py-0.5 text-[9px] font-bold tracking-wider text-gold-300 uppercase backdrop-blur-xs">
            {photo.tag}
          </span>
        )}
        <p
          className={`truncate font-serif font-bold text-white drop-shadow ${
            compact ? "text-[11px]" : "mt-1 text-xs sm:text-sm"
          }`}
        >
          {photo.label}
        </p>
      </div>
    </div>
  );
}

function CollageBlockRenderer({ block }: { block: CollageBlock }) {
  if (block.kind === "wide") {
    return (
      <CollageTile
        photo={block.photo}
        className="h-[175px] w-[245px] shrink-0 sm:h-[215px] sm:w-[310px]"
      />
    );
  }
  if (block.kind === "square") {
    return (
      <CollageTile
        photo={block.photo}
        className="h-[175px] w-[180px] shrink-0 sm:h-[215px] sm:w-[220px]"
      />
    );
  }
  return (
    <div className="flex h-[175px] w-[165px] shrink-0 flex-col gap-2.5 sm:h-[215px] sm:w-[205px]">
      <CollageTile photo={block.top} className="flex-1 w-full" compact />
      <CollageTile photo={block.bottom} className="flex-1 w-full" compact />
    </div>
  );
}

export function FoodCollageMarquee({
  tiffinItems,
  cateringItems,
}: FoodCollageMarqueeProps) {
  const { topBlocks, bottomBlocks } = useMemo(() => {
    const seen = new Set<string>();
    const combined: GalleryPhoto[] = [];

    const pushUnique = (photo: GalleryPhoto) => {
      if (!photo.src || seen.has(photo.src)) return;
      seen.add(photo.src);
      combined.push(photo);
    };

    for (const item of cateringItems) {
      if (item.image_url?.trim()) {
        pushUnique({
          id: `cat-${item.id}`,
          src: item.image_url,
          label: item.name,
          tag: "Catering",
        });
      }
    }

    for (const item of tiffinItems) {
      if (item.image_url?.trim()) {
        pushUnique({
          id: `tif-${item.id}`,
          src: item.image_url,
          label: item.name,
          tag: "Weekly Tiffin",
        });
      }
    }

    for (const extra of CURATED_EXTRA_FOOD_PHOTOS) {
      pushUnique(extra);
    }

    const rowOnePhotos = combined.filter((_, i) => i % 2 === 0);
    const rowTwoPhotos = combined.filter((_, i) => i % 2 === 1);

    return {
      topBlocks: buildCollageBlocks(
        rowOnePhotos.length ? rowOnePhotos : combined,
        false
      ),
      bottomBlocks: buildCollageBlocks(
        rowTwoPhotos.length ? rowTwoPhotos : combined,
        true
      ),
    };
  }, [tiffinItems, cateringItems]);

  if (topBlocks.length === 0) return null;

  return (
    <section
      id="food-gallery"
      aria-labelledby="food-collage-heading"
      className="pt-10"
    >
      <div className="relative overflow-hidden rounded-[2rem] border border-gold-500/25 bg-white shadow-xl shadow-navy-950/8">
        {/* Top Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-gold-500/80 to-transparent" />

        {/* Section Header */}
        <div className="flex flex-col justify-between gap-3 px-5 pt-7 pb-5 sm:flex-row sm:items-end sm:px-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold tracking-wider text-gold-600 uppercase">
              <Camera className="h-3.5 w-3.5" />
              <span>Royal Culinary Collage</span>
            </span>
            <h2
              id="food-collage-heading"
              className="mt-2.5 font-serif text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl"
            >
              A Moving Feast from{" "}
              <span className="text-gold-600">Our Kitchen</span>
            </h2>
            <p className="mt-1 text-xs text-neutral-600 sm:text-sm">
              Freshly prepared Hyderabadi Dum Biryanis, slow-simmered curries,
              velvety Haleem &amp; traditional desserts — hover any dish to
              pause.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-gold-400/40 bg-cream-50 px-3.5 py-1.5 text-[11px] font-bold text-navy-900">
            <Sparkles className="h-3.5 w-3.5 text-gold-500" />
            <span>100% Halal • Cooked Fresh</span>
          </span>
        </div>

        {/* Continuous Dual-Row Moving Collage (Left→Right + Right→Left) */}
        <div className="rb-marquee-group relative space-y-3 overflow-hidden pb-7">
          {/* Soft Edge Fade Masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent sm:w-20" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent sm:w-20" />

          {/* Row 1: Continuous Left → Right Collage */}
          <div className="rb-marquee-track-ltr">
            <div className="flex items-stretch gap-3 pr-3">
              {topBlocks.map((block, idx) => (
                <CollageBlockRenderer key={`r1-a-${idx}`} block={block} />
              ))}
            </div>
            <div className="flex items-stretch gap-3 pr-3" aria-hidden="true">
              {topBlocks.map((block, idx) => (
                <CollageBlockRenderer key={`r1-b-${idx}`} block={block} />
              ))}
            </div>
          </div>

          {/* Row 2: Continuous Right → Left Collage */}
          <div className="rb-marquee-track-rtl">
            <div className="flex items-stretch gap-3 pr-3">
              {bottomBlocks.map((block, idx) => (
                <CollageBlockRenderer key={`r2-a-${idx}`} block={block} />
              ))}
            </div>
            <div className="flex items-stretch gap-3 pr-3" aria-hidden="true">
              {bottomBlocks.map((block, idx) => (
                <CollageBlockRenderer key={`r2-b-${idx}`} block={block} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
