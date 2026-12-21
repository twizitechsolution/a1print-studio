import React from 'react';
import { Award, Heart, Truck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { A1PrintLogo } from '../components/brand/A1PrintLogo';

interface AboutPageProps {
  onNavigate?: (page: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="bg-white font-jost text-[#160E4B]">
      {/* Hero Banner */}
      <section className="a1-hero-bg border-b border-pink-100 py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block px-4 py-1.5 rounded-full bg-white border border-pink-200 text-[#F82BA9] text-xs font-bold shadow-xs">
              About A1 Print
            </span>
            <h1 className="font-playfair text-3xl sm:text-5xl font-extrabold text-[#160E4B] leading-tight">
              Your favorite photos deserve a real <span className="text-[#F82BA9]">frame on the wall</span>
            </h1>
            <p className="font-inter text-sm sm:text-base text-[#54595F] leading-relaxed max-w-2xl">
              Most of our best photos sit forgotten in our phone galleries. We started <strong className="text-[#160E4B]">A1 Print</strong> to make it simple to turn those photos—baby milestones, weddings, birthdays, and family moments—into printed frames you actually enjoy looking at every day.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-[#341D61] to-[#160E4B] text-white p-8 rounded-3xl shadow-2xl space-y-6 border border-white/10">
              <A1PrintLogo variant="light" size="md" layout="full" />
              <div className="border-t border-white/15 pt-5 space-y-3 text-sm text-purple-100">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>Thick 300 GSM matte photo paper</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>Clear acrylic front that won&apos;t shatter</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>See your exact frame preview before paying</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>Packed safely and shipped across India</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Care About */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="text-center space-y-2">
          <h2 className="font-playfair text-3xl sm:text-4xl font-extrabold a1-gradient-heading">
            How We Do Things
          </h2>
          <p className="text-sm text-[#54595F]">Good paper, neat framing, and honest delivery</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Award,
              title: 'Prints That Stay Sharp',
              desc: 'We print on thick 300 GSM matte paper with fade-resistant inks so colors look rich and text stays easy to read—even years later.',
            },
            {
              icon: Heart,
              title: 'Checked By Hand',
              desc: 'Every single order is looked over before packing. We check photo alignment, spelling, and frame corners so it reaches you ready to gift.',
            },
            {
              icon: Truck,
              title: 'Safe Delivery Anywhere',
              desc: 'Frames are wrapped in 5 layers of bubble sheet and corner guards. You can pay online via UPI/cards or choose Cash on Delivery.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-7 bg-[#FFF5FA] rounded-3xl border border-pink-100 hover:border-[#F82BA9]/50 hover:shadow-lg transition-all text-center space-y-3"
              >
                <div className="w-14 h-14 rounded-2xl a1-gradient-btn text-white flex items-center justify-center mx-auto shadow-md">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-jost font-bold text-xl text-[#160E4B]">{item.title}</h3>
                <p className="text-sm text-[#54595F] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* CTA Banner */}
        <div className="p-8 sm:p-10 rounded-3xl a1-hero-bg border border-pink-200 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="space-y-1.5">
            <h2 className="font-playfair text-2xl sm:text-3xl font-extrabold text-[#160E4B]">
              Want to frame a photo today?
            </h2>
            <p className="text-sm text-[#54595F]">
              Pick a design, add your photos, and preview it live in under two minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate?.('catalog')}
              className="h-12 px-8 a1-gradient-btn text-white font-bold text-sm rounded-full shadow-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Browse Frames</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('contact')}
              className="h-12 px-7 bg-white border border-pink-200 text-[#160E4B] hover:border-[#F82BA9] font-bold text-sm rounded-full transition-colors cursor-pointer"
            >
              Talk to Us
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
