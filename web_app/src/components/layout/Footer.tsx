"use client";

import React, { useState } from "react";
import Link from "next/link";
import { RojoLogo } from "@/components/common/RojoLogo";
import { useLandingConfig } from "@/hooks/useLandingConfig";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";

interface FooterProps {
  onSelectModel?: (model: string) => void;
}

export const Footer = ({ onSelectModel }: FooterProps = {}) => {
  const { socialLinks, contactInfo } = useLandingConfig();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="w-full bg-[#F7F8FA] pt-12 text-gray-900 overflow-hidden">
      {/* 1. Quick Platform Links & Contact Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3 tracking-tight">Marketplace</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-600">
              <li><Link href="/buyer/search" className="hover:text-black transition">Explore All Vehicles</Link></li>
              <li><Link href="/buyer/garage" className="hover:text-black transition">My Garage &amp; Saved Cars</Link></li>
              <li><Link href="/swap" className="hover:text-black transition">Car Swap &amp; Trade-In</Link></li>
              <li><Link href="/buyer/compare" className="hover:text-black transition">Compare Vehicles</Link></li>
              <li><Link href="/buyer/concierge" className="hover:text-black transition">Concierge Sourcing</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3 tracking-tight">For Dealerships</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-600">
              <li>
                <Link href="/pricing" className="text-emerald-700 hover:text-emerald-900 font-bold transition flex items-center gap-1.5">
                  <span>Showroom Plans &amp; Pricing</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">Free Option</span>
                </Link>
              </li>
              <li><Link href="/shops" className="hover:text-black transition">Verified Showrooms Directory</Link></li>
              <li><Link href="/dealer/dashboard" className="hover:text-black transition">Dealer Pro Hub</Link></li>
              <li><Link href="/advertise" className="hover:text-black transition">Advertising Console</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3 tracking-tight">For Sellers &amp; Techs</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-600">
              <li><Link href="/seller/sell" className="hover:text-black transition">Instant Car Valuation</Link></li>
              <li><Link href="/seller/dashboard" className="hover:text-black transition">Private Seller Dashboard</Link></li>
              <li><Link href="/technician/dashboard" className="hover:text-black transition">Master Technician Portal</Link></li>
              <li><Link href="/technician/onboard" className="hover:text-black transition">Apply as Inspection Tech</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3 tracking-tight">Resources &amp; Trust</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-600">
              <li><Link href="/pricing" className="text-neutral-900 font-semibold hover:text-emerald-700 transition">Pricing &amp; Subscriptions</Link></li>
              <li><Link href="/acceptable-use" className="hover:text-black transition">Acceptable Use Policy</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-black transition">Shipping &amp; Collection Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-black transition">Returns &amp; Refunds Policy</Link></li>
              <li><Link href="/shops" className="hover:text-black transition">CAC Verification Standards</Link></li>
            </ul>
          </div>
          <div className="col-span-2 md:col-span-1">
            <h4 className="text-sm font-bold text-gray-900 mb-3 tracking-tight">Contact Us</h4>
            <ul className="space-y-2.5 text-xs text-gray-600">
              {contactInfo.phone && (
                <li className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
                  <a href={`tel:${contactInfo.phone.replace(/\s+/g, "")}`} className="hover:text-black transition">
                    {contactInfo.phone}
                  </a>
                </li>
              )}
              {contactInfo.whatsapp && (
                <li className="flex items-start gap-2">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <a
                    href={`https://wa.me/${contactInfo.whatsapp.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-black transition"
                  >
                    WhatsApp: {contactInfo.whatsapp}
                  </a>
                </li>
              )}
              {contactInfo.email && (
                <li className="flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
                  <a href={`mailto:${contactInfo.email}`} className="hover:text-black transition break-all">
                    {contactInfo.email}
                  </a>
                </li>
              )}
              {contactInfo.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
                  <span>{contactInfo.address}</span>
                </li>
              )}
              {contactInfo.hours && (
                <li className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
                  <span>{contactInfo.hours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* 2. Newsletter, Socials & Watermark Band */}
      <div className="w-full bg-[#EAEDF2] pt-10 pb-6 relative overflow-hidden border-t border-gray-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Top Row: Newsletter Form & Social Links */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8">
            {/* Newsletter Input Form */}
            <div>
              <p className="text-xs sm:text-sm font-medium text-gray-900 mb-2.5 tracking-tight">
                Subscribe Our Newsletter
              </p>
              {subscribed ? (
                <p className="text-xs text-emerald-700 font-medium py-2.5">
                  ✓ Thank you for subscribing to mycarsNg!
                </p>
              ) : (
                <form
                  onSubmit={handleSubscribe}
                  className="flex items-center gap-2"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter Email"
                    className="w-72 sm:w-80 md:w-96 px-4 py-2.5 bg-white rounded-lg text-xs sm:text-sm border border-gray-200/90 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-black shadow-sm"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-black text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-neutral-800 transition active:scale-95 shadow-sm"
                  >
                    Submit
                  </button>
                </form>
              )}
            </div>

            {/* Social Media Icons */}
            <div className="flex items-center gap-3.5 sm:gap-4 text-gray-800">
              {/* Facebook */}
              {socialLinks.facebook && (
                <a
                  href={socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:text-black transition"
                >
                  <svg
                    className="w-5 h-5 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z" />
                  </svg>
                </a>
              )}

              {/* Instagram */}
              {socialLinks.instagram && (
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:text-black transition"
                >
                  <svg
                    className="w-5 h-5 fill-none stroke-current stroke-[1.8]"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
              )}

              {/* X (formerly Twitter) */}
              {socialLinks.x && (
                <a
                  href={socialLinks.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:text-black transition"
                >
                  <svg
                    className="w-4 h-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              )}

              {/* TikTok */}
              {socialLinks.tiktok && (
                <a
                  href={socialLinks.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:text-black transition"
                >
                  <svg
                    className="w-4.5 h-4.5 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* Dividing Line */}
          <div className="border-t border-gray-300/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-600">
            <div>
              © 2026 mycarsNg. All Rights Reserved
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2 text-xs">
              <Link href="/terms" className="hover:text-black transition">
                Terms of Service
              </Link>
              <Link href="/acceptable-use" className="hover:text-black transition">
                Acceptable Use
              </Link>
              <Link href="/privacy" className="hover:text-black transition">
                Privacy Policy
              </Link>
              <Link href="/cookies" className="hover:text-black transition">
                Cookie Policy
              </Link>
              <Link href="/shipping-policy" className="hover:text-black transition">
                Shipping &amp; Collection
              </Link>
              <Link href="/refund-policy" className="hover:text-black transition">
                Returns &amp; Refunds
              </Link>
            </div>
          </div>
        </div>

        {/* Brand Watermark Graphic */}
        <div className="w-full overflow-hidden pointer-events-none select-none mt-10 pb-24 sm:pb-20 flex items-center justify-center px-4">
          <RojoLogo variant="black" className="h-20 sm:h-32 md:h-44 lg:h-56 w-auto shrink-0 transition-transform opacity-20 sm:opacity-25" />
        </div>
      </div>
    </footer>
  );
};
