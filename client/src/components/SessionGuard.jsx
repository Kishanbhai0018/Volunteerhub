import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const SessionGuard = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(60);

  const warnTimeoutRef = useRef(null);
  const logoutTimeoutRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  // Time configurations (in milliseconds)
  const WARNING_TIME = 14 * 60 * 1000; // Show warning after 14 minutes of inactivity
  const LOGOUT_TIME = 15 * 60 * 1000;  // Auto logout after 15 minutes of inactivity

  const startCountdown = useCallback(() => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const handleAutoLogout = useCallback(() => {
    logout();
    setShowWarning(false);
    toast.error("Session expired due to inactivity", { id: "session-expired" });
    navigate("/login");
  }, [logout, navigate]);

  const clearAllTimers = useCallback(() => {
    if (warnTimeoutRef.current) clearTimeout(warnTimeoutRef.current);
    if (logoutTimeoutRef.current) clearTimeout(logoutTimeoutRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
  }, []);

  const setupTimers = useCallback(() => {
    clearAllTimers();
    if (!user) return;

    warnTimeoutRef.current = setTimeout(() => {
      setShowWarning(true);
      setCountdown(60);
      startCountdown();
    }, WARNING_TIME);

    logoutTimeoutRef.current = setTimeout(() => {
      handleAutoLogout();
    }, LOGOUT_TIME);
  }, [user, WARNING_TIME, LOGOUT_TIME, clearAllTimers, startCountdown, handleAutoLogout]);

  const resetActivityTimer = useCallback(() => {
    setShowWarning(false);
    setCountdown(60);
    setupTimers();
  }, [setupTimers]);

  useEffect(() => {
    if (!user) {
      clearAllTimers();
      return;
    }

    setupTimers();

    const events = ["mousemove", "keydown", "mousedown", "scroll", "touchstart"];
    const onUserActivity = () => {
      setupTimers();
    };

    events.forEach((event) => window.addEventListener(event, onUserActivity));

    return () => {
      events.forEach((event) => window.removeEventListener(event, onUserActivity));
      clearAllTimers();
    };
  }, [user, setupTimers, clearAllTimers]);

  const handleStaySignedIn = () => {
    resetActivityTimer();
  };

  return (
    <>
      {children}
      {showWarning && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md px-4">
          <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-left">
            <div className="flex items-center gap-3.5 mb-5">
              <span className="p-3 bg-amber-50 rounded-2xl text-amber-500 border border-amber-100">
                <ShieldAlert className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Inactivity Warning</h3>
                <p className="text-xs text-slate-400">Security Inactivity Guard</p>
              </div>
            </div>

            <p className="text-slate-600 text-sm leading-relaxed mb-6">
              You have been inactive for an extended period. For your account security, you will be automatically logged out in:
            </p>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center justify-center gap-2 mb-6">
              <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
              <span className="text-2xl font-black text-slate-800 tracking-wider">
                00:{countdown < 10 ? `0${countdown}` : countdown}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleStaySignedIn}
                className="flex-1 py-3 px-4 bg-[#0f766e] hover:bg-[#0b625c] text-white font-bold text-sm rounded-xl shadow-lg shadow-teal-900/10 transition-all cursor-pointer"
              >
                Stay Signed In
              </button>
              <button
                onClick={handleAutoLogout}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Logout Now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SessionGuard;
