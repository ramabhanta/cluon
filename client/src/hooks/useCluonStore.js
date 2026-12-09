import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { fetchItems, fetchVerifications } from '../lib/api';
import {
  DEFAULT_SETTINGS,
  getUserProfile,
  PROFILE_MIRROR_KEY,
} from '../lib/constants';

const SETTINGS_KEY = 'cluon_settings_v2';
const JUDGE_USER_KEY = 'cluon_demo_user';

/**
 * Centralized application state hook for auth, campus items, verifications, settings, and alerts.
 */
export function useCluonStore() {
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

  const [items, setItems] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [dbMode, setDbMode] = useState('supabase');
  const [loadingData, setLoadingData] = useState(false);

  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState([]);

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
        return loadedVerifs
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
  }, [addToast, user?.email]);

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
          // Ignore malformed cache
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

  const handleAuthenticated = useCallback((userObj) => {
    setUser(userObj);
    try {
      localStorage.setItem(JUDGE_USER_KEY, JSON.stringify(userObj));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore network sign-out failures
    }
    try {
      localStorage.removeItem(JUDGE_USER_KEY);
      localStorage.removeItem(PROFILE_MIRROR_KEY);
    } catch {
      // Ignore storage errors
    }
    setNotifications([]);
    setUser(null);
    addToast({
      type: 'info',
      title: 'Logged Out',
      message: 'Signed out cleanly. Returned to Neural Access Gate.',
    });
  }, [addToast]);

  const handleUpdateSettings = useCallback((next) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const userProfile = useMemo(() => getUserProfile(user), [user]);

  const finderAlerts = useMemo(
    () =>
      verifications.filter(
        (v) =>
          v.is_verified &&
          v.found_item &&
          v.found_item.user_email === userProfile.email
      ),
    [verifications, userProfile.email]
  );

  return {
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
    handleLogout,
    handleUpdateSettings,
  };
}
