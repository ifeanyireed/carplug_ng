"use client";

import React, { useEffect, useState } from "react";
import {
  DEFAULT_LANDING_CONFIG,
  LandingBestSellingMake,
  LandingBodyTypeItem,
  LandingBrandItem,
  LandingConfig,
  LandingCustomerStory,
} from "@/data/landingConfig";
import {
  fetchLandingConfig,
  updateLandingConfig,
  uploadVehicleImages,
} from "@/services/api";
import { setLandingConfigCache } from "@/hooks/useLandingConfig";
import {
  Palette,
  Image as ImageIcon,
  Car,
  Sparkles,
  Video,
  Share2,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

type SectionTab =
  | "hero"
  | "brands"
  | "types"
  | "makes"
  | "stories"
  | "footer";

const TABS: { id: SectionTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "hero", label: "Hero Image", icon: ImageIcon },
  { id: "brands", label: "Brand Logos", icon: Sparkles },
  { id: "types", label: "Browse by Type", icon: Car },
  { id: "makes", label: "Best Selling Makes", icon: Palette },
  { id: "stories", label: "What They Said (Videos)", icon: Video },
  { id: "footer", label: "Socials & Footer Contacts", icon: Share2 },
];

export default function AdminLandingDesignPage() {
  const [config, setConfig] = useState<LandingConfig>(DEFAULT_LANDING_CONFIG);
  const [activeTab, setActiveTab] = useState<SectionTab>("hero");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchLandingConfig()
      .then((data) => {
        if (mounted) setConfig(data);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const saved = await updateLandingConfig(config);
      setConfig(saved);
      setLandingConfigCache(saved);
      setStatusMessage({
        type: "success",
        text: "Landing page & footer design assets saved and published.",
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save configuration.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_LANDING_CONFIG);
    setStatusMessage({
      type: "success",
      text: "Reset to default assets in editor. Click Save Changes to publish.",
    });
  };

  const handleImageUpload = async (
    key: string,
    file: File | undefined,
    onUrl: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingKey(key);
    setStatusMessage(null);
    try {
      const urls = await uploadVehicleImages([file], "carplug/landing");
      if (urls[0]) {
        onUrl(urls[0]);
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Image upload failed.",
      });
    } finally {
      setUploadingKey(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center gap-3 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-900" />
        <span className="text-xs font-semibold">Loading landing page configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
            Landing Page &amp; Footer CMS
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Configure homepage hero imagery, brand logos, body types, best-selling makes, customer story videos, social links, and footer contact details.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            statusMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-gray-200">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                active
                  ? "bg-neutral-900 text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-6">
        {activeTab === "hero" && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-neutral-900">Homepage Hero Background Image</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                value={config.heroImage}
                onChange={(e) => setConfig({ ...config, heroImage: e.target.value })}
                placeholder="https://..."
                className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
              <label className="px-4 py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                {uploadingKey === "hero" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>Upload Image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleImageUpload("hero", e.target.files?.[0], (url) =>
                      setConfig({ ...config, heroImage: url })
                    )
                  }
                />
              </label>
            </div>
            {config.heroImage && (
              <div className="relative w-full h-64 rounded-2xl overflow-hidden bg-neutral-900 border border-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={config.heroImage}
                  alt="Hero preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        )}

        {activeTab === "brands" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-900">Brand Logos Row</h2>
              <button
                type="button"
                onClick={() => {
                  const newBrand: LandingBrandItem = {
                    id: `brand-${Date.now()}`,
                    name: "New Brand",
                    logo: "",
                    width: 110,
                    height: 48,
                  };
                  setConfig({ ...config, brands: [...config.brands, newBrand] });
                }}
                className="px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Brand</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {config.brands.map((brand, idx) => (
                <div key={brand.id} className="p-4 border border-gray-200 rounded-2xl space-y-3 bg-gray-50/60">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={brand.name}
                      onChange={(e) => {
                        const next = [...config.brands];
                        next[idx] = { ...brand, name: e.target.value };
                        setConfig({ ...config, brands: next });
                      }}
                      placeholder="Brand Name"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          brands: config.brands.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                      aria-label="Remove brand"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={brand.logo}
                      onChange={(e) => {
                        const next = [...config.brands];
                        next[idx] = { ...brand, logo: e.target.value };
                        setConfig({ ...config, brands: next });
                      }}
                      placeholder="Logo Image URL"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                    />
                    <label className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-gray-50">
                      {uploadingKey === `brand-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(`brand-${idx}`, e.target.files?.[0], (url) => {
                            const next = [...config.brands];
                            next[idx] = { ...brand, logo: url };
                            setConfig({ ...config, brands: next });
                          })
                        }
                      />
                    </label>
                  </div>
                  {brand.logo && (
                    <div className="h-12 flex items-center justify-center bg-white rounded-xl border border-gray-100 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={brand.logo} alt={brand.name} className="max-h-9 w-auto object-contain" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "types" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-900">Browse by Type Cards</h2>
              <button
                type="button"
                onClick={() => {
                  const num = String(config.bodyTypes.length + 1).padStart(2, "0");
                  const newType: LandingBodyTypeItem = {
                    id: `type-${Date.now()}`,
                    number: num,
                    name: "New Type",
                    units: 100,
                    image: "",
                    imageAlt: "Vehicle type",
                  };
                  setConfig({ ...config, bodyTypes: [...config.bodyTypes, newType] });
                }}
                className="px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Type</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {config.bodyTypes.map((bt, idx) => (
                <div key={bt.id} className="p-4 border border-gray-200 rounded-2xl space-y-3 bg-gray-50/60">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={bt.number}
                      onChange={(e) => {
                        const next = [...config.bodyTypes];
                        next[idx] = { ...bt, number: e.target.value };
                        setConfig({ ...config, bodyTypes: next });
                      }}
                      placeholder="01"
                      className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={bt.name}
                      onChange={(e) => {
                        const next = [...config.bodyTypes];
                        next[idx] = { ...bt, name: e.target.value };
                        setConfig({ ...config, bodyTypes: next });
                      }}
                      placeholder="Type Name"
                      className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                    />
                    <div className="flex gap-1">
                      <input
                        type="number"
                        value={bt.units}
                        onChange={(e) => {
                          const next = [...config.bodyTypes];
                          next[idx] = { ...bt, units: Number(e.target.value) || 0 };
                          setConfig({ ...config, bodyTypes: next });
                        }}
                        placeholder="Units"
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            bodyTypes: config.bodyTypes.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                        aria-label="Remove type"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={bt.image}
                      onChange={(e) => {
                        const next = [...config.bodyTypes];
                        next[idx] = { ...bt, image: e.target.value };
                        setConfig({ ...config, bodyTypes: next });
                      }}
                      placeholder="Car Image URL"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                    />
                    <label className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-gray-50">
                      {uploadingKey === `type-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(`type-${idx}`, e.target.files?.[0], (url) => {
                            const next = [...config.bodyTypes];
                            next[idx] = { ...bt, image: url };
                            setConfig({ ...config, bodyTypes: next });
                          })
                        }
                      />
                    </label>
                  </div>
                  {bt.image && (
                    <div className="h-24 rounded-xl overflow-hidden bg-white border border-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={bt.image} alt={bt.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "makes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-900">Exploring Best Selling Car Makes</h2>
              <button
                type="button"
                onClick={() => {
                  const newMake: LandingBestSellingMake = {
                    id: `make-${Date.now()}`,
                    name: "New Make",
                    startingPrice: "from ₦25M",
                    image: "",
                    imageAlt: "Showcase vehicle",
                    logo: "",
                    logoAlt: "Make logo",
                    gridSpan: "bottom",
                  };
                  setConfig({
                    ...config,
                    bestSellingMakes: [...config.bestSellingMakes, newMake],
                  });
                }}
                className="px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Make</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {config.bestSellingMakes.map((make, idx) => (
                <div key={make.id} className="p-4 border border-gray-200 rounded-2xl space-y-3 bg-gray-50/60">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={make.name}
                      onChange={(e) => {
                        const next = [...config.bestSellingMakes];
                        next[idx] = { ...make, name: e.target.value };
                        setConfig({ ...config, bestSellingMakes: next });
                      }}
                      placeholder="Make Name"
                      className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={make.startingPrice}
                      onChange={(e) => {
                        const next = [...config.bestSellingMakes];
                        next[idx] = { ...make, startingPrice: e.target.value };
                        setConfig({ ...config, bestSellingMakes: next });
                      }}
                      placeholder="from $50K"
                      className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                    />
                    <div className="flex gap-1">
                      <select
                        value={make.gridSpan}
                        onChange={(e) => {
                          const next = [...config.bestSellingMakes];
                          next[idx] = {
                            ...make,
                            gridSpan: e.target.value as "top" | "bottom",
                          };
                          setConfig({ ...config, bestSellingMakes: next });
                        }}
                        className="w-full px-2 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                      >
                        <option value="top">Top Row</option>
                        <option value="bottom">Bottom Row</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            bestSellingMakes: config.bestSellingMakes.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                        aria-label="Remove make"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={make.image}
                      onChange={(e) => {
                        const next = [...config.bestSellingMakes];
                        next[idx] = { ...make, image: e.target.value };
                        setConfig({ ...config, bestSellingMakes: next });
                      }}
                      placeholder="Vehicle Background Image URL"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                    />
                    <label className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                      {uploadingKey === `make-img-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(`make-img-${idx}`, e.target.files?.[0], (url) => {
                            const next = [...config.bestSellingMakes];
                            next[idx] = { ...make, image: url };
                            setConfig({ ...config, bestSellingMakes: next });
                          })
                        }
                      />
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={make.logo}
                      onChange={(e) => {
                        const next = [...config.bestSellingMakes];
                        next[idx] = { ...make, logo: e.target.value };
                        setConfig({ ...config, bestSellingMakes: next });
                      }}
                      placeholder="Make Logo URL"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                    />
                    <label className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                      {uploadingKey === `make-logo-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(`make-logo-${idx}`, e.target.files?.[0], (url) => {
                            const next = [...config.bestSellingMakes];
                            next[idx] = { ...make, logo: url };
                            setConfig({ ...config, bestSellingMakes: next });
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "stories" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-900">What They Said (Video Stories)</h2>
              <button
                type="button"
                onClick={() => {
                  const newStory: LandingCustomerStory = {
                    id: `story-${Date.now()}`,
                    name: "Customer Name",
                    vehicle: "2020 Toyota Camry",
                    videoSrc: "",
                    initialProgress: 10,
                  };
                  setConfig({ ...config, stories: [...config.stories, newStory] });
                }}
                className="px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Video Story</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {config.stories.map((story, idx) => (
                <div key={story.id} className="p-4 border border-gray-200 rounded-2xl space-y-3 bg-gray-50/60">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={story.name}
                      onChange={(e) => {
                        const next = [...config.stories];
                        next[idx] = { ...story, name: e.target.value };
                        setConfig({ ...config, stories: next });
                      }}
                      placeholder="Customer Name"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          stories: config.stories.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                      aria-label="Remove story"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={story.vehicle}
                    onChange={(e) => {
                      const next = [...config.stories];
                      next[idx] = { ...story, vehicle: e.target.value };
                      setConfig({ ...config, stories: next });
                    }}
                    placeholder="Vehicle Title"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                  />
                  <input
                    type="url"
                    value={story.videoSrc}
                    onChange={(e) => {
                      const next = [...config.stories];
                      next[idx] = { ...story, videoSrc: e.target.value };
                      setConfig({ ...config, stories: next });
                    }}
                    placeholder="MP4 Video URL (https://...)"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                  />
                  {story.videoSrc && (
                    <video
                      src={story.videoSrc}
                      controls
                      muted
                      preload="metadata"
                      className="w-full h-44 object-cover rounded-xl bg-black"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "footer" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h2 className="text-base font-bold text-neutral-900">Social Media Handles / Links</h2>
              {(
                [
                  { key: "facebook", label: "Facebook URL" },
                  { key: "instagram", label: "Instagram URL" },
                  { key: "x", label: "X (Twitter) URL" },
                  { key: "tiktok", label: "TikTok URL" },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>
                  <input
                    type="url"
                    value={config.socialLinks[key]}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        socialLinks: { ...config.socialLinks, [key]: e.target.value },
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <h2 className="text-base font-bold text-neutral-900">Footer Contact Information</h2>
              {(
                [
                  { key: "phone", label: "Support Phone Number" },
                  { key: "whatsapp", label: "WhatsApp Number" },
                  { key: "email", label: "Support Email" },
                  { key: "address", label: "Office / Showroom Address" },
                  { key: "hours", label: "Operating Hours" },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>
                  <input
                    type="text"
                    value={config.contactInfo[key]}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contactInfo: { ...config.contactInfo, [key]: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
