import React from 'react';
import { Order } from '../types';
import { LiveCustomizedFrameThumbnail } from '../components/customizer/LiveCustomizedFrameThumbnail';
import { CheckCircle2, Truck, ArrowRight, Package, Phone, FileText } from 'lucide-react';
import { A1PrintLogo } from '../components/brand/A1PrintLogo';

interface OrderSuccessPageProps {
  order: Order;
  onNavigate: (page: string) => void;
}

export const OrderSuccessPage: React.FC<OrderSuccessPageProps> = ({
  order,
  onNavigate,
}) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 font-inter">
      {/* Confirmation Header */}
      <div className="bg-[#160E4B] text-white p-8 rounded-md text-center space-y-4 border border-[#2F2478]">
        <div className="flex justify-center">
          <A1PrintLogo variant="light" size="sm" layout="compact" />
        </div>
        <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-jakarta text-2xl sm:text-3xl font-extrabold">
            Order Confirmed
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
            Order <strong className="font-mono-tech text-white">#{order.id}</strong> has been queued for archival printing and quality inspection.
          </p>
        </div>
      </div>

      {/* Dispatch Status Strip */}
      <div className="p-4 bg-white rounded-md border border-[#F3D5E8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-[#160E4B] font-semibold">
          <Truck className="w-4 h-4 text-[#F82BA9]" />
          <span>Estimated delivery to {order.customer.city}: 3–5 business days</span>
        </div>
        <span className="inline-flex items-center self-start sm:self-auto px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-sm font-semibold text-[11px]">
          Status: {order.orderStatus}
        </span>
      </div>

      {/* Receipt Card */}
      <div className="bg-white rounded-md p-6 sm:p-8 border border-[#F3D5E8] space-y-6">
        <h2 className="font-jakarta font-bold text-base text-[#160E4B] flex items-center gap-2 border-b border-[#F3D5E8] pb-3">
          <FileText className="w-4 h-4 text-[#F82BA9]" /> Order Receipt &amp; Print Details
        </h2>

        <div className="space-y-3">
          {order.items.map((item, idx) => {
            const textEntries = Object.entries(item.customTextValues || {}).filter(
              ([k, v]) => !k.startsWith('photo') && v && typeof v === 'string' && !v.startsWith('data:image')
            );

            return (
              <div
                key={idx}
                className="p-4 bg-[#FFF5FA] rounded-md border border-[#F3D5E8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-20 h-24 shrink-0 rounded-sm overflow-hidden border border-[#F3D5E8] bg-white">
                    <LiveCustomizedFrameThumbnail item={item} fontScale={0.22} />
                  </div>

                  <div className="space-y-1 text-xs">
                    <h4 className="font-jakarta font-bold text-sm text-[#160E4B]">
                      {item.product.title}
                    </h4>
                    <p className="text-slate-600 font-medium">Size: {item.selectedSize.name}</p>
                    <p className="text-slate-500">Frame: {item.selectedFrame.name}</p>

                    {textEntries.length > 0 && (
                      <div className="p-2.5 bg-white rounded-sm text-[10px] space-y-0.5 mt-2 font-mono-tech text-slate-700 border border-[#F3D5E8]">
                        {textEntries.map(([k, v]) => (
                          <div key={k}>
                            <span className="capitalize text-slate-500">{k}:</span>{' '}
                            <strong>{v}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right text-xs">
                  <span className="font-jakarta font-extrabold text-base text-[#160E4B] tabular-nums">
                    ₹{item.itemTotalPrice}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Billing & Shipping */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#F3D5E8] text-xs">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Shipping Address
            </span>
            <p className="font-semibold text-[#160E4B]">{order.customer.fullName}</p>
            <p className="text-slate-600 leading-relaxed">
              {order.customer.address}, {order.customer.city}, {order.customer.state} - {order.customer.pincode}
            </p>
            <p className="text-slate-600 inline-flex items-center gap-1.5 pt-0.5 tabular-nums">
              <Phone className="w-3.5 h-3.5 text-slate-400" /> {order.customer.phone}
            </p>
          </div>

          <div className="space-y-1.5 sm:text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Payment Summary
            </span>
            <p className="text-slate-600">
              Method: <strong className="text-[#160E4B]">{order.paymentMethod}</strong> ({order.paymentStatus})
            </p>
            <p className="text-slate-600 tabular-nums">Subtotal: ₹{order.subtotal}.00</p>
            <p className="font-jakarta font-extrabold text-base text-[#160E4B] pt-1 tabular-nums">
              Total: ₹{order.total}.00
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 border-t border-[#F3D5E8]">
          <button
            type="button"
            onClick={() => onNavigate('my-order')}
            className="w-full sm:w-auto h-11 px-6 bg-[#160E4B] hover:bg-[#2F2478] text-white font-semibold text-xs rounded-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Package className="w-4 h-4" /> View My Orders
          </button>

          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="w-full sm:w-auto h-11 px-6 bg-white hover:bg-[#FFF5FA] text-[#160E4B] border border-[#EBC2DC] font-semibold text-xs rounded-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            Continue Shopping <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
