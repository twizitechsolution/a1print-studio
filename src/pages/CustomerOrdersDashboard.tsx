import React, { useState } from 'react';
import { Order } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { LiveCustomizedFrameThumbnail } from '../components/customizer/LiveCustomizedFrameThumbnail';
import { Package, Truck, CheckCircle2, ShoppingBag, ArrowRight, Clock, MapPin, CreditCard, User, LogOut, Plus, Trash2, ShieldCheck, Download, MessageCircle, FileText, Settings } from 'lucide-react';

import { useCartStore } from '../store/useCartStore';
import { MessageSquare } from 'lucide-react';

interface CustomerOrdersDashboardProps {
  orders: Order[];
  onNavigate: (page: string) => void;
}

export const CustomerOrdersDashboard: React.FC<CustomerOrdersDashboardProps> = ({
  orders,
  onNavigate,
}) => {
  const { user, isAuthenticated, logoutUser, openAuthModal, addSavedAddress, deleteSavedAddress, setDefaultAddress, updateProfile } = useAuthStore();
  const { supportTickets, createSupportTicket } = useCartStore();
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'payments' | 'profile' | 'support'>('orders');

  // Support Ticket Modal state
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketIssueType, setTicketIssueType] = useState<'Frame Damaged in Transit' | 'Wrong Photo Printed' | 'Print Quality Issue' | 'Delivery Delayed' | 'Payment / Refund Query' | 'Other Issue'>('Frame Damaged in Transit');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketImages, setTicketImages] = useState<string[]>([]);
  const [ticketSuccessMsg, setTicketSuccessMsg] = useState('');
  const [quickPhoneInput, setQuickPhoneInput] = useState('');

  // Address Form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrType, setAddrType] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addrFullName, setAddrFullName] = useState(user?.fullName || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');

  // Profile Form state
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileSaved, setProfileSaved] = useState(false);

  const statusBadgeColors: Record<string, string> = {
    Received: 'bg-amber-50 text-amber-700 border-amber-200',
    Printing: 'bg-blue-50 text-blue-700 border-blue-200',
    Shipped: 'bg-[#FFF5FA] text-purple-700 border-[#EBC2DC]',
    Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  const handleAddAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrFullName || !addrPhone || !addrStreet || !addrCity || !addrPincode) return;

    addSavedAddress({
      type: addrType,
      fullName: addrFullName,
      phone: addrPhone,
      address: addrStreet,
      city: addrCity,
      state: addrState || 'Odisha',
      pincode: addrPincode,
      isDefault: (user?.savedAddresses?.length || 0) === 0,
    });

    setShowAddressForm(false);
    setAddrStreet('');
    setAddrCity('');
    setAddrPincode('');
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(profileName, profilePhone);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-6 font-inter">
        <div className="p-8 sm:p-12 bg-white rounded-md border border-[#F3D5E8] space-y-5">
          <div className="w-14 h-14 bg-[#FFF5FA] border border-[#F3D5E8] text-[#160E4B] rounded-md flex items-center justify-center mx-auto">
            <User className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-jakarta text-2xl sm:text-3xl font-extrabold text-[#160E4B]">Sign In to Customer Portal</h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Log in or create an account to view your custom frame orders, track deliveries, manage saved addresses, and reach support.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => openAuthModal('login')}
              className="w-full sm:w-auto h-11 px-8 bg-[#160E4B] hover:bg-[#2F2478] text-white font-semibold text-xs rounded-sm cursor-pointer transition-colors"
            >
              Sign In to Account
            </button>
            <button
              onClick={() => openAuthModal('register')}
              className="w-full sm:w-auto h-11 px-8 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-semibold text-xs rounded-sm cursor-pointer transition-colors"
            >
              Create New Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Filter orders specifically for the currently logged in customer profile!
  const customerOrders = orders.filter((ord) => {
    if (!user) return false;
    const uPhone = (user.phone || '').trim();
    const uEmail = (user.email || '').trim().toLowerCase();
    const oPhone = (ord.customer?.phone || '').trim();
    const oEmail = (ord.customer?.email || '').trim().toLowerCase();

    if (uPhone && oPhone && uPhone === oPhone) return true;
    if (uEmail && oEmail && uEmail === oEmail) return true;
    if (user.fullName && ord.customer?.fullName && user.fullName.toLowerCase() === ord.customer.fullName.toLowerCase()) return true;

    return false;
  });

  // Filter support tickets specifically for the currently logged in customer profile!
  const userSupportTickets = supportTickets.filter((t) => {
    if (!user) return false;
    const uPhone = (user.phone || '').trim();
    const uEmail = (user.email || '').trim().toLowerCase();
    const tPhone = (t.customerPhone || '').trim();
    const tEmail = (t.customerEmail || '').trim().toLowerCase();
    return (uPhone && tPhone && uPhone === tPhone) || (uEmail && tEmail && uEmail === tEmail);
  });

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-jost select-none">
      
      {/* Portal Top Header Banner */}
      <div className="bg-[#160E4B] text-white p-6 sm:p-8 rounded-md border border-[#2F2478] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[10px] bg-white/10 text-slate-200 font-semibold px-2.5 py-0.5 rounded-sm border border-white/15 uppercase tracking-[0.14em]">
              A1 Print Customer Portal
            </span>
            <span className="text-xs text-slate-400">Member since {new Date(user.createdAt).getFullYear()}</span>
          </div>
          <h1 className="font-jakarta text-2xl sm:text-3xl font-extrabold">
            Welcome back, {typeof user.fullName === 'string' && user.fullName.trim() ? user.fullName.trim() : (user.email ? user.email.split('@')[0] : 'Valued Customer')}
          </h1>
          <p className="text-xs text-slate-300 pt-0.5 font-mono-tech">
            {user.phone || 'Phone not set'} • {user.email}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('catalog')}
            className="h-10 px-5 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-semibold text-xs rounded-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> New Frame Order
          </button>

          <button
            onClick={logoutUser}
            className="h-10 px-4 bg-white/10 hover:bg-white/15 text-white font-semibold text-xs rounded-sm border border-white/20 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Mobile Number Update Banner for Google Auth Users */}
      {(!user.phone || user.phone === '9876543210' || user.phone === '') && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs shadow-xs">
          <div className="space-y-0.5">
            <span className="font-semibold text-amber-900 flex items-center gap-1.5 text-sm">
              Complete Your Customer Profile
            </span>
            <p className="text-amber-800 font-medium">Please enter your 10-digit mobile number to receive live WhatsApp order tracking and delivery status updates.</p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="tel"
              placeholder="Enter 10-digit mobile..."
              value={quickPhoneInput}
              onChange={(e) => setQuickPhoneInput(e.target.value)}
              className="px-3 py-2 bg-white border border-amber-300 rounded-xl font-bold text-gray-900 focus:outline-none flex-1 sm:w-48"
            />
            <button
              onClick={() => {
                if (!quickPhoneInput || quickPhoneInput.trim().length < 10) {
                  alert('Please enter a valid 10-digit mobile number!');
                  return;
                }
                updateProfile({ phone: quickPhoneInput.trim() });
                alert('Mobile number updated successfully!');
              }}
              className="px-4 py-2 bg-[#160E4B] hover:bg-[#2F2478] text-white font-extrabold rounded-xl shrink-0 cursor-pointer"
            >
              Update Phone
            </button>
          </div>
        </div>
      )}

      {/* Multi-Tab Navigation Bar */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-1 overflow-x-auto text-xs sm:text-sm font-extrabold">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-5 py-3 rounded-t-2xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-white border-t-2 border-[#F82BA9] text-[#F82BA9] shadow-2xs font-black'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Package className="w-4 h-4" /> Order History ({customerOrders.length})
        </button>

        <button
          onClick={() => setActiveTab('addresses')}
          className={`px-5 py-3 rounded-t-2xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'addresses'
              ? 'bg-white border-t-2 border-[#F82BA9] text-[#F82BA9] shadow-2xs font-black'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <MapPin className="w-4 h-4" /> Saved Addresses ({user.savedAddresses.length})
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={`px-5 py-3 rounded-t-2xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'payments'
              ? 'bg-white border-t-2 border-[#F82BA9] text-[#F82BA9] shadow-2xs font-black'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <CreditCard className="w-4 h-4" /> Payment History
        </button>

        <button
          onClick={() => setActiveTab('support')}
          className={`px-5 py-3 rounded-t-2xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'support'
              ? 'bg-white border-t-2 border-[#F82BA9] text-[#F82BA9] shadow-2xs font-black'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <MessageSquare className="w-4 h-4" /> Help & Support 🆘
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`px-5 py-3 rounded-t-2xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-white border-t-2 border-[#F82BA9] text-[#F82BA9] shadow-2xs font-black'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Settings className="w-4 h-4" /> Account Settings
        </button>
      </div>

      {/* TAB 1: ORDER HISTORY & LIVE TRACKING QUEUE */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {customerOrders.length === 0 ? (
            <div className="p-12 bg-white rounded-3xl border border-gray-200 text-center space-y-4 shadow-xs">
              <div className="w-16 h-16 bg-[#FEEDF7] text-[#F82BA9] rounded-full flex items-center justify-center mx-auto">
                <Package className="w-8 h-8" />
              </div>
              <h3 className="font-playfair text-xl font-bold text-[#160E4B]">No Customer Orders Found</h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">You haven&apos;t placed any custom photo frame orders yet. Personalize your favorite memories today!</p>
              <button
                onClick={() => onNavigate('catalog')}
                className="px-6 py-3 bg-[#F82BA9] text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer"
              >
                Explore Frame Catalog
              </button>
            </div>
          ) : (
            customerOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-3xl border border-gray-200 shadow-xs p-6 space-y-6">
                
                {/* Order Top Bar Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold text-sm text-[#160E4B] font-mono">Order ID: {order.id}</span>
                      <span className={`px-3 py-1 text-xs font-extrabold rounded-full border flex items-center gap-1 ${statusBadgeColors[order.orderStatus || 'Received'] || 'bg-gray-50 text-gray-700'}`}>
                        <Clock className="w-3 h-3" /> Status: {order.orderStatus || 'Received'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Placed on: {order.createdAt && !isNaN(new Date(order.createdAt).getTime()) ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recently'}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-gray-400 font-bold block">Total Amount</span>
                    <span className="font-extrabold text-base text-[#F82BA9]">₹{order.total || order.subtotal || 0}.00</span>
                  </div>
                </div>

                {/* Live Delivery Progress Tracker Bar */}
                <div className="p-4 bg-[#FFF5FA]/60 rounded-2xl border border-[#F3D5E8] space-y-3">
                  <span className="text-xs font-extrabold text-[#160E4B] block uppercase tracking-wider">Live Printing & Dispatch Progress</span>
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-extrabold text-gray-600">
                    <div className="space-y-1">
                      <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-xs">✓</div>
                      <span>Order Placed</span>
                    </div>
                    <div className="space-y-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center mx-auto text-xs ${order.orderStatus !== 'Received' ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white animate-pulse'}`}>
                        {order.orderStatus !== 'Received' ? '✓' : '2'}
                      </div>
                      <span>Archival Printing</span>
                    </div>
                    <div className="space-y-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center mx-auto text-xs ${order.orderStatus === 'Shipped' || order.orderStatus === 'Delivered' ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                        {order.orderStatus === 'Shipped' || order.orderStatus === 'Delivered' ? '✓' : '3'}
                      </div>
                      <span>Courier Dispatched</span>
                    </div>
                    <div className="space-y-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center mx-auto text-xs ${order.orderStatus === 'Delivered' ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                        {order.orderStatus === 'Delivered' ? '✓' : '4'}
                      </div>
                      <span>Delivered</span>
                    </div>
                  </div>
                </div>

                {/* Order Items List */}
                <div className="space-y-4">
                  {(order.items || []).map((item, idx) => {
                    const textEntries = Object.entries(item.customTextValues || {}).filter(
                      ([k, v]) => !k.startsWith('photo') && v && typeof v === 'string' && !v.startsWith('data:image')
                    );

                    return (
                      <div key={idx} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-4">
                        
                        {/* Top Header Row inside Item Box */}
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-gray-200 pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-20 shrink-0">
                              <LiveCustomizedFrameThumbnail item={item} fontScale={0.22} />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-bold text-sm text-[#160E4B]">{item.product?.title || 'Custom Photo Frame'}</h4>
                                <span className="px-2 py-0.5 bg-[#FFF5FA] text-purple-700 font-mono font-bold text-[10px] rounded-md border border-[#EBC2DC]">
                                  Product ID: {item.product?.productId || (item.product?.id ? `PRD-${item.product.id.slice(-4)}` : 'PRD-1001')}
                                </span>
                              </div>
                              <p className="text-[#F82BA9] font-bold text-xs">Size: {item.selectedSize?.name || 'A4 (8x12 Inch)'} | Frame: {item.selectedFrame?.name || 'Classic Black Wood'}</p>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="font-extrabold text-base text-[#160E4B]">₹{item.itemTotalPrice || (item.selectedSize?.price || 699) * (item.quantity || 1)}</span>
                            <span className="text-[10px] text-emerald-600 font-bold block bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              Payment: {order.paymentMethod || 'PhonePe'} ({order.paymentStatus || 'Paid'})
                            </span>
                          </div>
                        </div>

                        {/* 2-Column Split Box: Left Side Customization Entries | Right Side Admin Status Remark */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                          
                          {/* Left Column (50%): Customer Entered Customization Details */}
                          <div className="p-3 bg-white rounded-xl border border-gray-200 space-y-1 text-xs">
                            <span className="text-[11px] font-bold text-[#160E4B] block border-b border-gray-100 pb-1">
                              📝 Customized Frame Details:
                            </span>
                            {textEntries.length > 0 ? (
                              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] pt-1 font-mono text-gray-700">
                                {textEntries.map(([k, v]) => (
                                  <div key={k} className="truncate">
                                    <span className="capitalize font-bold text-gray-500">{k}:</span> <strong className="text-gray-900">{v}</strong>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[11px] text-gray-400 italic block pt-1">Standard Frame Print</span>
                            )}
                          </div>

                          {/* Right Column (50%): Admin Live Status Update Remark */}
                          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-950 space-y-1 text-xs min-h-[72px]">
                            <div className="flex items-center justify-between font-bold text-[11px]">
                              <span className="text-[#160E4B] flex items-center gap-1">
                                💬 Admin Status Update Remark:
                              </span>
                              {order.adminRemarkTimestamp && (
                                <span className="text-[9px] text-amber-700 font-mono">
                                  {new Date(order.adminRemarkTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              )}
                            </div>
                            {order.adminRemark ? (
                              <p className="text-xs font-semibold text-amber-950 pt-0.5 leading-relaxed">
                                "{order.adminRemark}"
                              </p>
                            ) : (
                              <p className="text-[11px] text-gray-400 italic pt-1">
                                No admin update notes added for this frame yet.
                              </p>
                            )}
                          </div>

                        </div>

                      </div>
                    );
                  })}
                </div>

                {/* Delivery Address & Actions */}
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs text-gray-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <span className="font-bold text-[#160E4B] block">Delivery Shipping Address:</span>
                    <p>{order.customer?.fullName || 'Valued Customer'} ({order.customer?.phone || 'N/A'})</p>
                    <p>{order.customer?.address || 'N/A'}, {order.customer?.city || 'N/A'}, {order.customer?.state || 'N/A'} - {order.customer?.pincode || ''}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onNavigate('order-tracking')}
                      className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#F82BA9] via-purple-600 to-[#160E4B] hover:opacity-95 text-white font-extrabold text-xs flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
                    >
                      <Truck className="w-4 h-4 text-white" /> Track Order 🚚
                    </button>
                  </div>
                </div>

              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: SAVED SHIPPING ADDRESSES */}
      {activeTab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-playfair text-xl font-bold text-[#160E4B]">Saved Shipping Addresses</h3>
            <button
              onClick={() => setShowAddressForm(true)}
              className="px-4 py-2 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add New Address
            </button>
          </div>

          {/* Add Address Form Modal */}
          {showAddressForm && (
            <form onSubmit={handleAddAddressSubmit} className="p-6 bg-white rounded-3xl border border-[#F3B4DA] shadow-md space-y-4 font-jost text-xs">
              <h4 className="font-bold text-sm text-[#160E4B]">Enter Shipping Address Details</h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setAddrType('Home')}
                  className={`py-2 rounded-xl font-bold cursor-pointer border ${addrType === 'Home' ? 'bg-[#160E4B] text-white border-[#160E4B]' : 'bg-gray-50 text-gray-700'}`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => setAddrType('Work')}
                  className={`py-2 rounded-xl font-bold cursor-pointer border ${addrType === 'Work' ? 'bg-[#160E4B] text-white border-[#160E4B]' : 'bg-gray-50 text-gray-700'}`}
                >
                  Work / Office
                </button>
                <button
                  type="button"
                  onClick={() => setAddrType('Other')}
                  className={`py-2 rounded-xl font-bold cursor-pointer border ${addrType === 'Other' ? 'bg-[#160E4B] text-white border-[#160E4B]' : 'bg-gray-50 text-gray-700'}`}
                >
                  Other
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={addrFullName}
                  onChange={(e) => setAddrFullName(e.target.value)}
                  className="p-3 bg-gray-50 border border-gray-300 rounded-xl"
                  required
                />
                <input
                  type="tel"
                  placeholder="Mobile Phone Number"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="p-3 bg-gray-50 border border-gray-300 rounded-xl"
                  required
                />
              </div>

              <input
                type="text"
                placeholder="Street Address, House No, Landmark"
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl"
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="City"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="p-3 bg-gray-50 border border-gray-300 rounded-xl"
                  required
                />
                <input
                  type="text"
                  placeholder="State"
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  className="p-3 bg-gray-50 border border-gray-300 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Pincode (6 digits)"
                  value={addrPincode}
                  onChange={(e) => setAddrPincode(e.target.value)}
                  className="p-3 bg-gray-50 border border-gray-300 rounded-xl"
                  required
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#160E4B] text-white font-extrabold rounded-xl shadow-md cursor-pointer"
                >
                  Save Address
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddressForm(false)}
                  className="px-4 py-2.5 bg-gray-200 text-gray-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Saved Address Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {user.savedAddresses.map((addr) => (
              <div key={addr.id} className="bg-white p-5 rounded-3xl border border-gray-200 shadow-xs space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-[#FFF5FA] text-[#2F2478] text-xs font-extrabold rounded-full border border-[#EBC2DC]">
                    {addr.type} Address
                  </span>
                  {addr.isDefault && (
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200">
                      Default Shipping Address
                    </span>
                  )}
                </div>

                <div className="text-xs text-gray-700 space-y-0.5">
                  <h4 className="font-extrabold text-sm text-[#160E4B]">{addr.fullName}</h4>
                  <p>📞 {addr.phone}</p>
                  <p>{addr.address}, {addr.city}, {addr.state} - {addr.pincode}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs">
                  {!addr.isDefault && (
                    <button
                      onClick={() => setDefaultAddress(addr.id)}
                      className="text-[#F82BA9] font-bold hover:underline cursor-pointer"
                    >
                      Set as Default
                    </button>
                  )}
                  <button
                    onClick={() => deleteSavedAddress(addr.id)}
                    className="text-red-500 font-bold hover:text-red-700 flex items-center gap-1 cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT HISTORY & TRANSACTIONS */}
      {activeTab === 'payments' && (
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
          <h3 className="font-playfair text-xl font-bold text-[#160E4B]">Payment History & Transactions</h3>

          {customerOrders.length === 0 ? (
            <p className="text-xs text-gray-500">No payment transaction records found for your account.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {customerOrders.map((ord) => (
                <div key={ord.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-extrabold text-[#160E4B] font-mono">Order {ord.id}</span>
                    <p className="text-gray-500">Method: {ord.paymentMethod} • Date: {new Date(ord.createdAt).toLocaleDateString()}</p>
                  </div>

                  <div className="text-right">
                    <span className="font-extrabold text-sm text-[#F82BA9]">₹{ord.total}.00</span>
                    <span className="text-[10px] text-emerald-600 font-bold block bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {ord.paymentStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PROFILE & SECURITY SETTINGS */}
      {activeTab === 'profile' && (
        <form onSubmit={handleProfileSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs space-y-4 max-w-lg font-jost text-xs">
          <h3 className="font-playfair text-xl font-bold text-[#160E4B]">Account Profile Settings</h3>

          {profileSaved && (
            <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold border border-emerald-200">
              Profile updated successfully!
            </div>
          )}

          <div className="space-y-1">
            <label className="font-bold text-gray-800">Full Name :</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-gray-800">Mobile Phone Number :</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-gray-800">Email Address (Read-only) :</label>
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full p-3 bg-gray-100 border border-gray-200 rounded-xl text-xs text-gray-500 font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-extrabold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
          >
            Save Profile Changes
          </button>
        </form>
      )}

      {/* TAB: HELP & SUPPORT TICKETING SYSTEM */}
      {activeTab === 'support' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs space-y-6 font-jost text-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <h3 className="font-playfair text-xl font-bold text-[#160E4B]">Help & Support Desk 🎧</h3>
              <p className="text-gray-500 text-xs">Report order issues, transit damage, or print queries directly to our customer care desk.</p>
            </div>

            <button
              onClick={() => setIsTicketModalOpen(true)}
              className="px-5 py-3 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-extrabold rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Raise Support Ticket / Complaint
            </button>
          </div>

          {ticketSuccessMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold border border-emerald-200">
              {ticketSuccessMsg}
            </div>
          )}

          {/* Ticket Creation Modal */}
          {isTicketModalOpen && (
            <div className="p-6 bg-[#FFF5FA]/60 border border-[#F3D5E8] rounded-2xl space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-sm text-[#160E4B]">Create New Complaint Ticket</h4>
                <button onClick={() => setIsTicketModalOpen(false)} className="text-gray-400 hover:text-black font-bold text-sm">✕</button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-gray-800">Select Order :</label>
                  <select
                    value={ticketOrderId}
                    onChange={(e) => setTicketOrderId(e.target.value)}
                    className="w-full p-2.5 bg-white border border-gray-300 rounded-xl font-bold"
                  >
                    <option value="">Select an order...</option>
                    {customerOrders.map((o) => (
                      <option key={o.id} value={o.id}>{o.id} ({new Date(o.createdAt).toLocaleDateString()})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-800">Issue Type :</label>
                  <select
                    value={ticketIssueType}
                    onChange={(e) => setTicketIssueType(e.target.value as any)}
                    className="w-full p-2.5 bg-white border border-gray-300 rounded-xl font-bold"
                  >
                    <option value="Frame Damaged in Transit">Frame Damaged in Transit</option>
                    <option value="Wrong Photo Printed">Wrong Photo Printed</option>
                    <option value="Print Quality Issue">Print Quality Issue</option>
                    <option value="Delivery Delayed">Delivery Delayed</option>
                    <option value="Payment / Refund Query">Payment / Refund Query</option>
                    <option value="Other Issue">Other Issue</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-800">Describe Your Issue in Detail :</label>
                <textarea
                  rows={3}
                  value={ticketDescription}
                  onChange={(e) => setTicketDescription(e.target.value)}
                  placeholder="Please describe what happened..."
                  className="w-full p-3 bg-white border border-gray-300 rounded-xl font-medium"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!ticketOrderId || !ticketDescription) {
                    alert('Please select an order and provide a description!');
                    return;
                  }
                  createSupportTicket({
                    orderId: ticketOrderId,
                    customerName: user.fullName,
                    customerPhone: user.phone,
                    customerEmail: user.email,
                    issueType: ticketIssueType,
                    description: ticketDescription,
                    images: ['https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80'],
                  });
                  setIsTicketModalOpen(false);
                  setTicketDescription('');
                  setTicketSuccessMsg('Ticket raised successfully! Admin will respond shortly.');
                  setTimeout(() => setTicketSuccessMsg(''), 4000);
                }}
                className="px-6 py-3 bg-[#160E4B] hover:bg-[#2F2478] text-white font-extrabold rounded-xl shadow-md transition-all cursor-pointer"
              >
                Submit Ticket to Support Desk
              </button>
            </div>
          )}

          {/* List of Submitted Tickets */}
          <div className="space-y-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-gray-500">Your Support Tickets</h4>
            {userSupportTickets.length === 0 ? (
              <p className="text-gray-400">No support tickets submitted yet for your account.</p>
            ) : (
              userSupportTickets.map((t) => (
                <div key={t.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-purple-700 font-mono">{t.ticketNumber}</span>
                      <span className="text-gray-500 ml-2">For Order: <strong>{t.orderId}</strong></span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                      {t.status}
                    </span>
                  </div>

                  <p className="text-gray-700 font-medium bg-white p-3 rounded-xl border border-gray-200">
                    "{t.description}"
                  </p>

                  {t.adminReply && (
                    <div className="p-3 bg-[#FFF5FA] rounded-xl border border-[#EBC2DC] space-y-1">
                      <span className="font-extrabold text-purple-900 block">💬 Admin Reply:</span>
                      <p className="text-purple-800 font-bold">{t.adminReply}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

    </div>
  );
};
