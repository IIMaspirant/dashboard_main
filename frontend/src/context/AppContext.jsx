import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { 
  INITIAL_COURSES, 
  INITIAL_MOCKS, 
  INITIAL_STUDENTS, 
  INITIAL_RECENT_ACTIVITIES 
} from '../data.js';
import {
  subscribeToAuthState,
  logoutUser,
  fetchCourses,
  fetchMocks,
  fetchStudents,
  fetchActivities,
  saveTestAttempt,
  fetchUserAttempts,
  addActivity,
  updateStudentCourses,
  markUserActive,
  isSessionExpired,
  refreshAndVerifySession
} from '../services/firebaseService.js';

const AppContext = createContext(null);

const normalizeCourse = (course) => {
  if (!course) return null;
  const sections = course.sections || (course.curriculum || []).map((section) => ({
    title: section.title,
    lectures: section.lectures?.length ? `${section.lectures.length} Lessons` : '',
    items: section.items || section.lectures || []
  }));

  return {
    ...course,
    image: course.image || '/logo.png',
    modules: course.modules || course.modulesCount || `${sections.length} Modules`,
    reviewsCount: course.reviewsCount || '—',
    sections
  };
};

const readStoredArray = (key, fallback) => {
  try {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch (error) {
    console.warn(`Unable to read saved data for ${key}; using default data.`, error);
    return fallback;
  }
};

export function AppProvider({ children }) {
  const [courses, setCourses] = useState(() => {
    const initialList = readStoredArray('iimaspirant_published_courses_v2', INITIAL_COURSES);
    return (initialList && initialList.length > 0 ? initialList : INITIAL_COURSES).map(normalizeCourse);
  });
  const [mocks, setMocks] = useState(() => readStoredArray('iimaspirant_published_mocks_v2', INITIAL_MOCKS));
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [activities, setActivities] = useState(INITIAL_RECENT_ACTIVITIES);
  const [selectedCourse, setSelectedCourse] = useState(() => {
    const initialList = readStoredArray('iimaspirant_published_courses_v2', INITIAL_COURSES);
    const first = (initialList && initialList.length > 0 ? initialList[0] : INITIAL_COURSES[0]);
    return first ? normalizeCourse(first) : null;
  });
  const [activeMock, setActiveMock] = useState(() => {
    const initialList = readStoredArray('iimaspirant_published_mocks_v2', INITIAL_MOCKS);
    return initialList[0] || null;
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [testAttempts, setTestAttempts] = useState(() => readStoredArray('iimaspirant_attempts_v3', []));
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('iimaspirant_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      localStorage.setItem('iimaspirant_theme', theme);
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    try {
      if (courses && courses.length > 0) {
        localStorage.setItem('iimaspirant_published_courses_v2', JSON.stringify(courses));
      }
    } catch (e) {
      console.error("Failed to save published courses", e);
    }
  }, [courses]);

  useEffect(() => {
    try {
      if (mocks && mocks.length > 0) {
        localStorage.setItem('iimaspirant_published_mocks_v2', JSON.stringify(mocks));
      }
    } catch (e) {
      console.error("Failed to save published mocks", e);
    }
  }, [mocks]);

  useEffect(() => {
    try {
      localStorage.setItem('iimaspirant_attempts_v3', JSON.stringify(testAttempts));
    } catch (e) {
      console.error("Failed to save attempt history", e);
    }
  }, [testAttempts]);

  const normalizeUserProfile = useCallback((userProfile, fallbackName, fallbackEmail) => {
    if (!userProfile && !fallbackEmail) return null;
    if (typeof userProfile === 'string') {
      return {
        name: userProfile || 'Aspirant',
        email: fallbackEmail || ''
      };
    }
    const resolvedEmail = userProfile.email || fallbackEmail || '';
    const resolvedName = userProfile.username || userProfile.name || fallbackName || (resolvedEmail ? resolvedEmail.split('@')[0] : 'Aspirant');
    return {
      ...userProfile,
      id: userProfile.id || userProfile.uid,
      uid: userProfile.uid || userProfile.id,
      name: resolvedName,
      username: userProfile.username || resolvedName,
      email: resolvedEmail,
      role: userProfile.role || (userProfile.isAdmin ? 'admin' : 'student'),
      isAdmin: Boolean(userProfile.isAdmin),
      status: userProfile.status || 'Active',
      verified: Boolean(userProfile.verified || userProfile.status === 'Active' || userProfile.isAdmin),
      enrolledCourses: Array.isArray(userProfile.enrolledCourses) ? userProfile.enrolledCourses : [],
      enrolledMocks: Array.isArray(userProfile.enrolledMocks) ? userProfile.enrolledMocks : [],
      targetExam: userProfile.targetExam || 'CAT 2026',
      registeredDate: userProfile.registeredDate || 'Active'
    };
  }, []);

  // Load Firestore live data (called on mount and whenever a user signs in)
  const refreshFirebaseData = useCallback(async () => {
    try {
      const [cList, mList, sList, aList] = await Promise.all([
        fetchCourses(),
        fetchMocks(),
        fetchStudents(),
        fetchActivities()
      ]);

      if (Array.isArray(cList) && cList.length > 0) {
        const normalized = cList.map(normalizeCourse);
        setCourses(normalized);
        setSelectedCourse(prev => prev || normalized[0] || null);
      }
      if (Array.isArray(mList) && mList.length > 0) {
        setMocks(mList);
        setActiveMock(prev => (prev ? mList.find(m => String(m.id) === String(prev.id)) || mList[0] : mList[0]) || null);
      }
      if (Array.isArray(sList)) {
        setStudents(sList);
      }
      if (Array.isArray(aList) && aList.length > 0) {
        setActivities(aList);
      }
    } catch (err) {
      console.warn("Error loading Firestore collections:", err);
    }
  }, []);

  useEffect(() => {
    refreshFirebaseData();
  }, [refreshFirebaseData]);

  // Subscribe to real-time Firebase Auth state
  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (userProfile) => {
      if (userProfile) {
        setCurrentUser(normalizeUserProfile(userProfile));
        refreshFirebaseData();

        // Load attempts for this user
        try {
          const attempts = await fetchUserAttempts(userProfile.uid);
          if (attempts && attempts.length > 0) {
            setTestAttempts(attempts);
          }
        } catch (e) {
          console.warn("Could not load user attempts:", e);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [normalizeUserProfile, refreshFirebaseData]);

  // Record a mock test attempt in state and persist to Firestore
  const recordAttempt = useCallback(async (attempt) => {
    setTestAttempts(prev => {
      const filtered = prev.filter(a => a.mockId !== attempt.mockId && a.testTitle?.toLowerCase() !== attempt.testTitle?.toLowerCase());
      return [attempt, ...filtered];
    });

    if (currentUser?.uid) {
      try {
        await saveTestAttempt(currentUser.uid, {
          ...attempt,
          studentName: currentUser.name || 'Aspirant',
          email: currentUser.email
        });
        const freshActivities = await fetchActivities();
        setActivities(freshActivities);
      } catch (err) {
        console.error("Failed to persist attempt to Firestore:", err);
      }
    }
  }, [currentUser]);

  // Enroll in a course: update state and persist to Firestore
  const handleEnrollCourse = useCallback(async (course, checkoutDetails, navigate) => {
    setCourses(prev => prev.map(c => {
      if (c.id === course.id) {
        return { ...c, enrolledCount: (c.enrolledCount || 0) + 1 };
      }
      return c;
    }));

    const studentEmail = checkoutDetails?.email || currentUser?.email;
    const studentName = checkoutDetails?.name || currentUser?.name;
    const studentCohort = checkoutDetails?.cohort || "CAT 2026";

    setCurrentUser(prev => ({
      ...prev,
      name: studentName,
      email: studentEmail
    }));

    setStudents(prev => {
      const index = prev.findIndex(s => s.email?.toLowerCase() === studentEmail?.toLowerCase());
      if (index !== -1) {
        const updated = [...prev];
        const student = updated[index];
        const existing = student.enrolledCourses || [];
        if (!existing.includes(course.title)) {
          updated[index] = {
            ...student,
            enrolledCourses: [...existing, course.title]
          };
        }
        return updated;
      }

      const initials = (studentName || "ST").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "ST";
      const newStudent = {
        id: `STU-${Date.now().toString().slice(-6)}`,
        name: studentName,
        email: studentEmail,
        avatarInitials: initials,
        targetExam: (studentCohort || "CAT 2026").replace(/2024/g, "2026"),
        enrolledCourses: [course.title],
        status: "Active",
        registeredDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };
      return [newStudent, ...prev];
    });

    try {
      await addActivity({
        type: 'enrollment',
        userId: currentUser?.uid || null,
        userEmail: studentEmail || currentUser?.email || null,
        user: studentName || currentUser?.name || 'Aspirant',
        text: `Enrolled in ${course.title} (${studentCohort}).`,
        time: 'Just now',
        icon: 'school'
      });

      if (currentUser?.uid) {
        const studentRecord = students.find(s => s.email?.toLowerCase() === studentEmail?.toLowerCase());
        const currentCourses = studentRecord?.enrolledCourses || [];
        if (!currentCourses.includes(course.title)) {
          await updateStudentCourses(currentUser.uid, [...currentCourses, course.title]);
        }
      }

      const freshActivities = await fetchActivities();
      setActivities(freshActivities);
    } catch (err) {
      console.warn("Failed to persist course enrollment to Firestore:", err);
    }

    alert(`Successfully enrolled in ${course.title}! Go to your Student Dashboard to access lessons.`);
    if (navigate) {
      navigate('/dashboard');
    }
  }, [currentUser, students]);

  const handleLocalSignIn = useCallback((profileOrName, email) => {
    if (profileOrName && typeof profileOrName === 'object') {
      setCurrentUser(normalizeUserProfile(profileOrName));
    } else {
      setCurrentUser(prev => ({ ...(prev || {}), name: profileOrName, email }));
    }
    setAuthLoading(false);
    refreshFirebaseData();
  }, [normalizeUserProfile, refreshFirebaseData]);

  const handleLocalSignOut = useCallback(async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error("Firebase logout failed:", err);
    }
    setCurrentUser(null);
    setTestAttempts([]);
    setAuthLoading(false);
  }, []);

  // Inactivity Auto-Logout (20 min idle timeout) & Periodic Token / Account Status Refresh
  useEffect(() => {
    if (!currentUser) return;

    // 1. User interaction listener to refresh activity timestamp
    const onUserActivity = () => {
      markUserActive();
    };

    onUserActivity();

    window.addEventListener('mousemove', onUserActivity, { passive: true });
    window.addEventListener('keydown', onUserActivity, { passive: true });
    window.addEventListener('click', onUserActivity, { passive: true });
    window.addEventListener('scroll', onUserActivity, { passive: true });
    window.addEventListener('touchstart', onUserActivity, { passive: true });

    // 2. Idle check interval: check every 15 seconds
    const idleCheckInterval = setInterval(async () => {
      if (isSessionExpired()) {
        console.warn("User session expired due to 20 minutes of inactivity.");
        await handleLocalSignOut();
      }
    }, 15000);

    // 3. Periodic Token & Account Status Heartbeat: every 3 minutes
    const tokenRefreshInterval = setInterval(async () => {
      if (currentUser?.uid) {
        const result = await refreshAndVerifySession(currentUser.uid, currentUser.email);
        if (!result.valid) {
          console.warn("Session revoked or token invalidated:", result.reason);
          await handleLocalSignOut();
        }
      }
    }, 3 * 60 * 1000);

    return () => {
      window.removeEventListener('mousemove', onUserActivity);
      window.removeEventListener('keydown', onUserActivity);
      window.removeEventListener('click', onUserActivity);
      window.removeEventListener('scroll', onUserActivity);
      window.removeEventListener('touchstart', onUserActivity);
      clearInterval(idleCheckInterval);
      clearInterval(tokenRefreshInterval);
    };
  }, [currentUser, handleLocalSignOut]);

  const value = useMemo(() => ({
    courses,
    setCourses,
    mocks,
    setMocks,
    students,
    setStudents,
    activities,
    setActivities,
    selectedCourse,
    setSelectedCourse,
    activeMock,
    setActiveMock,
    currentUser,
    setCurrentUser,
    authLoading,
    isCalcOpen,
    setIsCalcOpen,
    handleEnrollCourse,
    handleLocalSignIn,
    handleLocalSignOut,
    testAttempts,
    recordAttempt,
    theme,
    setTheme,
    toggleTheme
  }), [
    courses,
    mocks,
    students,
    activities,
    selectedCourse,
    activeMock,
    currentUser,
    authLoading,
    isCalcOpen,
    handleEnrollCourse,
    handleLocalSignIn,
    handleLocalSignOut,
    testAttempts,
    recordAttempt,
    theme,
    toggleTheme
  ]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
