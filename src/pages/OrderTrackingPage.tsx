import React, { useState } from 'react';
import { useCartStore } from '../store/useCartStore';
import { Order } from '../types';
import {
  CheckCircle2,
  Package,
  MapPin,
  MessageSquare,
  Search,
  AlertCircle,
} from 'lucide-react';

export const OrderTrackingPage: React.FC = () => {
  const { orders } = useCartStore();
  const [orderIdInput, setOrderIdInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleTrackOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const trimmedId = orderIdInput.trim().toUpperCase();
    const trimmedEmail = emailInput.trim().toLowerCase();

    if (!trimmedId) {
      setErrorMessage('Please enter a valid Order ID (e.g. ORD-849201).');
      return;
    }

    const found = orders.find((o) => {
      const idMatch =
        o.id.toUpperCase() === trimmedId || o.id.toUpperCase().includes(trimmedId);
      const emailOrPhoneMatch =
        !trimmedEmail ||
        (o.customer?.email || '').toLowerCase().includes(trimmedEmail) ||
        (o.customer?.phone || '').includes(trimmedEmail);
      return idMatch && emailOrPhoneMatch;
    });

    setHasSearched(true);
    if (found) {
      setSearchedOrder(found);
    } else {
      setSearchedOrder(null);
      setErrorMessage(
        `No matching order found for "${trimmedId}". Please verify your Order ID and Email or Phone number.`
      );
    }
  };

  const getProgressStep = (status: Order['orderStatus']) => {
    switch (status) {
      case 'New':
      case 'Received':
        return 1;
      case 'Design':
      case 'Printing':
      case 'QC':
      case 'Packing':
        return 2;
      case 'Shipped':
        return 3;
      case 'Delivered':
        return 4;
      default:
        return 1;
    }
  };

  const getPaymentBadge = (status: Order['paymentStatus'], method?: string) => {
    switch (status) {
      case 'Paid':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-sm bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            Payment: {method || 'Online'} (Paid)
          </span>
        );
      case 'COD':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-sm bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            Cash on Delivery (COD)
          </span>
        );
      case 'Pending':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-sm bg-red-50 text-red-800 border border-red-200 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
            Payment Pending
          </span>
        );
      case 'Refund':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-sm bg-slate-100 text-slate-800 border border-slate-300 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
            Refund Initiated
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-sm bg-slate-50 text-slate-700 border border-slate-200">
            Payment: {status}
          </span>
        );
    }
  };

  const steps = [
    { num: 1, label: 'Order Placed' },
    { num: 2, label: 'In Production' },
    { num: 3, label: 'Dispatched' },
    { num: 4, label: 'Delivered' },
  ];

  return (
    <div className="bg-[#FFF5FA] font-inter pb-16">
      {/* Header & Search */}
      <section className="bg-white border-b border-[#F3D5E8] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F82BA9]">
              Live Order Status
            </p>
            <h1 className="font-jakarta text-3xl sm:text-4xl font-extrabold text-[#160E4B]">
              Track Your Print Order
            </h1>
            <p className="text-sm text-slate-600">
              Type your Order ID and registered email or phone number to see where your order is.
            </p>
          </div>

          <form
            onSubmit={handleTrackOrder}
            className="bg-[#FFF5FA] p-6 sm:p-8 rounded-md border border-[#F3D5E8] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#160E4B]">
                  Order ID <span className="text-[#F82BA9]">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. ORD-849201"
                  value={orderIdInput}
                  onChange={(e) => setOrderIdInput(e.target.value)}
                  className="w-full h-10 bg-white border border-[#EBC2DC] px-3 rounded-sm text-xs text-[#111827] font-mono-tech placeholder:text-slate-400 focus:outline-none focus:border-[#160E4B]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#160E4B]">
                  Email or Mobile Number
                </label>
                <input
                  type="text"
                  placeholder="Registered email or phone"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full h-10 bg-white border border-[#EBC2DC] px-3 rounded-sm text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#160E4B]"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="text-xs font-medium text-[#B91C1C] bg-red-50 p-3 rounded-sm border border-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 px-6 rounded-sm bg-[#160E4B] hover:bg-[#2F2478] text-white font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" /> Check Order Status
            </button>
          </form>
        </div>
      </section>

      {/* Results */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {searchedOrder && (
          <div className="bg-white rounded-md border border-[#F3D5E8] p-6 sm:p-8 space-y-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F3D5E8] pb-5">
              <div>
                <p className="text-[11px] font-semibold text-[#F82BA9] uppercase tracking-wider">
                  Order Reference
                </p>
                <h2 className="font-mono-tech text-2xl font-bold text-[#160E4B]">
                  #{searchedOrder.id}
                </h2>
                {searchedOrder.createdAt && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Placed on{' '}
                    {new Date(searchedOrder.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                )}
              </div>

              <div>{getPaymentBadge(searchedOrder.paymentStatus, searchedOrder.paymentMethod)}</div>
            </div>

            {/* Stepper */}
            <div className="space-y-4 bg-[#FFF5FA] p-6 rounded-md border border-[#F3D5E8]">
              <h4 className="text-xs font-bold text-[#160E4B] uppercase tracking-wider">
                Production &amp; Dispatch Progress
              </h4>

              <div className="grid grid-cols-4 gap-2 text-center relative">
                <div className="absolute top-4 left-[12%] right-[12%] h-0.5 bg-[#EBC2DC]">
                  <div
                    className="h-full bg-[#160E4B] transition-all duration-500"
                    style={{
                      width: `${((getProgressStep(searchedOrder.orderStatus) - 1) / 3) * 100}%`,
                    }}
                  />
                </div>

                {steps.map((step) => {
                  const active = getProgressStep(searchedOrder.orderStatus) >= step.num;
                  const completed =
                    getProgressStep(searchedOrder.orderStatus) > step.num ||
                    (step.num === 4 && getProgressStep(searchedOrder.orderStatus) === 4);

                  return (
                    <div key={step.num} className="space-y-2 z-10">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto text-xs font-bold border-2 ${
                          active
                            ? 'bg-[#160E4B] border-[#160E4B] text-white'
                            : 'bg-white border-[#EBC2DC] text-slate-400'
                        }`}
                      >
                        {completed ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                      </div>
                      <span className="text-[11px] font-semibold text-[#160E4B] block">
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Admin Note */}
            {searchedOrder.adminRemark && (
              <div className="p-4 rounded-md bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                <div className="flex items-center gap-2 font-semibold text-xs">
                  <MessageSquare className="w-4 h-4 text-amber-700" />
                  <span>Production Note</span>
                  {searchedOrder.adminRemarkTimestamp && (
                    <span className="text-[10px] font-normal text-amber-700 font-mono-tech">
                      (
                      {new Date(searchedOrder.adminRemarkTimestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      )
                    </span>
                  )}
                </div>
                <p className="text-xs pl-6">{searchedOrder.adminRemark}</p>
              </div>
            )}

            {/* Items */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-[#160E4B] uppercase tracking-wider">
                Order Line Items
              </h4>
              {searchedOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-md bg-[#FFF5FA] border border-[#F3D5E8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-20 bg-white rounded-sm overflow-hidden border border-[#F3D5E8] shrink-0 p-1">
                      <img
                        src={
                          item.customizedFramePreviewUrl ||
                          item.uploadedPhotoUrl ||
                          item.product?.thumbnail
                        }
                        alt="Frame Preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="space-y-1">
                      <h5 className="font-jakarta font-bold text-[#160E4B] text-sm">
                        {item.product?.title || 'Custom Photo Frame'}
                      </h5>
                      <p className="text-slate-600 font-mono-tech text-[11px]">
                        Size: {item.selectedSize?.dimensions || 'A4 (8x12 Inch)'} • Frame:{' '}
                        {item.selectedFrame?.name || 'Classic Black Wood'}
                      </p>
                      {item.customTextValues && Object.keys(item.customTextValues).length > 0 && (
                        <div className="text-[10px] text-slate-600 bg-white p-2 rounded-sm border border-[#F3D5E8] space-y-0.5 max-w-sm">
                          {Object.entries(item.customTextValues).map(([k, v]) => (
                            <div key={k} className="truncate">
                              <span className="font-semibold capitalize">{k}:</span> {v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <span className="font-jakarta font-extrabold text-base text-[#160E4B]">
                      ₹{item.itemTotalPrice}
                    </span>
                    <span className="text-[10px] text-slate-500 block font-mono-tech">
                      Qty: {item.quantity}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Shipping & Support */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFF5FA] p-5 rounded-md border border-[#F3D5E8]">
              <div className="space-y-1 text-xs">
                <span className="font-semibold text-[#160E4B] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F82BA9]" /> Shipping Destination
                </span>
                <p className="text-[#160E4B] font-semibold">
                  {searchedOrder.customer?.fullName} ({searchedOrder.customer?.phone})
                </p>
                <p className="text-slate-600">
                  {searchedOrder.customer?.address}, {searchedOrder.customer?.city},{' '}
                  {searchedOrder.customer?.state} - {searchedOrder.customer?.pincode}
                </p>
              </div>

              <a
                href={`https://wa.me/917790098808?text=${encodeURIComponent(
                  `Hi A1 Print Team, I want to check tracking details for my Order #${searchedOrder.id}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="h-10 px-5 rounded-sm bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors shrink-0"
              >
                <MessageSquare className="w-4 h-4" /> Support on WhatsApp
              </a>
            </div>
          </div>
        )}

        {!hasSearched && (
          <div className="text-center py-12 bg-white rounded-md border border-[#F3D5E8] p-8 space-y-3">
            <div className="w-12 h-12 rounded-md bg-[#FFF5FA] border border-[#F3D5E8] text-[#160E4B] flex items-center justify-center mx-auto">
              <Package className="w-5 h-5" />
            </div>
            <h3 className="font-jakarta text-lg font-bold text-[#160E4B]">
              Check Your Order Progress
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Enter your Order ID (for example <span className="font-mono-tech font-semibold text-[#160E4B]">ORD-849201</span>) above to check printing, packing, and courier updates.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
