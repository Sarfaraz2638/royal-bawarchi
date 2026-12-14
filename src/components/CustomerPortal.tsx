"use client";

import { useMemo, useState } from "react";
import { ChefHat, UtensilsCrossed } from "lucide-react";
import type { LivePortalData } from "@/lib/data-store";
import type { TraySize } from "@/lib/types";
import { AccessGateScreen } from "./AccessGateScreen";
import { CateringTab, type CateringQuantities } from "./CateringTab";
import { ChefHeritageSection } from "./ChefHeritageSection";
import { FoodCollageMarquee } from "./FoodCollageMarquee";
import { Footer } from "./Footer";
import { HeroSection } from "./HeroSection";
import { KitchenShowcaseSection } from "./KitchenShowcaseSection";
import { Navbar, type PortalTab } from "./Navbar";
import { TiffinTab } from "./TiffinTab";

interface CustomerPortalProps {
  data: LivePortalData;
  initialTab?: PortalTab;
  isAdmin?: boolean;
  initialHasAccess?: boolean;
}

export function CustomerPortal({
  data,
  initialTab = "tiffin",
  isAdmin = false,
  initialHasAccess = false,
}: CustomerPortalProps) {
  const [hasAccess, setHasAccess] = useState<boolean>(
    isAdmin || initialHasAccess
  );
  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab);
  const [cateringQuantities, setCateringQuantities] =
    useState<CateringQuantities>({});
  const [isCateringDrawerOpen, setIsCateringDrawerOpen] = useState(false);

  const totalCateringTrays = useMemo(() => {
    return Object.values(cateringQuantities).reduce(
      (sum, q) => sum + (q.small || 0) + (q.medium || 0) + (q.large || 0),
      0
    );
  }, [cateringQuantities]);

  function handleUpdateCateringQty(
    itemId: string,
    size: TraySize,
    delta: number
  ) {
    setCateringQuantities((prev) => {
      const current = prev[itemId] || { small: 0, medium: 0, large: 0 };
      const nextVal = Math.max(0, (current[size] || 0) + delta);
      return {
        ...prev,
        [itemId]: {
          ...current,
          [size]: nextVal,
        },
      };
    });
  }

  function handleClearCateringCart() {
    setCateringQuantities({});
  }

  function handleOpenCateringCart() {
    setActiveTab("catering");
    setIsCateringDrawerOpen(true);
  }

  if (!hasAccess) {
    return <AccessGateScreen onContinueAsGuest={() => setHasAccess(true)} />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cateringTrayCount={totalCateringTrays}
        onOpenCateringCart={handleOpenCateringCart}
        isAdmin={isAdmin}
        onSignOut={() => setHasAccess(false)}
      />

      <HeroSection
        weekLabel={data.week.week_label}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Sticky Primary Navigation Tabs (Mobile & Desktop Focal Point) */}
      <div
        id="portal-tabs"
        className="sticky top-[68px] z-30 border-b border-black/5 bg-cream-50/95 backdrop-blur-md"
      >
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div
            className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-black/6 sm:inline-grid sm:w-auto sm:min-w-[440px]"
            role="tablist"
            aria-label="Primary Service Navigation"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "tiffin"}
              onClick={() => setActiveTab("tiffin")}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                activeTab === "tiffin"
                  ? "bg-navy-900 text-white shadow-md shadow-navy-900/15"
                  : "text-neutral-600 hover:bg-cream-100 hover:text-navy-900"
              }`}
            >
              <UtensilsCrossed className="h-4 w-4" />
              <span>Tiffin Services</span>
              <span
                className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline ${
                  activeTab === "tiffin"
                    ? "bg-white/15 text-gold-400"
                    : "bg-cream-100 text-neutral-500"
                }`}
              >
                6/wk
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "catering"}
              onClick={() => setActiveTab("catering")}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                activeTab === "catering"
                  ? "bg-navy-900 text-white shadow-md shadow-navy-900/15"
                  : "text-neutral-600 hover:bg-cream-100 hover:text-navy-900"
              }`}
            >
              <ChefHat className="h-4 w-4" />
              <span>Catering</span>
              {totalCateringTrays > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-uber-500 px-1.5 text-[11px] font-extrabold text-white">
                  {totalCateringTrays}
                </span>
              ) : (
                <span
                  className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline ${
                    activeTab === "catering"
                      ? "bg-white/15 text-gold-400"
                      : "bg-cream-100 text-neutral-500"
                  }`}
                >
                  Trays
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main
        id="portal-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 sm:px-6 lg:px-8"
      >
        {activeTab === "tiffin" ? (
          <TiffinTab
            week={data.week}
            tuesdayItems={data.tuesdayItems}
            fridayItems={data.fridayItems}
            interacEmail={data.interacEmail}
          />
        ) : (
          <CateringTab
            items={data.cateringItems}
            quantities={cateringQuantities}
            onUpdateQuantity={handleUpdateCateringQty}
            onClearCart={handleClearCateringCart}
            isDrawerOpen={isCateringDrawerOpen}
            onSetDrawerOpen={setIsCateringDrawerOpen}
          />
        )}

        {/* Chef Portrait & Heritage Showcase (Untouched) */}
        <ChefHeritageSection />

        {/* Kitchen Preparation Videos & Direct Website Customer Reviews */}
        <KitchenShowcaseSection
          videos={data.preparationVideos}
          reviews={data.customerReviews}
        />

        {/* Continuous Moving Food Collage Gallery (Right Below Preparation Videos) */}
        <FoodCollageMarquee
          tiffinItems={data.allTiffinItems}
          cateringItems={data.cateringItems}
        />
      </main>

      <Footer isAdmin={isAdmin} onSignOut={() => setHasAccess(false)} />
    </div>
  );
}
