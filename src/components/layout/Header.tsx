import React, { useState, useRef, useEffect } from 'react';
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  Truck,
  Tag,
  ShieldCheck,
  Banknote,
  ChevronDown,
  Package,
  MapPin,
  CreditCard,
  LogOut,
  User,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { A1PrintLogo } from '../brand/A1PrintLogo';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onNavigate: (page: string, param?: string) => void;
  currentPage: string;
}

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  onOpenCart,
  onNavigate,
  currentPage,
}) => {
  const { user, isAuthenticated, openAuthModal, logoutUser } = useAuthStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About Us' },
    { id: 'catalog', label: 'Shop' },
    { id: 'contact', label: 'Contact Us' },
    { id: 'order-tracking', label: 'Track Order' },
  ];

  const isActive = (id: string) => {
    if (
      id === 'catalog' &&
      (currentPage === 'catalog' || currentPage === 'shop' || currentPage === 'product')
    ) {
      return true;
    }
    return currentPage === id;
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onNavigate('catalog', searchQuery.trim());
      setIsMobileMenuOpen(false);
    }
  };

  const marqueeItems = [
    { icon: Banknote, text: 'Cash on Delivery Available' },
    { icon: Truck, text: 'Free Delivery Pan India' },
    { icon: Tag, text: 'Up to 33% Off on Custom Frames' },
    { icon: ShieldCheck, text: 'Thick 300 GSM Matte Paper Prints' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-pink-100 shadow-[0_2px_16px_rgba(22,14,75,0.05)] font-jost">
      {/* 1. Vibrant Jet-Black Scrolling Announcement Marquee */}
      <div className="bg-black text-white text-xs py-2 overflow-hidden select-none">
        <div className="animate-marquee flex items-center gap-10 whitespace-nowrap font-medium tracking-wide">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems].map((item, i) => {
            const Icon = item.icon;
            return (
              <span key={i} className="inline-flex items-center gap-2.5">
                <Icon className="w-3.5 h-3.5 text-[#F82BA9] shrink-0" />
                <span>{item.text}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#F82BA9] ml-6 opacity-80" />
              </span>
            );
          })}
        </div>
      </div>

      {/* 2. Main Navigation Row */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-[76px] flex items-center justify-between gap-4">
        {/* Bespoke A1 Print Logo */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer shrink-0 text-left focus:outline-none transition-transform hover:scale-[1.01]"
          aria-label="A1 Print Home"
        >
          <A1PrintLogo variant="dark" size="md" layout="full" />
        </button>

        {/* Primary Desktop Links */}
        <nav className="hidden lg:flex items-center gap-7 xl:gap-8 text-[15.5px] font-semibold">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                isActive(item.id)
                  ? 'text-[#F82BA9] font-bold'
                  : 'text-[#160E4B] hover:text-[#F82BA9]'
              }`}
            >
              {item.label}
              {isActive(item.id) && (
                <span className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#F82BA9] to-[#3C187B]" />
              )}
            </button>
          ))}

          <button
            type="button"
            onClick={() => onNavigate('my-order')}
            className={`inline-flex items-center gap-1.5 py-1.5 transition-colors cursor-pointer ${
              currentPage === 'my-order'
                ? 'text-[#F82BA9] font-bold'
                : 'text-[#160E4B] hover:text-[#F82BA9]'
            }`}
          >
            <span>My Order</span>
            <Truck className="w-4 h-4 text-[#F82BA9]" />
          </button>
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          {/* Search Input */}
          <div className="relative hidden md:block w-44 xl:w-52">
            <Search className="w-3.5 h-3.5 text-[#F82BA9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search custom gifts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#FFF5FA] border border-pink-200/80 rounded-full text-[#160E4B] placeholder:text-slate-400 focus:outline-none focus:border-[#F82BA9] focus:bg-white transition-all font-medium"
            />
          </div>

          {/* Account Menu / Sign In */}
          <div className="relative" ref={dropdownRef}>
            {isAuthenticated && user ? (
              (() => {
                const displayName =
                  typeof user.fullName === 'string' && user.fullName.trim()
                    ? user.fullName.trim()
                    : user.email
                    ? user.email.split('@')[0]
                    : 'Account';
                const initialChar = (displayName[0] || 'A').toUpperCase();
                const firstName = displayName.split(' ')[0] || 'Account';

                return (
                  <button
                    type="button"
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    className="flex items-center gap-2 h-9 px-2.5 sm:px-3.5 bg-[#FEEDF7] hover:bg-pink-100 text-[#160E4B] rounded-full border border-pink-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <div className="w-6 h-6 rounded-full a1-gradient-btn text-white flex items-center justify-center text-[11px] font-bold">
                      {initialChar}
                    </div>
                    <span className="max-w-[90px] truncate hidden sm:inline">{firstName}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#F82BA9]" />
                  </button>
                );
              })()
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="h-9 px-4 bg-white hover:bg-[#FEEDF7] text-[#160E4B] border border-pink-200 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#F82BA9]" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            {isUserDropdownOpen && isAuthenticated && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-pink-100 py-2 z-50 text-xs font-semibold animate-fadeIn">
                <div className="px-4 py-2.5 border-b border-pink-50">
                  <p className="text-[#160E4B] font-bold truncate">{user?.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate font-normal mt-0.5">{user?.email}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('my-order');
                    setIsUserDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-[#160E4B] hover:bg-[#FEEDF7] hover:text-[#F82BA9] flex items-center gap-2.5 cursor-pointer"
                >
                  <Package className="w-4 h-4 text-[#F82BA9]" /> My Orders History
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('my-order');
                    setIsUserDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-[#160E4B] hover:bg-[#FEEDF7] hover:text-[#F82BA9] flex items-center gap-2.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#F82BA9]" /> Saved Addresses
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('my-order');
                    setIsUserDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-[#160E4B] hover:bg-[#FEEDF7] hover:text-[#F82BA9] flex items-center gap-2.5 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4 text-[#F82BA9]" /> Payments &amp; Billing
                </button>

                <div className="border-t border-pink-50 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    logoutUser();
                    setIsUserDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            )}
          </div>

          {/* Signature Hot-Pink Circular Cart Button with Black Badge */}
          <button
            type="button"
            onClick={onOpenCart}
            className="relative w-10 h-10 rounded-full bg-[#F82BA9] hover:bg-[#DF098C] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(248,43,169,0.35)] transition-all hover:scale-105 cursor-pointer"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 bg-black text-white font-bold text-[10px] min-w-[19px] h-[19px] px-1 rounded-full flex items-center justify-center border-2 border-white tabular-nums">
              {cartCount}
            </span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center text-[#160E4B] rounded-full border border-pink-200 hover:bg-[#FEEDF7] cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-pink-100 px-4 py-4 space-y-3 animate-fadeIn">
          <div className="relative">
            <Search className="w-4 h-4 text-[#F82BA9] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search custom frames & gifts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              className="w-full h-10 pl-10 pr-4 text-sm bg-[#FFF5FA] border border-pink-200 rounded-full focus:outline-none focus:border-[#F82BA9]"
            />
          </div>

          <nav className="divide-y divide-pink-50">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`block w-full text-left py-3 text-sm font-semibold transition-colors ${
                  isActive(item.id) ? 'text-[#F82BA9]' : 'text-[#160E4B]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onNavigate('my-order');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-2 w-full text-left py-3 text-sm font-semibold transition-colors ${
                currentPage === 'my-order' ? 'text-[#F82BA9]' : 'text-[#160E4B]'
              }`}
            >
              <span>My Orders &amp; Account</span>
              <Truck className="w-4 h-4 text-[#F82BA9]" />
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
