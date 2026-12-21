import React, { useState, useEffect } from 'react';
import {
  Truck,
  ShieldCheck,
  Heart,
  Award,
  Phone,
  Mail,
  Instagram,
  Facebook,
  Twitter,
  Linkedin,
} from 'lucide-react';
import { SocialSettings } from '../admin/AdminStoreSettings';
import { A1PrintLogo } from '../brand/A1PrintLogo';

interface FooterProps {
  onNavigate: (page: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [socials, setSocials] = useState<SocialSettings>({
    facebookUrl: 'https://facebook.com',
    instagramUrl: 'https://instagram.com',
    twitterUrl: 'https://twitter.com',
    linkedinUrl: 'https://linkedin.com',
  });

  useEffect(() => {
    const saved = localStorage.getItem('a1print_social_settings');
    if (saved) {
      try {
        setSocials(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  return (
    <footer className="relative bg-gradient-to-b from-[#341D61] via-[#26144C] to-[#160E4B] text-white font-jost overflow-hidden">
      {/* Subtle Ambient Glow Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#F82BA9]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#7C3AED]/20 blur-3xl" />

      <div className="relative max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 space-y-12">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Brand Identity + 3 Trust Seals */}
          <div className="lg:col-span-4 space-y-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer focus:outline-none text-left"
            >
              <A1PrintLogo variant="light" size="md" layout="full" />
            </button>
            <p className="text-sm text-purple-100/85 leading-relaxed max-w-sm">
              We print and frame your favorite photos on thick 300 GSM matte paper—made ready to gift and packed safely for delivery across India.
            </p>

            {/* 3 Circular Trust Seals */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white">
                <Truck className="w-3.5 h-3.5 text-[#F82BA9]" /> Fast Delivery
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white">
                <Heart className="w-3.5 h-3.5 text-[#F82BA9]" /> Handcrafted
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-[#F82BA9]" /> Secure Pay
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-playfair font-bold text-lg text-white">Quick Links</h4>
            <ul className="space-y-2.5 text-sm text-purple-100/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Shop Frames
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('order-tracking')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Track Your Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Popular Collections */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-playfair font-bold text-lg text-white">Popular Collections</h4>
            <ul className="space-y-2.5 text-sm text-purple-100/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'baby-birth-frame')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Baby Birth Frames
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'marriage-anniversary-gift')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Anniversary &amp; Wedding Gifts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'birthday-gift')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Birthday Gift Frames
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'photo-collage-frames')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  Multi-Photo Collages
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('my-order')}
                  className="hover:text-[#F82BA9] transition-colors cursor-pointer"
                >
                  My Order Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact + Payment Badges + Socials */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-playfair font-bold text-lg text-white">Connect With Us</h4>

            <div className="space-y-2.5 text-sm text-purple-100/90">
              <a
                href="tel:+919583626786"
                className="flex items-center gap-2.5 hover:text-[#F82BA9] transition-colors tabular-nums"
              >
                <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <Phone className="w-3.5 h-3.5 text-[#F82BA9]" />
                </span>
                <span>+91 95836 26786</span>
              </a>
              <a
                href="mailto:support@a1print.com"
                className="flex items-center gap-2.5 hover:text-[#F82BA9] transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <Mail className="w-3.5 h-3.5 text-[#F82BA9]" />
                </span>
                <span>support@a1print.com</span>
              </a>
            </div>

            {/* Secure Payment Chips */}
            <div className="pt-1 space-y-2">
              <span className="text-[11px] uppercase tracking-wider text-purple-200/70 font-semibold block">
                Secure Payment Options
              </span>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                {['Razorpay', 'UPI', 'GPay', 'PhonePe', 'Paytm', 'COD'].map((m) => (
                  <span
                    key={m}
                    className="px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-white"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>

            {/* Social Media Buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={socials.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#1877F2]/90 hover:scale-110 text-white flex items-center justify-center transition-transform"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={socials.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:scale-110 text-white flex items-center justify-center transition-transform"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={socials.twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#F82BA9] hover:scale-110 text-white flex items-center justify-center transition-all"
                aria-label="Twitter"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href={socials.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#0A66C2]/90 hover:scale-110 text-white flex items-center justify-center transition-transform"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-purple-200/80">
          <p>© {new Date().getFullYear()} A1 Print. All Rights Reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#F82BA9]" />
            <span>Printed &amp; packed with care • Pan-India Delivery</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
