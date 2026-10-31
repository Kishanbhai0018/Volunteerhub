import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { HeartHandshake, CheckCircle2, UserRoundPlus } from "lucide-react";
import { registerUser } from "../services/authService";

const registerSchema = z.object({ name: z.string().min(1, "Name is required"), email: z.string().min(1, "Email is required").email("Invalid email address"), password: z.string().min(6, "Password must be at least 6 characters"), role: z.enum(["volunteer", "admin"]).default("volunteer") });

const Register = () => {
  const { register, handleSubmit, formState:{errors} } = useForm({ resolver:zodResolver(registerSchema), defaultValues:{role:"volunteer"} });
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn:registerUser, onSuccess:data=>{toast.success(data?.message||"Registration successful"); navigate("/login")}, onError:e=>toast.error(e.response?.data?.message||"Registration failed") });
  return <div className="min-h-screen bg-[#f5f8f6] flex items-center justify-center p-4 sm:p-6">
    <div className="w-full max-w-5xl grid lg:grid-cols-[.85fr_1.15fr] bg-white rounded-[2rem] border border-slate-200 shadow-2xl shadow-slate-900/10 overflow-hidden">
      <div className="hidden lg:flex bg-[#f3f7ef] p-10 text-[#102a2a] flex-col justify-between relative overflow-hidden"><div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl"/><Link to="/" className="relative flex items-center gap-2 font-black"><span className="w-9 h-9 rounded-xl bg-[#0f766e] text-white grid place-items-center"><HeartHandshake className="w-5 h-5"/></span>VolunteerHub</Link><div className="relative"><p className="text-[#0f766e] text-xs font-black uppercase tracking-[.15em]">Start with your mission</p><h1 className="text-4xl font-black tracking-tight mt-4">A better way to volunteer.</h1><p className="text-slate-600 leading-7 mt-4">Create a profile, tell us what you care about, and discover opportunities that fit.</p><div className="mt-7 space-y-4">{['Build a skills-first profile','Discover relevant events','Track applications in one place','Receive secure updates'].map(t=><div key={t} className="flex items-center gap-2.5 text-sm font-semibold"><CheckCircle2 className="w-4 h-4 text-emerald-300"/>{t}</div>)}</div></div><p className="relative text-xs text-slate-500">Your community starts with one small action.</p></div>
      <div className="p-6 sm:p-10 lg:p-12"><div className="max-w-md mx-auto"><div className="lg:hidden mb-8"><Link to="/" className="flex items-center gap-2 font-black"><span className="w-9 h-9 rounded-xl bg-[#0f766e] text-white grid place-items-center"><HeartHandshake className="w-5 h-5"/></span>VolunteerHub</Link></div><div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#0f766e] grid place-items-center"><UserRoundPlus className="w-6 h-6"/></div><p className="eyebrow mt-6">Create account</p><h2 className="text-3xl font-black tracking-tight text-slate-900 mt-2">Build your volunteer profile</h2><p className="text-sm text-slate-500 mt-2">Start with the basics. You can complete your profile later.</p>
        <form onSubmit={handleSubmit(d=>mutation.mutate(d))} className="space-y-4 mt-7">
          <div><label className="form-label">Full name</label><input className="form-input" placeholder="Kishan Baraiya" {...register("name")}/>{errors.name&&<p className="form-error">{errors.name.message}</p>}</div>
          <div><label className="form-label">Email address</label><input className="form-input" placeholder="you@example.com" {...register("email")}/>{errors.email&&<p className="form-error">{errors.email.message}</p>}</div>
          <div><label className="form-label">Password</label><input type="password" className="form-input" placeholder="At least 6 characters" {...register("password")}/>{errors.password&&<p className="form-error">{errors.password.message}</p>}</div>
          <div><label className="form-label">Account type</label><select className="form-input" {...register("role")}><option value="volunteer">Volunteer</option><option value="admin">Administrator (requires approval)</option></select>{errors.role&&<p className="form-error">{errors.role.message}</p>}</div>
          <label className="flex items-start gap-2.5 text-xs text-slate-500 pt-1"><input type="checkbox" required className="mt-0.5 accent-[#0f766e]"/>I agree to the platform terms and understand that account access may require verification.</label>
          <button disabled={mutation.isPending} className="w-full py-3.5 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] text-white font-extrabold shadow-lg shadow-teal-900/10 disabled:opacity-50">{mutation.isPending?"Creating account...":"Create account"}</button>
        </form><p className="text-sm text-slate-500 text-center mt-7">Already have an account? <Link to="/login" className="font-extrabold text-[#0f766e]">Sign in</Link></p></div></div>
    </div>
  </div>;
};
export default Register;
