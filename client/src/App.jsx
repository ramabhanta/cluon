import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from './lib/supabase';
import {
  fetchItems,
  fetchVerifications,
  generateQuestions,
  matchLostItem,
  seedDemoData,
} from './lib/api';
import {
  DEFAULT_SETTINGS,
  getUserProfile,
  PROFILE_MIRROR_KEY,
} from './lib/constants';

import NeuralBackground from './components/NeuralBackground';
import ToastContainer from './components/ToastContainer';
import AuthGate from './components/AuthGate';
import SidebarNav from './components/SidebarNav';
import TopTelemetryBar from './components/TopTelemetryBar';
import Dashboard from './components/Dashboard';
import FoundVault from './components/FoundVault';
import LostSignals from './components/LostSignals';
import Recoveries from './components/Recoveries';
import Profile from './components/Profile';
import SettingsAbout from './components/SettingsAbout';
import ReportModal from './components/ReportModal';
import InterrogationModal from './components/InterrogationModal';

const SETTINGS_KEY = 'cluon_settings_v2';
const JUDGE_USER_KEY = 'cluon_demo_user';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [activeTab, setActiveTab] = useState('Dashboard');
  const [selectedZone, setSelectedZone] = useState(settings.defaultZone || 'All Zones');
  const [searchQuery, setSearchQuery] = useState('');

  const [items, setItems] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [dbMode, setDbMode] = useState('supabase');
  const [loadingData, setLoadingData] = useState(false);

  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [reportModal, setReportModal] = useState({ open: false, type: 'found' });
  const [interrogationTarget, setInterrogationTarget] = useState(null);
  const [loadingClaimId, setLoadingClaimId] = useState(null);

  const [matchingLostId, setMatchingLostId] = useState(null);
  const [matchResultsByLostId, setMatchResultsByLostId] = useState({});
  const [seeding, setSeeding] = useState(false);

  const addToast = useCallback(({ type = 'info', title, message }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotification = useCallback((notif) => {
    setNotifications((prev) => [
      { id: `${Date.now()}-${Math.random()}`, time: new Date().toISOString(), ...notif },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const loadCampusData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [itemsRes, verifsRes] = await Promise.all([
        fetchItems(),
        fetchVerifications(),
      ]);
      const loadedItems = itemsRes.items || [];
      const loadedVerifs = verifsRes.verifications || [];
      setItems(loadedItems);
      setVerifications(loadedVerifs);
      setDbMode(itemsRes.dbMode || verifsRes.dbMode || 'supabase');

      setNotifications((prev) => {
        if (prev.length > 0) return prev;
        const activeEmail = user?.email || 'demo.judge@bestiu.edu.in';
        const initial = loadedVerifs
          .filter((v) => v.is_verified)
          .slice(0, 4)
          .map((v) => {
            const isFinder = v.found_item?.user_email === activeEmail;
            if (isFinder) {
              return {
                id: `finder-${v.id}`,
                type: 'recovery',
                title: `Owner Verified Alert: ${v.found_item?.title || 'Found Item'}`,
                message: `Good news! ${v.claimant_name || 'Verified Owner'} (${
                  v.claimant_role || 'Student'
                }) verified ownership. Tap to call or view.`,
                time: v.verified_at || v.created_at,
                targetTab: 'Profile',
              };
            }
            return {
              id: `init-${v.id}`,
              type: 'recovery',
              title: `Pass Issued: ${v.found_item?.title || 'Recovered Item'}`,
              message: `Receipt ${v.receipt_id || ''} · Token ${
                v.recovery_code
              } unlocked at ${v.found_item?.location || 'Campus Safe-Zone'}.`,
              time: v.created_at,
              targetTab: 'Recoveries',
            };
          });
        return initial;
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Sync Error',
        message: err.message || 'Unable to connect to Cluon Neural Core.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [addToast]);

  // Auth Bootstrap
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (data?.session?.user) {
        setUser(data.session.user);
      } else {
        try {
          const cached = localStorage.getItem(JUDGE_USER_KEY);
          if (cached) setUser(JSON.parse(cached));
        } catch {
          // ignore
        }
      }
      setAuthReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
      } else if (session?.user) {
        setUser(session.user);
      }
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadCampusData();
    }
  }, [user, loadCampusData]);

  const handleAuthenticated = (userObj) => {
    setUser(userObj);
    try {
      localStorage.setItem(JUDGE_USER_KEY, JSON.stringify(userObj));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore signOut network errors
    }
    try {
      localStorage.removeItem(JUDGE_USER_KEY);
      localStorage.removeItem(PROFILE_MIRROR_KEY);
    } catch {
      // ignore storage errors
    }
    setInterrogationTarget(null);
    setReportModal({ open: false, type: 'found' });
    setActiveTab('Dashboard');
    setNotifications([]);
    setUser(null);
    addToast({
      type: 'info',
      title: 'Logged Out',
      message: 'Signed out cleanly. Returned to Neural Access Gate.',
    });
  };

  const handleUpdateSettings = (next) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleClaimFoundItem = async (foundItem) => {
    setLoadingClaimId(foundItem.id);
    try {
      const res = await generateQuestions(foundItem.id);
      setInterrogationTarget({
        foundItem: res.found_item || foundItem,
        lostItem: null,
        questions: res.questions || [],
        matchScore: 90,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Agent-03 Error',
        message: err.message,
      });
    } finally {
      setLoadingClaimId(null);
    }
  };

  const handleClaimMatchedItem = ({ foundItem, lostItem, questions, matchScore }) => {
    setInterrogationTarget({
      foundItem,
      lostItem,
      questions,
      matchScore,
    });
  };

  const handleRunLostMatch = async (lostItem) => {
    setMatchingLostId(lostItem.id);
    setActiveTab('LostSignals');
    try {
      const res = await matchLostItem(lostItem);
      const matches = res.matches || [];
      setMatchResultsByLostId((prev) => ({
        ...prev,
        [lostItem.id]: matches,
      }));
      if (settings.realTimeAlerts) {
        addToast({
          type: 'ai',
          title: 'Neural Match Complete',
          message: `Found ${matches.length} candidate(s) for "${lostItem.title}".`,
        });
      }
      if (matches.length > 0) {
        pushNotification({
          type: 'match',
          title: `${matches[0].match_score}% Match Detected`,
          message: `"${lostItem.title}" correlates with "${matches[0].found_item?.title}".`,
          targetTab: 'LostSignals',
        });
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Match Error',
        message: err.message,
      });
    } finally {
      setMatchingLostId(null);
    }
  };

  const handleVerifiedSuccess = async (resp) => {
    pushNotification({
      type: 'recovery',
      title: `Identity Verified: ${resp.recovery_code}`,
      message: `Pickup unlocked at ${resp.pickup_location}.`,
      targetTab: 'Recoveries',
    });
    await loadCampusData();
  };

  const handleResetDemo = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoData(user?.email);
      setMatchResultsByLostId({});
      await loadCampusData();
      addToast({
        type: 'success',
        title: 'Demo Dataset Restored',
        message: `Seeded ${res.count} campus items (${res.mode}).`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Seed Error',
        message: err.message,
      });
    } finally {
      setSeeding(false);
    }
  };

  const userProfile = getUserProfile(user);

  const finderAlerts = verifications.filter(
    (v) =>
      v.is_verified &&
      v.found_item &&
      v.found_item.user_email === userProfile.email
  );

  const navCounts = {
    FoundVault: items.filter((i) => i.type === 'found' && i.status === 'active').length,
    LostSignals: items.filter((i) => i.type === 'lost' && i.status === 'active').length,
    Recoveries: verifications.filter((v) => v.is_verified).length,
    Profile: finderAlerts.length,
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 relative overflow-x-hidden">
      <NeuralBackground />

      {!authReady ? (
        <div className="min-h-screen flex items-center justify-center relative z-10">
          <div className="text-xs font-mono text-[#00F0FF] animate-pulse">
            INITIALIZING CLUON NEURAL CORE...
          </div>
        </div>
      ) : !user ? (
        <AuthGate onAuthenticated={handleAuthenticated} addToast={addToast} />
      ) : (
        <div className="relative z-10 flex min-h-screen">
          <SidebarNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            counts={navCounts}
            user={user}
            userProfile={userProfile}
            onLogout={handleLogout}
          />

          <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-8">
            <TopTelemetryBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              items={items}
              onSelectSuggestion={(item) => {
                if (!item) return;
                if (item.type === 'found' && item.status === 'active') {
                  handleClaimFoundItem(item);
                } else if (item.type === 'lost') {
                  handleRunLostMatch(item);
                } else {
                  setActiveTab('FoundVault');
                }
              }}
              onOpenReport={(type = 'found') => setReportModal({ open: true, type })}
              notifications={notifications}
              onNavigate={setActiveTab}
              dbMode={dbMode}
              laserFxEnabled={settings.laserScanFx}
              addToast={addToast}
            />

            <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
              {loadingData && items.length === 0 ? (
                <div className="glass-card rounded-3xl p-12 text-center text-xs font-mono text-[#00F0FF]">
                  SYNCING CAMPUS NEURAL VAULT...
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                  >
                    {activeTab === 'Dashboard' && (
                      <Dashboard
                        items={items}
                        verifications={verifications}
                        finderAlerts={finderAlerts}
                        selectedZone={selectedZone}
                        onSelectZone={setSelectedZone}
                        searchQuery={searchQuery}
                        onClaimFoundItem={handleClaimFoundItem}
                        onRunLostMatch={handleRunLostMatch}
                        onOpenReport={(type) => setReportModal({ open: true, type })}
                        onNavigate={setActiveTab}
                      />
                    )}

                    {activeTab === 'FoundVault' && (
                      <FoundVault
                        items={items}
                        finderAlerts={finderAlerts}
                        userEmail={userProfile.email}
                        searchQuery={searchQuery}
                        selectedZone={selectedZone}
                        onSelectZone={setSelectedZone}
                        onClaimFoundItem={handleClaimFoundItem}
                        loadingItemId={loadingClaimId}
                      />
                    )}

                    {activeTab === 'LostSignals' && (
                      <LostSignals
                        items={items}
                        searchQuery={searchQuery}
                        selectedZone={selectedZone}
                        onRunLostMatch={handleRunLostMatch}
                        matchingLostId={matchingLostId}
                        matchResultsByLostId={matchResultsByLostId}
                        onClaimMatchedItem={handleClaimMatchedItem}
                        onOpenReport={(type) => setReportModal({ open: true, type })}
                      />
                    )}

                    {activeTab === 'Recoveries' && (
                      <Recoveries verifications={verifications} addToast={addToast} />
                    )}

                    {activeTab === 'Profile' && (
                      <Profile
                        user={user}
                        userProfile={userProfile}
                        items={items}
                        verifications={verifications}
                        finderAlerts={finderAlerts}
                        onLogout={handleLogout}
                      />
                    )}

                    {activeTab === 'SettingsAbout' && (
                      <SettingsAbout
                        settings={settings}
                        onUpdateSettings={handleUpdateSettings}
                        onResetDemo={handleResetDemo}
                        seeding={seeding}
                        dbMode={dbMode}
                        addToast={addToast}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
            </main>
          </div>
        </div>
      )}

      <ReportModal
        isOpen={reportModal.open}
        initialType={reportModal.type}
        onClose={() => setReportModal({ open: false, type: 'found' })}
        userEmail={userProfile.email}
        userProfile={userProfile}
        laserFxEnabled={settings.laserScanFx}
        onItemCreated={(item) => {
          setItems((prev) => [item, ...prev]);
        }}
        onClaimMatchedItem={handleClaimMatchedItem}
        onRefreshData={loadCampusData}
        addToast={addToast}
      />

      <InterrogationModal
        isOpen={Boolean(interrogationTarget)}
        target={interrogationTarget}
        onClose={() => setInterrogationTarget(null)}
        userEmail={userProfile.email}
        userProfile={userProfile}
        strictMode={settings.strictVerification}
        onVerifiedSuccess={handleVerifiedSuccess}
        addToast={addToast}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
