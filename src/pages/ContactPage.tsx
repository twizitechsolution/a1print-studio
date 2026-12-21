import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  Send,
  CheckCircle2,
  Clock,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Heart,
  Share2,
} from 'lucide-react';
import { SocialSettings } from '../components/admin/AdminStoreSettings';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-white font-jost text-[#160E4B]">
      {/* Hero */}
      <section className="a1-hero-bg border-b border-pink-100 py-12 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-2xl mx-auto space-y-2.5">
          <div className="flex items-center justify-center gap-2 text-[#F82BA9]">
            <span className="h-[1.5px] w-10 bg-[#F82BA9]/50 rounded-full" />
            <Heart className="w-3.5 h-3.5 fill-[#F82BA9]" />
            <span className="h-[1.5px] w-10 bg-[#F82BA9]/50 rounded-full" />
          </div>
          <h1 className="font-playfair text-3xl sm:text-5xl font-extrabold a1-gradient-heading">
            Get In Touch
          </h1>
          <p className="text-sm sm:text-base text-[#54595F]">
            Need help with a photo, order tracking, or a bulk gift order? Call, WhatsApp, or drop us a message.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Cards */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 bg-[#FFF5FA] rounded-2xl border border-pink-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl a1-gradient-btn text-white flex items-center justify-center shrink-0 shadow-md">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#160E4B]">Phone &amp; WhatsApp</h3>
                <a href="tel:+919583626786" className="text-sm font-bold text-[#F82BA9] hover:underline tabular-nums">
                  +91 95836 26786
                </a>
                <p className="text-xs text-[#646D82]">Mon – Sat, 10 AM – 7 PM IST</p>
              </div>
            </div>

            <div className="p-5 bg-[#FFF5FA] rounded-2xl border border-pink-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl a1-gradient-btn text-white flex items-center justify-center shrink-0 shadow-md">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#160E4B]">Email Support</h3>
                <a href="mailto:support@a1print.com" className="text-sm font-bold text-[#3C187B] hover:text-[#F82BA9]">
                  support@a1print.com
                </a>
                <p className="text-xs text-[#646D82]">Usually reply within a few hours</p>
              </div>
            </div>

            <div className="p-5 bg-[#FFF5FA] rounded-2xl border border-pink-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl a1-gradient-btn text-white flex items-center justify-center shrink-0 shadow-md">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#160E4B]">Working Hours</h3>
                <p className="text-sm font-medium text-[#54595F]">Monday – Saturday</p>
                <p className="text-xs text-[#646D82]">10:00 AM – 7:00 PM IST</p>
              </div>
            </div>

            <div className="p-5 bg-[#FFF5FA] rounded-2xl border border-pink-100 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-pink-200 text-[#F82BA9] flex items-center justify-center">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#160E4B]">Follow Us</h3>
                  <p className="text-xs text-[#646D82]">See new frame designs and updates</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <a href={socials.facebookUrl} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white border border-pink-200 hover:bg-[#1877F2] hover:text-white text-[#160E4B] flex items-center justify-center transition-colors" aria-label="Facebook">
                  <Facebook className="w-4 h-4" />
                </a>
                <a href={socials.instagramUrl} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white border border-pink-200 hover:bg-[#F82BA9] hover:text-white text-[#160E4B] flex items-center justify-center transition-colors" aria-label="Instagram">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href={socials.twitterUrl} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white border border-pink-200 hover:bg-[#160E4B] hover:text-white text-[#160E4B] flex items-center justify-center transition-colors" aria-label="Twitter">
                  <Twitter className="w-4 h-4" />
                </a>
                <a href={socials.linkedinUrl} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white border border-pink-200 hover:bg-[#0A66C2] hover:text-white text-[#160E4B] flex items-center justify-center transition-colors" aria-label="LinkedIn">
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-pink-100 shadow-[0_10px_32px_rgba(22,14,75,0.07)]">
            {submitted ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-playfair font-bold text-2xl text-[#160E4B]">
                  Message Sent!
                </h3>
                <p className="text-sm text-[#54595F] max-w-md mx-auto">
                  Thank you for contacting A1 Print. Our support team will get back to you within 2–4 business hours.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 h-10 px-6 a1-gradient-btn text-white text-xs font-bold rounded-full cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-playfair font-bold text-2xl text-[#160E4B] mb-2">
                  Send Us a Message
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#160E4B] block">Your Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      className="w-full h-11 px-4 text-sm bg-[#FFF5FA] border border-pink-200 rounded-xl focus:outline-none focus:border-[#F82BA9] focus:bg-white transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#160E4B] block">Mobile / Email</label>
                    <input
                      type="text"
                      required
                      placeholder="9583626786 or email@domain.com"
                      className="w-full h-11 px-4 text-sm bg-[#FFF5FA] border border-pink-200 rounded-xl focus:outline-none focus:border-[#F82BA9] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#160E4B] block">How can we help you?</label>
                  <textarea
                    required
                    rows={5}
                    placeholder="Ask about frame customization, order tracking, bulk gifting, or delivery..."
                    className="w-full p-4 text-sm bg-[#FFF5FA] border border-pink-200 rounded-xl focus:outline-none focus:border-[#F82BA9] focus:bg-white transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 a1-gradient-btn text-white font-bold text-sm rounded-full shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
