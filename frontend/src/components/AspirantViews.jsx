import React, { useState, useEffect, useRef } from 'react';
import LocalAuthCard from './LocalAuthCard.jsx';
import StudentDashboard from './StudentDashboard.jsx';
import ExamWatermark from './ExamWatermark.jsx';
import ScreenShield from './ScreenShield.jsx';
import { checkIsApprovedAdmin, isMockGranted } from '../utils/adminUtils.js';
// These were the clerk functionality
// import { SignIn, SignUp, useUser } from '@clerk/clerk-react';

// These were the clerk functionality
// const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
// const isClerkEnabled = Boolean(
//   clerkPublishableKey &&
//   clerkPublishableKey.startsWith('pk_') &&
//   !clerkPublishableKey.includes('enabled-kodiak')
// );
const isClerkEnabled = false;

// These were the clerk functionality
// const useOptionalUser = isClerkEnabled
//   ? useUser
//   : () => ({ isSignedIn: false, isLoaded: true });
const useOptionalUser = () => ({ isSignedIn: false, isLoaded: true });

const formatTime = (totalSecs) => {
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function AspirantViews({
  view,
  setView,
  courses,
  mocks,
  students,
  activities,
  setActivities,
  selectedCourse,
  setSelectedCourse,
  activeMock,
  setActiveMock,
  onStartExam,
  onOpenCalculator,
  onEnrollCourse,
  currentUser,
  authLoading,
  onLocalSignIn,
  onLocalSignOut,
  testAttempts,
  recordAttempt
}) {
  const { isSignedIn, isLoaded } = useOptionalUser();

  // Catalog State & Authentication Check
  const userEmail = (currentUser && currentUser.email) ? currentUser.email : null;
  const isUserSignedIn = Boolean(userEmail);
  const studentRecord = (students && userEmail) ? students.find(s => s.email && s.email.toLowerCase() === userEmail.toLowerCase()) : null;
  const userEnrolledCourses = (studentRecord && studentRecord.enrolledCourses) 
    || (currentUser && currentUser.enrolledCourses) 
    || [];
  const isCourseEnrolled = (courseTitle) => {
    if (!isUserSignedIn) return false;
    return userEnrolledCourses.some(c => c && typeof c === 'string' && c.toLowerCase().trim() === (courseTitle || '').toLowerCase().trim());
  };
  const isUserAdmin = checkIsApprovedAdmin(currentUser, isUserSignedIn);
  const userEnrolledMocks = (studentRecord && studentRecord.enrolledMocks)
    || (currentUser && currentUser.enrolledMocks)
    || [];
  const isMockAllowed = (mock) => {
    if (!isUserSignedIn || !mock) return false;
    if (isUserAdmin) return true;
    return isMockGranted(mock, userEnrolledMocks);
  };
  const activeMockAllowed = isMockAllowed(activeMock);

  const [courseSearch, setCourseSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priceFilter, setPriceFilter] = useState("All");
  const [activeFilters, setActiveFilters] = useState(["All Courses", "6 Months"]);
  const [checkRules, setCheckRules] = useState(false);
  const [checkTerms, setCheckTerms] = useState(false);
  const [mobileExamTab, setMobileExamTab] = useState("question");
  // These were the clerk functionality
  // const [useLocalAuth, setUseLocalAuth] = useState(!isClerkEnabled);

  // Derive sections array for active mock
  const activeSections = React.useMemo(() => {
    if (!activeMock) return [];
    if (activeMock.sections && activeMock.sections.length > 0) {
      return activeMock.sections;
    }
    const varc = (activeMock.questions || []).filter(q => !q.section || q.section === "Verbal Ability");
    const lrdi = (activeMock.questions || []).filter(q => q.section === "LR DI");
    const quant = (activeMock.questions || []).filter(q => q.section === "Quant");
    const secs = [];
    if (varc.length > 0) secs.push({ id: "sec-varc", title: "Verbal Ability", timeLimitMinutes: 40, positiveMarks: 3, negativeMarks: 1, questions: varc });
    if (lrdi.length > 0) secs.push({ id: "sec-lrdi", title: "LR DI", timeLimitMinutes: 40, positiveMarks: 3, negativeMarks: 1, questions: lrdi });
    if (quant.length > 0) secs.push({ id: "sec-qa", title: "Quant", timeLimitMinutes: 40, positiveMarks: 3, negativeMarks: 1, questions: quant });
    
    if (secs.length === 0 && activeMock.questions) {
      secs.push({ id: "sec-all", title: "Verbal Ability", timeLimitMinutes: 40, positiveMarks: 3, negativeMarks: 1, questions: activeMock.questions });
    }
    return secs;
  }, [activeMock]);

  // Live Exam State
  const [currentSectionIndex, setCurrentQuestionSectionIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [savedAnswers, setSavedAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});
  const [visitedQuestions, setVisitedQuestions] = useState({});
  const [showQuestionPaper, setShowQuestionPaper] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [isPassageCollapsed, setIsPassageCollapsed] = useState(false);
  const [questionTimeSpent, setQuestionTimeSpent] = useState({});
  const [sectionEndsAt, setSectionEndsAt] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(2400);
  const [flashWarning, setFlashWarning] = useState("");
  const handleSubmitTestRef = useRef(null);

  // Auto-dismiss flash warning with guaranteed timer cleanup
  useEffect(() => {
    if (!flashWarning) return;
    const timer = setTimeout(() => {
      setFlashWarning("");
    }, 5000);
    return () => clearTimeout(timer);
  }, [flashWarning]);

  const currentSection = activeSections[currentSectionIndex] || activeSections[0] || { title: "Verbal Ability", questions: [] };
  const currentQuestions = currentSection.questions || [];
  const currentQ = currentQuestions[currentQuestionIndex];

  const getQuestionStatus = (q, idx) => {
    const isSaved = Boolean(savedAnswers[q?.id]);
    const isMarked = Boolean(markedForReview[q?.id]);
    const isVisited = Boolean(visitedQuestions[q?.id]) || idx === currentQuestionIndex || isSaved || isMarked;

    if (isSaved && isMarked) return 'answered_marked';
    if (isMarked) return 'marked';
    if (isSaved) return 'answered';
    if (isVisited) return 'not_answered';
    return 'not_visited';
  };

  const answeredCount = currentQuestions.filter((q, idx) => getQuestionStatus(q, idx) === 'answered').length;
  const notAnsweredCount = currentQuestions.filter((q, idx) => getQuestionStatus(q, idx) === 'not_answered').length;
  const notVisitedCount = currentQuestions.filter((q, idx) => getQuestionStatus(q, idx) === 'not_visited').length;
  const markedCount = currentQuestions.filter((q, idx) => getQuestionStatus(q, idx) === 'marked').length;
  const answeredMarkedCount = currentQuestions.filter((q, idx) => getQuestionStatus(q, idx) === 'answered_marked').length;

  // Track attempt completeness across current section and entire mock
  const allExamQuestions = activeSections.flatMap(sec => sec.questions || []);
  const allExamUnattempted = allExamQuestions.filter(q => !savedAnswers[q?.id]);
  const isAllExamCompleted = allExamUnattempted.length === 0;

  const currentSecQuestions = currentSection?.questions || [];
  const currentSecUnattempted = currentSecQuestions.filter(q => !savedAnswers[q?.id]);
  const isCurrentSecCompleted = currentSecUnattempted.length === 0;

  const sessionStorageKey = activeMock && userEmail ? `iimaspirant_test_session_${activeMock.id}_${userEmail}` : null;

  // Track visited questions whenever currentQ changes
  useEffect(() => {
    if (view === 'exam' && currentQ?.id) {
      setVisitedQuestions(prev => {
        if (!prev[currentQ.id]) {
          return { ...prev, [currentQ.id]: true };
        }
        return prev;
      });
    }
  }, [view, currentQ?.id]);

  // Initialize or resume test progress when view changes to 'exam'
  useEffect(() => {
    if (view === 'exam' && activeMock) {
      let savedSessionStr = null;
      try {
        savedSessionStr = sessionStorageKey ? localStorage.getItem(sessionStorageKey) : null;
      } catch (error) {
        console.warn('Unable to restore the saved test session.', error);
      }
      let loaded = false;

      if (savedSessionStr) {
        try {
          const session = JSON.parse(savedSessionStr);
          if (session && !session.isSubmitted && session.mockId === activeMock.id) {
            let endsAt = Number(session.sectionEndsAt);
            // Only restore if the saved session has time remaining
            if (endsAt && endsAt > Date.now()) {
              const savedSectionIndex = Math.min(
                Math.max(Number(session.currentSectionIndex) || 0, 0),
                Math.max(activeSections.length - 1, 0)
              );
              const savedQuestions = activeSections[savedSectionIndex]?.questions || [];
              const savedQuestionIndex = Math.min(
                Math.max(Number(session.currentQuestionIndex) || 0, 0),
                Math.max(savedQuestions.length - 1, 0)
              );
              setCurrentQuestionSectionIndex(savedSectionIndex);
              setCurrentQuestionIndex(savedQuestionIndex);
              setSavedAnswers(session.savedAnswers || {});
              setSelectedAnswers(session.savedAnswers || {});
              setMarkedForReview(session.markedForReview || {});
              setVisitedQuestions(session.visitedQuestions || {});
              setQuestionTimeSpent(session.questionTimeSpent || {});
              setSectionEndsAt(endsAt);
              setSecondsRemaining(Math.max(1, Math.floor((endsAt - Date.now()) / 1000)));
              loaded = true;
            } else {
              // Expired session - remove it so we don't start with 00:00
              try {
                localStorage.removeItem(sessionStorageKey);
              } catch (e) {}
            }
          }
        } catch (e) {
          console.error("Failed to parse saved test session", e);
        }
      }

      if (!loaded) {
        const firstSecLimitMinutes = activeSections[0]?.timeLimitMinutes || 40;
        const firstSecLimitMs = firstSecLimitMinutes * 60 * 1000;
        const newEndsAt = Date.now() + firstSecLimitMs;
        setCurrentQuestionSectionIndex(0);
        setCurrentQuestionIndex(0);
        setSelectedAnswers({});
        setSavedAnswers({});
        setMarkedForReview({});
        setVisitedQuestions({ [activeSections[0]?.questions?.[0]?.id]: true });
        setQuestionTimeSpent({});
        setSectionEndsAt(newEndsAt);
        setSecondsRemaining(firstSecLimitMinutes * 60);
      }
    }
  }, [view, activeMock?.id, sessionStorageKey, activeSections]);

  useEffect(() => {
    if (view !== 'exam' || !sessionStorageKey || !activeMock || !sectionEndsAt) return;

    try {
      localStorage.setItem(sessionStorageKey, JSON.stringify({
        mockId: activeMock.id,
        userEmail,
        currentSectionIndex,
        currentQuestionIndex,
        sectionEndsAt,
        savedAnswers,
        markedForReview,
        visitedQuestions,
        questionTimeSpent,
        isSubmitted: false
      }));
    } catch (error) {
      console.warn('Unable to save the current test session.', error);
    }
  }, [view, sessionStorageKey, activeMock, userEmail, currentSectionIndex, currentQuestionIndex, sectionEndsAt, savedAnswers, markedForReview, visitedQuestions, questionTimeSpent]);

  // Timestamp-based countdown & per-question time tracker
  useEffect(() => {
    if (view !== 'exam' || !sectionEndsAt) return;

    const timer = setInterval(() => {
      const now = Date.now();
      const rem = Math.max(0, Math.floor((sectionEndsAt - now) / 1000));
      setSecondsRemaining(rem);

      if (currentQ?.id) {
        setQuestionTimeSpent(prev => ({
          ...prev,
          [currentQ.id]: (prev[currentQ.id] || 0) + 1
        }));
      }

      if (rem <= 0) {
        if (currentSectionIndex < activeSections.length - 1) {
          const nextSecIdx = currentSectionIndex + 1;
          const nextLimitMinutes = activeSections[nextSecIdx]?.timeLimitMinutes || 40;
          const nextLimitMs = nextLimitMinutes * 60 * 1000;
          const nextEndsAt = Date.now() + nextLimitMs;
          setCurrentQuestionSectionIndex(nextSecIdx);
          setCurrentQuestionIndex(0);
          setSectionEndsAt(nextEndsAt);
          setSecondsRemaining(nextLimitMinutes * 60);
          setFlashWarning(`Section time expired! Automatically moved to Section: ${activeSections[nextSecIdx].title}`);
        } else {
          handleSubmitTestRef.current?.(true);
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [view, sectionEndsAt, currentSectionIndex, activeSections, currentQ?.id]);

  const handleStartExamSession = () => {
    if (!checkRules || !checkTerms) return;
    if (!activeSections.length || !activeSections.some(section => section.questions?.length)) {
      setFlashWarning('This assessment has no questions configured yet.');
      return;
    }
    // Clean up any stale/expired session before starting anew
    if (sessionStorageKey) {
      try {
        localStorage.removeItem(sessionStorageKey);
      } catch (e) {}
    }
    const firstSecLimitMinutes = activeSections[0]?.timeLimitMinutes || 40;
    const firstSecLimitMs = firstSecLimitMinutes * 60 * 1000;
    const newEndsAt = Date.now() + firstSecLimitMs;
    setCurrentQuestionSectionIndex(0);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setSavedAnswers({});
    setMarkedForReview({});
    setVisitedQuestions({ [activeSections[0]?.questions?.[0]?.id]: true });
    setQuestionTimeSpent({});
    setSectionEndsAt(newEndsAt);
    setSecondsRemaining(firstSecLimitMinutes * 60);
    if (onStartExam) {
      onStartExam();
    } else {
      setView('exam');
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSelectOption = (qId, optionKey) => {
    setSelectedAnswers(prev => ({ ...prev, [qId]: optionKey }));
    setSavedAnswers(prev => ({ ...prev, [qId]: optionKey }));
  };

  const handleSaveAndNext = (qId) => {
    if (selectedAnswers[qId]) {
      setSavedAnswers(prev => ({ ...prev, [qId]: selectedAnswers[qId] }));
      if (markedForReview[qId]) {
        setMarkedForReview(prev => {
          const next = { ...prev };
          delete next[qId];
          return next;
        });
      }
    }
    if (currentQuestionIndex < currentQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handleMarkForReview = (qId) => {
    setMarkedForReview(prev => ({ ...prev, [qId]: true }));
    if (selectedAnswers[qId]) {
      setSavedAnswers(prev => ({ ...prev, [qId]: selectedAnswers[qId] }));
    }
    if (currentQuestionIndex < currentQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handleClearResponse = (qId) => {
    const newSels = { ...selectedAnswers };
    delete newSels[qId];
    setSelectedAnswers(newSels);

    const newSavs = { ...savedAnswers };
    delete newSavs[qId];
    setSavedAnswers(newSavs);

    const newMarks = { ...markedForReview };
    delete newMarks[qId];
    setMarkedForReview(newMarks);
  };

  const handleTrySwitchSection = (targetSecIdx, bypassConfirm = false) => {
    if (targetSecIdx === currentSectionIndex) return;

    if (targetSecIdx < currentSectionIndex) {
      setFlashWarning("⚠️ Section Locked: Previous sections are closed and cannot be re-visited.");
      return;
    }

    if (targetSecIdx > currentSectionIndex + 1) {
      setFlashWarning("⚠️ Section Locked: In accordance with CAT guidelines, you must complete sections sequentially in order!");
      return;
    }

    // MANDATORY REQUIREMENT: No one can switch between sections without answering all questions of current section
    const currentSecQ = currentSection?.questions || [];
    const unattempted = currentSecQ.filter(q => !savedAnswers[q?.id]);
    if (unattempted.length > 0) {
      setFlashWarning(`⚠️ Section Incomplete: You must answer all questions in ${currentSection.title} before moving to ${activeSections[targetSecIdx]?.title} (${unattempted.length} remaining) or wait for section time to expire!`);
      return;
    }

    if (!bypassConfirm) {
      if (!confirm(`Are you sure you want to submit ${currentSection.title} and proceed to ${activeSections[targetSecIdx]?.title}? You will not be able to return to this section.`)) {
        return;
      }
    }

    const nextLimitMinutes = activeSections[targetSecIdx]?.timeLimitMinutes || 40;
    const nextLimitMs = nextLimitMinutes * 60 * 1000;
    const nextEndsAt = Date.now() + nextLimitMs;
    setCurrentQuestionSectionIndex(targetSecIdx);
    setCurrentQuestionIndex(0);
    setSectionEndsAt(nextEndsAt);
    setSecondsRemaining(nextLimitMinutes * 60);
    setFlashWarning(`Moved to Section: ${activeSections[targetSecIdx]?.title}`);
  };

  // Submit assessment logic
  const [testScoreMetrics, setTestScoreMetrics] = useState(null);

  useEffect(() => {
    if (view !== 'analysis' || !activeMock) return;

    const completedAttempt = testAttempts?.find(
      (attempt) => String(attempt.mockId) === String(activeMock.id) || attempt.testTitle?.toLowerCase() === activeMock.title?.toLowerCase()
    );
    if (!completedAttempt) return;

    if (completedAttempt.analysis) {
      setTestScoreMetrics(completedAttempt.analysis.metrics);
      setSavedAnswers(completedAttempt.analysis.savedAnswers || {});
      setQuestionTimeSpent(completedAttempt.analysis.questionTimeSpent || {});
    } else {
      setTestScoreMetrics({
        correct: completedAttempt.correctCount ?? 0,
        wrong: completedAttempt.incorrectCount ?? 0,
        unattempted: completedAttempt.unattemptedCount ?? 0,
        totalMarks: completedAttempt.score ?? 0,
        maxMarks: completedAttempt.maxScore ?? (completedAttempt.analysis?.metrics?.maxMarks || 100),
        accuracy: completedAttempt.accuracy ?? 0,
        percentile: completedAttempt.percentile ?? 10.0,
        sectionBreakdowns: completedAttempt.analysis?.metrics?.sectionBreakdowns || [],
        slowestQId: null,
        slowestTime: 0,
        overallAvgTime: 0
      });
    }
  }, [view, activeMock?.id, activeMock?.title, testAttempts]);

  const handleSubmitTest = (autoSubmitted = false) => {
    if (!autoSubmitted && !confirm("Are you sure you want to finalize and submit your mock exam attempt? All sections will be locked.")) {
      return;
    }

    const finalAnswers = { ...selectedAnswers, ...savedAnswers };
    let totalScore = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    let totalUnattempted = 0;
    let totalPossibleMarks = 0;
    let allQuestionsList = [];

    const sectionBreakdowns = activeSections.map(sec => {
      let secCorrect = 0;
      let secWrong = 0;
      let secUnattempted = 0;
      let secTimeSpent = 0;
      const posM = sec.positiveMarks || 3;
      const negM = sec.negativeMarks || 1;

      sec.questions.forEach(q => {
        allQuestionsList.push(q);
        const chosen = finalAnswers[q.id];
        const timeOnQ = questionTimeSpent[q.id] || 0;
        secTimeSpent += timeOnQ;

        if (!chosen) {
          secUnattempted++;
        } else if (chosen === q.correctKey) {
          secCorrect++;
        } else {
          secWrong++;
        }
      });

      const secMaxMarks = sec.questions.length * posM;
      totalPossibleMarks += secMaxMarks;
      const secScore = (secCorrect * posM) - (secWrong * negM);
      totalScore += secScore;
      totalCorrect += secCorrect;
      totalWrong += secWrong;
      totalUnattempted += secUnattempted;

      const secAttemptedCount = secCorrect + secWrong;
      const secAccuracy = secAttemptedCount > 0 ? Math.round((secCorrect / secAttemptedCount) * 100) : 0;

      return {
        sectionId: sec.id,
        sectionTitle: sec.title,
        correct: secCorrect,
        wrong: secWrong,
        unattempted: secUnattempted,
        totalQuestions: sec.questions.length,
        score: secScore,
        maxScore: secMaxMarks,
        accuracy: secAccuracy,
        totalTimeSpent: secTimeSpent,
        avgTimePerQ: sec.questions.length > 0 ? Math.round(secTimeSpent / sec.questions.length) : 0
      };
    });

    const totalAttempted = totalCorrect + totalWrong;
    const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
    const maxScore = totalPossibleMarks > 0 ? totalPossibleMarks : (allQuestionsList.length * 3);

    // Realistic CAT Percentile Calculation
    let computedPercentile = 10.0;
    if (totalScore > 0 && maxScore > 0) {
      const scoreRatio = Math.min(1.0, totalScore / maxScore);
      computedPercentile = Math.min(99.9, Math.round((35.0 + 64.9 * Math.sqrt(scoreRatio)) * 10) / 10);
    } else if (totalScore === 0) {
      computedPercentile = 10.0;
    } else {
      // Negative score scaling (e.g. -6 out of 45 -> 4.7%ile)
      computedPercentile = Math.max(0.1, Math.round((10.0 + (totalScore / (maxScore || 1)) * 40.0) * 10) / 10);
    }

    // Outlier "Slowest Question" detection
    const questionTimes = allQuestionsList.map(q => ({
      qId: q.id,
      prompt: q.prompt,
      time: questionTimeSpent[q.id] || 0
    }));

    const overallAvgTime = questionTimes.length > 0
      ? questionTimes.reduce((sum, q) => sum + q.time, 0) / questionTimes.length
      : 0;

    let slowestQId = null;
    let slowestTime = 0;

    if (questionTimes.length > 0) {
      const maxQ = questionTimes.reduce((max, q) => (q.time > max.time ? q : max), questionTimes[0]);
      if (maxQ.time >= 1.8 * overallAvgTime && maxQ.time >= 20) {
        slowestQId = maxQ.qId;
        slowestTime = maxQ.time;
      }
    }

    const scoreMetrics = {
      correct: totalCorrect,
      wrong: totalWrong,
      unattempted: totalUnattempted,
      totalQuestions: allQuestionsList.length,
      totalMarks: totalScore,
      maxMarks: maxScore,
      accuracy,
      percentile: computedPercentile,
      sectionBreakdowns,
      slowestQId,
      slowestTime,
      overallAvgTime: Math.round(overallAvgTime)
    };
    setTestScoreMetrics(scoreMetrics);

    if (sessionStorageKey) {
      localStorage.setItem(sessionStorageKey, JSON.stringify({ isSubmitted: true }));
    }

    setActivities(prev => [
      {
        id: `act-${Date.now()}`,
        user: currentUser?.name || "Student",
        action: `Submitted Mock "${activeMock.title}" (Score: ${totalScore}/${maxScore}, ${computedPercentile}%ile)`,
        status: "Approved",
        time: "Just Now"
      },
      ...prev
    ]);

    recordAttempt({
      id: `att-${Date.now()}`,
      mockId: activeMock.id,
      testTitle: activeMock.title,
      score: totalScore,
      maxScore: maxScore,
      correctCount: totalCorrect,
      incorrectCount: totalWrong,
      unattemptedCount: totalUnattempted,
      accuracy: accuracy,
      percentile: computedPercentile,
      analysis: {
        metrics: scoreMetrics,
        savedAnswers: { ...finalAnswers },
        questionTimeSpent: { ...questionTimeSpent }
      },
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    });

    setView('analysis');
  };

  useEffect(() => {
    handleSubmitTestRef.current = handleSubmitTest;
  });

  return (
    <div className="flex-1 w-full bg-surface">

      {/* VIEW 1: LANDING HOME PAGE */}
      {view === 'home' && (
        <div className="animate-fadeIn">
          {/* Hero Section */}
          <section className="relative bg-white py-20 md:py-32 px-6 md:px-12 flex flex-col items-center text-center border-b border-black">
            <div className="max-w-3xl space-y-6">
              <h1 className="font-display text-4xl md:text-6xl font-black text-black leading-none uppercase">
                DREAM BIG,<br />FIGHT HARD.
              </h1>
              <p className="text-sm md:text-lg text-gray-600 max-w-xl mx-auto">
                India's most focused CAT &amp; IPMAT preparation platform. Stripped of distractions. Engineered for pure discipline and analytical precision.
              </p>
              <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setView('mock-tests')}
                  className="w-full sm:w-auto bg-black text-white px-8 py-4 font-bold uppercase tracking-wider text-xs hover:bg-gray-800 transition-colors active:scale-95 flex items-center justify-center gap-2"
                >
                  Take a Mock Test
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('courses')}
                  className="w-full sm:w-auto border-2 border-black bg-white text-black px-8 py-4 font-bold uppercase tracking-wider text-xs hover:bg-gray-100 transition-colors active:scale-95"
                >
                  Explore Courses
                </button>
              </div>
            </div>
            {/* Minimalist geometric lines in margins */}
            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-32 h-[1px] bg-black opacity-10 hidden lg:block"></div>
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-32 h-[1px] bg-black opacity-10 hidden lg:block"></div>
          </section>

          {/* Highlights stat boxes */}
          <section id="rules" className="py-16 px-6 md:px-12 max-w-[75rem] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="border border-black p-6 bg-white flex flex-col justify-between hover:bg-black hover:text-white transition-colors duration-300 group cursor-pointer">
                <div>
                  <span className="material-symbols-outlined text-3xl mb-4 text-black group-hover:text-white">timer</span>
                  <h3 className="font-display font-bold text-sm uppercase mb-1">Sectional Timers</h3>
                  <p className="text-xs text-gray-500 group-hover:text-gray-300">Precise 40-minute CBT windows mimicking actual IIM environment boundaries.</p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-200 group-hover:border-gray-800 text-[0.625rem] font-bold uppercase">40-Minute Windows</div>
              </div>

              <div className="border border-black p-6 bg-white flex flex-col justify-between hover:bg-black hover:text-white transition-colors duration-300 group cursor-pointer">
                <div>
                  <span className="material-symbols-outlined text-3xl mb-4 text-black group-hover:text-white">menu_book</span>
                  <h3 className="font-display font-bold text-sm uppercase mb-1">Curriculum Blueprints</h3>
                  <p className="text-xs text-gray-500 group-hover:text-gray-300">Rigorous modular syllabus deconstructions compiled by 100-percentilers.</p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-200 group-hover:border-gray-800 text-[0.625rem] font-bold uppercase">3 Core Sections</div>
              </div>

              <div className="border border-black p-6 bg-white flex flex-col justify-between hover:bg-black hover:text-white transition-colors duration-300 group cursor-pointer">
                <div>
                  <span className="material-symbols-outlined text-3xl mb-4 text-black group-hover:text-white">analytics</span>
                  <h3 className="font-display font-bold text-sm uppercase mb-1">Granular Scorecards</h3>
                  <p className="text-xs text-gray-500 group-hover:text-gray-300">Predictive percentiles and deep time-spent matrices calculated instantly.</p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-200 group-hover:border-gray-800 text-[0.625rem] font-bold uppercase">Real-Time Data</div>
              </div>

              <div className="border border-black p-6 bg-white flex flex-col justify-between hover:bg-black hover:text-white transition-colors duration-300 group cursor-pointer">
                <div>
                  <span className="material-symbols-outlined text-3xl mb-4 text-black group-hover:text-white">target</span>
                  <h3 className="font-display font-bold text-sm uppercase mb-1">Adaptive Drills</h3>
                  <p className="text-xs text-gray-500 group-hover:text-gray-300">Custom practice sets dynamically tailored to fix weak category areas.</p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-200 group-hover:border-gray-800 text-[0.625rem] font-bold uppercase">Personalized</div>
              </div>
            </div>
          </section>

          {/* Bento Grid */}
          <section className="bg-surface-low border-t border-black py-20 px-6 md:px-12">
            <div className="max-w-[75rem] mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 border border-black p-10 flex flex-col justify-end bg-white relative overflow-hidden group min-h-[300px]">
                  <div className="z-10 max-w-md space-y-3">
                    <h2 className="font-display text-2xl font-black text-black uppercase">Excellence Through Rigor</h2>
                    <p className="text-xs text-gray-600">
                      Our syllabus materials are vetted directly by alumni from IIM Ahmedabad, Bangalore, and Calcutta, guaranteeing an interface and difficulty level that leaves no gaps.
                    </p>
                    <button onClick={() => setView('courses')} className="text-xs font-bold underline hover:text-gray-500 text-black block uppercase tracking-wider">
                      Explore Catalog
                    </button>
                  </div>
                  <div className="absolute top-0 right-0 w-full h-full opacity-5 pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]"></div>
                </div>

                <div className="lg:col-span-4 flex flex-col gap-6">
                  <div className="bg-black text-white p-8 flex flex-col justify-center items-center text-center border border-black">
                    <span className="font-display text-4xl font-black mb-1">99.9+</span>
                    <span className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-400">Percentile Goal Cohort</span>
                  </div>

                  <div className="border border-black bg-white p-6">
                    <h3 className="font-display font-bold text-xs uppercase mb-3 tracking-widest border-b border-black pb-2 text-black">National Live Mocks</h3>
                    <ul className="space-y-3 text-xs">
                      <li className="flex justify-between items-center border-b border-gray-100 pb-1.5">
                        <span className="font-medium text-black">National Mock CAT 04</span>
                        <span className="font-mono bg-black text-white px-2 py-0.5 text-[0.5625rem] uppercase font-bold">LIVE</span>
                      </li>
                      <li className="flex justify-between items-center border-b border-gray-100 pb-1.5">
                        <span className="font-medium text-black">IPMAT Rohtak Prelim</span>
                        <span className="font-mono text-gray-500 text-[0.625rem]">July 20</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: COURSES LIST CATALOG */}
      {view === 'courses' && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          <header className="border-l-4 border-black pl-6">
            <h1 className="font-display text-2xl md:text-3xl font-black text-black uppercase">
              {isUserSignedIn ? "Your Assigned Curriculum" : "Master your exams with our expert courses."}
            </h1>
            <p className="text-xs md:text-sm text-gray-600 mt-1 max-w-xl">
              {isUserSignedIn 
                ? "Access courses and curriculum modules granted by the administration to your account."
                : "Rigorous curriculum designed by IIM alumni to ensure your preparation is precise, disciplined, and outcome-oriented."
              }
            </p>
          </header>

          {isUserSignedIn && userEnrolledCourses.length === 0 ? (
            <div className="py-16 text-center border-2 border-dashed border-gray-300 bg-white p-8 md:p-14 space-y-5 rounded-xs">
              <div className="w-16 h-16 mx-auto bg-gray-100 border border-black flex items-center justify-center rounded-xs shadow-xs">
                <span className="material-symbols-outlined text-3xl text-black">school</span>
              </div>
              <div className="space-y-2">
                <h2 className="font-display font-black text-2xl uppercase text-black tracking-tight">You haven't subscribed to any course</h2>
                <p className="text-gray-600 text-xs md:text-sm max-w-lg mx-auto">
                  Course access is assigned directly by the administrator upon enrollment approval. Once an administrator grants you access to a curriculum or batch, your courses and materials will appear here.
                </p>
              </div>
              <div className="pt-3 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('dashboard')}
                  className="bg-black text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-gray-800 transition-colors"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Search and Filters */}
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative flex-grow">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400">search</span>
                    <input
                      type="text"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      placeholder="Search courses..."
                      aria-label="Search courses"
                      className="w-full pl-10 pr-4 py-2.5 text-xs border border-black bg-white rounded-xs outline-none focus:border-2"
                    />
                  </div>

                  <div className="flex gap-2">
                    <div className="relative">
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        aria-label="Filter course category"
                        className="appearance-none bg-white border border-black px-4 py-2.5 pr-8 text-xs font-bold uppercase rounded-xs outline-none cursor-pointer hover:bg-gray-50 transition-colors"
                      >
                        <option value="All">Category: All</option>
                        <option value="Quantitative">Quantitative</option>
                        <option value="Logical Reasoning">Logical Reasoning</option>
                        <option value="Verbal Ability">Verbal Ability</option>
                        <option value="Mock Tests">Mock Tests</option>
                      </select>
                    </div>

                    <div className="relative">
                      <select
                        value={priceFilter}
                        onChange={(e) => setPriceFilter(e.target.value)}
                        aria-label="Filter course price"
                        className="appearance-none bg-white border border-black px-4 py-2.5 pr-8 text-xs font-bold uppercase rounded-xs outline-none cursor-pointer hover:bg-gray-50 transition-colors"
                      >
                        <option value="All">Price: All</option>
                        <option value="under5000">Under ₹5,000</option>
                        <option value="5000to15000">₹5,000 - ₹15,000</option>
                        <option value="premium">Premium</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Filter Tags */}
                <div className="flex gap-2 items-center text-xs flex-wrap">
                  <span className="font-bold text-gray-500 uppercase tracking-widest text-[0.625rem]">Active Filters:</span>
                  <button type="button" className="flex items-center gap-1 bg-black text-white px-2.5 py-1 text-[0.6875rem] rounded-xs font-medium">
                    {categoryFilter === 'All' ? 'All Courses' : categoryFilter}
                    <span className="material-symbols-outlined text-[0.875rem]">close</span>
                  </button>
                  {priceFilter !== 'All' && (
                    <button type="button" className="flex items-center gap-1 bg-black text-white px-2.5 py-1 text-[0.6875rem] rounded-xs font-medium">
                      {priceFilter === 'under5000' ? 'Under ₹5k' : priceFilter === '5000to15000' ? '₹5k-₹15k' : 'Premium'}
                      <span className="material-symbols-outlined text-[0.875rem]">close</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("All");
                      setPriceFilter("All");
                      setCourseSearch("");
                    }}
                    className="text-[0.6875rem] font-bold text-black underline underline-offset-2 ml-2 hover:text-gray-500"
                  >
                    Clear all
                  </button>
                </div>
              </div>

              {/* Grid Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
                {courses
                  .filter((c) => {
                    if (isUserSignedIn) {
                      // Only show courses granted to the student
                      const isGranted = isCourseEnrolled(c.title);
                      if (!isGranted) return false;
                    }
                    const matchesSearch = c.title.toLowerCase().includes(courseSearch.toLowerCase());
                    const matchesCategory = categoryFilter === 'All' || c.category === categoryFilter;
                    let matchesPrice = true;
                    if (priceFilter === 'under5000') matchesPrice = c.price < 5000;
                    else if (priceFilter === '5000to15000') matchesPrice = c.price >= 5000 && c.price <= 15000;
                    else if (priceFilter === 'premium') matchesPrice = c.price > 15000;
                    return matchesSearch && matchesCategory && matchesPrice;
                  })
                  .map((course) => (
                    <article key={course.id} className="group border border-black flex flex-col bg-white rounded-xs overflow-hidden hover:translate-y-[-2px] transition-transform">
                      <div className="relative overflow-hidden h-48 border-b border-black">
                        <img
                          src={course.image}
                          alt={course.title}
                          className="w-full h-full object-cover grayscale transition-transform duration-300 group-hover:scale-105"
                        />
                        {course.tag && (
                          <div className="absolute top-3 left-3 bg-black text-white px-2 py-0.5 text-[0.5625rem] font-bold tracking-widest uppercase">
                            {course.tag}
                          </div>
                        )}
                        {isCourseEnrolled(course.title) && (
                          <div className="absolute top-3 right-3 bg-emerald-700 text-white px-2 py-0.5 text-[0.5625rem] font-bold tracking-widest uppercase flex items-center gap-1 shadow-xs">
                            <span className="material-symbols-outlined text-[0.75rem]">verified</span>
                            <span>Granted Access</span>
                          </div>
                        )}
                      </div>

                      <div className="p-5 flex flex-col flex-grow justify-between space-y-4">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[0.625rem] font-bold uppercase tracking-wider text-gray-500">
                            <span>{course.category}</span>
                            <div className="flex items-center gap-0.5">
                              <span className="material-symbols-outlined text-black text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                              <span className="text-black font-mono font-bold">{course.rating}</span>
                            </div>
                          </div>
                          <h3 className="font-display font-black text-base leading-tight text-black line-clamp-2">
                            {course.title}
                          </h3>
                        </div>

                        <div className="space-y-4 pt-2">
                          <div className="flex items-center gap-4 text-[0.6875rem] text-gray-500 font-mono border-t border-gray-100 pt-3">
                            <div className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[0.9375rem]">schedule</span>
                              <span>{course.duration}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[0.9375rem]">menu_book</span>
                              <span>{course.modules}</span>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-2">
                            <div className="flex flex-col">
                              <span className="text-[0.625rem] text-gray-400 line-through font-mono leading-none">{course.originalPrice}</span>
                              <span className="font-display font-black text-lg text-black">{course.priceLabel}</span>
                            </div>
                            <button
                              onClick={() => {
                                setSelectedCourse(course);
                                setView('course-detail');
                              }}
                              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors active:scale-95 ${
                                isCourseEnrolled(course.title) 
                                  ? "bg-black text-white hover:bg-gray-800" 
                                  : "bg-black text-white hover:bg-gray-800"
                              }`}
                            >
                              {isCourseEnrolled(course.title) ? "Access Modules ➔" : "View Details"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* VIEW 3: COURSE DETAILS BLUEPRINT PAGE */}
      {view === 'course-detail' && selectedCourse && (
        <div className="animate-fadeIn">
          {/* Cover Header Banner */}
          <section className="bg-black text-white py-16 md:py-24 px-6 md:px-12">
            <div className="max-w-[75rem] mx-auto space-y-6">
              <div className="inline-block border border-white px-2.5 py-1 rounded-xs">
                <span className="font-bold text-[0.625rem] uppercase tracking-widest text-white">{selectedCourse.category}</span>
              </div>
              <h1 className="font-display text-3xl md:text-5xl font-black max-w-4xl uppercase leading-none">
                {selectedCourse.title}
              </h1>
              <div className="flex flex-wrap gap-6 items-center text-xs text-gray-300 font-mono">
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span>{selectedCourse.rating} ({selectedCourse.reviewsCount} Reviews)</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">groups</span>
                  <span>{selectedCourse.enrolledCount.toLocaleString()} Enrolled</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">update</span>
                  <span>Last Updated July 2026</span>
                </div>
              </div>
            </div>
          </section>

          {/* Details split screen layout */}
          <div className="max-w-[75rem] mx-auto px-6 md:px-12 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              
              {/* Left Column content: What you learn, syllabus, instructor */}
              <div className="lg:col-span-8 space-y-12">
                <div className="space-y-4">
                  <h2 className="font-display font-black text-lg uppercase text-black">What You'll Master</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(selectedCourse.bullets || selectedCourse.learningPoints || [
                      "Complete Conceptual Coverage with Shortcut Techniques",
                      "Topic-wise Practice Drills & Solved Video Solutions",
                      "Dedicated Doubt Support & Regular Evaluation"
                    ]).map((point, idx) => (
                      <div key={idx} className="flex gap-3 items-start border border-black p-4 bg-white">
                        <span className="material-symbols-outlined text-black text-lg">check_circle</span>
                        <span className="text-xs text-gray-800 leading-snug">{typeof point === 'string' ? point : point.text || JSON.stringify(point)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Course Curriculum Accordion */}
                <div className="space-y-4">
                  <div className="flex justify-between items-end border-b border-black pb-2">
                    <h2 className="font-display font-black text-lg uppercase text-black">Course Curriculum</h2>
                    <span className="font-mono text-xs text-gray-500 font-bold">
                      {(selectedCourse.curriculum || selectedCourse.sections || []).length} Modules
                    </span>
                  </div>

                  <div className="border border-black divide-y divide-black bg-white">
                    {(selectedCourse.curriculum || selectedCourse.sections || []).map((mod, idx) => {
                      const title = typeof mod === 'string' ? mod : mod.title || `Module ${idx + 1}`;
                      const lectures = mod.lectures ? (Array.isArray(mod.lectures) ? `${mod.lectures.length} Lectures` : mod.lectures) : '';
                      return (
                        <div key={idx} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-bold text-gray-400">0{idx + 1}</span>
                            <span className="font-display font-black text-sm text-black">{title}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {lectures && <span className="font-mono text-[0.625rem] text-gray-500">{lectures}</span>}
                            <span className="material-symbols-outlined text-black">expand_more</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Instructor Biography */}
                <div className="space-y-4">
                  <h2 className="font-display font-black text-lg uppercase text-black">Mentor Instructor</h2>
                  <div className="flex flex-col sm:flex-row gap-6 items-start bg-white border border-black p-6">
                    <div className="w-24 h-24 shrink-0 bg-gray-100 border border-black overflow-hidden rounded-xs">
                      <img
                        src={selectedCourse.instructorImage || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150"}
                        alt={selectedCourse.instructor}
                        className="w-full h-full object-cover grayscale"
                      />
                    </div>
                    <div className="space-y-2 text-xs">
                      <div>
                        <h3 className="font-display font-black text-sm text-black">{selectedCourse.instructor}</h3>
                        <p className="font-mono text-gray-500 uppercase text-[0.5625rem] tracking-wider font-bold">{selectedCourse.instructorTitle}</p>
                      </div>
                      <p className="text-gray-600 leading-relaxed font-sans">
                        An expert mentor with a decades-long pedigree preparing MBA aspirants. Specialized in mapping highly conceptual shortcuts that prioritize logic over complex calculus, ensuring candidates perform optimally under competitive stress.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Sidebar Checkout Card */}
              <aside className="lg:col-span-4">
                <div className="border-2 border-black bg-white sticky top-28 overflow-hidden rounded-xs">
                  <div className="h-44 bg-black relative flex items-center justify-center group overflow-hidden">
                    <img
                      src={selectedCourse.image}
                      alt={selectedCourse.title}
                      className="w-full h-full object-cover opacity-60 grayscale group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center cursor-pointer">
                      <span className="material-symbols-outlined text-white text-5xl hover:scale-110 transition-transform">play_circle</span>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display font-black text-2xl text-black">{selectedCourse.priceLabel}</span>
                      <span className="text-xs text-gray-400 line-through font-mono">{selectedCourse.originalPrice}</span>
                      <span className="text-[0.625rem] font-bold text-black border border-black px-1.5 py-0.2 uppercase font-mono">60% OFF</span>
                    </div>

                    <div className="space-y-2">
                      {isCourseEnrolled(selectedCourse.title) ? (
                        <button
                          type="button"
                          onClick={() => setView('dashboard')}
                          className="w-full bg-emerald-700 text-white border border-black py-3.5 font-bold uppercase tracking-wider text-xs hover:bg-emerald-800 transition-colors active:scale-95 rounded-xs font-mono font-bold flex items-center justify-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-sm">verified</span>
                          <span>Granted • Open Dashboard</span>
                        </button>
                      ) : isUserSignedIn ? (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              alert('🔒 Course Access Restricted: Course enrollment is assigned directly by administrator. Contact administration or wait for manual enrollment activation.');
                            }}
                            className="w-full bg-gray-100 text-gray-700 border border-gray-400 py-3.5 font-bold uppercase tracking-wider text-xs hover:bg-gray-200 transition-colors active:scale-95 rounded-xs font-mono flex items-center justify-center gap-1"
                          >
                            <span className="material-symbols-outlined text-sm">lock</span>
                            <span>Not Assigned To Your Account</span>
                          </button>
                          <p className="text-[0.625rem] text-gray-500 font-mono text-center">
                            Courses are manually granted by administration.
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            alert('🔒 Sign In Required: Please sign in or register to your account.');
                            setView('auth');
                          }}
                          className="w-full bg-black text-white py-3.5 font-bold uppercase tracking-wider text-xs hover:bg-gray-800 transition-colors active:scale-95 rounded-xs font-mono font-bold"
                        >
                          Sign In To Access →
                        </button>
                      )}
                      <button 
                        type="button" 
                        onClick={() => setView('courses')}
                        className="w-full border border-black bg-white text-black py-3 font-bold uppercase tracking-wider text-xs hover:bg-gray-100 transition-colors active:scale-95 rounded-xs"
                      >
                        ← Back to Course Catalog
                      </button>
                    </div>

                    <p className="text-center text-[0.625rem] text-gray-400 font-mono">Academic Verification & Manual Assignment Portal</p>

                    <div className="border-t border-gray-100 pt-4 space-y-3 text-xs text-gray-700">
                      <h4 className="font-bold text-[0.625rem] uppercase tracking-widest text-black">This syllabus includes:</h4>
                      <ul className="space-y-2 font-medium">
                        <li className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[1rem]">movie</span>
                          <span>42 hours of structured video lessons</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[1rem]">description</span>
                          <span>50 downloadable syllabus documents</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[1rem]">devices</span>
                          <span>Access on dynamic mobile, tab, and browser</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </aside>

            </div>
          </div>
        </div>
      )}

              {/* VIEW 4: MOCK TESTS DASHBOARD */}
      {view === 'mock-tests' && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-black text-black uppercase tracking-tight">Mock Assessment Center</h1>
            <p className="text-xs text-gray-600 mt-1 max-w-xl">
              Rigorous preparation requires disciplined testing. Access comprehensive full-length mocks and sectional assessments designed for the IIM journey.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* List of Mocks Grid */}
            <div className="lg:col-span-8 space-y-6">
              <div className="flex items-center justify-between border-b border-black pb-2 text-black">
                <h2 className="font-bold text-xs uppercase tracking-widest">Available Mocks</h2>
                <span className="font-mono text-xs bg-black text-white px-2 py-0.5">{mocks.filter(m => isMockAllowed(m)).length} CBT Exams</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mocks.filter(m => isMockAllowed(m)).map((mock) => (
                  <div key={mock.id} className="border border-black p-6 bg-white flex flex-col justify-between space-y-4 hover:translate-y-[-2px] transition-transform">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="material-symbols-outlined text-3xl text-black">assignment_turned_in</span>
                        <span className="text-[0.625rem] font-bold border border-black px-2 py-0.2 uppercase font-mono">
                          {mock.tag}
                        </span>
                      </div>
                      <h3 className="font-display font-black text-base text-black uppercase">{mock.title}</h3>
                      <div className="space-y-1.5 text-xs text-gray-500 font-mono mt-3">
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
                    {testAttempts && testAttempts.some(a => String(a.mockId) === String(mock.id) || a.testTitle?.toLowerCase() === mock.title?.toLowerCase()) ? (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-[0.625rem] font-mono font-bold text-gray-500 border-t border-gray-100 pt-2">
                          <span className="text-green-700 font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">check_circle</span> Attempt Completed
                          </span>
                          <span className="text-black font-bold">
                            Score: {testAttempts.find(a => String(a.mockId) === String(mock.id) || a.testTitle?.toLowerCase() === mock.title?.toLowerCase())?.score ?? 0} pts
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isUserSignedIn) {
                                alert("🔒 Sign In Required: Please sign in or register to view mock attempt analysis.");
                                setView('auth');
                                return;
                              }
                              setActiveMock(mock);
                              setTestScoreMetrics(null);
                              setView('analysis', mock);
                            }}
                            className="border border-black bg-white text-black py-2.5 font-bold uppercase tracking-wider text-[0.6875rem] hover:bg-gray-100 transition-colors active:scale-95 font-mono text-center"
                          >
                            View Analysis
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isUserSignedIn) {
                                alert("🔒 Sign In Required: Please sign in or register to attempt mock assessments.");
                                setView('auth');
                                return;
                              }
                              setActiveMock(mock);
                              setCheckRules(false);
                              setCheckTerms(false);
                              setView('pre-test', mock);
                            }}
                            className="bg-black text-white border border-black py-2.5 font-bold uppercase tracking-wider text-[0.6875rem] hover:bg-gray-800 transition-colors active:scale-95 font-mono text-center"
                          >
                            Retake Test
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isUserSignedIn) {
                            alert("🔒 Sign In Required: Please sign in or register to attempt mock assessments.");
                            setView('auth');
                            return;
                          }
                          setActiveMock(mock);
                          setCheckRules(false);
                          setCheckTerms(false);
                          setView('pre-test', mock);
                        }}
                        className="w-full bg-black text-white py-2.5 font-bold uppercase tracking-wider text-xs hover:bg-gray-800 transition-colors active:scale-95"
                      >
                        Start Assessment
                      </button>
                    )}
                  </div>
                ))}

              </div>
            </div>

            {/* Performance Sidebar stats */}
            <div className="lg:col-span-4 space-y-6">
              <div className="border border-black bg-white p-6 space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-widest border-b border-black pb-2 text-black">Assessment stats</h3>
                <div className="space-y-4 text-xs font-mono">
                  <div>
                    <div className="flex justify-between font-bold mb-1">
                      <span>AVERAGE ACCURACY</span>
                      <span>84%</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 border border-black">
                      <div className="bg-black h-full" style={{ width: '84%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-bold mb-1">
                      <span>PREP COMPLETION</span>
                      <span>72%</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 border border-black">
                      <div className="bg-black h-full" style={{ width: '72%' }}></div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex gap-3 items-center text-xs">
                  <img
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCFFXqZxHVwb55dFSMmbgTKZfZ756jIWSVBaymTILu4HjqSE9Zr0BNo8Pp3sNoLCFwUBInN9agkE3ox_OBVqYDQrkarSDa4g5r34118cdxlWbrKxTY96YEjmP930nNPmgw0-st3OypRTbCXsoHJXHp05JSlAW8GS04OGQ9MV40y6rOcVcZOc9VdyBC-TbWR0qGqtAEt7wuu0MbVTVhUea2Np4gqfAFB66sPCcPRkWgfXd12ZO7aFtef"
                    alt="Mentor Tip"
                    className="w-12 h-12 grayscale border border-black rounded-xs shrink-0 object-cover"
                  />
                  <div>
                    <p className="font-bold uppercase tracking-widest text-[0.5625rem] text-gray-500">Mentor Guidance</p>
                    <p className="text-gray-700 italic leading-snug">"Prioritize DILR matrices. Speed is a byproduct of pure pattern recognition."</p>
                  </div>
                </div>
              </div>

              {/* Real Recent Attempt logs */}
              <div className="border border-black bg-[#fafafa] p-6 space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-widest text-black border-b border-black pb-2">Recent Attempts</h3>
                <div className="space-y-2 text-xs">
                  {(testAttempts && testAttempts.length > 0) ? (
                    testAttempts.slice(0, 3).map((att, idx) => (
                      <div key={att.id || idx} className="bg-white border border-gray-200 p-3 flex justify-between items-center">
                        <div>
                          <p className="font-bold text-black">{att.testTitle || 'Mock Assessment'}</p>
                          <p className="text-[0.625rem] text-gray-400 font-mono">{att.date || 'Recent'}</p>
                        </div>
                        <span className="font-display font-black text-black">{att.percentile || 0} %ile</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[0.6875rem] text-gray-500 font-mono italic">No attempts recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUTH GATING BARRIER FOR MOCK EXAMS & ANALYSIS */}
      {(view === 'pre-test' || view === 'exam' || view === 'analysis') && !isUserSignedIn && (
        <div className="p-6 md:p-12 max-w-[40.625rem] mx-auto w-full text-center space-y-6 my-12 animate-fadeIn font-mono">
          <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 space-y-6 shadow-sm transition-colors">
            <div className="w-14 h-14 bg-black dark:bg-white text-white dark:text-black mx-auto flex items-center justify-center rounded-full">
              <span className="material-symbols-outlined text-3xl">lock</span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display font-black text-xl text-black dark:text-white uppercase tracking-tight">
                Sign In Required to Access Mock Assessments
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed max-w-md mx-auto">
                You must be signed in to your IIMaspirant account to attempt CBT mock assessments, view question papers, or track score analytics.
              </p>
            </div>

            <div className="border-t border-gray-200 dark:border-zinc-800 pt-6 flex flex-col sm:flex-row justify-center gap-3">
              <button
                type="button"
                onClick={() => setView('auth')}
                className="bg-black dark:bg-white text-white dark:text-black px-8 py-3 text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity active:scale-95 border border-black dark:border-white font-mono font-bold cursor-pointer"
              >
                Sign In / Register to Attempt →
              </button>
              <button
                type="button"
                onClick={() => setView('mock-tests')}
                className="border border-black dark:border-white/30 bg-white dark:bg-zinc-900 text-black dark:text-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors active:scale-95 font-mono cursor-pointer"
              >
                Back to Mock List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACCESS GATING BARRIER FOR UNASSIGNED MOCK EXAMS */}
      {(view === 'pre-test' || view === 'exam' || view === 'analysis') && isUserSignedIn && activeMock && !activeMockAllowed && (
        <div className="p-6 md:p-12 max-w-[40.625rem] mx-auto w-full text-center space-y-6 my-12 animate-fadeIn font-mono">
          <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 space-y-6 shadow-sm transition-colors">
            <div className="w-14 h-14 bg-black dark:bg-white text-white dark:text-black mx-auto flex items-center justify-center rounded-full">
              <span className="material-symbols-outlined text-3xl">lock</span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display font-black text-xl text-black dark:text-white uppercase tracking-tight">
                Mock Test Access Not Assigned
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed max-w-md mx-auto">
                Your account ({userEmail}) has not been granted access to <strong className="text-black dark:text-white">{activeMock.title}</strong>. Please contact your administrator to enable this mock test in the Student Directory.
              </p>
            </div>

            <div className="border-t border-gray-200 dark:border-zinc-800 pt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className="bg-black dark:bg-white text-white dark:text-black px-8 py-3 text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity active:scale-95 border border-black dark:border-white font-mono cursor-pointer"
              >
                Back to Dashboard →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 5: PRE-TEST ACKNOWLEDGEMENT */}
      {view === 'pre-test' && isUserSignedIn && activeMock && activeMockAllowed && (
        <div className="px-4 py-6 sm:p-8 md:p-12 max-w-[65.625rem] mx-auto w-full space-y-6 sm:space-y-8 animate-fadeIn">
          <div>
            <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-black text-black dark:text-white uppercase tracking-tight">CBT Exam Rules: {activeMock.title}</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Please review the official examination parameters and code of conduct before proceeding. Once started, the timer cannot be paused.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="p-3 sm:p-4 border border-black dark:border-white/20 bg-white dark:bg-[#181818]">
                  <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 font-mono">Total Sections</p>
                  <p className="font-display font-black text-base sm:text-lg text-black dark:text-white">{String(activeSections.length).padStart(2, '0')}</p>
                </div>
                <div className="p-3 sm:p-4 border border-black dark:border-white/20 bg-white dark:bg-[#181818]">
                  <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 font-mono">Total Questions</p>
                  <p className="font-display font-black text-base sm:text-lg text-black dark:text-white">{activeMock.questionsCount || activeSections.reduce((total, section) => total + (section.questions?.length || 0), 0)}</p>
                </div>
                <div className="p-3 sm:p-4 border border-black dark:border-white/20 bg-white dark:bg-[#181818]">
                  <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 font-mono">Assessment Time</p>
                  <p className="font-display font-black text-base sm:text-lg text-black dark:text-white">{activeMock.durationMinutes || activeSections.reduce((total, section) => total + (section.timeLimitMinutes || 0), 0)} Min</p>
                </div>
                <div className="p-3 sm:p-4 border border-black dark:border-white/20 bg-white dark:bg-[#181818]">
                  <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 font-mono">Test Level</p>
                  <p className="font-display font-black text-base sm:text-lg text-black dark:text-white truncate">{activeMock.tag}</p>
                </div>
              </div>

              {/* Exam Protocol & Environment Highlights (Replaces external image) */}
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 sm:p-5 space-y-3 font-mono text-xs">
                <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 border-b border-black dark:border-white/20 pb-2 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[1rem]">verified_user</span>
                  <span>CBT Proctoring Protocol</span>
                </p>
                <div className="space-y-2.5 text-[0.6875rem]">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Sectional Lock:</span>
                    <span className="font-bold text-black dark:text-white">Strict Timed Window</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Virtual Calculator:</span>
                    <span className="font-bold text-black dark:text-white">Built-in On Screen</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Question Palette:</span>
                    <span className="font-bold text-black dark:text-white">Full Color Matrix</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Auto-Submission:</span>
                    <span className="font-bold text-black dark:text-white">On Timer Expiry</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white dark:bg-[#181818] border border-black dark:border-white/20 p-4 sm:p-6 space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white">Mandatory Guidelines</h3>
                <ul className="space-y-4 text-xs">
                  <li className="flex gap-2.5 items-start">
                    <span className="material-symbols-outlined text-black dark:text-white mt-0.5 shrink-0">check_circle</span>
                    <div>
                      <p className="font-bold text-black dark:text-white uppercase text-[0.625rem] tracking-widest">Electronic Prohibition</p>
                      <p className="text-gray-600 dark:text-gray-400 leading-snug">Calculators, mobile devices, or secondary physical paperwork are strictly forbidden. Only the provided virtual on-screen scientific calculator is permitted.</p>
                    </div>
                  </li>
                  <li className="flex gap-2.5 items-start">
                    <span className="material-symbols-outlined text-black dark:text-white mt-0.5 shrink-0">check_circle</span>
                    <div>
                      <p className="font-bold text-black dark:text-white uppercase text-[0.625rem] tracking-widest">Marking Index</p>
                      <p className="text-gray-600 dark:text-gray-400 leading-snug">For Multiple Choice Questions, you are awarded +3 marks for a correct response, and -1 mark is deducted for incorrect answers. No penalty is given for unattempted sets.</p>
                    </div>
                  </li>
                  <li className="flex gap-2.5 items-start">
                    <span className="material-symbols-outlined text-black dark:text-white mt-0.5 shrink-0">check_circle</span>
                    <div>
                      <p className="font-bold text-black dark:text-white uppercase text-[0.625rem] tracking-widest">Tab Switching Disqualification</p>
                      <p className="text-gray-600 dark:text-gray-400 leading-snug">Any external browser window changes, minimization events, or tab switches will trigger immediate test termination to preserve exam security bounds.</p>
                    </div>
                  </li>
                </ul>
              </div>

              {/* Acknowledgement rules check boxes */}
              <div className="bg-surface-low dark:bg-zinc-900 border border-black dark:border-white/20 p-4 sm:p-6 space-y-4">
                <div className="space-y-3 text-xs">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkRules}
                      onChange={(e) => setCheckRules(e.target.checked)}
                      className="mt-1 accent-black dark:accent-white border-black dark:border-white/30 h-4 w-4 shrink-0"
                    />
                    <span className="font-bold text-black dark:text-white leading-tight">I certify that I have read and completely understood all examination rules.</span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkTerms}
                      onChange={(e) => setCheckTerms(e.target.checked)}
                      className="mt-1 accent-black dark:accent-white border-black dark:border-white/30 h-4 w-4 shrink-0"
                    />
                    <span className="font-bold text-black dark:text-white leading-tight">I agree to submit this diagnostic test under strict compliance codes.</span>
                  </label>
                </div>

                <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
                  <button type="button" onClick={() => setView('mock-tests')} className="text-xs font-bold underline uppercase tracking-wider text-black dark:text-white hover:text-gray-500 dark:hover:text-gray-400 cursor-pointer text-center sm:text-left py-2 sm:py-0">
                    Cancel Attempt
                  </button>
                  <button
                    type="button"
                    disabled={!checkRules || !checkTerms}
                    onClick={handleStartExamSession}
                    className={`px-8 py-3 text-xs font-bold uppercase tracking-widest rounded-xs cursor-pointer text-center ${
                      checkRules && checkTerms
                        ? "bg-black dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity active:scale-95 font-mono"
                        : "bg-gray-300 dark:bg-zinc-800 text-gray-500 dark:text-zinc-500 cursor-not-allowed font-mono"
                    }`}
                  >
                    Start Test
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 6: EXAM ENVIRONMENT COMPUTER-BASED TEST ENGINE */}
      {view === 'exam' && isUserSignedIn && activeMock && activeMockAllowed && (
        <ScreenShield 
          isActive={true} 
          user={currentUser} 
          onFocusLost={(count) => setFlashWarning(`⚠️ Focus Warning: Window switch detected (${count} times). Copying, DevTools, & screenshots are actively proctored.`)}
        >
          <div className="fixed inset-0 z-50 h-screen h-[100dvh] w-screen max-w-[100vw] flex flex-col justify-between overflow-hidden font-sans bg-white select-none animate-fadeIn protected-exam-zone">
            {/* Dynamic Anti-Piracy Watermark */}
            <ExamWatermark user={currentUser} />

            {/* Flash Warning Banner */}
          {flashWarning && (
            <div className="bg-[#eb3b3b] text-white px-4 py-2 text-xs font-bold font-mono text-center border-b border-white animate-pulse shrink-0">
              {flashWarning}
            </div>
          )}

          {/* Top CBT Exam Bar */}
          <div className="h-11 bg-[#356588] text-white px-3 sm:px-4 flex items-center justify-between shadow-xs shrink-0 select-none">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <h1 className="text-[#f5d76e] font-bold text-xs sm:text-sm tracking-wide uppercase font-sans truncate max-w-[8.75rem] xs:max-w-[13.75rem] sm:max-w-none">
                {activeMock.title || "iCAT MOCK 1 2026"}
              </h1>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowQuestionPaper(true)}
                className="bg-[#2f74a8] hover:bg-[#256291] text-white text-xs font-semibold px-2 sm:px-2.5 py-1 rounded border border-[#5d98c7] transition-colors active:scale-95 shadow-xs whitespace-nowrap cursor-pointer"
              >
                <span className="hidden xs:inline">Question paper</span>
                <span className="xs:hidden">Paper</span>
              </button>
              {currentSectionIndex < activeSections.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="bg-[#2f74a8] hover:bg-[#256291] text-white text-xs font-bold px-2 sm:px-2.5 py-1 rounded shadow-xs transition-colors active:scale-95 whitespace-nowrap cursor-pointer flex items-center gap-1"
                  title="Submit current section and proceed"
                >
                  <span className="material-symbols-outlined text-[0.9375rem]">arrow_forward</span>
                  <span className="hidden xs:inline">Next Section</span>
                  <span className="xs:hidden">Next Sec</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="bg-[#10a54a] hover:bg-[#0da044] text-white text-xs font-bold px-2.5 sm:px-3 py-1 rounded shadow-xs transition-colors active:scale-95 whitespace-nowrap cursor-pointer flex items-center gap-1"
                  title="Submit examination"
                >
                  <span className="material-symbols-outlined text-[0.9375rem]">check_circle</span>
                  <span>Submit Exam</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowExitModal(true)}
                className="bg-[#285070] hover:bg-[#1f3f58] text-white/90 hover:text-white text-xs font-semibold px-2 sm:px-2.5 py-1 rounded border border-[#446d8f] transition-colors cursor-pointer"
                title="Exit exam session"
              >
                Exit
              </button>
            </div>
          </div>

          {/* Section Navigation Tabs */}
          <div className="bg-[#f0f3f6] border-b border-[#c8d2dc] px-3 sm:px-4 pt-1.5 pb-0 flex items-center gap-1 overflow-x-auto shrink-0 select-none">
            {activeSections.map((sec, idx) => {
              const isActive = idx === currentSectionIndex;
              const isPast = idx < currentSectionIndex;
              return (
                <button
                  key={sec.id || sec.title}
                  type="button"
                  onClick={() => handleTrySwitchSection(idx)}
                  className={`px-3.5 sm:px-5 py-2 text-xs font-bold uppercase transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#1976d2] text-white shadow-xs"
                      : isPast
                      ? "bg-[#e2e7ec] text-gray-400 cursor-not-allowed"
                      : "bg-[#e2e7ec] hover:bg-[#d6dee5] text-[#333333]"
                  }`}
                >
                  {sec.title} {isPast ? "✓" : ""}
                </button>
              );
            })}
          </div>

          {/* Sub-bar: "Sections" label & Countdown / Tools */}
          <div className="bg-white border-b border-[#c8d2dc] px-3 sm:px-4 py-1.5 flex justify-between items-center shrink-0 select-none text-xs">
            <div className="font-bold text-[#222222] text-xs sm:text-sm">
              Sections
            </div>
            <div className="flex items-center gap-2.5 sm:gap-4 text-xs text-[#222222]">
              <button
                type="button"
                onClick={onOpenCalculator}
                className="p-1 border border-[#c8d2dc] hover:bg-gray-100 rounded text-[#4a5568] transition-colors cursor-pointer"
                title="On-Screen Scientific Calculator"
              >
                <span className="material-symbols-outlined block text-[1.0625rem]">calculate</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen?.().catch(() => {});
                  } else {
                    document.exitFullscreen?.().catch(() => {});
                  }
                }}
                className="p-1 border border-[#c8d2dc] hover:bg-gray-100 rounded text-[#4a5568] transition-colors cursor-pointer"
                title="Toggle Fullscreen"
              >
                <span className="material-symbols-outlined block text-[1.0625rem]">crop_free</span>
              </button>
              <div className="font-mono text-xs sm:text-sm font-semibold text-[#222222] whitespace-nowrap">
                Time Left: <span className="font-bold">{formatTime(secondsRemaining)}</span>
              </div>
            </div>
          </div>

          {/* Mobile Sub-Header View Switcher Tabs (Only visible on < lg screens) */}
          <div className="flex lg:hidden border-b border-[#c8d2dc] bg-[#f0f3f6] text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setMobileExamTab('question')}
              className={`flex-1 py-2.5 px-2 text-center border-r border-[#c8d2dc] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mobileExamTab === 'question' ? 'bg-[#1976d2] text-white shadow-xs' : 'bg-white hover:bg-gray-50 text-[#333]'
              }`}
            >
              <span className="material-symbols-outlined text-[1rem]">help</span>
              <span>Question</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileExamTab('passage')}
              className={`flex-1 py-2.5 px-2 text-center border-r border-[#c8d2dc] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mobileExamTab === 'passage' ? 'bg-[#1976d2] text-white shadow-xs' : 'bg-white hover:bg-gray-50 text-[#333]'
              }`}
            >
              <span className="material-symbols-outlined text-[1rem]">menu_book</span>
              <span>Passage</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileExamTab('palette')}
              className={`flex-1 py-2.5 px-2 text-center flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mobileExamTab === 'palette' ? 'bg-[#1976d2] text-white shadow-xs' : 'bg-white hover:bg-gray-50 text-[#333]'
              }`}
            >
              <span className="material-symbols-outlined text-[1rem]">grid_view</span>
              <span>Palette</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[0.625rem] font-bold leading-none ${
                mobileExamTab === 'palette' ? 'bg-white/25 text-white' : 'bg-blue-100 text-[#1976d2]'
              }`}>
                {answeredCount}/{currentQuestions.length}
              </span>
            </button>
          </div>

          {/* Core Panel Content Layout */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-white">
            
            {/* Left Main Area: Contains Passage + Question Split Area + Full-Width Action Toolbar */}
            <div className={`flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden ${
              mobileExamTab === 'palette' ? 'hidden lg:flex' : 'flex'
            }`}>
              
              {/* Split Content Area (Passage on Left, Question on Right) */}
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden relative">
                
                {/* Left side Passage content pane */}
                {(!isPassageCollapsed || mobileExamTab === 'passage') && (
                  <div className={`w-full lg:w-1/2 flex flex-col border-b lg:border-b-0 lg:border-r border-[#c8d2dc] bg-white overflow-hidden ${
                    mobileExamTab === 'passage' ? 'flex' : 'hidden lg:flex'
                  }`}>
                    <div className="p-3.5 border-b border-gray-200 bg-white shrink-0 flex items-center justify-between">
                      <h2 className="font-bold text-xs sm:text-sm text-[#111] leading-snug">
                        {currentQ?.passageTitle || (currentQ?.passage ? "Reading Comprehension / Set Context" : (activeMock.passageTitle || "The passage below is accompanied by four questions. Based on the passage, choose the best answer for each question."))}
                      </h2>
                      {currentQ?.passage && (
                        <span className="hidden sm:inline-block text-[0.625rem] font-mono bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded shrink-0 ml-2">
                          RC / Set Context
                        </span>
                      )}
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs sm:text-sm text-[#222] font-sans leading-relaxed whitespace-pre-line select-text space-y-3">
                      {currentQ?.passage || activeMock.passageText || "Read all instructions carefully. Answer each question sequentially within the section time bounds."}
                    </div>
                  </div>
                )}

                {/* Splitter collapse toggle on desktop */}
                <div className="hidden lg:flex items-center justify-center -mx-2 z-20 self-center">
                  <button
                    type="button"
                    onClick={() => setIsPassageCollapsed(!isPassageCollapsed)}
                    className="w-4 h-9 bg-black hover:bg-gray-800 text-white flex items-center justify-center rounded-r cursor-pointer shadow-sm transition-colors"
                    title={isPassageCollapsed ? "Expand Passage" : "Collapse Passage"}
                  >
                    <span className="material-symbols-outlined text-[0.875rem]">
                      {isPassageCollapsed ? "chevron_right" : "chevron_left"}
                    </span>
                  </button>
                </div>

                {/* Middle Question pane */}
                <div className={`w-full ${isPassageCollapsed ? 'lg:w-full' : 'lg:w-1/2'} flex-1 min-h-0 flex flex-col bg-white overflow-hidden ${
                  mobileExamTab === 'question' ? 'flex' : 'hidden lg:flex'
                }`}>
                  {currentQ ? (
                    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 select-text">
                      <h3 className="font-sans text-xs sm:text-sm font-medium text-[#111827] leading-snug">
                        Question {currentQ.number || (currentQuestionIndex + 1)}. {currentQ.prompt}
                      </h3>

                      {/* Question Diagram / Image if attached */}
                      {(currentQ.image || currentQ.imageUrl) && (
                        <div className="my-3 p-3 bg-gray-50 border border-gray-200 rounded flex flex-col items-center justify-center">
                          <img
                            src={currentQ.image || currentQ.imageUrl}
                            alt={`Diagram for Question ${currentQ.number || (currentQuestionIndex + 1)}`}
                            className="max-h-80 max-w-full object-contain rounded shadow-xs"
                          />
                          <span className="text-[0.625rem] text-gray-500 font-mono mt-1">Figure / Problem Diagram</span>
                        </div>
                      )}

                      {/* Options Radio List */}
                      <div className="space-y-2.5 sm:space-y-3 pt-2">
                        {currentQ.options.map((opt) => {
                          const isSelected = selectedAnswers[currentQ.id] === opt.key;
                          return (
                            <div
                              key={opt.key}
                              role="button"
                              tabIndex={0}
                              onClick={() => handleSelectOption(currentQ.id, opt.key)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleSelectOption(currentQ.id, opt.key);
                                }
                              }}
                              className={`flex items-start gap-3 p-2.5 sm:p-2 rounded-md transition-colors cursor-pointer select-none group ${
                                isSelected
                                  ? "bg-blue-50/70 border border-[#1976d2]/30 shadow-2xs font-medium"
                                  : "border border-transparent hover:bg-blue-50/30 active:bg-blue-50/50"
                              }`}
                            >
                              {/* Native-style Radio Indicator */}
                              <div className="mt-0.5 shrink-0">
                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                                  isSelected ? "border-2 border-[#1976d2] bg-white" : "border-[#777777] bg-white group-hover:border-[#1976d2]"
                                }`}>
                                  {isSelected && (
                                    <div className="w-2 h-2 rounded-full bg-[#1976d2]" />
                                  )}
                                </div>
                              </div>
                              <div className="text-xs sm:text-sm text-[#222222] leading-relaxed select-text">
                                {opt.text}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-xs text-gray-400 italic font-mono py-12">No questions configured for this section.</div>
                  )}
                </div>

              </div>

              {/* Question Bottom Action Toolbar - Responsive: 2 tiers on mobile, single row on desktop */}
              <div className="border-t border-[#c8d2dc] bg-[#f0f4f8] p-2 sm:px-4 sm:py-2.5 lg:h-12 lg:py-0 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-2.5 shrink-0 select-none pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:pb-0">
                
                {/* Secondary Actions: Previous, Clear Response, Mark for Review & Next, and Mobile Submit */}
                <div className="flex items-center gap-1.5 sm:gap-2 w-full lg:w-auto">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={currentQuestionIndex === 0}
                    className={`flex-1 lg:flex-initial px-2.5 sm:px-4 py-2 lg:py-1.5 border rounded text-xs font-semibold transition-colors text-center whitespace-nowrap ${
                      currentQuestionIndex === 0
                        ? "border-gray-300 text-gray-300 bg-white cursor-not-allowed"
                        : "border-[#7ea8cc] bg-white text-[#1976d2] hover:bg-blue-50 active:scale-95 cursor-pointer shadow-2xs"
                    }`}
                  >
                    Previous
                  </button>
                  {currentQ && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleClearResponse(currentQ.id)}
                        className="flex-1 lg:flex-initial px-2 sm:px-4 py-2 lg:py-1.5 border border-[#7ea8cc] bg-white text-[#1976d2] hover:bg-blue-50 active:scale-95 rounded text-xs font-semibold transition-colors cursor-pointer text-center whitespace-nowrap shadow-2xs"
                      >
                        <span className="hidden sm:inline">Clear Response</span>
                        <span className="sm:hidden">Clear</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleMarkForReview(currentQ.id);
                          if (mobileExamTab === 'passage') setMobileExamTab('question');
                        }}
                        className="flex-1 lg:flex-initial px-2 sm:px-4 py-2 lg:py-1.5 border border-[#7ea8cc] bg-white text-[#1976d2] hover:bg-blue-50 active:scale-95 rounded text-xs font-semibold transition-colors cursor-pointer text-center whitespace-nowrap shadow-2xs"
                      >
                        <span className="hidden sm:inline">Mark for Review &amp; Next</span>
                        <span className="sm:hidden">Mark &amp; Next</span>
                      </button>
                    </>
                  )}
                  {/* Mobile-only action button: Next Section or Submit Exam */}
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className={`lg:hidden flex-1 px-2 py-2 text-white rounded text-xs font-bold transition-colors cursor-pointer text-center whitespace-nowrap shadow-2xs flex items-center justify-center gap-1 active:scale-95 ${
                      currentSectionIndex < activeSections.length - 1
                        ? "bg-[#2f74a8] hover:bg-[#256291]"
                        : "bg-[#10a54a] hover:bg-[#0da044]"
                    }`}
                    title={currentSectionIndex < activeSections.length - 1 ? "Advance to Next Section" : "Submit Examination"}
                  >
                    <span className="material-symbols-outlined text-[0.875rem]">
                      {currentSectionIndex < activeSections.length - 1 ? "arrow_forward" : "check_circle"}
                    </span>
                    <span>{currentSectionIndex < activeSections.length - 1 ? "Next Sec" : "Submit"}</span>
                  </button>
                </div>

                {/* Primary Action: Save & Next (Full width prominent button on Mobile, Inline on Desktop) */}
                {currentQ && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveAndNext(currentQ.id);
                      if (mobileExamTab === 'passage') setMobileExamTab('question');
                    }}
                    className="w-full lg:w-auto px-6 py-2.5 lg:py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-bold rounded text-xs shadow-xs active:scale-[0.98] lg:active:scale-95 transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Save &amp; Next</span>
                    <span className="material-symbols-outlined text-[1rem] lg:hidden">arrow_forward</span>
                  </button>
                )}

              </div>

            </div>

            {/* Right side Question palette index bar */}
            <aside className={`w-full lg:w-[270px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#c8d2dc] bg-white flex flex-col justify-between overflow-hidden select-none font-sans ${
              mobileExamTab === 'palette' ? 'flex' : 'hidden lg:flex'
            }`}>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {/* Candidate Info Profile */}
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-300 flex items-center justify-center overflow-hidden shrink-0">
                      <span className="material-symbols-outlined text-xl text-[#356588]">person</span>
                    </div>
                    <div className="leading-tight">
                      <p className="font-semibold text-xs text-[#222222]">{currentUser?.name || "Rishabh"}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileExamTab('question')}
                    className="lg:hidden text-xs text-[#1976d2] font-semibold flex items-center gap-1 hover:underline cursor-pointer bg-blue-50 px-2 py-1 rounded"
                  >
                    <span>To Question</span>
                    <span className="material-symbols-outlined text-[0.875rem]">arrow_forward</span>
                  </button>
                </div>

                {/* Legend Status Counters */}
                <div className="grid grid-cols-2 gap-x-2 gap-y-2 text-[0.6875rem] text-[#333333]">
                  {/* Answered */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 shrink-0 flex items-center justify-center font-bold text-xs text-white cbt-shape-answered bg-[#10a54a]">
                      {answeredCount}
                    </div>
                    <span className="leading-tight">Answered</span>
                  </div>

                  {/* Not Answered */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 shrink-0 flex items-center justify-center font-bold text-xs text-white cbt-shape-not-answered bg-[#eb3b3b]">
                      {notAnsweredCount}
                    </div>
                    <div className="leading-tight text-[0.625rem]">
                      Not<br/>Answered
                    </div>
                  </div>

                  {/* Not Visited */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 shrink-0 flex items-center justify-center font-bold text-xs rounded cbt-btn-not-visited">
                      {notVisitedCount}
                    </div>
                    <span className="leading-tight">Not Visited</span>
                  </div>

                  {/* Marked for Review */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 shrink-0 flex items-center justify-center font-bold text-xs text-white rounded-full bg-[#7e3f98]">
                      {markedCount}
                    </div>
                    <div className="leading-tight text-[0.625rem]">
                      Marked for<br/>Review
                    </div>
                  </div>

                  {/* Answered & Marked for review */}
                  <div className="col-span-2 flex items-center gap-2 pt-0.5">
                    <div className="w-7 h-7 shrink-0 flex items-center justify-center font-bold text-xs text-white rounded-full bg-[#7e3f98] relative">
                      {answeredMarkedCount}
                      <span className="w-2 h-2 bg-[#10a54a] rounded-full border border-white absolute -bottom-0.5 -right-0.5" />
                    </div>
                    <span className="leading-tight text-[0.625rem]">Answered &amp; Marked for review</span>
                  </div>
                </div>

                {/* Blue accent divider bar - touches both edges */}
                <div className="h-1.5 bg-[#1976d2] w-full my-2.5" />

                {/* Question Numbers Grid (4 columns) */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {currentQuestions.map((q, idx) => {
                    const isCurrent = currentQuestionIndex === idx;
                    const status = getQuestionStatus(q, idx);

                    let shapeClass = "rounded cbt-btn-not-visited font-semibold";
                    let isAnsweredMarked = false;

                    if (status === 'answered') {
                      shapeClass = "cbt-shape-answered bg-[#10a54a] text-white font-bold";
                    } else if (status === 'not_answered') {
                      shapeClass = "cbt-shape-not-answered bg-[#eb3b3b] text-white font-bold";
                    } else if (status === 'marked') {
                      shapeClass = "rounded-full bg-[#7e3f98] text-white font-bold";
                    } else if (status === 'answered_marked') {
                      shapeClass = "rounded-full bg-[#7e3f98] text-white font-bold relative";
                      isAnsweredMarked = true;
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentQuestionIndex(idx);
                          if (mobileExamTab === 'palette') setMobileExamTab('question');
                        }}
                        className={`w-full h-9 sm:h-10 flex items-center justify-center text-xs transition-transform active:scale-90 cursor-pointer ${shapeClass} ${
                          isCurrent ? "ring-2 ring-[#1976d2] ring-offset-1 scale-105 z-10 shadow-sm" : ""
                        }`}
                      >
                        {idx + 1}
                        {isAnsweredMarked && (
                          <span className="w-2 h-2 bg-[#10a54a] rounded-full border border-white absolute -bottom-0.5 -right-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Submit/Next Section Button */}
              <div className="h-12 border-t border-[#c8d2dc] bg-[#f0f4f8] px-3 flex items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className={`w-full py-2.5 sm:py-1.5 font-bold text-xs rounded transition-colors text-center cursor-pointer shadow-xs uppercase tracking-wider active:scale-[0.98] ${
                    currentSectionIndex < activeSections.length - 1
                      ? "bg-[#2f74a8] hover:bg-[#256291] text-white"
                      : "bg-[#10a54a] hover:bg-[#0da044] text-white"
                  }`}
                >
                  {currentSectionIndex < activeSections.length - 1
                    ? `Submit & Next (${activeSections[currentSectionIndex + 1]?.title})`
                    : "Submit Examination"}
                </button>
              </div>
            </aside>
          </div>

          {/* Bottom Exam Status and Action Bar - Always visible across bottom */}
          <footer className="bg-[#f8fafc] border-t border-[#c8d2dc] px-4 md:px-6 py-2.5 flex flex-col sm:flex-row justify-between items-center shrink-0 gap-2 text-xs select-none">
            <div className="flex items-center gap-2 font-mono text-[0.6875rem] sm:text-xs text-gray-700 font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#1976d2]" />
              <span>Current Section: <strong className="text-black">{currentSection.title}</strong></span>
              <span>•</span>
              <span>Attempted: <strong className="text-[#10a54a]">{currentQuestions.filter(q => savedAnswers[q?.id]).length}</strong>/{currentQuestions.length}</span>
              <span>•</span>
              <span>Total Mock Questions: <strong>{activeSections.reduce((acc, s) => acc + (s.questions?.length || 0), 0)}</strong></span>
            </div>
            <div className="w-full sm:w-auto flex items-center justify-end gap-2">
              {currentSectionIndex < activeSections.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="w-full sm:w-auto bg-[#2f74a8] hover:bg-[#256291] text-white px-5 py-1.5 font-bold uppercase tracking-wider text-xs rounded transition-colors shadow-xs active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  <span>Submit Section &amp; Next →</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="w-full sm:w-auto bg-[#10a54a] hover:bg-[#0da044] text-white px-6 py-1.5 font-bold uppercase tracking-wider text-xs rounded transition-colors shadow-xs active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[1rem]">check_circle</span>
                  <span>Submit Final Test</span>
                </button>
              )}
            </div>
          </footer>

          {/* Question Paper Modal */}
          {showQuestionPaper && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white max-w-3xl w-full max-h-[85vh] rounded shadow-2xl flex flex-col overflow-hidden border border-[#c8d2dc]">
                <div className="bg-[#356588] text-white px-5 py-3 flex justify-between items-center shrink-0">
                  <h3 className="font-bold text-sm tracking-wide text-[#f5d76e]">
                    Question Paper - {currentSection.title}
                  </h3>
                  <button
                    type="button"
                    aria-label="Close Question Paper"
                    onClick={() => setShowQuestionPaper(false)}
                    className="text-white hover:text-gray-200 text-lg font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="p-6 overflow-y-auto space-y-6 text-xs text-[#222]">
                  {currentQuestions.map((q, idx) => (
                    <div key={q.id} className="border-b border-gray-200 pb-4 space-y-2">
                      <p className="font-bold text-[#1976d2]">
                        Question {idx + 1} [{currentSection.title}]
                      </p>
                      <p className="font-medium text-sm text-[#111]">{q.prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-2">
                        {q.options.map((opt) => (
                          <div key={opt.key} className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full border border-gray-400 flex items-center justify-center text-[0.625rem] font-bold">
                              {opt.key}
                            </span>
                            <span>{opt.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-gray-50 border-t border-gray-200 p-3 flex justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowQuestionPaper(false)}
                    className="px-5 py-1.5 bg-[#356588] hover:bg-[#2c5370] text-white text-xs font-semibold rounded cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Submit Confirmation Modal */}
          {showSubmitModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
              <div className="bg-white max-w-md w-full max-h-[90vh] max-h-[90dvh] rounded-lg shadow-2xl flex flex-col overflow-hidden border border-[#c8d2dc] animate-fadeIn">
                
                {/* Modal Header */}
                <div className="bg-[#356588] text-white px-4 sm:px-5 py-3 flex justify-between items-center shrink-0">
                  <h3 className="font-bold text-sm tracking-wide text-[#f5d76e] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[1.125rem]">
                      {currentSectionIndex < activeSections.length - 1 ? "arrow_forward" : "fact_check"}
                    </span>
                    {currentSectionIndex < activeSections.length - 1
                      ? `Submit Section: ${currentSection.title}`
                      : "Submit Examination"}
                  </h3>
                  <button
                    type="button"
                    aria-label="Close Submit Modal"
                    onClick={() => setShowSubmitModal(false)}
                    className="text-white hover:text-gray-200 text-lg font-bold cursor-pointer p-1"
                  >
                    ✕
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs text-[#333]">
                  <div>
                    <p className="font-bold text-sm text-[#111]">
                      {currentSectionIndex < activeSections.length - 1
                        ? `Section ${currentSectionIndex + 1} of ${activeSections.length}: ${currentSection.title}`
                        : "Final Section Review"}
                    </p>
                    <p className="text-gray-600 text-xs mt-0.5">
                      {currentSectionIndex < activeSections.length - 1
                        ? "Review your current section attempt status below:"
                        : "Review your overall exam attempt status before final submission:"}
                    </p>
                  </div>

                  {/* Status Counters Box */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5 bg-gray-50 p-3 rounded border border-gray-200">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10a54a] shrink-0" />
                      <span>Answered: <strong className="text-[#10a54a] text-sm">{answeredCount}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#eb3b3b] shrink-0" />
                      <span>Not Answered: <strong className="text-[#eb3b3b] text-sm">{notAnsweredCount}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-gray-400 shrink-0" />
                      <span>Not Visited: <strong className="text-gray-700 text-sm">{notVisitedCount}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#7e3f98] shrink-0" />
                      <span>Review: <strong className="text-[#7e3f98] text-sm">{markedCount + answeredMarkedCount}</strong></span>
                    </div>
                  </div>

                  {/* Explanatory summary message */}
                  {currentSectionIndex < activeSections.length - 1 ? (
                    !isCurrentSecCompleted ? (
                      <div className="bg-amber-50 border border-amber-300 p-3 rounded text-amber-900 text-xs leading-relaxed flex items-start gap-2">
                        <span className="material-symbols-outlined text-amber-600 text-[1.125rem] shrink-0 mt-0.5">warning</span>
                        <div>
                          <strong className="block font-semibold">Section Incomplete ({currentSecUnattempted.length} remaining)</strong>
                          <span>You cannot switch to <strong>{activeSections[currentSectionIndex + 1]?.title}</strong> until all <strong>{currentSecQuestions.length}</strong> questions in <strong>{currentSection.title}</strong> are answered ({currentSecUnattempted.length} remaining) or section time expires.</span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-green-50 border border-green-200 p-3 rounded text-green-900 text-xs leading-relaxed flex items-start gap-2">
                        <span className="material-symbols-outlined text-green-600 text-[1.125rem] shrink-0 mt-0.5">check_circle</span>
                        <div>
                          <strong className="block font-semibold text-green-800">All Questions in Section Answered!</strong>
                          <span>You have answered every question in <strong>{currentSection.title}</strong>. You may now proceed to <strong>{activeSections[currentSectionIndex + 1]?.title}</strong>.</span>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="bg-blue-50 border border-blue-200 p-3 rounded text-blue-900 text-xs leading-relaxed flex items-start gap-2">
                      <span className="material-symbols-outlined text-blue-600 text-[1.125rem] shrink-0 mt-0.5">help</span>
                      <div>
                        <strong className="block font-semibold text-blue-900">Final Exam Submission</strong>
                        <span>You are finalizing your complete mock test. All sections will be locked and your final score, percentile, and analytics will be calculated.</span>
                      </div>
                    </div>
                  )}

                </div>

                {/* Modal Footer Actions */}
                <div className="bg-gray-50 border-t border-gray-200 p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(false)}
                    className="order-2 sm:order-1 px-4 py-2 border border-gray-300 bg-white hover:bg-gray-100 text-[#333] text-xs font-semibold rounded cursor-pointer text-center"
                  >
                    Continue Answering
                  </button>

                  {/* In starting sections: Proceed to Next Section (only if all current section questions answered) */}
                  {currentSectionIndex < activeSections.length - 1 ? (
                    <button
                      type="button"
                      disabled={!isCurrentSecCompleted}
                      onClick={() => {
                        if (!isCurrentSecCompleted) return;
                        setShowSubmitModal(false);
                        handleTrySwitchSection(currentSectionIndex + 1, true);
                      }}
                      className={`order-1 sm:order-2 px-5 py-2 text-xs font-bold rounded text-center whitespace-nowrap shadow-xs flex items-center justify-center gap-1 transition-colors ${
                        isCurrentSecCompleted
                          ? "bg-[#2f74a8] hover:bg-[#256291] text-white cursor-pointer active:scale-95"
                          : "bg-gray-300 text-gray-500 cursor-not-allowed opacity-75"
                      }`}
                    >
                      <span>Proceed to Next Section ({activeSections[currentSectionIndex + 1]?.title})</span>
                      <span className="material-symbols-outlined text-[0.9375rem]">arrow_forward</span>
                    </button>
                  ) : (
                    /* In final section: Submit Entire Exam */
                    <button
                      type="button"
                      onClick={() => {
                        setShowSubmitModal(false);
                        handleSubmitTest(true);
                      }}
                      className="order-1 sm:order-2 px-5 py-2 text-xs font-bold rounded text-center whitespace-nowrap shadow-xs flex items-center justify-center gap-1 transition-colors bg-[#10a54a] hover:bg-[#0da044] text-white cursor-pointer active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[0.9375rem]">check_circle</span>
                      <span>Submit Entire Exam</span>
                    </button>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* Exit Confirmation Modal */}
          {showExitModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white max-w-sm w-full rounded shadow-2xl overflow-hidden border border-[#c8d2dc]">
                <div className="bg-[#356588] text-white px-4 py-3 flex justify-between items-center">
                  <h3 className="font-bold text-sm tracking-wide text-[#f5d76e]">Exit Exam</h3>
                  <button
                    type="button"
                    aria-label="Close Exit Modal"
                    onClick={() => setShowExitModal(false)}
                    className="text-white hover:text-gray-200 text-lg font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="p-4 space-y-3 text-xs text-[#333]">
                  <p className="font-semibold text-sm text-[#111]">Exit this mock test?</p>
                  <p className="text-gray-600 leading-relaxed">
                    Your current answers and progress are saved in your session. You can resume anytime from the mock test page.
                  </p>
                </div>
                <div className="bg-gray-50 border-t border-gray-200 p-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExitModal(false)}
                    className="px-3 py-1.5 border border-gray-300 bg-white hover:bg-gray-100 text-[#333] text-xs font-semibold rounded cursor-pointer"
                  >
                    Stay in Exam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitModal(false);
                      setView('mock-tests');
                    }}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded cursor-pointer"
                  >
                    Exit Exam
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScreenShield>
      )}

      {/* VIEW 7: TEST ANALYSIS & SCORE SUMMARY */}
      {view === 'analysis' && isUserSignedIn && testScoreMetrics && activeMock && activeMockAllowed && (
        <ScreenShield isActive={true} user={currentUser}>
          <div className="relative p-6 md:p-12 max-w-[59.375rem] mx-auto w-full space-y-8 animate-fadeIn text-black dark:text-white protected-exam-zone">
            <ExamWatermark user={currentUser} />
            <header className="text-center space-y-2">
            <span className="material-symbols-outlined text-4xl text-black dark:text-yellow-400">emoji_events</span>
            <h1 className="font-display font-black text-2xl md:text-3xl uppercase tracking-tight text-black dark:text-white">Attempt Assessment Summary</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">Detailed performance metric review for {activeMock.title}</p>
          </header>

          {/* Stats breakdown grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 text-center space-y-1 transition-colors">
              <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">Total Score</p>
              <p className="font-display font-black text-2xl text-black dark:text-white">
                {testScoreMetrics.totalMarks} <span className="text-xs font-mono font-normal text-gray-400 dark:text-gray-500">/ {testScoreMetrics.maxMarks || (activeSections.flatMap(s => s.questions).length * 3)}</span>
              </p>
            </div>
            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 text-center space-y-1 transition-colors">
              <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">Correct / Wrong</p>
              <p className="font-display font-black text-2xl text-black dark:text-white">
                <span className="text-green-700 dark:text-green-400">{testScoreMetrics.correct}</span>
                <span className="text-gray-400 dark:text-gray-500 mx-1">/</span>
                <span className="text-red-600 dark:text-red-400">{testScoreMetrics.wrong}</span>
              </p>
            </div>
            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 text-center space-y-1 transition-colors">
              <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">Accuracy %</p>
              <p className="font-display font-black text-2xl text-black dark:text-white">{testScoreMetrics.accuracy}%</p>
            </div>
            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 text-center space-y-1 transition-colors">
              <p className="text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">CAT Percentile</p>
              <p className="font-display font-black text-2xl text-black dark:text-white">{testScoreMetrics.percentile} %ile</p>
            </div>
          </div>

          {/* Sectional Performance Breakdown */}
          {testScoreMetrics.sectionBreakdowns && testScoreMetrics.sectionBreakdowns.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display font-bold uppercase text-xs tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white">
                Section-Wise Performance Breakdown
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                {testScoreMetrics.sectionBreakdowns.map((sec) => (
                  <div key={sec.sectionId || sec.sectionTitle} className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-4 space-y-3 shadow-xs transition-colors">
                    <div className="flex justify-between items-center border-b border-black dark:border-white/20 pb-2">
                      <span className="font-bold uppercase text-black dark:text-white">{sec.sectionTitle}</span>
                      <span className="font-bold text-black dark:text-white text-sm bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 font-mono">
                        {sec.score > 0 ? `+${sec.score}` : sec.score} pts
                      </span>
                    </div>
                    <div className="space-y-1.5 text-[0.6875rem]">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Correct Answers:</span>
                        <span className="font-bold text-green-700 dark:text-green-400">{sec.correct}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Incorrect Answers:</span>
                        <span className="font-bold text-red-600 dark:text-red-400">{sec.wrong}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Unattempted:</span>
                        <span className="font-bold text-gray-700 dark:text-gray-300">{sec.unattempted}</span>
                      </div>
                      <div className="flex justify-between items-center border-t border-gray-100 dark:border-zinc-800 pt-1.5 mt-1">
                        <span className="text-gray-600 dark:text-gray-400">Section Accuracy:</span>
                        <span className="font-bold text-black dark:text-white">{sec.accuracy}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Avg Time / Question:</span>
                        <span className="font-bold text-black dark:text-white">{sec.avgTimePerQ} sec</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dynamic Review solutions mapping */}
          <div className="space-y-4">
            <h3 className="font-display font-bold uppercase text-xs tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white">
              Question-by-Question Solution Review
            </h3>
            <div className="space-y-6 divide-y divide-gray-200 dark:divide-zinc-800">
              {activeSections.flatMap(sec => sec.questions).map((q, idx) => {
                const chosen = savedAnswers[q.id];
                const isCorrect = chosen === q.correctKey;
                const timeSpent = questionTimeSpent[q.id] || 0;
                const isSlowest = testScoreMetrics.slowestQId === q.id;

                const chosenOpt = q.options?.find(o => o.key === chosen);
                const correctOpt = q.options?.find(o => o.key === q.correctKey);

                return (
                  <div key={q.id || `analysis-q-${q.number || q.prompt}`} className={`pt-6 first:pt-0 space-y-3 text-xs ${isSlowest ? 'bg-amber-50 dark:bg-amber-950/30 p-4 border border-amber-300 dark:border-amber-700/60 rounded-xs' : ''}`}>
                    <div className="flex flex-wrap justify-between items-center gap-2 font-mono border-b border-gray-100 dark:border-zinc-800 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold border border-black dark:border-white bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 text-[0.625rem]">
                          Question #{idx + 1} [{q.section || "General"}]
                        </span>
                        {isSlowest && (
                          <span className="bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 border border-amber-400 dark:border-amber-600 text-[0.625rem] px-2 py-0.5 font-bold uppercase flex items-center gap-1">
                            🐢 Slowest Question ({timeSpent}s vs avg {testScoreMetrics.overallAvgTime}s)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-gray-500 dark:text-gray-400 font-bold text-[0.6875rem]">Time Spent: {timeSpent}s</span>
                        <span className={`px-3 py-1 text-[0.625rem] uppercase font-bold border ${
                          isCorrect 
                            ? 'border-green-600 text-green-800 dark:text-green-300 bg-green-50 dark:bg-green-950/50' 
                            : chosen 
                            ? 'border-red-600 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50' 
                            : 'border-gray-300 dark:border-zinc-700 text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-zinc-800'
                        }`}>
                          {isCorrect ? '✓ Correct (+3)' : chosen ? '✗ Incorrect (-1)' : '– Unattempted (0)'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {/* Passage / Caselet context if attached */}
                      {(q.passage || q.passageTitle) && (
                        <details className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 rounded text-xs space-y-2">
                          <summary className="font-bold text-blue-900 dark:text-blue-300 cursor-pointer uppercase text-[0.625rem] select-none flex items-center gap-1.5">
                            <span>📖 Reference Passage: {q.passageTitle || "Passage Context"}</span>
                            <span className="text-[0.5625rem] text-gray-500 lowercase font-normal">(click to expand/collapse)</span>
                          </summary>
                          {q.passage && (
                            <div className="pt-2 text-gray-800 dark:text-zinc-300 font-sans leading-relaxed whitespace-pre-line text-xs border-t border-blue-200 dark:border-blue-900/60">
                              {q.passage}
                            </div>
                          )}
                        </details>
                      )}

                      {/* Image / Diagram if attached */}
                      {(q.image || q.imageUrl) && (
                        <div className="my-2 p-2.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded flex flex-col items-center justify-center">
                          <img
                            src={q.image || q.imageUrl}
                            alt={`Diagram for Question #${idx + 1}`}
                            className="max-h-64 max-w-full object-contain rounded"
                          />
                          <span className="text-[0.625rem] text-gray-500 dark:text-zinc-400 font-mono mt-1">Figure / Problem Diagram</span>
                        </div>
                      )}

                      <p className="font-sans font-semibold text-black dark:text-white leading-snug text-sm">{q.prompt}</p>

                      {/* Display explicit comparison of Your Answer vs Correct Answer */}
                      <div className="flex flex-col sm:flex-row gap-3 bg-surface-low dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-3 font-mono text-[0.6875rem]">
                        <div className="flex-1">
                          <span className="text-gray-500 dark:text-gray-400 uppercase text-[0.625rem] block font-bold">Your Submitted Answer:</span>
                          <span className={chosen ? (isCorrect ? "font-bold text-green-700 dark:text-green-400" : "font-bold text-red-600 dark:text-red-400") : "text-gray-400 dark:text-gray-500 italic"}>
                            {chosen ? `Option ${chosen}${chosenOpt ? `: ${chosenOpt.text}` : ''}` : "Not Attempted (Skipped)"}
                          </span>
                        </div>
                        <div className="flex-1">
                          <span className="text-gray-500 dark:text-gray-400 uppercase text-[0.625rem] block font-bold">Correct Answer:</span>
                          <span className="font-bold text-green-700 dark:text-green-400">
                            Option {q.correctKey}{correctOpt ? `: ${correctOpt.text}` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-[0.6875rem]">
                      {q.options.map(opt => {
                        const isThisCorrect = opt.key === q.correctKey;
                        const isThisChosen = opt.key === chosen;

                        let optClass = "border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-300 border";
                        if (isThisCorrect && isThisChosen) {
                          optClass = "border-green-600 dark:border-green-500 bg-green-100 dark:bg-green-950/60 font-bold text-green-900 dark:text-green-200 border-2";
                        } else if (isThisCorrect) {
                          optClass = "border-green-600 dark:border-green-500 bg-green-50 dark:bg-green-950/40 font-bold text-green-800 dark:text-green-300 border-2";
                        } else if (isThisChosen) {
                          optClass = "border-red-500 dark:border-red-500 bg-red-50 dark:bg-red-950/40 font-bold text-red-700 dark:text-red-300 border-2";
                        }

                        return (
                          <div key={opt.key} className={`p-2.5 rounded-xs ${optClass}`}>
                            <span className="font-bold mr-1">{opt.key}:</span> {opt.text}
                            {isThisCorrect && isThisChosen && <span className="ml-1 text-green-800 dark:text-green-300 font-bold">✓ (Your Answer - Correct)</span>}
                            {isThisCorrect && !isThisChosen && <span className="ml-1 text-green-700 dark:text-green-400 font-bold">✓ (Correct Answer)</span>}
                            {!isThisCorrect && isThisChosen && <span className="ml-1 text-red-600 dark:text-red-400 font-bold">✗ (Your Choice)</span>}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="p-3 bg-surface-low dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-sm font-sans space-y-1">
                        <p className="font-bold text-black dark:text-white text-[0.625rem] uppercase">Solution Explanation:</p>
                        <p className="text-gray-700 dark:text-gray-300 font-mono text-[0.6875rem] leading-snug">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row justify-center items-center gap-4 font-mono text-xs">
            <button
              type="button"
              onClick={() => setView('mock-tests')}
              className="w-full sm:w-auto border border-black dark:border-white/30 bg-white dark:bg-zinc-900 text-black dark:text-white px-8 py-3 font-bold uppercase tracking-widest hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors active:scale-95 rounded-xs font-mono cursor-pointer"
            >
              Back to Assessments
            </button>
            <button
              type="button"
              onClick={() => {
                setCheckRules(false);
                setCheckTerms(false);
                setView('pre-test', activeMock);
              }}
              className="w-full sm:w-auto bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white px-8 py-3 font-bold uppercase tracking-widest hover:opacity-90 transition-opacity active:scale-95 rounded-xs font-mono cursor-pointer"
            >
              Retake Assessment Now 🔄
            </button>
          </div>
        </div>
      </ScreenShield>
      )}

      {/* VIEW 8: STUDENT DASHBOARD & COMMAND CENTER */}
      {view === 'dashboard' && (
        !currentUser ? (
          authLoading ? (
            <div className="flex flex-col min-h-[45vh] items-center justify-center p-8 text-center text-xs font-mono text-gray-500 dark:text-gray-400">
              <div className="w-6 h-6 border-2 border-black dark:border-white border-t-transparent dark:border-t-transparent rounded-full animate-spin mb-3"></div>
              <span>Loading your student profile…</span>
            </div>
          ) : (
            <LocalAuthCard onLocalSignIn={onLocalSignIn} setView={setView} />
          )
        ) : (
          <StudentDashboard
            currentUser={currentUser}
            students={students}
            courses={courses}
            mocks={mocks}
            testAttempts={testAttempts}
            setView={setView}
            setSelectedCourse={setSelectedCourse}
            onLocalSignOut={onLocalSignOut}
          />
        )
      )}

      {/* VIEW 9: AUTHENTICATE LOGIN AND SIGN UP TOGGLE */}
      {view === 'auth' && (
        <LocalAuthCard onLocalSignIn={onLocalSignIn} setView={setView} />
      )}

    </div>
  );
}
