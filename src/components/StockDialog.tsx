import { useEffect, useState } from 'react';
import { adjustStock, getStockTransactions } from '../services/stockService';
import type { StockItem, StockTransaction, WorkOrder } from '../types/database';
import { getWorkOrderById } from '../services/orderService';

export const lengthKeys = ['length_mm', 'initial_length_mm', 'boy_mm', 'boy', 'length'];
export function getLength(item: StockItem) {
  const key = lengthKeys.find(k => item.attributes?.[k] != null && item.attributes[k] !== '');
  return key ? Number(item.attributes?.[key]) : null;
}

const labels: Record<string, string> = {
  RECEIVE:'Giriş', ADJUSTMENT:'Düzeltme', PARTIAL_CONSUME:'Kesim', WIP_CREATED:'Parça üretimi',
  LOCATION_MOVE:'Transfer', SCRAP:'Fire', BATCH_PROCESS:'Parti işlemi', FINISHED:'Tamamlandı'
};
const field = 'block w-full mt-1 rounded-lg border border-gray-300 p-2 bg-white';
const fmt = (n: number | null) => n == null ? '—' : n.toLocaleString('tr-TR', {maximumFractionDigits:4});

export function StockDialog({item, history, close, saved, onOpenOrder}: {
  onOpenOrder: (order: WorkOrder) => void;
  item: StockItem; history: boolean; close: () => void; saved: () => void;
}) {
  const [rows, setRows] = useState<StockTransaction[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function openOrder(id: number) {
    setBusy(true);
    setError('');
    try {
      const order = await getWorkOrderById(String(id));
      if (order) onOpenOrder(order);
      else setError(`İş emri #${id} bulunamadı.`);
    } catch {
      setError(`İş emri #${id} açılamadı. Lütfen tekrar deneyin.`);
    } finally {
      setBusy(false);
    }
  }
  const [mode, setMode] = useState('Sayım');
  const [quantity, setQuantity] = useState('');
  const [length, setLength] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const before = getLength(item);
  const unit = item.category?.base_uom ?? '';
  const canMeasure = item.category?.is_cuttable || before != null;
  const count = mode === 'Sayım';
  const target = (old: number, input: string) => !input ? old : count ? Number(input)
    : Number((old + (mode === 'Artır' ? 1 : -1) * Number(input)).toFixed(4));
  const qty = target(item.quantity, quantity);
  const mm = length ? target(before ?? 0, length) : before;

  useEffect(() => {
    if (history) getStockTransactions({stock_item_id:item.id}).then(setRows).catch(e => setError(e.message));
  }, [history, item.id]);

  return <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/50 p-4">
    <section role="dialog" aria-modal="true" aria-label="Stok işlemi" className="w-full max-w-xl max-h-[90vh] overflow-auto rounded-xl bg-white shadow-xl p-6 text-sm text-slate-800">
      <header className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">{history ? 'Hareket Geçmişi' : 'Stok Düzelt'} · #{item.id}</h2>
        <button disabled={busy} onClick={close} className="text-slate-600 p-2">Kapat</button>
      </header>
      <p className="mb-4">{item.lot?.lot_number} · {item.lot?.material_profile?.display_name ?? item.category?.name}</p>
      {error && <p role="alert" className="rounded bg-red-50 p-3 mb-3 text-red-800">{error}</p>}
      {history ? <div className="divide-y">
        {!rows && !error && 'Yükleniyor…'}
        {rows?.length === 0 && 'Hareket bulunamadı.'}
        {rows?.length === 1000 && 'Son 1.000 hareket gösteriliyor.'}
        {rows?.map(row => {
          const m = row.meta_data ?? {};
          return <article key={row.id} className="py-3 space-y-1">
            <div className="flex justify-between"><strong>{labels[row.transaction_type] ?? row.transaction_type}</strong>
              <span className="text-xs text-slate-500">{new Date(row.timestamp).toLocaleString('tr-TR')}</span></div>
            <p>{fmt(row.quantity_after - row.quantity_change)} → {fmt(row.quantity_after)} {unit}
              {' '}({row.quantity_change > 0 ? '+' : ''}{fmt(row.quantity_change)})</p>
            {m.length_after_mm != null && <p>{fmt(m.length_before_mm)} → {fmt(m.length_after_mm)} mm
              {m.kerf_mm != null && <> · Parça {fmt(m.piece_mm)} mm · Pay {fmt(m.kerf_mm)} mm</>}</p>}
            {row.work_order_id != null && <button type="button" disabled={busy}
              className="font-medium text-blue-700 underline underline-offset-2 disabled:opacity-50"
              onClick={() => openOrder(row.work_order_id!)}>
              İş emri #{row.work_order_id} →
            </button>}
            <p className="break-words text-slate-600">{[m.username, m.reason, row.notes].filter(Boolean).join(' · ')}</p>
          </article>;
        })}
      </div> : <form className="space-y-4" onSubmit={async e => {
        e.preventDefault();
        if (busy) return;
        setBusy(true); setError('');
        try {
          await adjustStock(item.id, {expected_quantity:item.quantity, expected_length_mm:before,
            quantity:qty, length_mm:mm, reason:mode + ' · ' + reason.trim(), notes,
            verify_length:count && !!length});
          saved();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Düzeltme kaydedilemedi.');
          setBusy(false);
        }
      }}>
        <div className="flex gap-2">{['Sayım','Artır','Azalt'].map(option =>
          <button key={option} type="button" aria-pressed={option === mode}
            onClick={() => {setMode(option); setQuantity(''); setLength(''); setError('');}}
            className={'flex-1 rounded-lg p-2 ' + (mode === option ? 'bg-teal-700 text-white' : 'bg-slate-100')}>{option}</button>)}</div>
        <p>{count ? 'Ölçülen son değerleri girin.' : 'Değişecek tutarları pozitif girin.'} Boş bıraktığınız alan değişmez.</p>
        {canMeasure && !item.attributes?._length_verified && <p className="bg-amber-50 p-3">Kalan boy doğrulanmamış. Sayımda ölçülen boyu girin.</p>}
        <div className="grid grid-cols-2 gap-3">
          <label>Miktar ({unit})<input type="number" min="0" step="0.0001" className={field} value={quantity} onChange={e => setQuantity(e.target.value)} /></label>
          {canMeasure && <label>Boy (mm)<input type="number" min="0" step="0.0001" disabled={!count && (before == null || !item.attributes?._length_verified)} className={field} value={length} onChange={e => setLength(e.target.value)} /></label>}
        </div>
        <div className="rounded-lg bg-teal-50 p-3 font-medium">
          {fmt(item.quantity)} → {fmt(qty)} {unit}
          {canMeasure && <> · {fmt(before)} → {fmt(mm)} mm</>}
        </div>
        <label className="block">Düzeltme nedeni *<input className={field} required value={reason} placeholder="Örn. Tartım farkı" onChange={e => setReason(e.target.value)} /></label>
        <label className="block">Açıklama<textarea className={field} value={notes} onChange={e => setNotes(e.target.value)} /></label>
        <button disabled={busy || !reason.trim() || (!quantity && !length) || qty < 0 || (mm != null && mm < 0)}
          className="w-full rounded-lg bg-teal-700 text-white p-3 disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'Düzeltmeyi kaydet'}</button>
      </form>}
    </section>
  </div>;
}
