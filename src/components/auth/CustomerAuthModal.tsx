import React, { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { X, User, Mail, Lock, Phone, LogIn, UserPlus, CheckCircle2, ArrowRight } from 'lucide-react';
import { signInWithGooglePopup } from '../../config/firebase';
import { A1PrintLogo } from '../brand/A1PrintLogo';

export const CustomerAuthModal: React.FC = () => {
  const { isAuthModalOpen, authModalMode, closeAuthModal, loginUser, registerUser, openAuthModal } = useAuthStore();

  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const isRegister = authModalMode === 'register';

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    try {
      const res = await signInWithGooglePopup();
      if (res.success && res.email) {
        const success = registerUser(res.name, res.email, '', 'google-oauth');
        if (success) {
          setSuccessMsg(`Welcome, ${res.name}`);
          setTimeout(() => {
            setSuccessMsg('');
            closeAuthModal();
          }, 1200);
        }
      } else if (res.error) {
        setErrorMsg(`Google Sign-In: ${res.error}`);
      }
    } catch (e: any) {
      setErrorMsg('Google Sign-In popup closed or cancelled.');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrPhone.trim()) {
      setErrorMsg('Please enter your mobile number or email address.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const success = loginUser(emailOrPhone.trim(), loginPassword);
      if (success) {
        setSuccessMsg('Signed in successfully.');
        setTimeout(() => {
          setSuccessMsg('');
          closeAuthModal();
        }, 1000);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Login failed. Please verify credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName.trim() || !regEmail.trim() || !regPhone.trim()) {
      setErrorMsg('Please fill in all required registration fields.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const success = registerUser(regFullName.trim(), regEmail.trim(), regPhone.trim(), regPassword);
      if (success) {
        setSuccessMsg('Account created. Welcome to A1 Print.');
        setTimeout(() => {
          setSuccessMsg('');
          closeAuthModal();
        }, 1200);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Account registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#160E4B]/70 backdrop-blur-[1px] font-inter animate-fadeIn">
      <div className="relative bg-white text-[#111827] rounded-md p-6 sm:p-8 max-w-md w-full shadow-2xl border border-[#F3D5E8] space-y-5">
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-[#160E4B] rounded-sm hover:bg-[#FFF5FA] transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="text-center space-y-3 pt-1">
          <div className="flex justify-center">
            <A1PrintLogo variant="dark" size="sm" layout="full" />
          </div>
          <div className="space-y-1">
            <h2 className="font-jakarta text-xl font-extrabold text-[#160E4B]">
              {isRegister ? 'Create Customer Account' : 'Sign In to A1 Print'}
            </h2>
            <p className="text-xs text-slate-500">
              {isRegister
                ? 'Manage custom frame orders, track deliveries, and save addresses.'
                : 'Access your orders, delivery tracking, and saved shipping details.'}
            </p>
          </div>
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full h-11 px-4 bg-white hover:bg-[#FFF5FA] border border-[#EBC2DC] text-[#160E4B] font-semibold text-xs rounded-sm transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-[#F3D5E8]" />
          <span className="bg-white px-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider absolute">
            Or with email / phone
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 text-[#B91C1C] border border-red-200 rounded-sm text-xs font-medium text-center">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-sm text-xs font-medium flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {successMsg}
          </div>
        )}

        {!isRegister ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[#160E4B] font-semibold block">Mobile Number or Email</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="9583626786 or name@example.com"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  required
                  className="w-full h-10 pl-9 pr-3 bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] focus:bg-white"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#160E4B] font-semibold block">Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="Enter password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] focus:bg-white"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-[#160E4B] hover:bg-[#2F2478] text-white font-semibold text-xs rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              Sign In <LogIn className="w-4 h-4" />
            </button>

            <div className="pt-1 text-center text-xs text-slate-500">
              New to A1 Print?{' '}
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  openAuthModal('register');
                }}
                className="font-semibold text-[#F82BA9] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                Create account <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="text-[#160E4B] font-semibold block">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  required
                  className="w-full h-10 pl-9 pr-3 bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] focus:bg-white"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[#160E4B] font-semibold block">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                  className="w-full h-10 pl-9 pr-3 bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] focus:bg-white"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[#160E4B] font-semibold block">Mobile Number</label>
              <div className="relative">
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  required
                  className="w-full h-10 pl-9 pr-3 bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] focus:bg-white"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[#160E4B] font-semibold block">Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] focus:bg-white"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-semibold text-xs rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              Create Account <UserPlus className="w-4 h-4" />
            </button>

            <div className="pt-1 text-center text-xs text-slate-500">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  openAuthModal('login');
                }}
                className="font-semibold text-[#160E4B] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                Sign in <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
