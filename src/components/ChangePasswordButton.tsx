import { useRef, useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { ApiError } from "../lib/api";
import { changePassword, validatePassword } from "../services/authService";

export function ChangePasswordButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("new"));
    const validation = validatePassword(password);
    if (!validation.valid) return setError(validation.errors.join(". "));
    if (password !== values.get("confirm")) return setError("Yeni şifreler eşleşmiyor.");
    setError("");
    setBusy(true);
    try {
      await changePassword(String(values.get("current")), password);
      form.reset();
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError && [400, 409].includes(err.status)
        ? err.message
        : err instanceof ApiError && err.status === 401
          ? "Oturumunuz sona erdi. Lütfen tekrar giriş yapın."
          : "Şifre değiştirilemedi. Lütfen tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  }

  const fields = [
    ["current", "Mevcut şifre", "current-password"],
    ["new", "Yeni şifre", "new-password"],
    ["confirm", "Yeni şifre (tekrar)", "new-password"],
  ];
  return (
    <>
      <button type="button" aria-label="Şifremi değiştir" title="Şifremi değiştir"
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
        onClick={() => { setDone(false); setError(""); dialog.current?.showModal(); }}>
        <KeyRound size={16} /><span className="hidden lg:inline">Şifremi değiştir</span>
      </button>
      <dialog ref={dialog} aria-labelledby="change-password-title"
        onCancel={event => { if (busy) event.preventDefault(); }}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
        className="w-96 max-w-[94vw] rounded-xl p-6 shadow-xl backdrop:bg-black/40">
        <h2 id="change-password-title" className="mb-4 text-lg font-semibold">Şifremi değiştir</h2>
        {done ? <>
          <p role="status">Şifreniz değiştirildi.</p>
          <button className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white" onClick={() => dialog.current?.close()}>Tamam</button>
        </> : <form onSubmit={submit} className="space-y-4">
          {fields.map(([name, label, autoComplete]) => (
            <label key={name} className="block text-sm font-medium">{label}
              <input type="password" required name={name} autoComplete={autoComplete} disabled={busy}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
          ))}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Vazgeç</button>
            <button disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
              {busy ? "Kaydediliyor…" : "Kaydet"}
            </button>
          </div>
        </form>}
      </dialog>
    </>
  );
}
