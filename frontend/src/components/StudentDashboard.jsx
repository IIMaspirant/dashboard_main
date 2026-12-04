import React, { useState, useEffect, useMemo } from 'react';
import { INITIAL_COURSES } from '../data.js';
import { checkIsApprovedAdmin, isMockGranted } from '../utils/adminUtils.js';
import { fetchEvents as getFirebaseEvents, fetchLeaderboard as getFirebaseLeaderboard, rsvpEvent, fetchCounter, deleteOwnAccount } from '../services/firebaseService.js';
import { auth } from '../firebase.js';

const EMPTY_ARRAY = [];

export default function StudentDashboard({
  currentUser,
  students: initialStudents = EMPTY_ARRAY,
  courses = EMPTY_ARRAY,
  mocks = EMPTY_ARRAY,
  testAttempts = EMPTY_ARRAY,
  setView,
  setSelectedCourse,
  onLocalSignOut
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'courses' | 'mocktest' | 'calendar' | 'alumni' | 'leaderboard' | 'analytics'
  const studentsList = initialStudents;

  // Ensure courses is never empty by falling back to INITIAL_COURSES
  const allCourses = useMemo(() => {
    return (courses && courses.length > 0) ? courses : INITIAL_COURSES;
  }, [courses]);

  // Calendar & Alumni State
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [calendarFilter, setCalendarFilter] = useState('all');
  const [rsvpPendingId, setRsvpPendingId] = useState(null);
  const [notificationMsg, setNotificationMsg] = useState(null);

  // Leaderboard State (Admin only)
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardSearch, setLeaderboardSearch] = useState('');

  // Account Deletion State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const userEmail = (currentUser?.email || '').toLowerCase();
  const userName = currentUser?.name || currentUser?.username || 'Aspirant';
  const isUserAdmin = checkIsApprovedAdmin(currentUser, Boolean(currentUser));

  // Derive Current User Student Record & Stats
  const studentRecord = useMemo(() => {
    return (studentsList || []).find(s => s?.email?.toLowerCase() === userEmail) || currentUser;
  }, [studentsList, userEmail, currentUser]);

  const myCourses = useMemo(() => {
    return (studentRecord && studentRecord.enrolledCourses) || (currentUser && currentUser.enrolledCourses) || [];
  }, [studentRecord, currentUser]);

  const myMocks = useMemo(() => {
    return (studentRecord && studentRecord.enrolledMocks) || (currentUser && currentUser.enrolledMocks) || [];
  }, [studentRecord, currentUser]);

  // Only mock tests explicitly granted to this student by admin (admins see all)
  const myAccessibleMocks = useMemo(() => {
    if (isUserAdmin) return mocks || [];
    return (mocks || []).filter(m => isMockGranted(m, myMocks));
  }, [mocks, myMocks, isUserAdmin]);
  const myAccessibleCourses = useMemo(() => {
    return allCourses.filter(c => 
      (myCourses || []).some(mc => 
        typeof mc === 'string' 
          ? mc.trim().toLowerCase() === (c.title || '').trim().toLowerCase() || mc === c.id
          : (mc?.title || '').trim().toLowerCase() === (c.title || '').trim().toLowerCase() || mc?.id === c.id
      )
    );
  }, [allCourses, myCourses]);

  // Embedded Courses Tab State
  const [courseSearch, setCourseSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [previewCourse, setPreviewCourse] = useState(null);

  // Filtered Courses Memo (filtering within granted courses)
  const filteredCourses = useMemo(() => {
    return myAccessibleCourses.filter((c) => {
      const matchesSearch = !courseSearch.trim() ||
        (c.title || '').toLowerCase().includes(courseSearch.toLowerCase()) ||
        (c.category || '').toLowerCase().includes(courseSearch.toLowerCase()) ||
        (c.tag || '').toLowerCase().includes(courseSearch.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || c.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [myAccessibleCourses, courseSearch, categoryFilter]);

  // Embedded Mock Tests Tab State
  const [mockSearch, setMockSearch] = useState('');
  const [mockTypeFilter, setMockTypeFilter] = useState('All');

  // Fetch Events from Firestore
  const fetchEvents = async () => {
    setEventsLoading(true);
    try {
      const data = await getFirebaseEvents();
      if (Array.isArray(data)) {
        setEvents(data);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setEventsLoading(false);
    }
  };

  // Fetch Leaderboard from Firestore
  const fetchLeaderboard = async () => {
    setLeaderboardLoading(true);
    try {
      const list = await getFirebaseLeaderboard();
      if (Array.isArray(list)) {
        setLeaderboard(list);
      }
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (isUserAdmin) {
      fetchLeaderboard();
    }
  }, [isUserAdmin]);

  // Leaderboard is strictly restricted to Admin users
  useEffect(() => {
    if (activeTab === 'leaderboard' && !isUserAdmin) {
      setActiveTab('overview');
    }
  }, [activeTab, isUserAdmin]);

  // Handle Event RSVP
  const handleRsvp = async (eventId) => {
    if (!userEmail) {
      alert('Please sign in to reserve your seat.');
      return;
    }
    setRsvpPendingId(eventId);
    try {
      await rsvpEvent(eventId, { email: userEmail, name: userName });
      setEvents(prev => prev.map(ev => (ev.id === eventId || ev._id === eventId) ? { ...ev, attendees: (ev.attendees || 0) + 1 } : ev));
      setNotificationMsg({ type: 'success', text: 'RSVP confirmed successfully!' });
      setTimeout(() => setNotificationMsg(null), 4000);
    } catch (err) {
      setNotificationMsg({ type: 'error', text: 'Failed to record RSVP in Firestore' });
      setTimeout(() => setNotificationMsg(null), 4000);
    } finally {
      setRsvpPendingId(null);
    }
  };

  const registeredDate = (studentRecord && studentRecord.registeredDate) || (currentUser && currentUser.registeredDate) || 'Active';
  const latestPercentile = (testAttempts || []).length > 0 ? Math.max(...testAttempts.map(a => Number(a?.percentile) || 0)) : 0;
  const averageAccuracy = (testAttempts || []).length > 0 ? Math.round(testAttempts.reduce((sum, a) => sum + (Number(a?.accuracy) || 0), 0) / testAttempts.length) : 0;
  const recentTestAttempts = useMemo(() => (testAttempts || []).slice(0, 4), [testAttempts]);
  const initials = userName && userName.trim()
    ? userName.trim().split(/\s+/).filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'AS'
    : 'AS';

  // National CAT Exam Countdown
  const [targetDateStr, setTargetDateStr] = useState('2026-11-29T08:30:00+05:30');
  const [targetExamName, setTargetExamName] = useState('CAT 2026');
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0 });

  useEffect(() => {
    fetchCounter()
      .then(data => {
        if (data?.targetDate) setTargetDateStr(data.targetDate);
        if (data?.examName) setTargetExamName(data.examName);
      })
      .catch(err => console.error('Failed to load counter setting:', err));
  }, []);

  useEffect(() => {
    const targetDate = new Date(targetDateStr).getTime();
    const updateTime = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, targetDate - now);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setCountdown({ days, hours, mins });
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, [targetDateStr]);

  // Filtered Events for Calendar
  const filteredCalendarEvents = useMemo(() => {
    if (calendarFilter === 'all') return events || [];
    return (events || []).filter(e => e?.type === calendarFilter);
  }, [events, calendarFilter]);

  // Alumni Specific Events
  const alumniEvents = useMemo(() => {
    return (events || []).filter(e => e?.type === 'alumni');
  }, [events]);

  // Filtered Leaderboard
  const filteredLeaderboard = useMemo(() => {
    if (!leaderboardSearch.trim()) return leaderboard || [];
    const q = leaderboardSearch.toLowerCase();
    return (leaderboard || []).filter(item => 
      item?.name?.toLowerCase().includes(q) || 
      item?.email?.toLowerCase().includes(q) ||
      item?.targetExam?.toLowerCase().includes(q)
    );
  }, [leaderboard, leaderboardSearch]);

  // Aspirant's user rank
  const myRank = useMemo(() => {
    const idx = (leaderboard || []).findIndex(item => item?.email?.toLowerCase() === userEmail);
    return idx !== -1 ? idx + 1 : null;
  }, [leaderboard, userEmail]);

  // Navigation Tabs Configuration (Leaderboard restricted to Admin only)
  const navTabs = useMemo(() => {
    const tabs = [
      { id: 'overview', label: 'Overview', icon: 'dashboard', badge: null },
      { id: 'courses', label: 'My Courses', icon: 'school', badge: myAccessibleCourses.length > 0 ? `${myAccessibleCourses.length} Subscribed` : '0 Courses' },
      { id: 'mocktest', label: 'Mock Tests', icon: 'assignment_turned_in', badge: myAccessibleMocks.length > 0 ? `${myAccessibleMocks.length} CBT` : '0 Mocks' },
    ];
    if (isUserAdmin) {
      tabs.push({ id: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard', badge: 'Admin Only' });
    }
    tabs.push(
      { id: 'calendar', label: 'Calendar & Deadlines', icon: 'calendar_month', badge: 'Live Dates' },
      { id: 'alumni', label: 'IIM Alumni Meet', icon: 'groups', badge: 'Live AMA' },
      { id: 'analytics', label: 'Diagnostic Analytics', icon: 'query_stats', badge: 'Telemetry' },
    );
    return tabs;
  }, [myAccessibleCourses.length, myAccessibleMocks.length, isUserAdmin]);

  return (
    <div className="w-full bg-[#fbfbfb] dark:bg-[#0f0f0f] text-[#1b1b1b] dark:text-[#f0f0f0] min-h-[calc(100vh-80px)] py-4 sm:py-8 px-3 sm:px-6 lg:px-12 animate-fadeIn transition-colors">
      {/* Toast Notification Alert */}
      {notificationMsg && (
        <div className={`fixed bottom-6 right-6 z-50 p-4 border text-xs font-mono font-bold shadow-2xl flex items-center gap-3 animate-slideUp ${
          notificationMsg.type === 'success' 
            ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white' 
            : 'bg-red-600 text-white border-red-700'
        }`}>
          <span className="material-symbols-outlined text-sm">
            {notificationMsg.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span>{notificationMsg.text}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* MOBILE / TABLET COMPACT PROFILE & STICKY TAB STRIP (< lg)    */}
      {/* ============================================================ */}
      <div className="block lg:hidden max-w-[87.5rem] mx-auto mb-4 space-y-3">
        {/* Compact Aspirant Profile Banner */}
        <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-3.5 sm:p-4 rounded-xs transition-colors">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-black text-lg border border-black dark:border-white/20 shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-black text-sm sm:text-base text-black dark:text-white uppercase leading-tight truncate">
                    {userName}
                  </h3>
                  {isUserAdmin && (
                    <span className="text-[0.5rem] sm:text-[0.5625rem] font-bold font-mono border px-1.5 py-0.2 uppercase tracking-wider bg-black dark:bg-white text-white dark:text-black border-black dark:border-white">
                      Administrator
                    </span>
                  )}
                </div>
                <p className="text-[0.625rem] sm:text-xs text-gray-500 dark:text-gray-400 font-mono truncate">{userEmail}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onLocalSignOut) {
                  onLocalSignOut();
                  if (setView) setView('auth');
                }
              }}
              title="Sign Out Session"
              aria-label="Sign Out Session"
              className="border border-red-500 dark:border-red-600 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 p-2 sm:px-3 sm:py-1.5 text-[0.625rem] font-bold uppercase tracking-wider font-mono flex items-center gap-1 shrink-0 cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>

          {/* Quick Stats 2-Pill Strip */}
          <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-zinc-800 text-center font-mono text-xs">
            <div className="bg-surface-low dark:bg-zinc-900 border border-black/10 dark:border-white/10 p-1.5 sm:p-2 rounded-xs">
              <span className="text-[0.5625rem] text-gray-400 uppercase block font-bold truncate">Day Counter</span>
              <span className="font-bold text-black dark:text-white text-[0.6875rem] sm:text-xs truncate block">
                {countdown.days}d : {countdown.hours}h
              </span>
            </div>
            <div className="bg-surface-low dark:bg-zinc-900 border border-black/10 dark:border-white/10 p-1.5 sm:p-2 rounded-xs">
              <span className="text-[0.5625rem] text-gray-400 uppercase block font-bold truncate">Mocks Taken</span>
              <span className="font-bold text-black dark:text-white text-[0.6875rem] sm:text-xs truncate block">
                {testAttempts.length}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Horizontal Tab Navigation Bar for Mobile & Tablet */}
        <div className="sticky top-20 z-30 bg-[#fbfbfb]/95 dark:bg-[#0f0f0f]/95 backdrop-blur-xs py-1.5 -mx-3 px-3 sm:-mx-6 sm:px-6">
          <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth py-0.5">
            {navTabs.map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 whitespace-nowrap text-xs font-mono font-bold uppercase tracking-wider border transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 rounded-xs ${
                    isActive 
                      ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white shadow-xs' 
                      : 'bg-white dark:bg-[#181818] text-black dark:text-gray-200 border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[1rem] ${isActive ? 'text-white dark:text-black' : 'text-gray-600 dark:text-gray-400'}`}>
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className={`text-[0.5rem] px-1 py-0.2 border uppercase tracking-widest rounded-xs ${
                      isActive 
                        ? 'border-white dark:border-black bg-white dark:bg-black text-black dark:text-white' 
                        : 'border-black/30 dark:border-white/30 bg-surface-low dark:bg-zinc-800 text-gray-600 dark:text-gray-300'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Dashboard Layout Grid */}
      <div className="max-w-[87.5rem] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ============================================================ */}
        {/* SIDE PANEL NAVIGATION BAR (3 Cols) - DESKTOP ONLY           */}
        {/* ============================================================ */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6 lg:sticky lg:top-24">
          {/* User Mini Profile Card */}
          <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-5 rounded-xs space-y-4 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="w-14 h-14 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-black text-xl border border-black dark:border-white/20 shrink-0">
                {initials}
              </div>
              <div className="text-right">
                {isUserAdmin && (
                  <span className="text-[0.5625rem] font-bold font-mono border px-2 py-0.5 uppercase tracking-wider block bg-black dark:bg-white text-white dark:text-black border-black dark:border-white mb-1">
                    Administrator
                  </span>
                )}
                <span className="text-[0.625rem] text-gray-400 dark:text-gray-500 font-mono block">
                  {studentRecord?.targetExam ? studentRecord.targetExam.replace(/2024/g, '2026') : 'CAT 2026'}
                </span>
              </div>
            </div>

            <div>
              <h3 className="font-display font-black text-base text-black dark:text-white uppercase leading-tight truncate">
                {userName}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate">{userEmail}</p>
            </div>

            <div className="border-t border-gray-200 dark:border-zinc-800 pt-3 space-y-2 text-[0.6875rem] font-mono">
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-400 dark:text-zinc-400 uppercase flex items-center gap-1.5 shrink-0">
                  <span className="material-symbols-outlined text-[0.9375rem] text-yellow-500 shrink-0">timer</span>
                  <span>Day Counter:</span>
                </span>
                <span className="font-bold text-black dark:text-white whitespace-nowrap text-right font-mono">
                  {countdown.days}d : {countdown.hours}h : {countdown.mins}m
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-400 dark:text-zinc-400 uppercase flex items-center gap-1.5 shrink-0">
                  <span className="material-symbols-outlined text-[0.9375rem] text-gray-400 dark:text-zinc-500 shrink-0">assignment</span>
                  <span>Mocks Taken:</span>
                </span>
                <span className="font-bold text-black dark:text-white whitespace-nowrap text-right font-mono">
                  {testAttempts.length}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Links List */}
          <nav className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] divide-y divide-black dark:divide-white/20 overflow-hidden font-mono text-xs transition-colors rounded-xs">
            {navTabs.map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between transition-colors cursor-pointer ${
                    isActive 
                      ? 'bg-black dark:bg-white text-white dark:text-black font-bold' 
                      : 'hover:bg-gray-100 dark:hover:bg-zinc-800 text-black dark:text-gray-200 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[1.125rem] ${isActive ? 'text-white dark:text-black' : 'text-gray-700 dark:text-gray-300'}`}>
                      {tab.icon}
                    </span>
                    <span className="uppercase tracking-wider">{tab.label}</span>
                  </div>
                  {tab.badge && (
                    <span className={`text-[0.5625rem] px-1.5 py-0.5 border font-bold uppercase tracking-widest rounded-xs ${
                      isActive 
                        ? 'border-white dark:border-black bg-white dark:bg-black text-black dark:text-white' 
                        : 'border-black dark:border-white/30 bg-surface-low dark:bg-zinc-800 text-black dark:text-gray-200'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Signout Action */}
          <div>
            <button
              onClick={() => {
                if (onLocalSignOut) {
                  onLocalSignOut();
                  if (setView) setView('auth');
                }
              }}
              className="w-full bg-white dark:bg-transparent border border-red-500 dark:border-red-600 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 py-2.5 px-4 text-xs font-bold uppercase tracking-widest font-mono flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98] rounded-xs"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              <span>Sign Out Session</span>
            </button>
          </div>
        </aside>

        {/* ============================================================ */}
        {/* MAIN PANEL CONTENT VIEW (9 Cols)                            */}
        {/* ============================================================ */}
        <main className="w-full lg:col-span-9 space-y-6 sm:space-y-8 min-w-0">
          
          {/* ---------------------------------------------------------- */}
          {/* TAB 1: OVERVIEW / PROFILE                                  */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'overview' && (
            <div className="space-y-6 sm:space-y-8 animate-fadeIn">
              {/* Diagnostic Quick Bar */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 transition-colors rounded-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-black dark:border-white/20 pb-3 mb-4 gap-1">
                  <h2 className="font-display font-black text-base sm:text-lg uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-xl">analytics</span>
                    <span>Diagnostic Summary</span>
                  </h2>
                  <span className="text-[0.625rem] font-mono uppercase text-gray-500 dark:text-gray-400 font-bold">
                    Computed from live test attempts
                  </span>
                </div>

                <div className={`grid ${isUserAdmin ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'} gap-2 sm:gap-4 text-center font-mono`}>
                  <div className="border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 p-2 sm:p-4 rounded-xs">
                    <p className="text-[0.5625rem] sm:text-[0.625rem] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider truncate">Peak Percentile</p>
                    <p className="font-display font-black text-sm sm:text-2xl mt-1 text-black dark:text-white truncate">
                      {latestPercentile > 0 ? `${latestPercentile}%ile` : '--'}
                    </p>
                  </div>
                  <div className="border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 p-2 sm:p-4 rounded-xs">
                    <p className="text-[0.5625rem] sm:text-[0.625rem] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider truncate">Avg Accuracy</p>
                    <p className="font-display font-black text-sm sm:text-2xl mt-1 text-black dark:text-white truncate">
                      {averageAccuracy > 0 ? `${averageAccuracy}%` : '--'}
                    </p>
                  </div>

                  {/* Admin-Exclusive Telemetry Metric (Visible strictly to Administrators) */}
                  {isUserAdmin && (
                    <div className="border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 p-2 sm:p-4 rounded-xs col-span-2 sm:col-span-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[0.5625rem] sm:text-[0.625rem] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider truncate">
                          Cohort Telemetry
                        </p>
                        <span className="text-[0.5rem] font-bold uppercase tracking-wider bg-black dark:bg-white text-white dark:text-black px-1.5 py-0.2 rounded-xs">
                          Admin
                        </span>
                      </div>
                      <p className="font-display font-black text-sm sm:text-2xl mt-1 text-black dark:text-white truncate">
                        {Math.max(leaderboard.length, studentsList.length) > 0 
                          ? `${Math.max(leaderboard.length, studentsList.length)} Aspirants` 
                          : 'Live Synced'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Curriculum Packages */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 sm:space-y-6 transition-colors rounded-xs">
                <div className="flex items-center justify-between border-b border-black dark:border-white/20 pb-3">
                  <h2 className="font-display font-black text-base sm:text-lg uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-xl">menu_book</span>
                    <span>Active Curriculum Packages</span>
                    {myAccessibleCourses.length > 0 && (
                      <span className="text-xs font-mono font-normal text-gray-500 dark:text-gray-400 lowercase">
                        ({myAccessibleCourses.length} assigned)
                      </span>
                    )}
                  </h2>
                  {myAccessibleCourses.length > 0 && (
                    <button 
                      onClick={() => setActiveTab('courses')}
                      className="text-xs font-mono font-bold uppercase underline hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer text-black dark:text-white"
                    >
                      View All
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  {myAccessibleCourses.length > 0 ? (
                    myAccessibleCourses.map((courseObj) => {
                      const category = courseObj.category || 'CURRICULUM';
                      const moduleCount = courseObj.modules || `${(courseObj.sections || []).length} Modules`;
                      return (
                        <div key={courseObj?.id || `mycourse-${courseObj.title}`} className="border border-black dark:border-white/20 bg-[#fafafa] dark:bg-zinc-900 p-4 sm:p-5 space-y-3 rounded-xs">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[0.5625rem] font-bold text-gray-500 dark:text-gray-400 uppercase font-mono tracking-widest truncate">
                              {category}
                            </span>
                            <span className="text-[0.5625rem] font-mono font-bold border border-green-600 dark:border-green-500 bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300 px-2 py-0.5 rounded-xs shrink-0">
                              ✓ GRANTED ACCESS
                            </span>
                          </div>
                          <h4 className="font-display font-black text-sm uppercase leading-tight text-black dark:text-white line-clamp-2">
                            {courseObj.title}
                          </h4>
                          <div className="flex justify-between text-xs font-mono text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-zinc-800 pt-2">
                            <span>{courseObj.duration || 'Self-Paced'}</span>
                            <span className="font-bold text-black dark:text-white">{moduleCount}</span>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setPreviewCourse(courseObj)} 
                            className="w-full border border-black dark:border-white/30 py-2.5 text-xs font-bold uppercase tracking-wider font-mono hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer active:scale-95 text-black dark:text-white rounded-xs"
                          >
                            Access Course Modules ➔
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <div className="sm:col-span-2 border border-black dark:border-white/20 border-dashed bg-surface-low dark:bg-zinc-900 p-6 sm:p-8 text-center text-gray-500 dark:text-gray-400 font-mono text-xs space-y-3 rounded-xs">
                      <span className="material-symbols-outlined text-3xl text-gray-400 block mb-1">lock</span>
                      <p className="font-bold text-sm text-black dark:text-white uppercase tracking-wider">
                        You haven't subscribed to any course
                      </p>
                      <p className="text-[0.6875rem] max-w-md mx-auto">
                        Curriculum packages are assigned manually by the admin team. Once granted, your assigned courses will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Past Mock Test Attempts */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 transition-colors rounded-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-black dark:border-white/20 pb-3 gap-2">
                  <h2 className="font-display font-black text-base sm:text-lg uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-xl">assignment_turned_in</span>
                    <span>Recent Mock Test Attempts</span>
                    {(testAttempts || []).length > 4 && (
                      <span className="text-xs font-mono font-normal text-gray-500 dark:text-gray-400 lowercase">
                        (latest 4 of {testAttempts.length})
                      </span>
                    )}
                  </h2>
                  <button 
                    onClick={() => setActiveTab('mocktest')}
                    className="text-xs font-mono font-bold uppercase underline hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer text-black dark:text-white self-start sm:self-auto"
                  >
                    + Take Mock Test
                  </button>
                </div>

                {recentTestAttempts && recentTestAttempts.length > 0 ? (
                  <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] divide-y divide-black dark:divide-white/20 font-mono text-xs overflow-hidden rounded-xs">
                    {recentTestAttempts.map((attempt) => (
                      <div 
                        key={attempt.id || `${attempt.testTitle}-${attempt.date || attempt.score || 'att'}`} 
                        className="p-3.5 sm:p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 hover:bg-gray-50 dark:hover:bg-zinc-800/50"
                      >
                        <div>
                          <p className="font-bold text-black dark:text-white uppercase tracking-tight">{attempt.testTitle}</p>
                          <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">{attempt.date}</p>
                        </div>
                        <div className="grid grid-cols-3 sm:flex gap-2 sm:gap-3 items-center w-full md:w-auto text-center font-mono">
                          <div className="border border-gray-300 dark:border-zinc-700 px-2 py-1 bg-surface-low dark:bg-zinc-900 rounded-xs">
                            <span className="text-[0.5625rem] text-gray-400 block uppercase">Score</span>
                            <span className="font-bold text-black dark:text-white text-xs">{attempt.score}/{attempt.maxScore || 198}</span>
                          </div>
                          <div className="border border-gray-300 dark:border-zinc-700 px-2 py-1 bg-surface-low dark:bg-zinc-900 rounded-xs">
                            <span className="text-[0.5625rem] text-gray-400 block uppercase">Accuracy</span>
                            <span className="font-bold text-black dark:text-white text-xs">{attempt.accuracy}%</span>
                          </div>
                          <div className="border border-black dark:border-white/30 px-2 py-1 bg-black dark:bg-white text-white dark:text-black rounded-xs">
                            <span className="text-[0.5625rem] text-gray-300 dark:text-gray-600 block uppercase">Percentile</span>
                            <span className="font-bold text-yellow-300 dark:text-yellow-700 text-xs">{attempt.percentile}%ile</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border border-black dark:border-white/20 border-dashed bg-surface-low dark:bg-zinc-900 p-8 text-center text-gray-500 dark:text-gray-400 font-mono text-xs space-y-4">
                    <p>No mock test attempts recorded in database yet.</p>
                    <button 
                      onClick={() => setActiveTab('mocktest')}
                      className="bg-black dark:bg-white text-white dark:text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest font-mono hover:opacity-90 transition-opacity active:scale-95 cursor-pointer"
                    >
                      Attempt First CBT Mock Test
                    </button>
                  </div>
                )}
              </div>

              {/* Account Privacy & Self-Service Deletion */}
              <div className="border border-red-500/60 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 rounded-xs font-mono">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-black text-sm uppercase tracking-tight text-black dark:text-white">
                      Account Settings &amp; Data Deletion
                    </h3>
                    <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400 mt-0.5">
                      Permanently delete your student profile and Firebase authentication credentials.
                    </p>
                  </div>
                  {!showDeleteConfirm && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteConfirm(true);
                        setDeleteError('');
                      }}
                      className="px-4 py-2 border border-red-600 text-red-600 dark:text-red-400 text-[0.625rem] font-bold uppercase tracking-wider hover:bg-red-600 hover:text-white transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                    >
                      Delete Account
                    </button>
                  )}
                </div>

                {showDeleteConfirm && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setDeleteError('');
                      setDeleteLoading(true);
                      try {
                        await deleteOwnAccount(deletePassword);
                        setShowDeleteConfirm(false);
                        if (onLocalSignOut) await onLocalSignOut();
                      } catch (err) {
                        if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                          setDeleteError('Incorrect password. Please re-enter your current password.');
                        } else if (err.code === 'auth/requires-recent-login') {
                          setDeleteError('Please sign out and sign back in cleanly before deleting your account.');
                        } else {
                          setDeleteError(err.message || 'Unable to delete account right now.');
                        }
                      } finally {
                        setDeleteLoading(false);
                      }
                    }}
                    className="border-t border-red-200 dark:border-red-900/50 pt-4 space-y-3 text-xs"
                  >
                    <p className="text-[0.6875rem] text-red-700 dark:text-red-300 font-bold">
                      This action is permanent and removes your profile and active access immediately.
                    </p>
                    {deleteError && (
                      <div className="p-2.5 border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-[0.6875rem]">
                        {deleteError}
                      </div>
                    )}
                    {(auth.currentUser?.providerData || []).some(p => p.providerId === 'password') && (
                      <div>
                        <label htmlFor="delete-account-pw" className="block text-[0.625rem] uppercase font-bold text-gray-500 dark:text-gray-400 mb-1">
                          Confirm Current Password
                        </label>
                        <input
                          id="delete-account-pw"
                          type="password"
                          required
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          placeholder="Enter password to confirm"
                          className="w-full sm:max-w-xs border border-black dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 text-xs outline-none"
                          disabled={deleteLoading}
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={deleteLoading}
                        className="px-4 py-2 bg-red-600 text-white text-[0.625rem] font-bold uppercase tracking-wider hover:bg-red-700 cursor-pointer disabled:opacity-50"
                      >
                        {deleteLoading ? 'Deleting Account…' : 'Confirm Permanent Deletion'}
                      </button>
                      <button
                        type="button"
                        disabled={deleteLoading}
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          setDeletePassword('');
                          setDeleteError('');
                        }}
                        className="px-4 py-2 border border-black dark:border-white/20 text-[0.625rem] font-bold uppercase hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* TAB: COURSES CATALOG & ENROLLED MODULES                    */}
          {/* ---------------------------------------------------------- */}
          {/* ---------------------------------------------------------- */}
          {/* TAB: COURSES CATALOG & ENROLLED MODULES                    */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'courses' && (
            <div className="space-y-6 animate-fadeIn">
              {myAccessibleCourses.length === 0 ? (
                <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 sm:p-14 text-center space-y-5 rounded-xs">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-zinc-800 text-gray-400 dark:text-zinc-500 rounded-full flex items-center justify-center mx-auto border border-black dark:border-white/20">
                    <span className="material-symbols-outlined text-3xl">school</span>
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h3 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-black dark:text-white">
                      You haven't subscribed to any course
                    </h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-mono leading-relaxed">
                      Course curriculum access is assigned manually by the admin team. Once your mentor or administrator grants access to a course, its syllabus, lecture videos, and learning modules will appear here.
                    </p>
                  </div>
                  <div className="pt-2">
                    <div className="inline-flex items-center gap-2 border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 px-4 py-2 text-xs font-mono text-gray-700 dark:text-gray-300">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      <span>Account: <strong className="text-black dark:text-white">{userEmail || 'Aspirant'}</strong></span>
                      <span>•</span>
                      <span>0 Courses Granted</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 sm:space-y-6 transition-colors rounded-xs">
                  <div className="border-b border-black dark:border-white/20 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-xl">school</span>
                        <span>My Subscribed Courses</span>
                      </h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
                        Curriculum packages assigned to your account by administration.
                      </p>
                    </div>
                    <span className="font-mono text-xs bg-black dark:bg-white text-white dark:text-black px-3 py-1 font-bold uppercase self-start sm:self-auto rounded-xs">
                      {myAccessibleCourses.length} Subscribed {myAccessibleCourses.length === 1 ? 'Course' : 'Courses'}
                    </span>
                  </div>

                  {/* Search & Filters */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                      <div className="relative flex-grow min-w-0">
                        <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 text-lg">search</span>
                        <input
                          type="text"
                          value={courseSearch}
                          onChange={(e) => setCourseSearch(e.target.value)}
                          placeholder="Search my subscribed modules..."
                          aria-label="Search courses"
                          className="w-full pl-10 pr-4 py-2 text-xs border border-black dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-xs outline-none"
                        />
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          aria-label="Filter category"
                          className="w-full sm:w-auto bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-zinc-700 px-2.5 sm:px-3 py-2 text-xs font-bold uppercase rounded-xs outline-none cursor-pointer"
                        >
                          <option value="All">Category: All</option>
                          <option value="Quantitative">Quant</option>
                          <option value="Logical Reasoning">LRDI</option>
                          <option value="Verbal Ability">VARC</option>
                          <option value="Mock Tests">Mock Tests</option>
                        </select>
                      </div>
                    </div>

                    {(categoryFilter !== 'All' || courseSearch) && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[0.625rem] font-mono uppercase text-gray-400">Active Filters:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter('All');
                            setCourseSearch('');
                          }}
                          className="text-[0.625rem] font-mono text-black dark:text-white underline uppercase cursor-pointer"
                        >
                          Clear all
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Courses Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 pt-2">
                    {filteredCourses.length === 0 ? (
                      <div className="col-span-full border border-dashed border-black/30 dark:border-white/30 p-8 sm:p-12 text-center bg-[#fafafa] dark:bg-zinc-900 rounded-xs">
                        <span className="material-symbols-outlined text-4xl text-gray-400 mb-2">search_off</span>
                        <h3 className="font-display font-black text-base uppercase text-black dark:text-white">No Courses Match Filters</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1 mb-4">No subscribed courses match your search query.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter('All');
                            setCourseSearch('');
                          }}
                          className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black text-xs font-mono font-bold uppercase cursor-pointer hover:opacity-90 transition-opacity rounded-xs"
                        >
                          Reset Filters
                        </button>
                      </div>
                    ) : (
                      filteredCourses.map((course) => (
                        <article key={course.id || course._id || course.title} className="group border border-black dark:border-white/20 flex flex-col bg-white dark:bg-[#1f1f1f] rounded-xs overflow-hidden hover:translate-y-[-2px] transition-transform">
                          <div className="relative overflow-hidden h-44 sm:h-40 border-b border-black dark:border-white/20 bg-gray-100 dark:bg-zinc-800">
                            <img
                              src={course.image || '/logo.png'}
                              alt={course.title}
                              className="w-full h-full object-cover grayscale transition-transform duration-300 group-hover:scale-105"
                            />
                            {course.tag && (
                              <div className="absolute top-2.5 left-2.5 bg-black text-white px-2 py-0.5 text-[0.5625rem] font-bold tracking-widest uppercase">
                                {course.tag}
                              </div>
                            )}
                            <div className="absolute top-2.5 right-2.5 bg-green-600 text-white px-2 py-0.5 text-[0.5625rem] font-bold tracking-widest uppercase flex items-center gap-1">
                              <span className="material-symbols-outlined text-xs">check</span> Subscribed
                            </div>
                          </div>

                          <div className="p-3.5 sm:p-4 flex flex-col flex-grow justify-between space-y-3">
                            <div>
                              <div className="flex justify-between items-center text-[0.625rem] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                <span>{course.category}</span>
                                <div className="flex items-center gap-0.5">
                                  <span className="material-symbols-outlined text-black dark:text-yellow-400 text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                  <span className="text-black dark:text-white font-mono font-bold">{course.rating || '4.9'}</span>
                                </div>
                              </div>
                              <h3 className="font-display font-black text-sm leading-tight text-black dark:text-white mt-1 line-clamp-2">
                                {course.title}
                              </h3>
                            </div>

                            <div className="space-y-3 pt-1">
                              <div className="flex items-center gap-3 text-[0.625rem] text-gray-500 dark:text-gray-400 font-mono border-t border-gray-100 dark:border-zinc-800 pt-2.5">
                                <div className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[0.8125rem]">schedule</span>
                                  <span>{course.duration || 'Self-Paced'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[0.8125rem]">menu_book</span>
                                  <span>{course.modules || `${(course.sections || []).length} Modules`}</span>
                                </div>
                              </div>

                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() => setPreviewCourse(course)}
                                  className="w-full py-2.5 text-xs font-bold uppercase tracking-wider font-mono bg-black dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity cursor-pointer text-center rounded-xs active:scale-95"
                                >
                                  Access Course Modules ➔
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* TAB: MOCK TESTS & ASSESSMENTS                              */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'mocktest' && (
            <div className="space-y-6 animate-fadeIn">
              {myAccessibleMocks.length === 0 ? (
                <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 sm:p-14 text-center space-y-5 rounded-xs">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-zinc-800 text-gray-400 dark:text-zinc-500 rounded-full flex items-center justify-center mx-auto border border-black dark:border-white/20">
                    <span className="material-symbols-outlined text-3xl">assignment_turned_in</span>
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h3 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-black dark:text-white">
                      You haven't subscribed to any mock test
                    </h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-mono leading-relaxed">
                      Mock test access is assigned manually by the admin team. Once your administrator grants access to a mock test, you will be able to launch the CBT exam and view detailed analysis here.
                    </p>
                  </div>
                  <div className="pt-2">
                    <div className="inline-flex items-center gap-2 border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 px-4 py-2 text-xs font-mono text-gray-700 dark:text-gray-300">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      <span>Account: <strong className="text-black dark:text-white">{userEmail || 'Aspirant'}</strong></span>
                      <span>•</span>
                      <span>0 Mock Tests Granted</span>
                    </div>
                  </div>
                </div>
              ) : (
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 sm:space-y-6 transition-colors rounded-xs">
                <div className="border-b border-black dark:border-white/20 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                      <span className="material-symbols-outlined text-xl">assignment_turned_in</span>
                      <span>CBT Mock Assessments</span>
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
                      Official computer-based test simulations with authentic CAT sectional timers and analysis.
                    </p>
                  </div>
                  <span className="font-mono text-xs bg-black dark:bg-white text-white dark:text-black px-3 py-1 font-bold uppercase self-start sm:self-auto rounded-xs">
                    {myAccessibleMocks.length} {myAccessibleMocks.length === 1 ? 'Test' : 'Tests'} Ready
                  </span>
                </div>

                {/* Search & Filter */}
                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                  <div className="relative flex-grow min-w-0">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 text-lg">search</span>
                    <input
                      type="text"
                      value={mockSearch}
                      onChange={(e) => setMockSearch(e.target.value)}
                      placeholder="Search mock exams..."
                      aria-label="Search mock tests"
                      className="w-full pl-10 pr-4 py-2 text-xs border border-black dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-xs outline-none"
                    />
                  </div>
                  <select
                    value={mockTypeFilter}
                    onChange={(e) => setMockTypeFilter(e.target.value)}
                    aria-label="Filter mock test type"
                    className="w-full sm:w-auto bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-zinc-700 px-3 py-2 text-xs font-bold uppercase rounded-xs outline-none cursor-pointer shrink-0"
                  >
                    <option value="All">All Exams</option>
                    <option value="Full Length">Full Length CBT</option>
                    <option value="Sectional">Sectional Tests</option>
                  </select>
                </div>

                {/* Mocks Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 pt-2">
                  {myAccessibleMocks
                    .filter(m => {
                      const matchesSearch = (m.title || '').toLowerCase().includes(mockSearch.toLowerCase()) ||
                        (m.tag || '').toLowerCase().includes(mockSearch.toLowerCase());
                      let matchesType = true;
                      if (mockTypeFilter === 'Full Length') matchesType = (m.tag || '').toLowerCase().includes('full') || (m.durationMinutes >= 120);
                      else if (mockTypeFilter === 'Sectional') matchesType = (m.tag || '').toLowerCase().includes('sectional') || (m.durationMinutes < 120);
                      return matchesSearch && matchesType;
                    })
                    .map((mock) => {
                      const attempt = (testAttempts || []).find(
                        a => String(a.mockId) === String(mock.id) || a.testTitle?.toLowerCase() === mock.title?.toLowerCase()
                      );

                      return (
                        <div key={mock.id} className="border border-black dark:border-white/20 p-4 sm:p-5 bg-white dark:bg-[#1f1f1f] flex flex-col justify-between space-y-4 hover:translate-y-[-2px] transition-transform rounded-xs">
                          <div>
                            <div className="flex justify-between items-start mb-3">
                              <span className="material-symbols-outlined text-2xl sm:text-3xl text-black dark:text-white">assignment_turned_in</span>
                              <span className="text-[0.5625rem] font-bold border border-black dark:border-white/30 px-2 py-0.5 uppercase font-mono text-black dark:text-white rounded-xs">
                                {mock.tag}
                              </span>
                            </div>
                            <h3 className="font-display font-black text-sm sm:text-base text-black dark:text-white uppercase leading-snug">
                              {mock.title}
                            </h3>
                            <div className="space-y-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono mt-3">
                              <div className="flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-sm">quiz</span>
                                <span>{mock.questionsCount} Questions</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-sm">schedule</span>
                                <span>{mock.durationMinutes} Minutes</span>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-gray-100 dark:border-zinc-800 pt-3 space-y-2">
                            {attempt ? (
                              <>
                                <div className="flex justify-between items-center text-[0.625rem] font-mono font-bold">
                                  <span className="text-green-700 dark:text-green-400 flex items-center gap-1">
                                    <span className="material-symbols-outlined text-xs">check_circle</span> Completed
                                  </span>
                                  <span className="text-black dark:text-white">
                                    Score: {attempt.score ?? 0} pts
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setView('analysis', mock)}
                                    className="border border-black dark:border-white/30 bg-white dark:bg-zinc-900 text-black dark:text-white py-2 font-bold uppercase tracking-wider text-[0.625rem] hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors font-mono cursor-pointer active:scale-95 text-center rounded-xs"
                                  >
                                    Analysis
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setView('pre-test', mock)}
                                    className="bg-black dark:bg-white text-white dark:text-black py-2 font-bold uppercase tracking-wider text-[0.625rem] hover:opacity-90 transition-opacity font-mono cursor-pointer active:scale-95 text-center rounded-xs"
                                  >
                                    Retake
                                  </button>
                                </div>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setView('pre-test', mock)}
                                className="w-full bg-black dark:bg-white text-white dark:text-black py-2.5 font-bold uppercase tracking-wider text-xs hover:opacity-90 transition-opacity font-mono cursor-pointer active:scale-95 text-center flex items-center justify-center gap-2 rounded-xs"
                              >
                                <span>Start Assessment</span>
                                <span className="material-symbols-outlined text-sm">arrow_forward</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* TAB 2: CALENDAR & DEADLINES                                */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'calendar' && (
            <div className="space-y-6 sm:space-y-8 animate-fadeIn">
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 sm:space-y-6 transition-colors rounded-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black dark:border-white/20 pb-4">
                  <div>
                    <h2 className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                      <span className="material-symbols-outlined text-xl">event</span>
                      <span>National CAT 2026 Schedule & Milestones</span>
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
                      Official exam releases, mock testing windows, and live webinar checkpoints.
                    </p>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap gap-1.5 sm:gap-2 font-mono text-[0.6875rem]">
                    {[
                      { id: 'all', label: 'All Dates' },
                      { id: 'alumni', label: 'Alumni AMAs' },
                      { id: 'checkpoint', label: 'Milestones' },
                      { id: 'deadline', label: 'Deadlines' }
                    ].map(f => (
                      <button
                        key={f.id}
                        onClick={() => setCalendarFilter(f.id)}
                        className={`px-3 py-1 border uppercase font-bold transition-colors cursor-pointer rounded-xs ${
                          calendarFilter === f.id 
                            ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white' 
                            : 'bg-white dark:bg-zinc-900 text-black dark:text-white border-black dark:border-white/30 hover:bg-gray-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calendar Timeline List */}
                {eventsLoading ? (
                  <div className="p-12 text-center text-xs font-mono text-gray-500 dark:text-gray-400">
                    Loading live schedule from Firebase Firestore...
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredCalendarEvents.map((evt) => {
                      const isRsvpd = evt.rsvps?.includes(userEmail);
                      const isPending = rsvpPendingId === evt._id;
                      const eventDate = new Date(evt.date);

                      return (
                        <div 
                          key={evt._id || evt.id || `event-${evt.title}`}
                          className="border border-black dark:border-white/20 bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5 hover:border-l-8 hover:border-l-black dark:hover:border-l-white transition-all rounded-xs"
                        >
                          <div className="flex items-start gap-3 sm:gap-4">
                            {/* Date Badge */}
                            <div className="border border-black dark:border-white/30 bg-black dark:bg-white text-white dark:text-black p-2.5 sm:p-3 text-center shrink-0 w-16 sm:w-20 rounded-xs">
                              <span className="text-[0.5625rem] sm:text-[0.625rem] uppercase font-mono block text-gray-300 dark:text-gray-600">
                                {isNaN(eventDate.getTime()) ? 'DATE' : eventDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
                              </span>
                              <span className="font-display font-black text-xl sm:text-2xl leading-none">
                                {isNaN(eventDate.getTime()) ? '24' : eventDate.getDate()}
                              </span>
                            </div>

                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[0.5625rem] font-bold uppercase font-mono px-2 py-0.5 border border-black dark:border-white/30 bg-surface-low dark:bg-zinc-800 text-black dark:text-white rounded-xs">
                                  {evt.category || evt.type}
                                </span>
                                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                                  {evt.time}
                                </span>
                              </div>
                              <h4 className="font-display font-black text-sm sm:text-base uppercase text-black dark:text-white leading-snug">
                                {evt.title}
                              </h4>
                              <p className="text-xs text-gray-600 dark:text-gray-300 font-sans max-w-xl">
                                {evt.description}
                              </p>
                              {evt.speaker?.name && (
                                <p className="text-xs font-mono text-gray-500 dark:text-gray-400">
                                  Host / Advisory: <span className="font-bold text-black dark:text-white">{evt.speaker.name}</span> ({evt.speaker.school || evt.speaker.role})
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Interactive RSVP / Action Controls */}
                          <div className="flex flex-row flex-wrap sm:flex-nowrap md:flex-col gap-2 shrink-0 w-full md:w-auto">
                            {evt.type === 'alumni' && (
                              <button
                                onClick={() => handleRsvp(evt._id)}
                                disabled={isPending}
                                className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold uppercase font-mono border transition-colors cursor-pointer rounded-xs text-center ${
                                  isRsvpd
                                    ? 'bg-green-700 text-white border-green-800 hover:bg-red-700 hover:border-red-800'
                                    : 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white hover:opacity-90'
                                }`}
                              >
                                {isPending ? 'Syncing...' : isRsvpd ? 'Seat Reserved ✓ (Cancel)' : 'Reserve Seat'}
                              </button>
                            )}

                            {evt.meetLink && (
                              <a
                                href={evt.meetLink}
                                target="_blank"
                                rel="noreferrer"
                                className="flex-1 sm:flex-initial px-4 py-2 text-xs font-bold uppercase font-mono border border-black dark:border-white/30 bg-white dark:bg-zinc-900 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-black dark:text-white text-center transition-colors rounded-xs"
                              >
                                Open Room ➔
                              </a>
                            )}

                            {/* Google Calendar Link */}
                            <a
                              href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(evt.title)}&dates=${evt.date.replace(/-/g, '')}T133000Z/${evt.date.replace(/-/g, '')}T150000Z&details=${encodeURIComponent(evt.description || '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 sm:flex-initial px-3 py-1.5 text-[0.625rem] font-bold uppercase font-mono border border-gray-300 dark:border-zinc-700 text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:border-black dark:hover:border-white text-center transition-colors rounded-xs"
                            >
                              + Add to GCal
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* TAB 3: IIM ALUMNI MEET & MENTORSHIP                        */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'alumni' && (
            <div className="space-y-6 sm:space-y-8 animate-fadeIn">
              {/* Hero Banner */}
              <div className="border border-black dark:border-white/20 bg-black dark:bg-[#181818] text-white p-5 sm:p-8 space-y-3 transition-colors rounded-xs">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-yellow-400 text-lg sm:text-xl">workspace_premium</span>
                  <span className="text-[0.625rem] font-mono uppercase tracking-widest text-yellow-400 font-bold">
                    Direct IIM Mentorship Portal
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight">
                  IIM Alumni AMA & Strategy Network
                </h2>
                <p className="text-xs sm:text-sm text-gray-300 dark:text-gray-400 font-sans max-w-2xl leading-relaxed">
                  Engage directly with scholars from IIM Ahmedabad, Bangalore, Calcutta, Lucknow, Kozhikode, and Indore. 
                  Gain verified section strategies, option elimination techniques, and GD-PI admission blueprints.
                </p>
              </div>

              {/* Sessions Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
                {alumniEvents.map((session) => {
                  const isRsvpd = session.rsvps?.includes(userEmail);
                  const isPending = rsvpPendingId === session._id;

                  return (
                    <div 
                      key={session._id || session.id || `alumni-${session.title}`}
                      className="border border-black dark:border-white/20 bg-white dark:bg-[#1f1f1f] p-4 sm:p-6 flex flex-col justify-between space-y-4 sm:space-y-5 rounded-xs hover:shadow-lg transition-shadow"
                    >
                      <div className="space-y-4">
                        {/* Speaker Banner Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 sm:w-12 sm:h-12 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-black text-sm sm:text-base border border-black dark:border-white shrink-0 rounded-xs">
                              {session.speaker?.avatarInitials || 'IM'}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-display font-black text-sm sm:text-base uppercase leading-tight text-black dark:text-white truncate">
                                {session.speaker?.name}
                              </h4>
                              <p className="text-[0.6875rem] font-mono text-gray-500 dark:text-gray-400 truncate">{session.speaker?.role}</p>
                            </div>
                          </div>
                          <span className="text-[0.5625rem] font-bold font-mono border border-black dark:border-white/30 bg-yellow-100 dark:bg-yellow-950/50 text-black dark:text-yellow-400 px-2 py-0.5 uppercase tracking-wider shrink-0 rounded-xs">
                            {session.speaker?.school}
                          </span>
                        </div>

                        {/* Verified Percentile & Batch Badges */}
                        <div className="flex flex-wrap gap-1.5 sm:gap-2 font-mono text-[0.625rem]">
                          <span className="bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 font-bold rounded-xs">
                            {session.speaker?.catScore || '99+ %ile'}
                          </span>
                          <span className="border border-gray-300 dark:border-zinc-700 px-2 py-0.5 text-gray-600 dark:text-gray-400 rounded-xs">
                            {session.speaker?.batch || 'IIM Scholar'}
                          </span>
                          <span className="border border-black dark:border-white/30 px-2 py-0.5 font-bold uppercase text-black dark:text-white rounded-xs">
                            {session.category}
                          </span>
                        </div>

                        {/* Topic Title & Description */}
                        <div>
                          <h3 className="font-display font-bold text-sm uppercase text-black dark:text-white leading-snug">
                            {session.title}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-gray-300 font-sans mt-2 line-clamp-3 leading-relaxed">
                            {session.description}
                          </p>
                        </div>

                        {/* Schedule Metadata */}
                        <div className="border-t border-gray-200 dark:border-zinc-800 pt-3 flex items-center justify-between text-xs font-mono text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm">calendar_month</span>
                            <span>{session.date}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm">schedule</span>
                            <span>{session.time}</span>
                          </div>
                        </div>
                      </div>

                      {/* CTA Buttons */}
                      <div className="space-y-2 pt-2 border-t border-black dark:border-white/20">
                        <button
                          onClick={() => handleRsvp(session._id)}
                          disabled={isPending}
                          className={`w-full py-2.5 text-xs font-bold uppercase font-mono tracking-widest border transition-colors cursor-pointer rounded-xs ${
                            isRsvpd
                              ? 'bg-green-700 text-white border-green-800 hover:bg-red-700 hover:border-red-800'
                              : 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white hover:opacity-90 active:scale-95'
                          }`}
                        >
                          {isPending ? 'Syncing...' : isRsvpd ? 'Seat Reserved ✓ (Click to Cancel)' : 'Reserve Free Seat'}
                        </button>

                        {session.meetLink && (
                          <a
                            href={session.meetLink}
                            target="_blank"
                            rel="noreferrer"
                            className="block w-full py-2 text-xs font-bold uppercase font-mono tracking-widest border border-black dark:border-white/30 bg-white dark:bg-zinc-900 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-black dark:text-white text-center transition-colors rounded-xs"
                          >
                            Join Live Room ➔
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recorded Sessions Section */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 transition-colors rounded-xs">
                <h3 className="font-display font-black text-base sm:text-lg uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl">play_circle</span>
                  <span>Previous Masterclass Archives</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
                  <div className="border border-black dark:border-white/20 p-4 bg-surface-low dark:bg-zinc-900 space-y-2 rounded-xs">
                    <span className="text-[0.5625rem] font-bold uppercase bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 rounded-xs">Recording</span>
                    <h4 className="font-display font-bold uppercase text-black dark:text-white text-xs leading-snug">
                      IIM-A Quant Sprint: Solving 14 Questions in 40 Minutes
                    </h4>
                    <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">Mentor: Arjun Sethi (IIM Ahmedabad PGP 2021)</p>
                    <button 
                      onClick={() => alert('Launching masterclass archive playback...')}
                      className="text-xs font-bold uppercase underline hover:text-gray-600 dark:hover:text-gray-300 text-black dark:text-white block pt-1 cursor-pointer"
                    >
                      Watch Session (82 mins) ➔
                    </button>
                  </div>

                  <div className="border border-black dark:border-white/20 p-4 bg-surface-low dark:bg-zinc-900 space-y-2 rounded-xs">
                    <span className="text-[0.5625rem] font-bold uppercase bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 rounded-xs">Recording</span>
                    <h4 className="font-display font-bold uppercase text-black dark:text-white text-xs leading-snug">
                      IIM-B RC Decoded: Philosophy, Art & Psychology Passages
                    </h4>
                    <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">Mentor: Meera Nair (IIM Bangalore PGP 2022)</p>
                    <button 
                      onClick={() => alert('Launching masterclass archive playback...')}
                      className="text-xs font-bold uppercase underline hover:text-gray-600 dark:hover:text-gray-300 text-black dark:text-white block pt-1 cursor-pointer"
                    >
                      Watch Session (74 mins) ➔
                    </button>
                  </div>

                  <div className="border border-black dark:border-white/20 p-4 bg-surface-low dark:bg-zinc-900 space-y-2 rounded-xs">
                    <span className="text-[0.5625rem] font-bold uppercase bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 rounded-xs">Recording</span>
                    <h4 className="font-display font-bold uppercase text-black dark:text-white text-xs leading-snug">
                      IIM-C LRDI Strategy: Selection vs Execution Breakdown
                    </h4>
                    <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">Mentor: Varun Rao (IIM Calcutta PGP 2020)</p>
                    <button 
                      onClick={() => alert('Launching masterclass archive playback...')}
                      className="text-xs font-bold uppercase underline hover:text-gray-600 dark:hover:text-gray-300 text-black dark:text-white block pt-1 cursor-pointer"
                    >
                      Watch Session (90 mins) ➔
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* TAB 4: LEADERBOARD (ADMIN RESTRICTED)                     */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'leaderboard' && isUserAdmin && (
            <div className="space-y-6 sm:space-y-8 animate-fadeIn">
              {/* Podium Highlight for Top 3 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {/* 2nd Place */}
                <div className="border border-black dark:border-white/20 bg-white dark:bg-[#1f1f1f] p-4 sm:p-6 order-2 md:order-1 text-center space-y-3 transition-colors rounded-xs">
                  <span className="inline-block px-3 py-1 bg-gray-200 dark:bg-zinc-800 border border-black dark:border-white/20 font-mono font-black text-xs uppercase text-black dark:text-white rounded-xs">
                    🥈 Rank #2 // Silver
                  </span>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto bg-gray-100 dark:bg-zinc-800 border-2 border-black dark:border-white/30 flex items-center justify-center font-display font-black text-xl text-black dark:text-white rounded-xs">
                    {leaderboard[1]?.name ? leaderboard[1].name.slice(0, 2).toUpperCase() : '02'}
                  </div>
                  <h3 className="font-display font-black text-base uppercase truncate text-black dark:text-white">
                    {leaderboard[1]?.name || 'Pending Mock'}
                  </h3>
                  <div className="flex justify-center items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-black dark:text-white">{leaderboard[1]?.percentage || 0}% Cumulative</span>
                    <span className={`px-1.5 py-0.2 border text-[0.625rem] font-bold rounded-xs ${
                      (leaderboard[1]?.improvementRate || 0) >= 0 ? 'bg-green-100 dark:bg-green-950/60 text-green-800 dark:text-green-300 border-green-400' : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-400'
                    }`}>
                      Δ {leaderboard[1]?.improvementText || 'Baseline'}
                    </span>
                  </div>
                  <p className="text-[0.625rem] font-mono text-gray-400">
                    {leaderboard[1]?.percentile ? `${leaderboard[1].percentile}%ile` : '--'} • Total: {leaderboard[1]?.score || 0}/{leaderboard[1]?.maxScore || 198} pts ({leaderboard[1]?.totalAttempts || 1} Mocks)
                  </p>
                </div>

                {/* 1st Place Gold */}
                <div className="border-2 border-black dark:border-white/40 bg-black dark:bg-[#181818] text-white p-5 sm:p-6 order-1 md:order-2 text-center space-y-3 shadow-xl transition-colors rounded-xs">
                  <span className="inline-block px-3 py-1 bg-yellow-400 text-black border border-yellow-500 font-mono font-black text-xs uppercase rounded-xs">
                    👑 Rank #1 // Gold
                  </span>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-white text-black border-2 border-yellow-400 flex items-center justify-center font-display font-black text-xl sm:text-2xl rounded-xs">
                    {leaderboard[0]?.name ? leaderboard[0].name.slice(0, 2).toUpperCase() : '01'}
                  </div>
                  <h3 className="font-display font-black text-base sm:text-lg uppercase truncate text-yellow-300">
                    {leaderboard[0]?.name || 'Top Aspirant'}
                  </h3>
                  <div className="flex justify-center items-center gap-2 font-mono text-xs sm:text-sm">
                    <span className="font-bold text-yellow-400">{leaderboard[0]?.percentage || 0}% Cumulative</span>
                    <span className="px-2 py-0.5 border text-[0.625rem] font-bold bg-green-900 text-green-300 border-green-500 rounded-xs">
                      Δ {leaderboard[0]?.improvementText || 'Baseline'}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-gray-400">
                    {leaderboard[0]?.percentile ? `${leaderboard[0].percentile}%ile` : '99.9%ile'} • Total: {leaderboard[0]?.score || 0}/{leaderboard[0]?.maxScore || 198} pts ({leaderboard[0]?.totalAttempts || 1} Mocks) • Accuracy: {leaderboard[0]?.accuracy || 0}%
                  </p>
                </div>

                {/* 3rd Place */}
                <div className="border border-black dark:border-white/20 bg-white dark:bg-[#1f1f1f] p-4 sm:p-6 order-3 text-center space-y-3 transition-colors rounded-xs">
                  <span className="inline-block px-3 py-1 bg-amber-100 dark:bg-amber-950/60 border border-black dark:border-white/20 font-mono font-black text-xs uppercase text-black dark:text-amber-300 rounded-xs">
                    🥉 Rank #3 // Bronze
                  </span>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto bg-amber-50 dark:bg-zinc-800 border-2 border-black dark:border-white/30 flex items-center justify-center font-display font-black text-xl text-black dark:text-white rounded-xs">
                    {leaderboard[2]?.name ? leaderboard[2].name.slice(0, 2).toUpperCase() : '03'}
                  </div>
                  <h3 className="font-display font-black text-base uppercase truncate text-black dark:text-white">
                    {leaderboard[2]?.name || 'Pending Mock'}
                  </h3>
                  <div className="flex justify-center items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-black dark:text-white">{leaderboard[2]?.percentage || 0}% Cumulative</span>
                    <span className={`px-1.5 py-0.2 border text-[0.625rem] font-bold rounded-xs ${
                      (leaderboard[2]?.improvementRate || 0) >= 0 ? 'bg-green-100 dark:bg-green-950/60 text-green-800 dark:text-green-300 border-green-400' : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-400'
                    }`}>
                      Δ {leaderboard[2]?.improvementText || 'Baseline'}
                    </span>
                  </div>
                  <p className="text-[0.625rem] font-mono text-gray-400">
                    {leaderboard[2]?.percentile ? `${leaderboard[2].percentile}%ile` : '--'} • Total: {leaderboard[2]?.score || 0}/{leaderboard[2]?.maxScore || 198} pts ({leaderboard[2]?.totalAttempts || 1} Mocks)
                  </p>
                </div>
              </div>

              {/* Personal Rank Banner */}
              {myRank && (
                <div className="border border-black dark:border-white/20 bg-yellow-50 dark:bg-yellow-950/30 p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 font-mono text-xs transition-colors rounded-xs">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-yellow-700 dark:text-yellow-400 text-2xl shrink-0">military_tech</span>
                    <div>
                      <p className="font-bold text-black dark:text-white uppercase">Your Current Standings</p>
                      <p className="text-gray-600 dark:text-gray-300">You are currently ranked <span className="font-bold text-black dark:text-white">#{myRank}</span> out of {leaderboard.length} aspirants nationwide based on Cumulative Multi-Mock Score & Improvement.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('mocktest')}
                    className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 uppercase font-bold text-[0.6875rem] hover:opacity-90 transition-opacity shrink-0 cursor-pointer rounded-xs self-stretch sm:self-auto text-center"
                  >
                    Take Mock to Improve Rank ➔
                  </button>
                </div>
              )}

              {/* Main Table */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 transition-colors rounded-xs">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 border-b border-black dark:border-white/20 pb-4">
                  <div>
                    <h3 className="font-display font-black text-base sm:text-lg uppercase tracking-tight text-black dark:text-white">
                      All-India Aspirant Leaderboard
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">Live database rankings calculated across cumulative mock test attempts and trajectory progress.</p>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <input
                      type="text"
                      placeholder="Search aspirant..."
                      aria-label="Search aspirant"
                      value={leaderboardSearch}
                      onChange={(e) => setLeaderboardSearch(e.target.value)}
                      className="border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white px-3 py-1.5 text-xs font-mono w-full sm:w-60 focus:outline-none rounded-xs"
                    />
                    <button
                      type="button"
                      onClick={fetchLeaderboard}
                      disabled={leaderboardLoading}
                      title="Refresh Standings"
                      aria-label="Refresh Standings"
                      className="border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-black dark:text-white p-2 transition-colors cursor-pointer rounded-xs shrink-0"
                    >
                      <span className="material-symbols-outlined text-sm">refresh</span>
                    </button>
                  </div>
                </div>

                {leaderboardLoading ? (
                  <div className="p-12 text-center text-xs font-mono text-gray-500 dark:text-gray-400">
                    Syncing live cumulative leaderboard from database...
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                    <div className="md:hidden text-[0.625rem] font-mono text-gray-400 dark:text-gray-500 pb-2 flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs">swipe</span>
                      <span>Swipe table horizontally to view full metrics</span>
                    </div>
                    <table className="w-full text-left font-mono text-xs border-collapse whitespace-nowrap min-w-[720px]">
                      <thead>
                        <tr className="border-b-2 border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 text-[0.625rem] text-gray-600 dark:text-gray-400 uppercase tracking-widest">
                          <th className="p-3">Rank</th>
                          <th className="p-3">Aspirant</th>
                          <th className="p-3">Cohort</th>
                          <th className="p-3">Mocks Attempted & Benchmark</th>
                          <th className="p-3 text-right">Cumulative Score</th>
                          <th className="p-3 text-right">Avg %</th>
                          <th className="p-3 text-center">Trajectory / Progress</th>
                          <th className="p-3 text-right">Avg Accuracy</th>
                          <th className="p-3 text-right">Percentile</th>
                          <th className="p-3 text-right">Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                        {filteredLeaderboard.map((row) => {
                          const isMe = row.email?.toLowerCase() === userEmail;
                          const isPositive = (row.improvementRate || 0) > 0;
                          const isNegative = (row.improvementRate || 0) < 0;
                          const isRowAdmin = Boolean(row.isAdmin || row.badge === 'Administrator');

                          return (
                            <tr 
                              key={`lead-${row.rank}-${row.email}`} 
                              className={`transition-colors ${
                                isMe 
                                  ? 'bg-yellow-50 dark:bg-yellow-950/30 font-bold border-l-4 border-l-black dark:border-l-yellow-400' 
                                  : 'hover:bg-gray-50 dark:hover:bg-zinc-800/50'
                              }`}
                            >
                              <td className="p-3 font-bold text-black dark:text-white">
                                {row.rank === 1 ? '🥇 #1' : row.rank === 2 ? '🥈 #2' : row.rank === 3 ? '🥉 #3' : `#${row.rank}`}
                              </td>
                              <td className="p-3">
                                <div className="font-bold text-black dark:text-white uppercase flex items-center gap-1.5">
                                  <span>{row.name}</span>
                                  {isMe && <span className="text-[0.5625rem] bg-black dark:bg-white text-white dark:text-black px-1.5 py-0.2">YOU</span>}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[0.625rem] text-gray-400">{row.email}</span>
                                  <span className="text-[0.5625rem] bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 px-1 rounded-xs border border-gray-200 dark:border-zinc-700">
                                    {row.totalAttempts} Mock{row.totalAttempts !== 1 ? 's' : ''}
                                  </span>
                                </div>
                              </td>
                              <td className="p-3 text-gray-600 dark:text-gray-400">{row.targetExam}</td>
                              <td className="p-3 text-gray-600 dark:text-gray-400 truncate max-w-[11.25rem]" title={row.testTitle}>{row.testTitle}</td>
                              <td className="p-3 text-right font-bold text-black dark:text-white">
                                <div>{row.score}/{row.maxScore}</div>
                                <div className="text-[0.5625rem] text-gray-400 font-normal">Avg: {row.avgScore} pts</div>
                              </td>
                              <td className="p-3 text-right font-black text-black dark:text-white">
                                {row.percentage || 0}%
                              </td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-0.5 border text-[0.625rem] font-bold ${
                                  isPositive 
                                    ? 'bg-green-100 dark:bg-green-950/60 text-green-800 dark:text-green-300 border-green-400' 
                                    : isNegative 
                                    ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-400' 
                                    : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 border-gray-300 dark:border-zinc-700'
                                }`}>
                                  {isPositive ? `▲ ${row.improvementText}` : isNegative ? `▼ ${row.improvementText}` : (row.improvementText || 'Baseline')}
                                </span>
                              </td>
                              <td className="p-3 text-right text-black dark:text-white">{row.accuracy}%</td>
                              <td className="p-3 text-right font-bold text-green-700 dark:text-green-400">{row.percentile}%ile</td>
                              <td className="p-3 text-right">
                                <span className={`text-[0.5625rem] font-bold uppercase px-2 py-0.5 border ${
                                  isRowAdmin
                                    ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white'
                                    : 'bg-surface-low dark:bg-zinc-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-zinc-700'
                                }`}>
                                  {isRowAdmin ? 'Administrator' : 'Student'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* TAB 5: DIAGNOSTIC ANALYTICS & TELEMETRY                    */}
          {/* ---------------------------------------------------------- */}
          {activeTab === 'analytics' && (
            <div className="space-y-6 sm:space-y-8 animate-fadeIn">
              {/* Sectional Performance Cards */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 sm:space-y-6 transition-colors rounded-xs">
                <div className="border-b border-black dark:border-white/20 pb-3">
                  <h2 className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined">query_stats</span>
                    <span>Diagnostic Sectional Breakdown</span>
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
                    Telemetry metrics calculated from mock test CBT submissions.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 font-mono">
                  {/* VARC Card */}
                  <div className="border border-black dark:border-white/20 p-4 sm:p-5 space-y-3 sm:space-y-4 bg-surface-low dark:bg-zinc-900 rounded-xs">
                    <div className="flex justify-between items-start">
                      <h4 className="font-display font-black text-sm uppercase text-black dark:text-white">VARC Section</h4>
                      <span className="text-[0.5625rem] font-bold border border-black dark:border-white/30 px-2 py-0.5 bg-white dark:bg-black text-black dark:text-white uppercase">
                        Section 01
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1 font-bold text-black dark:text-white">
                        <span>Accuracy Index</span>
                        <span>{testAttempts.length > 0 ? `${averageAccuracy + 4}%` : '82%'}</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-zinc-700 h-2 border border-black dark:border-white/20">
                        <div className="bg-black dark:bg-white h-full" style={{ width: `${testAttempts.length > 0 ? averageAccuracy + 4 : 82}%` }}></div>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-300 dark:border-zinc-800 pt-3">
                      <div className="flex justify-between">
                        <span>Passage Reading:</span>
                        <span className="font-bold text-black dark:text-white">280 WPM</span>
                      </div>
                      <div className="flex justify-between">
                        <span>RC Accuracy:</span>
                        <span className="font-bold text-green-700 dark:text-green-400">86%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Parajumbles:</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">67% (Review)</span>
                      </div>
                    </div>
                  </div>

                  {/* DILR Card */}
                  <div className="border border-black dark:border-white/20 p-4 sm:p-5 space-y-3 sm:space-y-4 bg-surface-low dark:bg-zinc-900 rounded-xs">
                    <div className="flex justify-between items-start">
                      <h4 className="font-display font-black text-sm uppercase text-black dark:text-white">DILR Section</h4>
                      <span className="text-[0.5625rem] font-bold border border-black dark:border-white/30 px-2 py-0.5 bg-white dark:bg-black text-black dark:text-white uppercase">
                        Section 02
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1 font-bold text-black dark:text-white">
                        <span>Accuracy Index</span>
                        <span>{testAttempts.length > 0 ? `${averageAccuracy - 2}%` : '78%'}</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-zinc-700 h-2 border border-black dark:border-white/20">
                        <div className="bg-black dark:bg-white h-full" style={{ width: `${testAttempts.length > 0 ? averageAccuracy - 2 : 78}%` }}></div>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-300 dark:border-zinc-800 pt-3">
                      <div className="flex justify-between">
                        <span>Sets Solved / Mock:</span>
                        <span className="font-bold text-black dark:text-white">2.4 / 4 Sets</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Set Selection Time:</span>
                        <span className="font-bold text-black dark:text-white">4.5 mins</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Matrix Matching:</span>
                        <span className="font-bold text-green-700 dark:text-green-400">92% High</span>
                      </div>
                    </div>
                  </div>

                  {/* QA Card */}
                  <div className="border border-black dark:border-white/20 p-4 sm:p-5 space-y-3 sm:space-y-4 bg-surface-low dark:bg-zinc-900 rounded-xs">
                    <div className="flex justify-between items-start">
                      <h4 className="font-display font-black text-sm uppercase text-black dark:text-white">QA Section</h4>
                      <span className="text-[0.5625rem] font-bold border border-black dark:border-white/30 px-2 py-0.5 bg-white dark:bg-black text-black dark:text-white uppercase">
                        Section 03
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1 font-bold text-black dark:text-white">
                        <span>Accuracy Index</span>
                        <span>{testAttempts.length > 0 ? `${averageAccuracy}%` : '85%'}</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-zinc-700 h-2 border border-black dark:border-white/20">
                        <div className="bg-black dark:bg-white h-full" style={{ width: `${testAttempts.length > 0 ? averageAccuracy : 85}%` }}></div>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-300 dark:border-zinc-800 pt-3">
                      <div className="flex justify-between">
                        <span>Arithmetic:</span>
                        <span className="font-bold text-green-700 dark:text-green-400">94% Master</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Algebra:</span>
                        <span className="font-bold text-black dark:text-white">81% Strong</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Geometry & Mensuration:</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">62% (Focus)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual Score Trajectory Trend (Bar / Progression Chart) */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-6 space-y-4 font-mono transition-colors rounded-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-black dark:border-white/20 pb-3">
                  <h3 className="font-display font-black text-base uppercase text-black dark:text-white">
                    Historical Percentile Progression
                  </h3>
                  <span className="text-[0.625rem] text-gray-500 dark:text-gray-400 uppercase">
                    Trajectory across attempts
                  </span>
                </div>

                <div className="relative h-48 w-full bg-surface-low dark:bg-zinc-900 border border-black dark:border-white/20 p-3 sm:p-4 flex items-end justify-between gap-2 sm:gap-4 overflow-x-auto rounded-xs no-scrollbar">
                  {recentTestAttempts.length > 0 ? (
                    [...recentTestAttempts].reverse().map((att, i) => {
                      const perc = Number(att.percentile) || 50;
                      return (
                        <div key={att.id || `chart-${att.testTitle || 'mock'}-${att.date || att.score || i}`} className="min-w-[56px] sm:min-w-0 flex-1 flex flex-col items-center gap-1.5 sm:gap-2 h-full justify-end">
                          <span className="text-[0.625rem] font-bold text-black dark:text-white">{perc}%ile</span>
                          <div 
                            className="w-full max-w-[3rem] bg-black dark:bg-white transition-colors hover:bg-yellow-400 dark:hover:bg-yellow-400 rounded-xs"
                            style={{ height: `${Math.max(15, (perc / 100) * 120)}px` }}
                          ></div>
                          <span className="text-[0.5625rem] text-gray-500 dark:text-gray-400 truncate w-full text-center">
                            Mock {i + 1}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-center text-xs text-gray-400 space-y-2">
                      <p>No historical attempts recorded yet.</p>
                      <p className="text-[0.625rem]">Complete your first mock test to generate live performance curves.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Actionable Strategy Advice */}
              <div className="border border-black dark:border-white/20 bg-black dark:bg-[#181818] text-white p-4 sm:p-6 space-y-3 font-mono transition-colors rounded-xs">
                <div className="flex items-center gap-2 text-yellow-400">
                  <span className="material-symbols-outlined">lightbulb</span>
                  <span className="text-xs font-bold uppercase tracking-widest">Algorithmic Recommendations</span>
                </div>
                <ul className="space-y-2 text-xs text-gray-300 dark:text-gray-400 list-disc list-inside">
                  <li><strong className="text-white">DILR Pacing:</strong> Dedicate the first 3.5 minutes to skimming all 4 caselets. Rank them by familiarity before solving.</li>
                  <li><strong className="text-white">Geometry Remediation:</strong> Target Circles, Triangles, and Coordinate Geometry theorem revisions.</li>
                  <li><strong className="text-white">VARC Negative Avoidance:</strong> Skip ambiguous Summary questions where 2 options seem equally plausible.</li>
                </ul>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Course Syllabus Preview Modal */}
      {previewCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs font-mono">
          <div className="bg-white dark:bg-[#181818] border-2 border-black dark:border-white/30 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 shadow-2xl animate-fadeIn rounded-xs">
            <div className="flex justify-between items-start border-b border-black dark:border-white/20 pb-4">
              <div className="pr-4">
                <span className="text-[0.625rem] font-bold uppercase tracking-widest bg-black dark:bg-white text-white dark:text-black px-2 py-0.5">
                  {previewCourse.category}
                </span>
                <h3 className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-black dark:text-white mt-2">
                  {previewCourse.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {previewCourse.duration || '6 Months'} • {previewCourse.modules || `${(previewCourse.sections || []).length} Modules`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCourse(null)}
                aria-label="Close modal"
                className="border border-black dark:border-white/30 p-1 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-sm block">close</span>
              </button>
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-sm uppercase text-black dark:text-white">Curriculum Outline</h4>
              <div className="space-y-2">
                {(previewCourse.sections && previewCourse.sections.length > 0) ? (
                  previewCourse.sections.map((section, sIdx) => (
                    <div key={sIdx} className="border border-black dark:border-white/20 p-3 bg-surface-low dark:bg-zinc-900 rounded-xs">
                      <div className="font-bold text-xs text-black dark:text-white flex justify-between items-center gap-2">
                        <span className="truncate">Module {sIdx + 1}: {section.title || section.name || (typeof section === 'string' ? section : `Module ${sIdx+1}`)}</span>
                        <span className="text-gray-500 dark:text-gray-400 shrink-0">{section.lessons ? `${section.lessons.length} Lectures` : ''}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-gray-500 dark:text-gray-400 border border-black dark:border-white/20 p-4 bg-surface-low dark:bg-zinc-900 rounded-xs">
                    <p>Comprehensive syllabus covering foundational concepts, advanced drills, and speed mastery techniques designed by top IIM alumni.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-t border-black dark:border-white/20 pt-4">
              <div>
                <span className="text-xs font-bold text-green-700 dark:text-green-400 uppercase flex items-center gap-1 font-mono">
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  <span>Active Curriculum Access</span>
                </span>
                <span className="text-[0.625rem] text-gray-500 dark:text-gray-400 font-mono">Granted by administration</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setPreviewCourse(null)}
                  className="w-full sm:w-auto px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer text-center rounded-xs font-mono"
                >
                  Close & Continue Learning
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
