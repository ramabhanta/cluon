import React, { useState, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  generateQuestions,
  matchLostItem,
  seedDemoData,
} from './lib/api';
import { useCluonStore } from './hooks/useCluonStore';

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

export default function App() {
  const {
    user,
    userProfile,
    authReady,
    settings,
    items,
    setItems,
    verifications,
    finderAlerts,
    dbMode,
    loadingData,
    toasts,
    notifications,
    addToast,
    dismissToast,
    pushNotification,
    loadCampusData,
    handleAuthenticated,
    handleLogout: signOutStore,
    handleUpdateSettings,
  } = useCluonStore();

  const [activeTab, setActiveTab] = useState('Dashboard');
  const [selectedZone, setSelectedZone] = useState(settings.defaultZone || 'All Zones');
  const [searchQuery, setSearchQuery] = useState('');

  const [reportModal, setReportModal] = useState({ open: false, type: 'found' });
  const [interrogationTarget, setInterrogationTarget] = useState(null);
  const [loadingClaimId, setLoadingClaimId] = useState(null);

  const [matchingLostId, setMatchingLostId] = useState(null);
  const [matchResultsByLostId, setMatchResultsByLostId] = useState({});
  const [seeding, setSeeding] = useState(false);

  const handleLogout = useCallback(async () => {
    setInterrogationTarget(null);
    setReportModal({ open: false, type: 'found' });
    setActiveTab('Dashboard');
    await signOutStore();
  }, [signOutStore]);

  const handleClaimFoundItem = useCallback(
    async (foundItem) => {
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
    },
    [addToast]
  );

  const handleClaimMatchedItem = useCallback(
    ({ foundItem, lostItem, questions, matchScore }) => {
      setInterrogationTarget({
        foundItem,
        lostItem,
        questions,
        matchScore,
      });
    },
    []
  );

  const handleRunLostMatch = useCallback(
    async (lostItem) => {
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
    },
    [addToast, pushNotification, settings.realTimeAlerts]
  );

  const handleVerifiedSuccess = useCallback(
    async (resp) => {
      pushNotification({
        type: 'recovery',
        title: `Identity Verified: ${resp.recovery_code}`,
        message: `Pickup unlocked at ${resp.pickup_location}.`,
        targetTab: 'Recoveries',
      });
      await loadCampusData();
    },
    [loadCampusData, pushNotification]
  );

  const handleResetDemo = useCallback(async () => {
    setSeeding(true);
    try {
      const res = await seedDemoData(userProfile.email);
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
  }, [addToast, loadCampusData, userProfile.email]);

  const navCounts = useMemo(
    () => ({
      FoundVault: items.filter((i) => i.type === 'found' && i.status === 'active').length,
      LostSignals: items.filter((i) => i.type === 'lost' && i.status === 'active').length,
      Recoveries: verifications.filter((v) => v.is_verified).length,
      Profile: finderAlerts.length,
    }),
    [finderAlerts.length, items, verifications]
  );

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 relative overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#00F0FF] focus:text-[#050811] focus:font-bold"
      >
        Skip to main content
      </a>

      <NeuralBackground />

      {!authReady ? (
        <div
          role="status"
          aria-live="polite"
          className="min-h-screen flex items-center justify-center relative z-10"
        >
          <div className="text-xs font-mono text-[#00F0FF] animate-pulse">
            INITIALIZING CLUON NEURAL CORE...
          </div>
        </div>
      ) : !user ? (
        <main id="main-content" tabIndex={-1}>
          <AuthGate onAuthenticated={handleAuthenticated} addToast={addToast} />
        </main>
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

            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto focus:outline-none"
            >
              {loadingData && items.length === 0 ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="glass-card rounded-3xl p-12 text-center text-xs font-mono text-[#00F0FF]"
                >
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
