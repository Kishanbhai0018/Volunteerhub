import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { KeyRound, ArrowLeft, ShieldCheck, HeartHandshake, CheckCircle2 } from "lucide-react";
import { loginUser, verifyMfa } from "../services/authService";
import { useAuth } from "../context/AuthContext";

const loginSchema = z.object({ email: z.string().min(1, "Email is required").email("Invalid email address"), password: z.string().min(6, "Password must be at least 6 characters") });

const Login = () => {
  const [mfaToken, setMfaToken] = useState(null); const [otp, setOtp] = useState(""); const [countdown, setCountdown] = useState(300);
  const { register, handleSubmit, getValues, formState: { errors } } = useForm({ resolver: zodResolver(loginSchema) });
  const navigate = useNavigate(); const { setUser } = useAuth();
  const mutation = useMutation({ mutationFn: loginUser, onSuccess: data => { if (data.mfaRequired) { setMfaToken(data.mfaToken); setCountdown(300); toast.success("Verification code sent to email!"); return; } localStorage.setItem("user", JSON.stringify(data)); setUser(data); toast.success("Login successful"); navigate(data?.role === "admin" ? "/admin/dashboard" : "/dashboard"); }, onError: e => toast.error(e.response?.data?.message || "Login failed") });
  const mfaMutation = useMutation({ mutationFn: verifyMfa, onSuccess: data => { localStorage.setItem("user", JSON.stringify(data)); setUser(data); toast.success("Login verified successfully!"); navigate(data?.role === "admin" ? "/admin/dashboard" : "/dashboard"); }, onError: e => toast.error(e.response?.data?.message || "Verification failed") });
  useEffect(() => { if (!mfaToken) return; const timer = setInterval(() => setCountdown(prev => prev <= 1 ? 0 : prev - 1), 1000); return () => clearInterval(timer); }, [mfaToken]);
  const formatTime = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const onSubmit = data => mutation.mutate(data);
  const handleMfaSubmit = e => { e.preventDefault(); if (otp.length !== 6) return toast.error("Please enter a 6-digit verification code"); mfaMutation.mutate({ token: mfaToken, otp }); };

  return <div className="min-h-screen bg-[#f5f8f6] flex items-center justify-center p-4 sm:p-6">
    <div className="w-full max-w-5xl grid lg:grid-cols-2 bg-white rounded-[2rem] border border-slate-200 shadow-2xl shadow-slate-900/10 overflow-hidden">
      <div className="hidden lg:flex relative bg-[#f3f7ef] p-10 text-[#102a2a] overflow-hidden flex-col justify-between min-h-[680px]">
        <div className="absolute -top-28 -right-20 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl"/><div className="absolute bottom-0 -left-20 w-72 h-72 rounded-full bg-amber-300/10 blur-3xl"/>
        <Link to="/" className="relative flex items-center gap-2.5 font-black"><span className="w-9 h-9 rounded-xl bg-[#0f766e] text-white grid place-items-center"><HeartHandshake className="w-5 h-5"/></span>VolunteerHub</Link>
        <div className="relative"><p className="text-[#0f766e] text-xs font-black uppercase tracking-[.15em]">Your impact workspace</p><h1 className="text-5xl font-black tracking-tight leading-[1.03] mt-4">Do good.<br/>Stay organized.<br/><span className="text-emerald-300">See your impact.</span></h1><p className="text-slate-600 leading-7 mt-6 max-w-md">Discover opportunities, manage applications, and keep your volunteer journey in one place.</p><div className="mt-8 space-y-3">{['Skill-based opportunity matching','Real-time application status','Secure MFA login'].map(t => <div key={t} className="flex items-center gap-2.5 text-sm font-semibold text-slate-700"><CheckCircle2 className="w-4 h-4 text-emerald-300"/>{t}</div>)}</div></div>
        <p className="relative text-xs text-slate-500">VolunteerHub · Community impact platform</p>
      </div>
      <div className="p-6 sm:p-10 lg:p-12 flex items-center">
        <div className="w-full max-w-md mx-auto">
          {!mfaToken ? <>
            <div className="lg:hidden mb-8"><Link to="/" className="flex items-center gap-2 font-black text-slate-800"><span className="w-9 h-9 rounded-xl bg-[#0f766e] text-white grid place-items-center"><HeartHandshake className="w-5 h-5"/></span>VolunteerHub</Link></div>
            <p className="eyebrow">Welcome back</p><h2 className="text-3xl font-black tracking-tight text-slate-900 mt-2">Sign in to your workspace</h2><p className="text-sm text-slate-500 mt-2">Use your account credentials to continue.</p>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 mt-8">
              <div><label className="form-label">Email address</label><input className="form-input" placeholder="you@example.com" {...register("email")}/>{errors.email && <p className="form-error">{errors.email.message}</p>}</div>
              <div><label className="form-label">Password</label><input type="password" className="form-input" placeholder="Enter your password" {...register("password")}/>{errors.password && <p className="form-error">{errors.password.message}</p>}</div>
              <button disabled={mutation.isPending} className="w-full py-3.5 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] text-white font-extrabold shadow-lg shadow-teal-900/10 disabled:opacity-50">{mutation.isPending ? "Signing in..." : "Sign in"}</button>
            </form>
            <p className="text-sm text-slate-500 text-center mt-7">Don't have an account? <Link to="/register" className="font-extrabold text-[#0f766e]">Create one</Link></p>
          </> : <>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#0f766e] grid place-items-center"><ShieldCheck className="w-7 h-7"/></div><h2 className="text-3xl font-black text-slate-900 mt-6">Verify your sign in</h2><p className="text-sm leading-6 text-slate-500 mt-2">Enter the 6-digit verification code sent to your registered email.</p>
            <form onSubmit={handleMfaSubmit} className="mt-8 space-y-5"><div><label className="form-label">Verification code</label><div className="relative"><KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"/><input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,""))} maxLength={6} inputMode="numeric" placeholder="000000" className="form-input pl-12 text-center tracking-[.55em] text-xl font-black"/></div><div className="flex justify-between text-xs font-bold mt-2"><span className="text-slate-400">Code expires in</span><span className={countdown===0?"text-rose-600":"text-[#0f766e]"}>{countdown===0?"Expired":formatTime(countdown)}</span></div></div><button disabled={mfaMutation.isPending || countdown===0} className="w-full py-3.5 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] text-white font-extrabold disabled:opacity-50">{mfaMutation.isPending?"Verifying...":"Verify code"}</button><button type="button" onClick={()=>{const v=getValues(); if(v?.email&&v?.password) mutation.mutate(v); else toast.error("Please fill in email and password first.")}} disabled={countdown>240} className="w-full text-sm font-bold text-[#0f766e] disabled:text-slate-400">{countdown>240?`Resend in ${countdown-240}s`:"Resend verification code"}</button><button type="button" onClick={()=>setMfaToken(null)} className="w-full inline-flex justify-center items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-800"><ArrowLeft className="w-4 h-4"/>Back to login</button></form>
          </>}
        </div>
      </div>
    </div>
  </div>;
};
export default Login;
