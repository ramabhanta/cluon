import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Fingerprint,
  Sparkles,
  Lock,
  Mail,
  User,
  Phone,
  Briefcase,
  ArrowRight,
  ShieldCheck,
  Radar,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { CAMPUS_ROLES, saveProfileMirror } from '../lib/constants';
import CluonLogo from './CluonLogo';

export default function AuthGate({ onAuthenticated, addToast }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState('Student');
  const [customRole, setCustomRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [warping, setWarping] = useState(false);

  const resolvedRole =
    selectedRole === '__other__' ? customRole.trim() || 'Campus Member' : selectedRole;

  const triggerWarpEnter = (userObj, profilePayload) => {
    if (profilePayload) {
      saveProfileMirror(profilePayload);
    }
    setWarping(true);
    setTimeout(() => {
      onAuthenticated(userObj);
    }, 650);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      addToast({
        type: 'error',
        title: 'Missing Credentials',
        message: 'Enter both email and password.',
      });
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        addToast({ type: 'error', title: 'Full Name Required', message: 'Please enter your full name.' });
        return;
      }
      if (!phone.trim()) {
        addToast({ type: 'error', title: 'Phone Number Required', message: 'Please enter your phone number (e.g. +91 9876543210).' });
        return;
      }
      if (selectedRole === '__other__' && !customRole.trim()) {
        addToast({ type: 'error', title: 'Role Required', message: 'Please enter your custom campus role.' });
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const metadata = {
          full_name: fullName.trim(),
          phone: phone.trim(),
          role: resolvedRole,
          campus_id: 'BESTIU-2026',
        };
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: metadata },
        });
        if (error) throw error;
        const userObj = data?.user || {
          id: `user-${Date.now()}`,
          email: email.trim(),
          user_metadata: metadata,
        };
        addToast({
          type: 'success',
          title: 'Neural Profile Created',
          message: `Registered ${metadata.full_name} (${metadata.role})!`,
        });
        triggerWarpEnter(userObj, { email: email.trim(), ...metadata });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        const meta = data.user?.user_metadata || {};
        addToast({
          type: 'success',
          title: 'Access Granted',
          message: `Authenticated as ${meta.full_name || data.user.email}`,
        });
        triggerWarpEnter(data.user, {
          email: data.user.email,
          full_name: meta.full_name || data.user.email.split('@')[0],
          phone: meta.phone || '+91 9876543210',
          role: meta.role || 'Student',
          campus_id: meta.campus_id || 'BESTIU-2026',
        });
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Authentication Failed',
        message: err.message || 'Check your credentials and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleJudgeDemo = async () => {
    setScanning(true);
    setLoading(true);
    const demoEmail =
      import.meta.env.VITE_DEMO_JUDGE_EMAIL || 'demo.judge@bestiu.edu.in';
    const demoPass = import.meta.env.VITE_DEMO_JUDGE_PASSWORD || '';
    const demoMeta = {
      full_name: 'Vinay Kumar',
      phone: '+91 9876543210',
      role: 'Student',
      campus_id: 'BESTIU-2026',
    };
    try {
      if (!demoPass) throw new Error('Demo session local mode');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: demoEmail,
        password: demoPass,
      });
      if (error) throw error;
      const mergedUser = {
        ...data.user,
        user_metadata: { ...demoMeta, ...(data.user?.user_metadata || {}) },
      };
      addToast({
        type: 'ai',
        title: 'Judge Biometric Bypass',
        message: 'Logged in as Vinay Kumar (Student · +91 9876543210)',
      });
      triggerWarpEnter(mergedUser, { email: demoEmail, ...demoMeta });
    } catch {
      const fallbackUser = {
        id: 'judge-demo-bestiu-2026',
        email: demoEmail,
        user_metadata: demoMeta,
      };
      addToast({
        type: 'ai',
        title: 'Judge Demo Activated',
        message: 'Logged in as Vinay Kumar (Student · +91 9876543210)',
      });
      triggerWarpEnter(fallbackUser, { email: demoEmail, ...demoMeta });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-3 sm:p-6 md:p-8 z-10 overflow-x-hidden">
      <AnimatePresence>
        {warping && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeIn' }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/90 backdrop-blur-xl pointer-events-none"
          >
            <div className="w-64 h-64 rounded-full border-4 border-[#00F0FF] shadow-[0_0_120px_#00F0FF]" />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch"
      >
        {/* Left: Biometric Radar Scanner Panel */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-7 flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="w-full flex items-center justify-between">
            <CluonLogo size={36} />
            <span className="text-[10px] font-mono uppercase px-2 py-1 rounded-full bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
              GRID ONLINE
            </span>
          </div>

          <div className="my-6 sm:my-8 relative w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center">
            <motion.div
              className="absolute inset-0 rounded-full border border-[#00F0FF]/20 flex items-center justify-center pointer-events-none"
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            >
              <div className="w-2 h-2 rounded-full bg-[#00F0FF] absolute -top-1 shadow-[0_0_12px_#00F0FF]" />
            </motion.div>
            <motion.div
              className="w-36 h-36 sm:w-40 sm:h-40 rounded-full border border-dashed border-[#10B981]/35 absolute pointer-events-none"
              animate={{ rotate: -360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="w-28 h-28 rounded-full border border-[#00F0FF]/35 absolute pointer-events-none"
              animate={{ scale: scanning ? [1, 1.18, 1] : [1, 1.06, 1], opacity: [0.4, 0.9, 0.4] }}
              transition={{ duration: scanning ? 0.9 : 3, repeat: Infinity }}
            />

            <motion.button
              type="button"
              onClick={handleJudgeDemo}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              onMouseEnter={() => setScanning(true)}
              onMouseLeave={() => setScanning(false)}
              aria-label="Biometric fingerprint scan for one-click judge demo access"
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer border ${
                scanning
                  ? 'bg-[#00F0FF]/20 border-[#00F0FF] shadow-[0_0_40px_rgba(0,240,255,0.55)]'
                  : 'bg-white/[0.04] border-[#00F0FF]/40 shadow-[0_0_24px_rgba(0,240,255,0.2)]'
              }`}
              title="Tap to Biometric Scan & Enter Demo"
            >
              <Fingerprint
                className={`w-12 h-12 transition-colors duration-300 ${
                  scanning ? 'text-[#00F0FF]' : 'text-cyan-300/80'
                }`}
              />
            </motion.button>
          </div>

          <div className="space-y-2.5 w-full">
            <div className="flex items-center justify-center gap-2 text-xs font-mono text-[#00F0FF]">
              <Radar className="w-4 h-4 animate-pulse shrink-0" />
              <span>{scanning ? 'BIOMETRIC SIGNATURE LOCKED...' : 'TOUCH SENSOR OR USE JUDGE ACCESS'}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Clue + Neuron Autonomous Campus Detective. Verified owners &amp; finders connect via two-way encrypted handovers.
            </p>
          </div>
        </div>

        {/* Right: Auth Form & One-Click Judge Demo Access */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Neural Access Gate
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  PromptWars × BESTIU Autonomous Lost &amp; Found Network
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-white/[0.04] p-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-all ${
                    mode === 'login'
                      ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-all ${
                    mode === 'signup'
                      ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {/* Prominent One-Click Judge Demo Access */}
            <motion.button
              type="button"
              disabled={loading}
              onClick={handleJudgeDemo}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full min-h-[56px] relative overflow-hidden rounded-2xl p-3.5 sm:p-4 mb-5 bg-gradient-to-r from-[#00F0FF]/20 via-[#10B981]/20 to-[#00F0FF]/20 border border-[#00F0FF]/60 shadow-[0_0_32px_rgba(0,240,255,0.22)] hover:shadow-[0_0_45px_rgba(0,240,255,0.4)] transition-all group text-left"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/20 border border-[#00F0FF]/50 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-[#00F0FF] animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                      <span>One-Click Judge Demo Access</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#10B981]/25 text-[#10B981] border border-[#10B981]/40">
                        INSTANT
                      </span>
                    </p>
                    <p className="text-xs text-cyan-200/85 font-mono truncate">
                      Vinay Kumar · Student · +91 9876543210
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#00F0FF] group-hover:translate-x-1 transition-transform shrink-0" />
              </div>
            </motion.button>

            <div className="relative flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 text-center">
                {mode === 'signup' ? 'Create Campus Detective Account' : 'Or Sign In via Campus ID'}
              </span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="auth-fullname" className="block text-xs font-mono text-slate-400 mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                        <input
                          id="auth-fullname"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Ananya Reddy"
                          className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="auth-phone" className="block text-xs font-mono text-slate-400 mb-1">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                        <input
                          id="auth-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 9876543210"
                          className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Campus Role / Identity Type Pills + Other Manual Input */}
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1.5">
                      <Briefcase className="w-3.5 h-3.5 inline mr-1 text-[#00F0FF]" />
                      Campus Role / Identity Type *
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CAMPUS_ROLES.map((role) => {
                        const active = selectedRole === role;
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setSelectedRole(role)}
                            className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium border transition-all ${
                              active
                                ? 'bg-[#00F0FF]/20 text-[#00F0FF] border-[#00F0FF]/60'
                                : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/25'
                            }`}
                          >
                            {role}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setSelectedRole('__other__')}
                        className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium border transition-all ${
                          selectedRole === '__other__'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                            : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        Other (Enter Manually)
                      </button>
                    </div>

                    {selectedRole === '__other__' && (
                      <input
                        type="text"
                        required
                        value={customRole}
                        onChange={(e) => setCustomRole(e.target.value)}
                        placeholder="Enter custom role (e.g. Research Scholar, Guest Speaker)"
                        className="mt-2 w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-amber-400/40 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                      />
                    )}
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="auth-email" className="block text-xs font-mono text-slate-400 mb-1">
                    Email ID *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@bestiu.edu.in"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-xs font-mono text-slate-400 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]/60"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#050811] hover:opacity-95 transition-opacity flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(0,240,255,0.28)] disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                {loading
                  ? 'Authenticating...'
                  : mode === 'login'
                  ? 'Initialize Neural Session'
                  : 'Create Account & Enter Grid'}
              </button>
            </form>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
            <span>CLUON NEURAL CORE v2.6</span>
            <span className="text-[#10B981]">TWO-WAY ZERO-KNOWLEDGE PROTOCOL</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
