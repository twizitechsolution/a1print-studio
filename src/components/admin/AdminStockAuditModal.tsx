import React, { useState, useMemo } from 'react';
import { Product, StockLogItem } from '../../types';
import {
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Minus,
  RefreshCw,
  X,
  History,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  IndianRupee,
} from 'lucide-react';

interface AdminStockAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onUpdateStock: (productId: string, addedQuantity: number, reason: string) => void;
}

function getShortCode(product: Product): string {
  const digits = String(product.productId || product.id || '').replace(/\D/g, '');
  if (digits.length >= 6) return `#${digits.slice(-6)}`;
  return `#${String(product.id || '000000').slice(-6).toUpperCase()}`;
}

export const AdminStockAuditModal: React.FC<AdminStockAuditModalProps> = ({
  isOpen,
  onClose,
  product,
  onUpdateStock,
}) => {
  const [mode, setMode] = useState<'credit' | 'debit'>('credit');
  const [qty, setQty] = useState<number>(20);
  const [reason, setReason] = useState<string>('Admin Stock Replenishment');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const logs: StockLogItem[] = product?.stockLogs || [];

  const stats = useMemo(() => {
    const totalCredit = logs
      .filter((l) => l.type === 'credit')
      .reduce((acc, l) => acc + (Number(l.quantity) || 0), 0);
    const totalDebit = logs
      .filter((l) => l.type === 'debit')
      .reduce((acc, l) => acc + (Number(l.quantity) || 0), 0);
    return { totalCredit, totalDebit };
  }, [logs]);

  if (!isOpen || !product) return null;

  const currentStock = product.stockQuantity !== undefined ? product.stockQuantity : 50;
  const unitPrice = Number((product as any).price || product.sizes?.[0]?.price || 399);
  const inventoryValue = currentStock * unitPrice;
  const isOut = currentStock <= 0;
  const isLow = currentStock > 0 && currentStock <= 10;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qty || qty <= 0) return;

    const delta = mode === 'credit' ? qty : -qty;
    const defaultReason =
      mode === 'credit' ? 'Admin Stock Replenishment' : 'Manual Stock Adjustment';
    onUpdateStock(product.id, delta, reason.trim() || defaultReason);
    setSuccessMsg(
      mode === 'credit'
        ? `Added +${qty} units to live inventory.`
        : `Deducted -${qty} units from live inventory.`
    );
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs font-jost animate-fadeIn">
      <div className="relative bg-white dark:bg-[#161033] text-[#160E4B] dark:text-white rounded-3xl max-w-4xl w-full shadow-2xl border border-[#F3D5E8] dark:border-[#2C2358] max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#F3D5E8] dark:border-[#2C2358] bg-[#FFF5FA] dark:bg-[#140F30]">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={product.thumbnail || product.baseImageUrl}
              alt={product.title}
              className="w-12 h-14 object-cover rounded-xl border border-[#F3D5E8] dark:border-[#342A68] bg-white shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-playfair text-lg sm:text-xl font-extrabold text-[#160E4B] dark:text-white truncate">
                  Stock Inventory &amp; Audit
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 font-mono text-[10px] font-bold border border-purple-200 dark:border-purple-500/30">
                  {getShortCode(product)}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border inline-flex items-center gap-1 ${
                    isOut
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                      : isLow
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  {isOut ? (
                    <>
                      <AlertTriangle className="w-3 h-3" /> Out of Stock
                    </>
                  ) : isLow ? (
                    <>
                      <AlertTriangle className="w-3 h-3" /> Low Stock
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> In Stock
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-[#54595F] dark:text-slate-400 truncate">
                {product.title} • {product.categoryLabel || product.category}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-[#160E4B] dark:hover:text-white rounded-full hover:bg-pink-100/60 dark:hover:bg-[#241B52] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#54595F] dark:text-slate-400">
                <span>Available Stock</span>
                <Package className="w-4 h-4 text-[#F82BA9]" />
              </div>
              <div
                className={`text-2xl font-extrabold tabular-nums ${
                  isOut
                    ? 'text-rose-500'
                    : isLow
                    ? 'text-amber-500'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {currentStock}
              </div>
              <p className="text-[10px] text-slate-400">Units ready to ship</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#54595F] dark:text-slate-400">
                <span>Total Restocked</span>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{stats.totalCredit}
              </div>
              <p className="text-[10px] text-slate-400">Credits logged</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#54595F] dark:text-slate-400">
                <span>Total Deducted</span>
                <ArrowDownRight className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                -{stats.totalDebit}
              </div>
              <p className="text-[10px] text-slate-400">Orders &amp; adjustments</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#2C2358] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#54595F] dark:text-slate-400">
                <span>Inventory Value</span>
                <IndianRupee className="w-4 h-4 text-purple-500" />
              </div>
              <div className="text-2xl font-extrabold text-[#160E4B] dark:text-white tabular-nums">
                ₹{inventoryValue.toLocaleString('en-IN')}
              </div>
              <p className="text-[10px] text-slate-400">@ ₹{unitPrice}/unit</p>
            </div>
          </div>

          {successMsg && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {successMsg}
            </div>
          )}

          {/* Stock Adjustment Control Card */}
          <form
            onSubmit={handleSubmit}
            className="p-5 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-bold text-sm text-[#160E4B] dark:text-white">
                Update Inventory Balance
              </h4>

              <div className="inline-flex bg-white dark:bg-[#140F30] p-1 rounded-xl border border-[#F3D5E8] dark:border-[#342A68]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('credit');
                    setReason('Admin Stock Replenishment');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-all ${
                    mode === 'credit'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-[#54595F] dark:text-slate-400'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('debit');
                    setReason('Damaged / Manual Adjustment');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-all ${
                    mode === 'debit'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'text-[#54595F] dark:text-slate-400'
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" /> Deduct Stock
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
              <div className="sm:col-span-4 space-y-1.5">
                <label className="font-bold text-[#54595F] dark:text-slate-300 block">
                  Quantity ({mode === 'credit' ? '+' : '−'})
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-white dark:bg-[#140F30] border border-[#F3D5E8] dark:border-[#342A68] px-3.5 py-2.5 rounded-xl text-[#160E4B] dark:text-white font-mono font-bold focus:outline-hidden focus:border-[#F82BA9]"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(mode === 'credit' ? [5, 10, 25, 50] : [1, 5, 10, 20]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQty(preset)}
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-[#140F30] border border-[#F3D5E8] dark:border-[#342A68] text-[10px] font-bold text-[#160E4B] dark:text-slate-300 hover:border-[#F82BA9] cursor-pointer"
                    >
                      {mode === 'credit' ? `+${preset}` : `-${preset}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-8 space-y-1.5">
                <label className="font-bold text-[#54595F] dark:text-slate-300 block">
                  Reason / Supplier Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Received new batch of 50 frames from supplier"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-white dark:bg-[#140F30] border border-[#F3D5E8] dark:border-[#342A68] px-3.5 py-2.5 rounded-xl text-[#160E4B] dark:text-white font-medium focus:outline-hidden focus:border-[#F82BA9]"
                />
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-[#54595F] dark:text-slate-400">
                    New Balance:{' '}
                    <strong className="text-[#160E4B] dark:text-white font-mono">
                      {Math.max(0, currentStock + (mode === 'credit' ? qty : -qty))} Units
                    </strong>
                  </span>
                  <button
                    type="submit"
                    className={`px-5 py-2.5 text-white font-bold text-xs rounded-xl shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                      mode === 'credit'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {mode === 'credit' ? 'Apply Stock Credit' : 'Apply Stock Debit'}
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Real-time Audit Log Table */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-[#F82BA9]" /> Transaction Audit Ledger ({logs.length})
            </h4>

            {logs.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#54595F] dark:text-slate-400 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-2xl border border-dashed border-[#F3D5E8] dark:border-[#342A68]">
                No stock transactions recorded yet. Add or deduct units above to create the first audit entry.
              </div>
            ) : (
              <div className="bg-white dark:bg-[#140F30] rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead className="bg-[#FFF5FA] dark:bg-[#1D173A] text-[#54595F] dark:text-slate-400 text-[10.5px] uppercase tracking-wider font-bold border-b border-[#F3D5E8] dark:border-[#2C2358]">
                    <tr>
                      <th className="p-3.5">Date &amp; Time</th>
                      <th className="p-3.5">Type</th>
                      <th className="p-3.5 text-center">Qty</th>
                      <th className="p-3.5 text-center">Balance</th>
                      <th className="p-3.5">Reason / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3D5E8]/60 dark:divide-[#2C2358]">
                    {logs
                      .slice()
                      .reverse()
                      .map((log) => (
                        <tr
                          key={log.id}
                          className="hover:bg-[#FFF5FA]/70 dark:hover:bg-[#1D173A]/60 transition-colors"
                        >
                          <td className="p-3.5 text-[11px] text-[#54595F] dark:text-slate-400 whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 border ${
                                log.type === 'credit'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {log.type === 'credit' ? (
                                <ArrowUpRight className="w-3 h-3" />
                              ) : (
                                <ArrowDownRight className="w-3 h-3" />
                              )}
                              {log.type.toUpperCase()}
                            </span>
                          </td>
                          <td className="p-3.5 text-center font-bold font-mono">
                            <span
                              className={
                                log.type === 'credit'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }
                            >
                              {log.type === 'credit' ? `+${log.quantity}` : `-${log.quantity}`}
                            </span>
                          </td>
                          <td className="p-3.5 text-center font-mono text-[11px] text-[#54595F] dark:text-slate-400 whitespace-nowrap">
                            {log.previousStock} →{' '}
                            <strong className="text-[#160E4B] dark:text-white">
                              {log.newStock}
                            </strong>
                          </td>
                          <td className="p-3.5 text-[#160E4B] dark:text-slate-200">{log.reason}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
