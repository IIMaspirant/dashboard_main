import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { refreshAccessToken } from '../utils/api.js';
import { 
  INITIAL_COURSES, 
  INITIAL_MOCKS, 
  INITIAL_STUDENTS, 
  INITIAL_RECENT_ACTIVITIES 
} from '../data.js';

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
  // Database-backed state with reliable fallback and local caching
  const [courses, setCourses] = useState(() => {
    const initialList = readStoredArray('iimaspirant_published_courses_v2', INITIAL_COURSES);
    return (initialList && initialList.length > 0 ? initialList : INITIAL_COURSES).map(normalizeCourse);
  });
  const [mocks, setMocks] = useState(() => readStoredArray('iimaspirant_published_mocks_v2', INITIAL_MOCKS));
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);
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
  const [authLoading, setAuthLoading] = useState(() => {
    return Boolean(typeof window !== 'undefined' && localStorage.getItem('accessToken'));
  });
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

  // Persist test attempts in localStorage
  useEffect(() => {
    try {
      localStorage.setItem('iimaspirant_attempts_v3', JSON.stringify(testAttempts));
    } catch (e) {
      console.error("Failed to save attempt history", e);
    }
  }, [testAttempts]);

  // Fetch live courses, mocks, students, and activities from MongoDB Atlas
  useEffect(() => {
    const loadLiveDatabaseData = async () => {
      try {
        const [coursesRes, mocksRes, studentsRes, activitiesRes] = await Promise.allSettled([
          fetch('/api/courses'),
          fetch('/api/mocks'),
          fetch('/api/user/students'),
          fetch('/api/activities')
        ]);

        if (coursesRes.status === 'fulfilled' && coursesRes.value.ok) {
          const coursesData = await coursesRes.value.json();
          if (Array.isArray(coursesData.courses)) {
            const normalized = coursesData.courses.map(normalizeCourse);
            setCourses(normalized);
            setSelectedCourse(prev => prev || normalized[0] || null);
          }
        }

        if (mocksRes.status === 'fulfilled' && mocksRes.value.ok) {
          const mocksData = await mocksRes.value.json();
          if (Array.isArray(mocksData.mocks) && mocksData.mocks.length > 0) {
            setMocks(prev => {
              const serverIds = new Set(mocksData.mocks.map(m => m.id));
              const localOnly = prev.filter(m => !serverIds.has(m.id));
              return [...mocksData.mocks, ...localOnly];
            });
            setActiveMock(prev => prev || mocksData.mocks[0] || null);
          }
        }

        if (studentsRes.status === 'fulfilled' && studentsRes.value.ok) {
          const studentsData = await studentsRes.value.json();
          if (Array.isArray(studentsData.students)) {
            setStudents(studentsData.students);
          }
        }

        if (activitiesRes.status === 'fulfilled' && activitiesRes.value.ok) {
          const activitiesData = await activitiesRes.value.json();
          if (Array.isArray(activitiesData.activities)) {
            setActivities(activitiesData.activities);
          }
        }
      } catch (err) {
        console.error("Error loading live database collections:", err);
      }
    };

    loadLiveDatabaseData();
  }, []);

  // Record a mock test attempt in state and persist directly to MongoDB
  const recordAttempt = useCallback(async (attempt) => {
    setTestAttempts(prev => {
      const filtered = prev.filter(a => a.mockId !== attempt.mockId && a.testTitle?.toLowerCase() !== attempt.testTitle?.toLowerCase());
      return [attempt, ...filtered];
    });

    const token = localStorage.getItem('accessToken');
    if (token) {
      try {
        await fetch('/api/user/attempt', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(attempt)
        });

        // Refresh live attempts and activities from MongoDB
        const [attRes, actRes] = await Promise.allSettled([
          fetch('/api/user/attempts', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/activities')
        ]);
        if (attRes.status === 'fulfilled' && attRes.value.ok) {
          const attData = await attRes.value.json();
          if (Array.isArray(attData.attempts)) setTestAttempts(attData.attempts);
        }
        if (actRes.status === 'fulfilled' && actRes.value.ok) {
          const actData = await actRes.value.json();
          if (Array.isArray(actData.activities)) setActivities(actData.activities);
        }
      } catch (err) {
        console.error("Failed to persist attempt to MongoDB:", err);
      }
    }
  }, []);

  // Enroll in a course: update state and persist directly to MongoDB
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

    // Persist to MongoDB
    const token = localStorage.getItem('accessToken');
    if (token) {
      try {
        await fetch('/api/user/enroll', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            courseId: course.id,
            courseTitle: course.title,
            cohort: studentCohort,
            phone: checkoutDetails?.phone || ""
          })
        });

        // Refresh activities from MongoDB
        const actRes = await fetch('/api/activities');
        if (actRes.ok) {
          const actData = await actRes.json();
          if (Array.isArray(actData.activities)) setActivities(actData.activities);
        }
      } catch (err) {
        console.error("Failed to persist course enrollment to MongoDB:", err);
      }
    }

    alert(`Successfully enrolled in ${course.title}! Go to your Student Dashboard to access lessons.`);
    if (navigate) {
      navigate('/dashboard');
    }
  }, [currentUser?.email, currentUser?.name]);

  const handleLocalSignIn = useCallback(async (name, email) => {
    setCurrentUser(prev => ({ ...(prev || {}), name, email }));
    setAuthLoading(false);
    const token = localStorage.getItem('accessToken');
    if (token) {
      try {
        const [profileRes, attemptsRes] = await Promise.allSettled([
          fetch('/api/auth/get-me', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/user/attempts', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
          const profileData = await profileRes.value.json();
          const user = profileData?.user;
          if (user) {
            setCurrentUser({
              name: user.username,
              email: user.email,
              role: user.role,
              isAdmin: user.isAdmin
            });
            const initials = (user.username || name || "ST").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "ST";

            setStudents(prev => {
              const index = prev.findIndex(s => s.email?.toLowerCase() === email?.toLowerCase());
              const studentData = {
                id: `STU-${user.id || Date.now().toString().slice(-6)}`,
                name: user.username,
                email: user.email,
                avatarInitials: initials,
                targetExam: (user.targetExam || "CAT 2026").replace(/2024/g, "2026"),
                enrolledCourses: user.enrolledCourses || [],
                status: "Active",
                registeredDate: user.registeredDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              };
              if (index !== -1) {
                const updated = [...prev];
                updated[index] = { ...updated[index], ...studentData };
                return updated;
              }
              return [studentData, ...prev];
            });
          }
        }

        if (attemptsRes.status === 'fulfilled' && attemptsRes.value.ok) {
          const attemptsData = await attemptsRes.value.json();
          if (Array.isArray(attemptsData.attempts)) {
            setTestAttempts(attemptsData.attempts);
          }
        }
      } catch (err) {
        console.error("Failed to load user data from MongoDB on sign in:", err);
      }
    }
  }, []);

  const handleLocalSignOut = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(refreshToken ? { 'x-refresh-token': refreshToken } : {})
        },
        body: JSON.stringify({ refreshToken: refreshToken || undefined })
      });
    } catch (err) {
      console.error("Logout request failed:", err);
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setCurrentUser(null);
    setTestAttempts([]);
    setAuthLoading(false);
  }, []);

  // Instantly handle manual DB session revocation detected during any API call
  useEffect(() => {
    const handleRevoked = () => {
      setCurrentUser(null);
      setTestAttempts([]);
      setAuthLoading(false);
    };
    window.addEventListener('session-revoked', handleRevoked);
    return () => window.removeEventListener('session-revoked', handleRevoked);
  }, []);

  // Restore authenticated session & live data from MongoDB on mount/refresh
  useEffect(() => {
    const fetchProfile = async () => {
      let token = localStorage.getItem('accessToken');
      if (!token) {
        const rToken = localStorage.getItem('refreshToken');
        if (rToken) {
          token = await refreshAccessToken();
        }
      }

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        let response = await fetch('/api/auth/get-me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        // If accessToken expired, attempt silent refresh
        if (response.status === 401 || response.status === 403) {
          const newToken = await refreshAccessToken();
          if (newToken) {
            token = newToken;
            response = await fetch('/api/auth/get-me', {
              headers: {
                'Authorization': `Bearer ${newToken}`
              }
            });
          }
        }

        if (response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            const user = data?.user;
            if (user) {
              setCurrentUser({
                name: user.username,
                email: user.email,
                role: user.role,
                isAdmin: user.isAdmin
              });

              // Sync student record with live enrolled courses from MongoDB
              const initials = (user.username || "ST").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "ST";
              setStudents(prev => {
                const index = prev.findIndex(s => s.email?.toLowerCase() === user.email?.toLowerCase());
                const studentData = {
                  id: `STU-${user.id || Date.now().toString().slice(-6)}`,
                  name: user.username,
                  email: user.email,
                  avatarInitials: initials,
                  targetExam: (user.targetExam || "CAT 2026").replace(/2024/g, "2026"),
                  enrolledCourses: user.enrolledCourses || [],
                  status: "Active",
                  registeredDate: user.registeredDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                };

                if (index !== -1) {
                  const updated = [...prev];
                  updated[index] = { ...updated[index], ...studentData };
                  return updated;
                }
                return [studentData, ...prev];
              });
            }
          }

          // Fetch user's real saved test attempts from MongoDB
          try {
            const attemptsRes = await fetch('/api/user/attempts', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (attemptsRes.ok) {
              const attemptsData = await attemptsRes.json();
              if (Array.isArray(attemptsData.attempts)) {
                setTestAttempts(attemptsData.attempts);
              }
            }
          } catch (attErr) {
            console.warn("Could not retrieve test attempts from MongoDB:", attErr);
          }
        } else {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          setCurrentUser(null);
        }
      } catch (err) {
        console.error("Failed to restore user session:", err);
      } finally {
        setAuthLoading(false);
      }
    };

    fetchProfile();
  }, []);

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
