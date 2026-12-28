import { useState } from "react";
import { ArrowLeft, KeyRound, LogIn, Phone, ShieldCheck } from "lucide-react";
import logo from "../assets/logo.png";
import { findLeader, useLeader } from "../store/LeaderStore";
import { BASE_COMMUNITIES, LEADERS } from "../data/seed";
import { Avatar, Button } from "../components/ui";
import { WEBSITE_URL } from "../utils/website";

// Demo sign-in: mobile number + OTP. Only numbers of approved Protein
// Ambassadors can sign in; approving an application in the admin panel is what
// opens this for a number. Any 6-digit OTP works in the demo.
// API: L0 POST /leader/auth/otp, POST /leader/auth/verify -> leader session.

export default function Login() {
  const { login } = useLeader();
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [match, setMatch] = useState(null);

  const sendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^[6-9]\d{9}$/.test(phone)) return setError("Enter a valid 10-digit mobile number.");
    setBusy(true);
    try {
      const person = await findLeader(phone);
      if (!person) return setError("This number isn't an approved Protein Ambassador. If you applied, wait for the approval, then sign in with the same number.");
      setMatch(person);
      setStep("otp");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = (e) => {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(otp)) return setError("Enter the 6-digit code.");
    login(match);
  };

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-theme-primary-deep via-theme-primary to-theme-primary-bright p-3 sm:p-4">
      <div className="grid w-full max-w-md grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-2xl md:max-w-4xl md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-theme-primary-deep p-8 text-white md:flex">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-theme-sparkle px-3 py-1 text-xs font-extrabold"><ShieldCheck size={14} /> Protein Club</span>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight">Lead your community.<br /><span className="text-theme-accent-gold">We keep it safe.</span></h2>
            <ul className="mt-6 space-y-3 text-sm text-white/85">
              <li>• Update your community's details and rules</li>
              <li>• Post announcements, run challenges and events</li>
              <li>• Look after members, proofs and reports</li>
              <li>• The EatProtein team approves every public change before members see it</li>
            </ul>
          </div>
          <p className="text-xs text-white/60">Not an ambassador yet? <a className="font-bold text-white underline" href={`${WEBSITE_URL}/protein-club/ambassador`}>Apply on the website</a></p>
        </div>

        <div className="p-5 sm:p-8">
          <img src={logo} alt="EatProtein" className="h-9 sm:h-10" />
          <h1 className="mt-5 text-xl font-extrabold sm:text-2xl">Protein Ambassador sign in</h1>
          <p className="mt-1 text-sm text-theme-ink-muted">Use the same mobile number as your EatProtein account.</p>

          {step === "phone" ? (
            <form onSubmit={sendOtp} className="mt-6">
              <span className="label">Mobile number</span>
              <div className="flex">
                <span className="flex items-center gap-1 rounded-l-lg border border-r-0 border-theme-border bg-theme-surface-alt px-3 text-sm font-bold">+91</span>
                <label className="relative block flex-1">
                  <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-ink-muted" />
                  <input className="input rounded-l-none pl-9" type="tel" inputMode="numeric" aria-label="Mobile number" maxLength={10} autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit mobile" />
                </label>
              </div>
              {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
              <Button type="submit" size="lg" icon={LogIn} className="mt-5 w-full" disabled={busy}>{busy ? "Sending code…" : "Send OTP"}</Button>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-6">
              <button type="button" onClick={() => { setStep("phone"); setOtp(""); setError(""); }} className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-theme-primary"><ArrowLeft size={15} /> Change number</button>
              <p className="text-sm">Code sent to <b>+91 {phone}</b></p>
              <label className="relative mt-3 block">
                <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-ink-muted" />
                <input className="input pl-9 tracking-[0.4em]" inputMode="numeric" aria-label="6-digit code" maxLength={6} autoComplete="one-time-code" autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="••••••" />
              </label>
              {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
              <Button type="submit" size="lg" icon={ShieldCheck} className="mt-5 w-full">Verify &amp; sign in</Button>
              <p className="mt-2 text-center text-xs text-theme-ink-muted">Demo: any 6-digit code works.</p>
            </form>
          )}

          <div className="mt-6 rounded-2xl bg-theme-surface p-3">
            <p className="mb-2 text-xs font-bold text-theme-ink-muted">Demo ambassadors (tap to fill the number)</p>
            <div className="space-y-1.5">
              {LEADERS.map((l) => (
                <button key={l.id} type="button" onClick={() => { setPhone(l.phone); setStep("phone"); setError(""); }} className="flex w-full items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 text-left text-sm hover:ring-1 hover:ring-theme-primary/40">
                  <Avatar name={l.name} avatar={l.avatar} size={30} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{l.name}</b>
                    <span className="block truncate text-xs text-theme-ink-muted">{l.communityIds.map((id) => BASE_COMMUNITIES[id].shortTitle).join(", ")}</span>
                    <span className="block text-xs font-semibold text-theme-ink-muted min-[400px]:hidden">{l.phone}</span>
                  </span>
                  <span className="hidden shrink-0 text-xs text-theme-ink-muted min-[400px]:block">{l.phone}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-theme-ink-muted md:hidden">
            Not an ambassador yet? <a className="font-bold text-theme-primary underline" href={`${WEBSITE_URL}/protein-club/ambassador`}>Apply on the website</a>
          </p>
        </div>
      </div>
    </div>
  );
}
