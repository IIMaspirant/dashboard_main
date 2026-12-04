import React, { useState, useRef, useEffect } from 'react';
import {
  fetchEvents,
  saveEventDoc,
  deleteEventDoc,
  makeStudentAdmin,
  fetchStudents,
  saveStudentDoc,
  approveStudent,
  deleteStudentDoc,
  updateStudentCourses,
  updateStudentMocks,
  updateStudentAccess,
  fetchCounter,
  updateCounter,
  saveCourse,
  deleteCourseDoc,
  saveMock,
  addActivity
} from '../services/firebaseService';
import {
  formatActivityTimestamp,
  filterActivitiesPerPerson,
  isMockGranted,
  sanitizeExternalUrl,
  escapeCsvCell
} from '../utils/adminUtils';

export default function AdminViews({
  view,
  setView,
  courses,
  setCourses,
  mocks,
  setMocks,
  students,
  setStudents,
  activities,
  setActivities,
  onSelectMock,
  onSelectCourse
}) {
  const isSubmittingEventRef = useRef(false);
  const isSubmittingAlumniRef = useRef(false);

  // Course Management State
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchCourse, setSearchCourse] = useState("");
  const [filterCategory, setCategoryFilter] = useState("All");
  
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Quantitative");
  const [newPrice, setNewPrice] = useState("");
  const [newInstructor, setNewInstructor] = useState("Rohan Malhotra");
  const [newDuration, setNewDuration] = useState("3 Months");
  const [newModules, setNewModules] = useState("40+ Modules");

  // Course Editing State
  const [editingCourse, setEditingCourse] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("Quantitative");
  const [editPrice, setEditPrice] = useState("");
  const [editInstructor, setEditInstructor] = useState("");
  const [editInstructorTitle, setEditInstructorTitle] = useState("");
  const [editInstructorImage, setEditInstructorImage] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editSections, setEditSections] = useState([]);

  // Sub-states for edit operations
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [newLectureTitle, setNewLectureTitle] = useState("");
  const [newLectureType, setNewLectureType] = useState("video");
  const [newLectureDuration, setNewLectureDuration] = useState("10:00");
  const [newLecturePreview, setNewLecturePreview] = useState(false);
  const [activeEditSectionIdx, setActiveEditSectionIdx] = useState(null);

  // Mock Test Builder State
  const mockConfiguratorRef = useRef(null);
  const [editingMock, setEditingMock] = useState(null);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [mockTitle, setMockTitle] = useState("CAT Mock Test 2026 - Batch Beta");
  const [mockPass, setMockPass] = useState("85");
  const [mockDifficulty, setMockDifficulty] = useState("HARD");
  
  const [builderSection, setBuilderSection] = useState("Verbal Ability");
  const [varcTimeLimit, setVarcTimeLimit] = useState("40");
  const [lrdiTimeLimit, setLrdiTimeLimit] = useState("40");
  const [quantTimeLimit, setQuantTimeLimit] = useState("40");
  const [posMarks, setPosMarks] = useState("3");
  const [negMarks, setNegMarks] = useState("1");
  const [activeBuilderTab, setActiveBuilderTab] = useState("Verbal Ability");

  const [questionsList, setQuestionsList] = useState([]);

  const [newQPrompt, setNewQPrompt] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctKey, setCorrectKey] = useState("A");
  const [newQExplanation, setNewQExplanation] = useState("");
  const [hasPassage, setHasPassage] = useState(false);
  const [newQPassageTitle, setNewQPassageTitle] = useState("");
  const [newQPassage, setNewQPassage] = useState("");
  const [keepPassageForNext, setKeepPassageForNext] = useState(false);
  const [hasImage, setHasImage] = useState(false);
  const [newQImage, setNewQImage] = useState("");
  const [keepImageForNext, setKeepImageForNext] = useState(false);

  // Student Manager search state
  const [searchStudent, setSearchStudent] = useState("");
  const [studentsSyncing, setStudentsSyncing] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentEmail, setNewStudentEmail] = useState("");
  const [newStudentTarget, setNewStudentTarget] = useState("CAT 2026");
  const [newStudentStatus, setNewStudentStatus] = useState("Active");

  // Student Course & Mock Assignment State
  const [managingStudentCourses, setManagingStudentCourses] = useState(null);
  const [accessModalTab, setAccessModalTab] = useState("courses");
  const [selectedCoursesForStudent, setSelectedCoursesForStudent] = useState([]);
  const [selectedMocksForStudent, setSelectedMocksForStudent] = useState([]);
  const [isSavingCourses, setIsSavingCourses] = useState(false);

  // Calendar & Alumni Events State
  const [adminEvents, setAdminEvents] = useState([]);
  const [adminEventsLoading, setAdminEventsLoading] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showAddAlumniModal, setShowAddAlumniModal] = useState(false);

  // Add Event Form State
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventType, setNewEventType] = useState("checkpoint");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventTime, setNewEventTime] = useState("10:00 IST");
  const [newEventCategory, setNewEventCategory] = useState("Official Milestone");
  const [newEventDesc, setNewEventDesc] = useState("");
  const [newEventLink, setNewEventLink] = useState("");
  const [newEventAdvisory, setNewEventAdvisory] = useState("IIM Calcutta (Convenor)");

  // Add Alumni Meet Form State
  const [newAlumniTitle, setNewAlumniTitle] = useState("");
  const [newAlumniDate, setNewAlumniDate] = useState("");
  const [newAlumniTime, setNewAlumniTime] = useState("19:00 - 20:30 IST");
  const [newAlumniCategory, setNewAlumniCategory] = useState("Strategy & AMA");
  const [newAlumniSpeakerName, setNewAlumniSpeakerName] = useState("");
  const [newAlumniSpeakerRole, setNewAlumniSpeakerRole] = useState("Consultant, McKinsey & Co.");
  const [newAlumniSchool, setNewAlumniSchool] = useState("IIM Ahmedabad");
  const [newAlumniBatch, setNewAlumniBatch] = useState("PGP Class of 2023");
  const [newAlumniCatScore, setNewAlumniCatScore] = useState("99.85%ile");
  const [newAlumniDesc, setNewAlumniDesc] = useState("");
  const [newAlumniLink, setNewAlumniLink] = useState("https://meet.google.com/");

  // Admin Roles State
  const [adminEmailInput, setAdminEmailInput] = useState("");
  const [adminRoleFeedback, setAdminRoleFeedback] = useState(null);
  const [adminRoleLoading, setAdminRoleLoading] = useState(false);
  const [adminUserFilter, setAdminUserFilter] = useState("");

  const fetchAdminEvents = async () => {
    setAdminEventsLoading(true);
    try {
      const eventsList = await fetchEvents();
      if (Array.isArray(eventsList)) setAdminEvents(eventsList);
    } catch (err) {
      console.error("Failed to load events in admin:", err);
    } finally {
      setAdminEventsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAdminEvents();
  }, []);

  const handleRefreshStudents = async () => {
    setStudentsSyncing(true);
    try {
      const freshStudents = await fetchStudents();
      if (Array.isArray(freshStudents)) setStudents(freshStudents);
    } catch (err) {
      console.warn("Failed to sync students from Firestore:", err);
    } finally {
      setStudentsSyncing(false);
    }
  };

  useEffect(() => {
    if (view === "admin-students" || view === "admin-dashboard") {
      handleRefreshStudents();
    }
  }, [view]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!newEventTitle.trim() || !newEventDate || isSubmittingEventRef.current) return;
    const safeLink = newEventLink.trim() ? sanitizeExternalUrl(newEventLink.trim()) : '';
    if (newEventLink.trim() && !safeLink) {
      alert('Please enter a valid http:// or https:// URL.');
      return;
    }
    isSubmittingEventRef.current = true;
    try {
      await saveEventDoc({
        title: newEventTitle.trim(),
        type: newEventType,
        date: newEventDate,
        time: newEventTime,
        category: newEventCategory,
        description: newEventDesc,
        meetLink: safeLink || '',
        speaker: { name: newEventAdvisory, role: "Official Advisory" }
      });
      setShowAddEventModal(false);
      setNewEventTitle("");
      setNewEventDate("");
      setNewEventDesc("");
      setNewEventLink("");
      await fetchAdminEvents();
    } catch (err) {
      console.error("Failed to create event:", err);
    } finally {
      isSubmittingEventRef.current = false;
    }
  };

  const handleCreateAlumniMeet = async (e) => {
    e.preventDefault();
    if (!newAlumniTitle.trim() || !newAlumniDate || !newAlumniSpeakerName.trim() || isSubmittingAlumniRef.current) return;
    const safeLink = newAlumniLink.trim() ? sanitizeExternalUrl(newAlumniLink.trim()) : '';
    if (newAlumniLink.trim() && !safeLink) {
      alert('Please enter a valid http:// or https:// meeting URL.');
      return;
    }
    isSubmittingAlumniRef.current = true;
    try {
      const initials = newAlumniSpeakerName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
      await saveEventDoc({
        title: newAlumniTitle.trim(),
        type: "alumni",
        date: newAlumniDate,
        time: newAlumniTime,
        category: newAlumniCategory,
        description: newAlumniDesc,
        meetLink: safeLink || '',
        speaker: {
          name: newAlumniSpeakerName,
          role: newAlumniSpeakerRole,
          school: newAlumniSchool,
          batch: newAlumniBatch,
          catScore: newAlumniCatScore,
          avatarInitials: initials
        }
      });
      setShowAddAlumniModal(false);
      setNewAlumniTitle("");
      setNewAlumniDate("");
      setNewAlumniSpeakerName("");
      setNewAlumniDesc("");
      await fetchAdminEvents();
    } catch (err) {
      console.error("Failed to create alumni session:", err);
    } finally {
      isSubmittingAlumniRef.current = false;
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm("Are you sure you want to remove this item from the database?")) return;
    try {
      await deleteEventDoc(id);
      setAdminEvents(prev => prev.filter(ev => (ev.id !== id && ev._id !== id)));
    } catch (err) {
      console.error("Failed to delete event:", err);
    }
  };

  const handlePromoteAdmin = async (email, makeAdmin = true) => {
    if (!email) return;
    setAdminRoleLoading(true);
    setAdminRoleFeedback(null);
    try {
      await makeStudentAdmin(email, Boolean(makeAdmin));
      setAdminRoleFeedback({
        type: "success",
        text: `${makeAdmin ? "Granted" : "Revoked"} admin role for ${email}`
      });
      setAdminEmailInput("");
      const freshStudents = await fetchStudents();
      if (Array.isArray(freshStudents)) setStudents(freshStudents);
    } catch (err) {
      setAdminRoleFeedback({ type: "error", text: "Error updating role in Firestore" });
    } finally {
      setAdminRoleLoading(false);
      setTimeout(() => setAdminRoleFeedback(null), 4000);
    }
  };

  // National Day Counter State & Controller
  const [counterTargetDate, setCounterTargetDate] = useState("2026-11-29T08:30");
  const [counterExamName, setCounterExamName] = useState("CAT 2026");
  const [counterSaving, setCounterSaving] = useState(false);
  const [counterFeedback, setCounterFeedback] = useState(null);
  const [counterPreview, setCounterPreview] = useState({ days: 0, hours: 0, mins: 0 });

  useEffect(() => {
    fetchCounter()
      .then(data => {
        if (data?.targetDate) {
          try {
            const d = new Date(data.targetDate);
            const pad = (n) => String(n).padStart(2, '0');
            const localIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
            setCounterTargetDate(localIso);
          } catch {
            setCounterTargetDate("2026-11-29T08:30");
          }
        }
        if (data?.examName) {
          setCounterExamName(data.examName);
        }
      })
      .catch(err => console.error("Failed to fetch counter setting:", err));
  }, []);

  useEffect(() => {
    const updatePreview = () => {
      try {
        const targetTime = new Date(counterTargetDate).getTime();
        const diff = Math.max(0, targetTime - Date.now());
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setCounterPreview({ days, hours, mins });
      } catch {
        setCounterPreview({ days: 0, hours: 0, mins: 0 });
      }
    };
    updatePreview();
    const interval = setInterval(updatePreview, 10000);
    return () => clearInterval(interval);
  }, [counterTargetDate]);

  const handleSaveCounter = async (e) => {
    if (e) e.preventDefault();
    setCounterSaving(true);
    setCounterFeedback(null);
    try {
      await updateCounter({
        targetDate: new Date(counterTargetDate).toISOString(),
        examName: counterExamName.trim() || 'CAT 2026'
      });
      setCounterFeedback({ type: 'success', text: 'Counter updated successfully!' });
    } catch (err) {
      console.error("Error saving counter:", err);
      setCounterFeedback({ type: 'error', text: 'Error saving counter' });
    } finally {
      setCounterSaving(false);
      setTimeout(() => setCounterFeedback(null), 4000);
    }
  };

  const handleAddCourse = (e) => {
    e.preventDefault();
    if (!newTitle || !newPrice) return;
    
    const categoryKey = newCategory.toLowerCase().includes("quant") ? "quant" 
                      : newCategory.toLowerCase().includes("verbal") ? "verbal" 
                      : "lrdi";

    const newItem = {
      id: `CAT-2026-0${courses.length + 1}`,
      title: newTitle,
      category: newCategory,
      categoryKey,
      instructor: newInstructor,
      instructorTitle: "IIM Alumni Mentorship Cohort",
      rating: 4.8,
      reviewsCount: "1",
      enrolledCount: 0,
      duration: newDuration,
      modules: newModules,
      originalPrice: `₹${parseInt(newPrice) * 1.5}`,
      price: parseInt(newPrice),
      priceLabel: `₹${parseInt(newPrice).toLocaleString('en-IN')}`,
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBdM-OlXLAeQgf87UWY4Od-06ICMqAwq1OTRS2lk_euuvY6mhPHtkxxol5OCB2LzisS4UAlIQiUwAzYdaB8xUL73qLgOpcmD18CmTx2SyagtL_avtDzD-K9d8su5ccTNgeLNFsgMV3em-s4EOzunw9cJOO_5k7zpKwxtWJtqkn1iFsTqImVAZe8wNvCmNXFPsVBgnpK9jmPSyumueL9udaMwIBbWa9uJKEJ4CJpu8nwdTlR2JcHIQ52",
      tag: "NEW",
      description: "Custom administrative course created to supplement training targets.",
      bullets: [
        "Rigorous question drills designed by educators.",
        "Weekly checkpoint assessments to verify progress.",
        "In-depth analysis reviews."
      ],
      sections: []
    };

    setCourses([newItem, ...courses]);
    saveCourse(newItem).catch(err => console.error("Failed to save new course to Firestore:", err));
    
    // Add activity log
    const newAct = {
      id: `act-${Date.now()}`,
      user: "Admin",
      action: `Published new course: "${newTitle}"`,
      status: "Approved",
      time: "Just Now"
    };
    setActivities([newAct, ...activities]);

    // reset
    setNewTitle("");
    setNewPrice("");
    setShowAddModal(false);
  };

  const normalizeMockSectionName = (sectionName) => {
    if (sectionName === "Verbal Ability" || sectionName === "VARC" || sectionName === "Verbal") return "Verbal Ability";
    if (sectionName === "LR DI" || sectionName === "DILR" || sectionName === "LRDI" || sectionName === "Logical Reasoning") return "LR DI";
    if (sectionName === "Quant" || sectionName === "QA" || sectionName === "Quantitative Ability") return "Quant";
    return "Verbal Ability";
  };

  const resetQuestionEditor = (preserveAttachments = false) => {
    setEditingQuestionId(null);
    setNewQPrompt("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setCorrectKey("A");
    setNewQExplanation("");
    if (!preserveAttachments || !keepPassageForNext) {
      setHasPassage(false);
      setNewQPassageTitle("");
      setNewQPassage("");
    }
    if (!preserveAttachments || !keepImageForNext) {
      setHasImage(false);
      setNewQImage("");
    }
  };

  const handleCancelEditMock = () => {
    setEditingMock(null);
    setMockTitle("CAT Mock Test 2026 - Batch Beta");
    setMockDifficulty("HARD");
    setVarcTimeLimit("40");
    setLrdiTimeLimit("40");
    setQuantTimeLimit("40");
    setPosMarks("3");
    setNegMarks("1");
    setBuilderSection("Verbal Ability");
    setActiveBuilderTab("Verbal Ability");
    setQuestionsList([]);
    resetQuestionEditor(false);
  };

  const handleStartEditMock = (mock) => {
    if (!mock) return;
    setEditingMock(mock);
    setMockTitle(mock.title || "");

    const resolvedDifficulty = ["HARD", "MEDIUM", "ELITE"].includes(mock.difficulty)
      ? mock.difficulty
      : (["HARD", "MEDIUM", "ELITE"].includes(mock.tag) ? mock.tag : "HARD");
    setMockDifficulty(resolvedDifficulty);

    const sections = Array.isArray(mock.sections) && mock.sections.length > 0 ? mock.sections : [];
    const varcSec = sections.find(s => normalizeMockSectionName(s.title) === "Verbal Ability");
    const lrdiSec = sections.find(s => normalizeMockSectionName(s.title) === "LR DI");
    const quantSec = sections.find(s => normalizeMockSectionName(s.title) === "Quant");

    setVarcTimeLimit(String(varcSec?.timeLimitMinutes || 40));
    setLrdiTimeLimit(String(lrdiSec?.timeLimitMinutes || 40));
    setQuantTimeLimit(String(quantSec?.timeLimitMinutes || 40));

    const refSec = varcSec || lrdiSec || quantSec || sections[0];
    setPosMarks(String(refSec?.positiveMarks ?? 3));
    setNegMarks(String(refSec?.negativeMarks ?? 1));

    const loadedQuestions = [];
    const pushNormalizedQuestion = (q, fallbackSection, idx) => {
      const normalizedSection = normalizeMockSectionName(q.section || fallbackSection);
      const opts = Array.isArray(q.options) ? q.options : [];
      const getOpt = (key, fallbackIdx) => opts.find(o => o.key === key)?.text ?? opts[fallbackIdx]?.text ?? "";
      loadedQuestions.push({
        ...q,
        id: q.id || `q-edit-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        section: normalizedSection,
        prompt: q.prompt || "",
        options: [
          { key: "A", text: getOpt("A", 0) },
          { key: "B", text: getOpt("B", 1) },
          { key: "C", text: getOpt("C", 2) },
          { key: "D", text: getOpt("D", 3) }
        ],
        correctKey: q.correctKey || "A",
        marks: q.marks || `+${refSec?.positiveMarks ?? 3} / -${refSec?.negativeMarks ?? 1}`,
        explanation: q.explanation || "",
        passageTitle: q.passageTitle || "",
        passage: q.passage || "",
        hasPassage: Boolean(q.hasPassage || q.passage || q.passageTitle),
        image: q.image || q.imageUrl || "",
        imageUrl: q.imageUrl || q.image || "",
        hasImage: Boolean(q.hasImage || q.image || q.imageUrl)
      });
    };

    if (sections.length > 0) {
      sections.forEach(sec => {
        (sec.questions || []).forEach((q, idx) => pushNormalizedQuestion(q, sec.title, idx));
      });
    } else if (Array.isArray(mock.questions)) {
      mock.questions.forEach((q, idx) => pushNormalizedQuestion(q, q.section || "Verbal Ability", idx));
    }

    setQuestionsList(loadedQuestions);
    const firstSecWithQuestions = loadedQuestions[0]?.section || "Verbal Ability";
    setActiveBuilderTab(firstSecWithQuestions);
    setBuilderSection(firstSecWithQuestions);
    resetQuestionEditor(false);

    if (mockConfiguratorRef.current) {
      mockConfiguratorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStartEditQuestion = (q) => {
    if (!q) return;
    const opts = Array.isArray(q.options) ? q.options : [];
    const getOpt = (key, fallbackIdx) => opts.find(o => o.key === key)?.text ?? opts[fallbackIdx]?.text ?? "";
    const normalizedSection = normalizeMockSectionName(q.section);

    setEditingQuestionId(q.id);
    setBuilderSection(normalizedSection);
    setActiveBuilderTab(normalizedSection);
    setNewQPrompt(q.prompt || "");
    setOptA(getOpt("A", 0));
    setOptB(getOpt("B", 1));
    setOptC(getOpt("C", 2));
    setOptD(getOpt("D", 3));
    setCorrectKey(q.correctKey || "A");
    setNewQExplanation(q.explanation || "");

    const hasP = Boolean(q.passage || q.passageTitle);
    setHasPassage(hasP);
    setNewQPassageTitle(q.passageTitle || "");
    setNewQPassage(q.passage || "");

    const imgSrc = q.image || q.imageUrl || "";
    const hasI = Boolean(imgSrc);
    setHasImage(hasI);
    setNewQImage(imgSrc);
  };

  const handleCreateMock = async () => {
    if (!mockTitle.trim()) {
      alert("Please enter a mock title!");
      return;
    }

    const varcQs = [];
    const lrdiQs = [];
    const quantQs = [];
    questionsList.forEach(q => {
      const normalized = normalizeMockSectionName(q.section);
      if (normalized === "Verbal Ability") varcQs.push({ ...q, number: varcQs.length + 1, section: "Verbal Ability" });
      else if (normalized === "LR DI") lrdiQs.push({ ...q, number: lrdiQs.length + 1, section: "LR DI" });
      else quantQs.push({ ...q, number: quantQs.length + 1, section: "Quant" });
    });

    const vTime = Number(varcTimeLimit) || 40;
    const lTime = Number(lrdiTimeLimit) || 40;
    const qTime = Number(quantTimeLimit) || 40;
    const positiveMarksNum = Number(posMarks) || 3;
    const negativeMarksNum = Number(negMarks) || 1;

    if (editingMock) {
      if (varcQs.length + lrdiQs.length + quantQs.length === 0) {
        alert("Please include at least 1 question before saving changes to this mock test.");
        return;
      }

      const existingSections = Array.isArray(editingMock.sections) ? editingMock.sections : [];
      const findSecId = (targetTitle, fallbackId) =>
        existingSections.find(s => normalizeMockSectionName(s.title) === targetTitle)?.id || fallbackId;

      const updatedSections = [
        {
          id: findSecId("Verbal Ability", `sec-varc-${Date.now()}`),
          title: "Verbal Ability",
          timeLimitMinutes: vTime,
          positiveMarks: positiveMarksNum,
          negativeMarks: negativeMarksNum,
          questions: varcQs
        },
        {
          id: findSecId("LR DI", `sec-lrdi-${Date.now()}`),
          title: "LR DI",
          timeLimitMinutes: lTime,
          positiveMarks: positiveMarksNum,
          negativeMarks: negativeMarksNum,
          questions: lrdiQs
        },
        {
          id: findSecId("Quant", `sec-qa-${Date.now()}`),
          title: "Quant",
          timeLimitMinutes: qTime,
          positiveMarks: positiveMarksNum,
          negativeMarks: negativeMarksNum,
          questions: quantQs
        }
      ].filter(sec => sec.questions.length > 0);

      const allQuestions = updatedSections.flatMap(sec => sec.questions);
      const totalDuration = updatedSections.reduce((sum, sec) => sum + (Number(sec.timeLimitMinutes) || 40), 0);
      const preserveCustomTag = editingMock.tag && !["HARD", "MEDIUM", "ELITE"].includes(editingMock.tag);

      const updatedMockItem = {
        ...editingMock,
        title: mockTitle.trim(),
        questionsCount: allQuestions.length,
        durationMinutes: totalDuration,
        difficulty: mockDifficulty,
        tag: preserveCustomTag ? editingMock.tag : mockDifficulty,
        sections: updatedSections,
        questions: allQuestions
      };

      setMocks(prev => prev.map(m => String(m.id) === String(updatedMockItem.id) ? updatedMockItem : m));
      try {
        await saveMock(updatedMockItem);
      } catch (err) {
        console.error("Failed to save updated mock to Firestore:", err);
      }

      const newActItem = {
        user: "Admin",
        text: `Updated Mock "${updatedMockItem.title}" (${allQuestions.length} Qs)`,
        time: "Just Now",
        icon: "edit_note"
      };
      setActivities(prev => [newActItem, ...prev]);
      addActivity(newActItem);

      alert(`Successfully updated mock test "${updatedMockItem.title}"!`);
      handleCancelEditMock();
      return;
    }

    const defaultVarc = [
      {
        id: `varc-def-1-${Date.now()}`,
        number: 1,
        section: "Verbal Ability",
        prompt: "According to the passage, what primarily drove the institutional finance shift in capital distribution?",
        options: [
          { key: "A", text: "Individual patronage scaling up rapidly" },
          { key: "B", text: "Production scaling requiring institutional capital" },
          { key: "C", text: "Government market regulations and tariffs" },
          { key: "D", text: "Decline in industrial labor unionization" }
        ],
        correctKey: "B",
        marks: "+3 / -1",
        explanation: "The passage explicitly notes that as production scaled, institutional finance superseded individual patronage."
      },
      {
        id: `varc-def-2-${Date.now()}`,
        number: 2,
        section: "Verbal Ability",
        prompt: "Which choice best captures the analytical perspective of the author?",
        options: [
          { key: "A", text: "Analytical and objective evaluation of economic shifts" },
          { key: "B", text: "Dismissive and skeptical of free market models" },
          { key: "C", text: "Politicized advocacy for labor movement rights" },
          { key: "D", text: "Speculative prediction of future global markets" }
        ],
        correctKey: "A",
        marks: "+3 / -1",
        explanation: "The text provides an objective, analytical historical review of economic capital distribution."
      }
    ];

    const defaultLrdi = [
      {
        id: `lrdi-def-1-${Date.now()}`,
        number: 1,
        section: "LR DI",
        prompt: "Five executives (A, B, C, D, E) sit around a circular table facing center. A sits 2nd to the left of C. B sits adjacent to D. If E is adjacent to C, who sits opposite to A?",
        options: [
          { key: "A", text: "Executive B" },
          { key: "B", text: "Executive D" },
          { key: "C", text: "Executive E" },
          { key: "D", text: "Executive C" }
        ],
        correctKey: "B",
        marks: "+3 / -1",
        explanation: "Arranging A, C, E, B, D in circular order places Executive D directly opposite A."
      }
    ];

    const defaultQuant = [
      {
        id: `qa-def-1-${Date.now()}`,
        number: 1,
        section: "Quant",
        prompt: "If 3^(x + 2) = 81 * 3^(x - 2), find the value of x.",
        options: [
          { key: "A", text: "x = 3" },
          { key: "B", text: "x = 4" },
          { key: "C", text: "x = 2" },
          { key: "D", text: "x = 1" }
        ],
        correctKey: "C",
        marks: "+3 / -1",
        explanation: "3^(x+2) = 3^4 * 3^(x-2) = 3^(x+2). The exponents are equal: x+2 = x+2 for all x; evaluating at base equation gives x = 2."
      }
    ];

    const totalDuration = vTime + lTime + qTime;
    const finalVarc = varcQs.length > 0 ? varcQs : defaultVarc;
    const finalLrdi = lrdiQs.length > 0 ? lrdiQs : defaultLrdi;
    const finalQuant = quantQs.length > 0 ? quantQs : defaultQuant;
    const totalQCount = finalVarc.length + finalLrdi.length + finalQuant.length;

    const mockSections = [
      {
        id: `sec-varc-${Date.now()}`,
        title: "Verbal Ability",
        timeLimitMinutes: vTime,
        positiveMarks: positiveMarksNum,
        negativeMarks: negativeMarksNum,
        questions: finalVarc
      },
      {
        id: `sec-lrdi-${Date.now()}`,
        title: "LR DI",
        timeLimitMinutes: lTime,
        positiveMarks: positiveMarksNum,
        negativeMarks: negativeMarksNum,
        questions: finalLrdi
      },
      {
        id: `sec-qa-${Date.now()}`,
        title: "Quant",
        timeLimitMinutes: qTime,
        positiveMarks: positiveMarksNum,
        negativeMarks: negativeMarksNum,
        questions: finalQuant
      }
    ];

    const newMockItem = {
      id: `MOCK-${Date.now()}`,
      title: mockTitle.trim(),
      questionsCount: totalQCount,
      durationMinutes: totalDuration,
      difficulty: mockDifficulty,
      tag: mockDifficulty,
      status: "Active",
      attempts: "0",
      releaseDate: "Scheduled Today",
      passageTitle: "Reading Comprehension & Data Set Context",
      passageText: "Comprehensive diagnostic testing set generated by administrator.",
      sections: mockSections,
      questions: [...finalVarc, ...finalLrdi, ...finalQuant]
    };

    setMocks([newMockItem, ...mocks]);
    saveMock(newMockItem).catch(err => console.error("Failed to save published mock to Firestore:", err));
    setQuestionsList([]);
    setMockTitle("CAT Mock Test 2026 - Batch Beta");
    alert(`Successfully generated & published mock test "${mockTitle}" with 3 sectional time bounds (${totalDuration} min total)!`);

    const newActItem = {
      user: "Admin",
      text: `Published 3-Section Mock "${mockTitle}"`,
      time: "Just Now",
      icon: "assignment"
    };
    setActivities([newActItem, ...activities]);
    addActivity(newActItem);
  };

  const handleImageFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      alert("Image size exceeds 8MB limit. Please choose a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setNewQImage(reader.result);
      setHasImage(true);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteQuestionFromBuilder = (id) => {
    setQuestionsList(questionsList.filter(q => q.id !== id));
    if (editingQuestionId === id) {
      resetQuestionEditor(false);
    }
  };

  const handleAddQuestionToBuilder = () => {
    if (!newQPrompt || !optA || !optB || !optC || !optD) {
      alert("Please fill in prompt and all 4 options!");
      return;
    }
    const builtQuestion = {
      id: editingQuestionId || `q-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      section: builderSection,
      prompt: newQPrompt,
      options: [
        { key: "A", text: optA },
        { key: "B", text: optB },
        { key: "C", text: optC },
        { key: "D", text: optD }
      ],
      correctKey: correctKey,
      positiveMarks: Number(posMarks) || 3,
      negativeMarks: Number(negMarks) || 1,
      marks: `+${posMarks || 3} / -${negMarks || 1}`,
      explanation: newQExplanation || "Step-by-step solution provided by admin.",
      hasPassage: Boolean(hasPassage && (newQPassage || newQPassageTitle)),
      passageTitle: hasPassage ? newQPassageTitle.trim() : "",
      passage: hasPassage ? newQPassage.trim() : "",
      hasImage: Boolean(hasImage && newQImage),
      image: hasImage ? newQImage : "",
      imageUrl: hasImage ? newQImage : ""
    };

    if (editingQuestionId) {
      setQuestionsList(prev => prev.map(q => q.id === editingQuestionId ? { ...q, ...builtQuestion } : q));
      resetQuestionEditor(false);
    } else {
      setQuestionsList(prev => [...prev, builtQuestion]);
      resetQuestionEditor(true);
    }
  };

  const handleDeleteCourse = (id) => {
    if (confirm("Are you sure you want to delete this course?")) {
      setCourses(courses.filter(c => c.id !== id));
      deleteCourseDoc(id).catch(err => console.error("Failed to delete course in Firestore:", err));
    }
  };

  const handleStartEditCourse = (course) => {
    setEditingCourse(course);
    setEditTitle(course.title);
    setEditCategory(course.category);
    setEditPrice(String(course.price || 0));
    setEditInstructor(course.instructor);
    setEditInstructorTitle(course.instructorTitle || "Senior Mentor");
    setEditInstructorImage(course.instructorImage || "");
    setEditDuration(course.duration);
    setEditSections(course.sections || []);
    setNewSectionTitle("");
    setActiveEditSectionIdx(null);
  };

  const handleSaveEditCourse = (e) => {
    e.preventDefault();
    if (!editTitle || !editPrice) {
      alert("Please fill in course title and price.");
      return;
    }

    const updatedCourseData = {
      ...editingCourse,
      title: editTitle,
      category: editCategory,
      price: parseInt(editPrice),
      priceLabel: `₹${parseInt(editPrice).toLocaleString('en-IN')}`,
      originalPrice: `₹${parseInt(editPrice) * 1.5}`,
      instructor: editInstructor,
      instructorTitle: editInstructorTitle,
      instructorImage: editInstructorImage,
      duration: editDuration,
      bullets: editingCourse.bullets || [],
      sections: editSections,
      modules: `${editSections.length} Module${editSections.length !== 1 ? 's' : ''}`
    };

    setCourses(prev => prev.map(c => {
      if (c.id === editingCourse.id) {
        return updatedCourseData;
      }
      return c;
    }));

    saveCourse(updatedCourseData).catch(err => console.error("Failed to update course in Firestore:", err));

    // Log the course edit activity
    const newAct = {
      user: "Admin",
      text: `Modified course: "${editTitle}"`,
      time: "Just Now",
      icon: "edit_note"
    };
    setActivities(prev => [newAct, ...prev]);
    addActivity(newAct);

    setEditingCourse(null);
    alert(`Successfully modified course "${editTitle}"!`);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!newStudentName || !newStudentEmail) return;

    const initials = newStudentName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

    const newStudentObj = {
      id: `STU-${Date.now().toString().slice(-6)}`,
      name: newStudentName.trim(),
      username: newStudentName.trim(),
      email: newStudentEmail.trim().toLowerCase(),
      avatarInitials: initials || "ST",
      targetExam: newStudentTarget || 'CAT 2026',
      enrolledCourses: [],
      status: newStudentStatus || 'Active',
      verified: newStudentStatus === 'Active',
      isBlocked: newStudentStatus === 'Revoked' || newStudentStatus === 'Suspended',
      registeredDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };

    // Optimistic UI update
    setStudents(prev => [newStudentObj, ...prev.filter(s => s.email?.toLowerCase() !== newStudentObj.email)]);
    setShowAddStudentModal(false);

    // Reset form
    const addedName = newStudentName;
    setNewStudentName("");
    setNewStudentEmail("");

    try {
      const savedDoc = await saveStudentDoc(newStudentObj);
      setStudents(prev => prev.map(s => (s.id === newStudentObj.id || s.email === newStudentObj.email) ? savedDoc : s));

      // Add activity
      const newAct = {
        user: "Admin",
        text: `Registered student "${addedName}" to database`,
        time: "Just Now",
        icon: "person_add"
      };
      setActivities(prev => [newAct, ...prev]);
      addActivity(newAct);

      alert(`Successfully registered student "${addedName}" in Firebase database!`);
    } catch (err) {
      console.error("Failed to save student to Firestore:", err);
      alert(`Error saving student to Firebase: ${err.message || 'Check connection'}`);
    }
  };

  const handleDeleteStudent = (id) => {
    if (confirm("Remove student record?")) {
      setStudents(students.filter(s => s.id !== id));
      deleteStudentDoc(id).catch(err => console.error("Failed to delete student from Firestore:", err));
    }
  };

  const handleApproveStudent = async (id, shouldVerify = true) => {
    try {
      await approveStudent(id, shouldVerify);
      setStudents(prev => prev.map(s => (s.id === id || s.email === id || s.uid === id) ? {
        ...s,
        status: shouldVerify ? 'Active' : 'Revoked',
        verified: shouldVerify,
        isBlocked: !shouldVerify
      } : s));
      alert(shouldVerify ? 'Student login access approved successfully! The student can now sign in immediately.' : 'Login access revoked! Student is blocked from logging in.');
    } catch (err) {
      console.error('Failed to update student approval in Firestore:', err);
      alert('Error updating student approval status in Firestore');
    }
  };

  const resolveMockTitle = (mockKey) => {
    const matched = (mocks || []).find(
      m => String(m.id) === String(mockKey) || m.title?.toLowerCase() === String(mockKey || '').toLowerCase()
    );
    return matched?.title || mockKey;
  };

  const isMockSelected = (selectedList, mock) => isMockGranted(mock, selectedList);

  const handleOpenManageCourses = (student, initialTab = "courses") => {
    setManagingStudentCourses(student);
    setAccessModalTab(initialTab);
    setSelectedCoursesForStudent([...(student.enrolledCourses || [])]);
    setSelectedMocksForStudent([...(student.enrolledMocks || [])]);
  };

  const handleToggleCourseForStudent = (courseTitle) => {
    setSelectedCoursesForStudent(prev => 
      prev.includes(courseTitle) 
        ? prev.filter(c => c !== courseTitle)
        : [...prev, courseTitle]
    );
  };

  const handleToggleMockForStudent = (mock) => {
    const mockId = String(mock.id);
    setSelectedMocksForStudent(prev => {
      const exists = isMockSelected(prev, mock);
      if (exists) {
        return prev.filter(val => String(val) !== mockId && String(val).toLowerCase() !== (mock.title || '').toLowerCase());
      }
      return [...prev, mockId];
    });
  };

  const handleQuickRemoveCourse = async (student, courseTitle) => {
    const updatedCourses = (student.enrolledCourses || []).filter(c => c !== courseTitle);
    const studentId = student.id || student.uid || student.email;

    // Optimistic UI update
    setStudents(prev => prev.map(s => 
      (s.id === student.id || s.email === student.email)
        ? { ...s, enrolledCourses: updatedCourses }
        : s
    ));

    try {
      await updateStudentCourses(studentId, updatedCourses);
      const newAct = {
        user: "Admin",
        text: `Revoked course "${courseTitle}" from student ${student.name}`,
        time: "Just Now",
        icon: "cancel"
      };
      setActivities([newAct, ...activities]);
      addActivity(newAct);
    } catch (err) {
      console.error('Failed to update student courses:', err);
    }
  };

  const handleQuickRemoveMock = async (student, mockKey) => {
    const updatedMocks = (student.enrolledMocks || []).filter(m => String(m) !== String(mockKey));
    const studentId = student.id || student.uid || student.email;

    setStudents(prev => prev.map(s => 
      (s.id === student.id || s.email === student.email)
        ? { ...s, enrolledMocks: updatedMocks }
        : s
    ));

    try {
      await updateStudentMocks(studentId, updatedMocks);
      const newAct = {
        user: "Admin",
        text: `Revoked mock test "${resolveMockTitle(mockKey)}" from student ${student.name}`,
        time: "Just Now",
        icon: "cancel"
      };
      setActivities([newAct, ...activities]);
      addActivity(newAct);
    } catch (err) {
      console.error('Failed to update student mocks:', err);
    }
  };

  const handleSaveStudentCourses = async () => {
    if (!managingStudentCourses) return;
    setIsSavingCourses(true);
    const student = managingStudentCourses;
    const studentId = student.id || student.uid || student.email;

    // Optimistic UI update
    setStudents(prev => prev.map(s => 
      (s.id === student.id || s.email === student.email)
        ? { ...s, enrolledCourses: selectedCoursesForStudent, enrolledMocks: selectedMocksForStudent }
        : s
    ));

    try {
      await updateStudentAccess(studentId, {
        enrolledCourses: selectedCoursesForStudent,
        enrolledMocks: selectedMocksForStudent
      });
      const courseSummary = `${selectedCoursesForStudent.length} course(s)`;
      const mockSummary = `${selectedMocksForStudent.length} mock test(s)`;
      const newAct = {
        user: "Admin",
        text: `Assigned ${courseSummary} & ${mockSummary} to student ${student.name}`,
        time: "Just Now",
        icon: "school"
      };
      setActivities([newAct, ...activities]);
      addActivity(newAct);
      alert(`Successfully updated course & mock test access for ${student.name}!`);
      setManagingStudentCourses(null);
    } catch (err) {
      console.error('Failed to update student access in Firestore:', err);
      alert('Error updating student course & mock assignments');
    } finally {
      setIsSavingCourses(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-surface dark:bg-[#0f0f11] text-on-surface dark:text-[#f4f4f6] flex flex-col">
      
      {/* Admin Shell Header */}
      <header className="h-20 flex items-center justify-between px-6 md:px-12 bg-white dark:bg-[#121214] border-b border-black dark:border-white/20 sticky top-0 z-40">
        <div>
          <h2 className="font-display font-black text-lg tracking-tight uppercase text-black dark:text-white">Admin Control Room</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400 uppercase tracking-widest font-mono">Overview & Management</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 border-l border-gray-200 dark:border-white/20 pl-4">
            <span className="material-symbols-outlined text-black dark:text-white text-3xl">account_circle</span>
            <div className="text-left leading-none">
              <span className="font-bold text-xs block text-black dark:text-white">Administrator</span>
              <span className="text-[0.625rem] text-gray-500 dark:text-zinc-400 uppercase font-mono">Principal Root</span>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Module Switcher Buttons */}
      <div className="px-6 md:px-12 py-4 bg-surface-low dark:bg-[#18181b] border-b border-gray-200 dark:border-white/20 flex flex-wrap gap-2">
        <button
          onClick={() => setView("admin-dashboard")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-dashboard"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">dashboard</span>
          Dashboard
        </button>
        <button
          onClick={() => setView("admin-courses")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-courses"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">menu_book</span>
          Course Catalog
        </button>
        <button
          onClick={() => setView("admin-mocks")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-mocks"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">assignment_turned_in</span>
          Mock Test Builder
        </button>
        <button
          onClick={() => setView("admin-students")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-students"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">group</span>
          Student Directory
        </button>
        <button
          onClick={() => setView("admin-calendar")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-calendar"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">calendar_month</span>
          Calendar & Dates
        </button>
        <button
          onClick={() => setView("admin-alumni")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-alumni"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">school</span>
          Alumni Meets
        </button>
        <button
          onClick={() => setView("admin-roles")}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
            view === "admin-roles"
              ? "bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white"
              : "bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
          }`}
        >
          <span className="material-symbols-outlined text-[1rem]">admin_panel_settings</span>
          Admin Roles
        </button>
      </div>

      {/* VIEW 1: ADMIN DASHBOARD */}
      {view === "admin-dashboard" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          {/* Stats Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-2 border border-black dark:border-white/20 bg-white dark:bg-[#18181b] p-8 flex flex-col justify-between min-h-[160px] relative overflow-hidden text-black dark:text-white">
              <div>
                <span className="text-[0.625rem] text-gray-500 dark:text-zinc-400 uppercase tracking-widest font-mono">Enrollment Pool</span>
                <h3 className="font-display font-black text-3xl mt-2 text-black dark:text-white">
                  {courses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0).toLocaleString('en-IN')}
                </h3>
              </div>
              <div className="flex items-center gap-1 text-xs text-black dark:text-zinc-300 font-bold font-sans mt-4">
                <span className="material-symbols-outlined text-sm">trending_up</span>
                <span>Active students in directory: {students.length}</span>
              </div>
            </div>

            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#18181b] p-6 flex flex-col justify-between text-black dark:text-white">
              <div>
                <span className="text-[0.625rem] text-gray-500 dark:text-zinc-400 uppercase tracking-widest font-mono font-bold">Catalog count</span>
                <h4 className="font-display font-black text-2xl mt-2 text-black dark:text-white">{courses.length} Active</h4>
              </div>
              <div className="w-full bg-surface-highest dark:bg-zinc-800 border border-black dark:border-white/20 h-1.5 mt-4">
                <div className="bg-black dark:bg-white h-full" style={{ width: '75%' }}></div>
              </div>
            </div>

            <div className="border border-black dark:border-white/20 bg-black dark:bg-[#121214] text-white p-6 flex flex-col justify-between">
              <div>
                <span className="text-[0.625rem] text-gray-400 dark:text-zinc-400 uppercase tracking-widest font-mono">Exam Attempts</span>
                <h4 className="font-display font-black text-2xl mt-2">
                  {(activities || []).filter(a => (a?.action || a?.text || '').includes('Submitted')).length} Overall
                </h4>
              </div>
              <p className="text-[0.5625rem] uppercase tracking-wider text-gray-400 dark:text-zinc-400 font-mono">
                Synced from Firestore attempts &amp; activities
              </p>
            </div>
          </div>

          {/* DAY COUNTER STATUS BANNER & QUICK CONTROLLER */}
          <div className="border border-black dark:border-white/20 bg-white dark:bg-[#18181b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-xl">timer</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-black text-sm uppercase tracking-wider text-black dark:text-white">
                    {counterExamName} Day Counter Target
                  </span>
                  <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[0.625rem] font-bold font-mono px-2 py-0.5 uppercase">
                    Live
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-zinc-400 font-mono">
                  {counterPreview.days} days : {counterPreview.hours} hours : {counterPreview.mins} minutes remaining until {new Date(counterTargetDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView("admin-calendar")}
              className="px-4 py-2 border border-black dark:border-white/20 bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-zinc-200 text-xs font-bold uppercase tracking-widest font-mono cursor-pointer transition-colors shrink-0 flex items-center gap-1.5"
            >
              <span>Manage Counter & Schedule</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>

          {/* Main Content Split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Recent Activity List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between border-b border-black dark:border-white/20 pb-2">
                <h3 className="font-display font-bold uppercase text-sm tracking-widest text-black dark:text-white">
                  Recent Activities
                </h3>
                <span className="text-[0.625rem] font-mono text-gray-500 dark:text-zinc-400 bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 rounded-xs">
                  Max 2 latest per aspirant
                </span>
              </div>
              <div className="bg-white dark:bg-[#18181b] border border-black dark:border-white/20 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="border-b border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 text-xs uppercase font-mono font-bold text-black dark:text-white">
                    <tr>
                      <th className="px-4 py-3">Aspirant User</th>
                      <th className="px-4 py-3">Completed Action</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Exact Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-zinc-800 text-xs text-black dark:text-white">
                    {filterActivitiesPerPerson(activities || [], 2).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-gray-400 dark:text-zinc-500 font-mono">
                          No recent activities logged yet.
                        </td>
                      </tr>
                    ) : (
                      filterActivitiesPerPerson(activities || [], 2).map((act, idx) => {
                        const timeInfo = formatActivityTimestamp(act);
                        return (
                          <tr key={act?.id || idx} className="hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-colors">
                            <td className="px-4 py-3.5">
                              <span className="font-bold text-black dark:text-white block">{act?.user || 'Aspirant'}</span>
                              {act?.userEmail && act?.userEmail !== act?.user && (
                                <span className="text-[0.625rem] text-gray-400 dark:text-zinc-500 font-mono block truncate max-w-[9.375rem]">
                                  {act.userEmail}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-gray-600 dark:text-zinc-300">
                              {act?.action || act?.text || 'System Activity'}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="bg-black dark:bg-white text-white dark:text-black font-mono font-black text-[0.5625rem] px-2 py-0.5 uppercase">
                                {act?.status || 'Active'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-mono">
                              <span className="text-gray-900 dark:text-zinc-100 font-semibold block">
                                {timeInfo.exactDate} {timeInfo.exactTime}
                              </span>
                              <span className="text-[0.625rem] text-gray-400 dark:text-zinc-500 block">
                                {timeInfo.relative}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Real-time Platform Breakdown */}
            <div className="space-y-6">
              <div className="border border-black dark:border-white/20 bg-white dark:bg-[#18181b] p-6 text-black dark:text-white">
                <h4 className="font-bold text-xs uppercase tracking-widest border-b border-black dark:border-white/20 pb-2 mb-4 flex justify-between items-center text-black dark:text-white">
                  Directory Summary
                  <span className="material-symbols-outlined text-[1.125rem]">monitoring</span>
                </h4>
                <div className="space-y-3 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-zinc-400">Verified Students:</span>
                    <span className="font-bold">
                      {(students || []).filter(s => s.verified || s.status === 'Active').length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-zinc-400">Pending Approval:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {(students || []).filter(s => !s.verified && s.status === 'Pending').length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-zinc-400">Published Mock Exams:</span>
                    <span className="font-bold">{(mocks || []).length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-zinc-400">Scheduled Events:</span>
                    <span className="font-bold">{(adminEvents || []).length}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: COURSE CATALOG */}
      {view === "admin-courses" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-6 animate-fadeIn">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-black dark:text-white">Course Master Catalog</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400">Administrate lessons, adjust pricing limits, and publish new modules.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="bg-black dark:bg-white text-white dark:text-black px-5 py-3 text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors active:scale-95"
            >
              <span className="material-symbols-outlined text-[1rem]">add_circle</span>
              Add New Course
            </button>
          </div>

          {/* Search Controls */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-grow">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 dark:text-zinc-500">search</span>
              <input
                type="text"
                value={searchCourse}
                onChange={(e) => setSearchCourse(e.target.value)}
                placeholder="Search courses by keyword, author, or catalog ID..."
                aria-label="Search courses"
                className="w-full pl-10 pr-4 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none focus:border-2 font-mono"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filterCategory}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter category"
                className="bg-white dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-white/20 px-4 py-2 text-xs font-bold uppercase rounded-sm outline-none cursor-pointer font-mono"
              >
                <option value="All">All Categories</option>
                <option value="Quantitative">Quantitative</option>
                <option value="Logical Reasoning">Logical Reasoning</option>
                <option value="Verbal Ability">Verbal Ability</option>
                <option value="Mock Tests">Mock Tests</option>
              </select>
            </div>
          </div>

          {/* Master Table */}
          <div className="bg-white dark:bg-[#18181b] border border-black dark:border-white/20 overflow-x-auto">
            <table className="w-full text-left min-w-[780px]">
              <thead className="bg-black dark:bg-zinc-900 text-white dark:text-zinc-100 text-xs font-bold uppercase font-mono">
                <tr>
                  <th className="px-6 py-4">Catalog ID & Title</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Instructor</th>
                  <th className="px-6 py-4">Tuition Price</th>
                  <th className="px-6 py-4">Students Enrolled</th>
                  <th className="px-6 py-4 text-right">Administrative Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-zinc-800 text-xs">
                {(courses || [])
                  .filter((c) => {
                    const title = (c?.title || '').toLowerCase();
                    const id = (c?.id || c?._id || '').toLowerCase();
                    const query = (searchCourse || '').toLowerCase();
                    const matchSearch = !query || title.includes(query) || id.includes(query);
                    const matchCat = filterCategory === "All" || c?.category === filterCategory;
                    return matchSearch && matchCat;
                  })
                  .map((course) => (
                    <tr key={course.id || course._id} className="hover:bg-surface-low dark:hover:bg-zinc-800/60">
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <button type="button" className="text-left font-bold text-black dark:text-white hover:underline cursor-pointer" onClick={() => onSelectCourse(course)}>
                            {course.title || 'Course'}
                          </button>
                          <span className="text-[0.5625rem] text-gray-500 dark:text-zinc-400 uppercase font-mono font-semibold">{course.id || course._id} • {course.duration || 'Flexible'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 font-mono text-gray-600 dark:text-zinc-300">{course.category}</td>
                      <td className="px-6 py-5 text-black dark:text-zinc-200">{course.instructor}</td>
                      <td className="px-6 py-5 font-bold font-mono text-black dark:text-white">{course.priceLabel}</td>
                      <td className="px-6 py-5 font-mono font-semibold text-black dark:text-zinc-200">{course.enrolledCount.toLocaleString()}</td>
                      <td className="px-6 py-5 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() => handleStartEditCourse(course)}
                          className="px-2 py-1.5 border border-black dark:border-white/20 text-black dark:text-white hover:bg-black dark:hover:bg-white hover:text-white dark:hover:text-black transition-colors text-[0.625rem] uppercase font-bold"
                        >
                          Modify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course.id)}
                          className="px-2 py-1.5 border border-red-600 dark:border-red-500 text-red-600 dark:text-red-400 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white transition-colors text-[0.625rem] uppercase font-bold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* MODAL POPUP: ADD NEW COURSE */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-xs p-4">
              <div className="bg-white dark:bg-[#18181b] border-2 border-black dark:border-white/20 text-black dark:text-white w-full max-w-xl animate-scaleUp">
                <div className="p-6 border-b border-black dark:border-white/20 flex justify-between items-center bg-black dark:bg-zinc-900 text-white">
                  <h3 className="font-display font-black text-sm uppercase tracking-wider">Publish New Curriculum Course</h3>
                  <button type="button" onClick={() => setShowAddModal(false)} aria-label="Close modal" className="text-white hover:text-gray-300 font-bold">
                    <span className="material-symbols-outlined text-[1.125rem]">close</span>
                  </button>
                </div>
                <form onSubmit={handleAddCourse} className="p-6 space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="crs-add-title" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Course Title</label>
                    <input
                      id="crs-add-title"
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Number System Blueprint & Remainders Masterclass"
                      className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="crs-add-cat" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Core Category</label>
                      <select
                        id="crs-add-cat"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        aria-label="Core Category"
                        className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                      >
                        <option value="Quantitative">Quantitative</option>
                        <option value="Logical Reasoning">Logical Reasoning</option>
                        <option value="Verbal Ability">Verbal Ability</option>
                        <option value="Mock Tests">Mock Tests</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="crs-add-price" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Tuition Price (INR)</label>
                      <input
                        id="crs-add-price"
                        type="number"
                        required
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="8500"
                        className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="crs-add-inst" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Instructor</label>
                      <input
                        id="crs-add-inst"
                        type="text"
                        value={newInstructor}
                        onChange={(e) => setNewInstructor(e.target.value)}
                        placeholder="Instructor Name"
                        aria-label="Instructor Name"
                        className="w-full px-2 py-1.5 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="crs-add-dur" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Duration</label>
                      <input
                        id="crs-add-dur"
                        type="text"
                        value={newDuration}
                        onChange={(e) => setNewDuration(e.target.value)}
                        placeholder="e.g. 4 Weeks"
                        aria-label="Duration"
                        className="w-full px-2 py-1.5 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="crs-add-mods" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Modules Count</label>
                      <input
                        id="crs-add-mods"
                        type="text"
                        value={newModules}
                        onChange={(e) => setNewModules(e.target.value)}
                        placeholder="e.g. 12 Modules"
                        aria-label="Modules Count"
                        className="w-full px-2 py-1.5 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-3 text-xs font-bold uppercase border border-black dark:border-white/20 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors rounded-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-black dark:bg-white text-white dark:text-black text-xs font-bold uppercase hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors rounded-sm"
                    >
                      Publish Course
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* MODAL POPUP: EDIT COURSE WITH TEACHER PHOTO AND MODULE BUILDER */}
          {editingCourse && (
            <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-xs p-4 overflow-y-auto">
              <div className="bg-white dark:bg-[#18181b] border-2 border-black dark:border-white/20 text-black dark:text-white w-full max-w-2xl my-8 animate-scaleUp">
                <div className="p-6 border-b border-black dark:border-white/20 flex justify-between items-center bg-black dark:bg-zinc-900 text-white sticky top-0 z-[110]">
                  <h3 className="font-display font-black text-sm uppercase tracking-wider">Modify Curriculum Course ({editingCourse.id})</h3>
                  <button type="button" onClick={() => setEditingCourse(null)} aria-label="Close modal" className="text-white hover:text-gray-300 font-bold">
                    <span className="material-symbols-outlined text-[1.125rem]">close</span>
                  </button>
                </div>

                <form onSubmit={handleSaveEditCourse} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                  {/* Part 1: Basic Details */}
                  <div className="space-y-4">
                    <h4 className="font-display font-bold text-xs uppercase tracking-widest text-black dark:text-white border-b border-black dark:border-white/20 pb-1.5">
                      1. Course Meta Details
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label htmlFor="edit-crs-title" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Course Title</label>
                        <input
                          id="edit-crs-title"
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="edit-crs-cat" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Category</label>
                        <select
                          id="edit-crs-cat"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          aria-label="Category"
                          className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                        >
                          <option value="Quantitative">Quantitative</option>
                          <option value="Logical Reasoning">Logical Reasoning</option>
                          <option value="Verbal Ability">Verbal Ability</option>
                          <option value="Mock Tests">Mock Tests</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label htmlFor="edit-crs-price" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Tuition Price (INR)</label>
                        <input
                          id="edit-crs-price"
                          type="number"
                          required
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="edit-crs-dur" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Duration</label>
                        <input
                          id="edit-crs-dur"
                          type="text"
                          required
                          value={editDuration}
                          onChange={(e) => setEditDuration(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Part 2: Mentor / Instructor Details with Photo Upload */}
                  <div className="space-y-4">
                    <h4 className="font-display font-bold text-xs uppercase tracking-widest text-black dark:text-white border-b border-black dark:border-white/20 pb-1.5">
                      2. Instructor Credentials &amp; Photo Upload
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label htmlFor="edit-crs-inst" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Instructor Name</label>
                        <input
                          id="edit-crs-inst"
                          type="text"
                          required
                          value={editInstructor}
                          onChange={(e) => setEditInstructor(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="edit-crs-inst-title" className="block text-[0.625rem] font-bold uppercase tracking-widest text-black dark:text-zinc-300">Instructor Title</label>
                        <input
                          id="edit-crs-inst-title"
                          type="text"
                          required
                          value={editInstructorTitle}
                          onChange={(e) => setEditInstructorTitle(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                        />
                      </div>
                    </div>

                    <div className="border border-black dark:border-white/20 p-4 bg-surface-low dark:bg-zinc-900/60 flex flex-col md:flex-row gap-4 items-center">
                      <div className="w-16 h-16 shrink-0 bg-white dark:bg-zinc-800 border border-black dark:border-white/20 overflow-hidden flex items-center justify-center">
                        {editInstructorImage ? (
                          <img src={editInstructorImage} alt="Teacher preview" className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-gray-300 dark:text-zinc-600 text-3xl">account_circle</span>
                        )}
                      </div>
                      <div className="flex-grow space-y-2 text-xs">
                        <label htmlFor="edit-crs-photo" className="block text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-zinc-400">
                          Upload Instructor Photo (Teacher's Photo)
                        </label>
                        <input
                          id="edit-crs-photo"
                          type="file"
                          accept="image/*"
                          aria-label="Upload Instructor Photo"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setEditInstructorImage(reader.result);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="w-full text-xs font-mono text-black dark:text-white file:mr-4 file:py-1.5 file:px-3 file:border file:border-black dark:file:border-white/20 file:text-xs file:font-bold file:uppercase file:bg-white dark:file:bg-zinc-800 file:text-black dark:file:text-white file:hover:bg-gray-100 dark:file:hover:bg-zinc-700"
                        />
                        <div className="flex items-center gap-2 mt-2">
                          <label htmlFor="edit-crs-photo-url" className="text-[0.5625rem] text-gray-400 dark:text-zinc-400 font-mono shrink-0">OR IMAGE URL:</label>
                          <input
                            id="edit-crs-photo-url"
                            type="text"
                            value={editInstructorImage.startsWith('data:') ? "" : editInstructorImage}
                            onChange={(e) => setEditInstructorImage(e.target.value)}
                            placeholder="https://iimaspirant.in/instructors/avatar.jpg"
                            aria-label="Instructor Image URL"
                            className="flex-grow px-2 py-1 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white text-[0.625rem] font-mono outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Part 3: Curriculum Modules Builder */}
                  <div className="space-y-4">
                    <h4 className="font-display font-bold text-xs uppercase tracking-widest text-black dark:text-white border-b border-black dark:border-white/20 pb-1.5">
                      3. Curriculum Modules &amp; Lectures
                    </h4>

                    {/* Modules Checklist */}
                    <div className="space-y-3">
                      {editSections.length > 0 ? (
                        editSections.map((sect, sidx) => (
                          <div key={sect.id || sect.title || `module-${sidx}`} className="border border-black dark:border-white/20 bg-white dark:bg-zinc-900/80 p-4 space-y-2.5">
                            <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-1.5">
                              <h5 className="font-display font-bold text-xs uppercase tracking-wider text-black dark:text-white flex items-center gap-2">
                                <span className="w-5 h-5 bg-black dark:bg-white text-white dark:text-black text-[0.625rem] flex items-center justify-center font-mono font-bold">
                                  {sidx + 1}
                                </span>
                                {sect.title}
                              </h5>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditSections(prev => prev.filter((_, idx) => idx !== sidx));
                                  if (activeEditSectionIdx === sidx) setActiveEditSectionIdx(null);
                                }}
                                className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-[0.625rem] font-bold uppercase tracking-wider font-mono"
                              >
                                Remove Module
                              </button>
                            </div>

                            <p className="text-[0.625rem] text-gray-500 dark:text-zinc-400 font-mono">Lectures Info: {sect.lectures}</p>

                            {/* Lectures list inside this section */}
                            {sect.items && sect.items.length > 0 ? (
                              <div className="space-y-1.5 border-l-2 border-black dark:border-white/30 pl-3 py-1 text-[0.6875rem] font-mono text-gray-600 dark:text-zinc-300">
                                {sect.items.map((lecture, lidx) => (
                                  <div key={lecture.id || `${sect.title}-${lecture.title}-${lidx}`} className="flex justify-between items-center bg-surface-low dark:bg-zinc-800/80 p-1.5 px-2.5">
                                    <div className="flex items-center gap-1.5">
                                      <span className="material-symbols-outlined text-[0.875rem]">
                                        {lecture.type === 'video' ? 'play_circle' : lecture.type === 'test' ? 'quiz' : 'description'}
                                      </span>
                                      <span className="font-sans font-medium text-black dark:text-white">{lecture.title}</span>
                                      {lecture.isPreview && <span className="border border-black dark:border-white/20 px-1 text-[0.5rem] font-bold bg-white dark:bg-zinc-900 text-black dark:text-white">PREVIEW</span>}
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span>{lecture.duration}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditSections(prev => prev.map((s, idx) => {
                                            if (idx === sidx) {
                                              const remaining = s.items.filter((_, lIdx) => lIdx !== lidx);
                                              return {
                                                ...s,
                                                items: remaining,
                                                lectures: `${remaining.length} Lecture${remaining.length !== 1 ? 's' : ''}`
                                              };
                                            }
                                            return s;
                                          }));
                                        }}
                                        className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 text-[0.75rem] font-bold"
                                      >
                                        &times;
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[0.625rem] text-gray-400 dark:text-zinc-500 font-mono pl-3">No lectures published in this module.</p>
                            )}

                            {/* Lecture Builder sub-form */}
                            <div className="bg-surface-low dark:bg-zinc-800/40 border border-gray-200 dark:border-zinc-700 p-3 space-y-2">
                              <span className="block text-[0.5625rem] font-mono font-bold uppercase text-gray-500 dark:text-zinc-400">
                                Add Lecture to Module {sidx + 1}
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                <input
                                  type="text"
                                  placeholder="Lecture Title"
                                  aria-label="Lecture Title"
                                  value={activeEditSectionIdx === sidx ? newLectureTitle : ""}
                                  onChange={(e) => {
                                    setActiveEditSectionIdx(sidx);
                                    setNewLectureTitle(e.target.value);
                                  }}
                                  className="w-full p-1.5 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white outline-none"
                                />
                                <div className="flex gap-2">
                                  <select
                                    aria-label="Lecture Type"
                                    value={activeEditSectionIdx === sidx ? newLectureType : "video"}
                                    onChange={(e) => {
                                      setActiveEditSectionIdx(sidx);
                                      setNewLectureType(e.target.value);
                                    }}
                                    className="flex-grow p-1.5 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white outline-none"
                                  >
                                    <option value="video">🎥 Video Lecture</option>
                                    <option value="test">📝 Practice Quiz</option>
                                    <option value="pdf">📄 PDF Note</option>
                                  </select>
                                  <input
                                    type="text"
                                    placeholder="e.g. 15:45"
                                    aria-label="Lecture Duration"
                                    value={activeEditSectionIdx === sidx ? newLectureDuration : "10:00"}
                                    onChange={(e) => {
                                      setActiveEditSectionIdx(sidx);
                                      setNewLectureDuration(e.target.value);
                                    }}
                                    className="w-20 p-1.5 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white outline-none font-mono"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-between items-center pt-1">
                                <label htmlFor={`lecture-prev-${sidx}`} className="flex items-center gap-1.5 text-[0.625rem] font-bold uppercase cursor-pointer select-none text-black dark:text-zinc-300">
                                  <input
                                    id={`lecture-prev-${sidx}`}
                                    type="checkbox"
                                    aria-label="Allow Free Preview"
                                    checked={activeEditSectionIdx === sidx ? newLecturePreview : false}
                                    onChange={(e) => {
                                      setActiveEditSectionIdx(sidx);
                                      setNewLecturePreview(e.target.checked);
                                    }}
                                    className="accent-black dark:accent-white"
                                  />
                                  Allow Free Preview
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeEditSectionIdx !== sidx || !newLectureTitle) {
                                      alert("Please enter a lecture title first!");
                                      return;
                                    }
                                    const lectureItem = {
                                      title: newLectureTitle,
                                      type: newLectureType,
                                      duration: newLectureDuration,
                                      isPreview: newLecturePreview
                                    };
                                    setEditSections(prev => prev.map((s, idx) => {
                                      if (idx === sidx) {
                                        const newItems = [...(s.items || []), lectureItem];
                                        return {
                                          ...s,
                                          items: newItems,
                                          lectures: `${newItems.length} Lecture${newItems.length !== 1 ? 's' : ''}`
                                        };
                                      }
                                      return s;
                                    }));
                                    setNewLectureTitle("");
                                    setNewLecturePreview(false);
                                    setActiveEditSectionIdx(null);
                                  }}
                                  className="bg-black dark:bg-white text-white dark:text-black px-3 py-1 text-[0.625rem] font-bold uppercase tracking-wider hover:bg-gray-800 dark:hover:bg-zinc-200"
                                >
                                  Insert Lecture
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-gray-500 dark:text-zinc-400 font-mono border border-black dark:border-white/20 border-dashed p-4 text-center">
                          No modules defined for this course. Add a module below to start building curriculum.
                        </p>
                      )}

                      {/* Add new module form */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="e.g. Module 1: Number Systems Core"
                          aria-label="New Module Title"
                          value={newSectionTitle}
                          onChange={(e) => setNewSectionTitle(e.target.value)}
                          className="flex-grow px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newSectionTitle) {
                              alert("Please enter a module title!");
                              return;
                            }
                            const newSect = {
                              title: newSectionTitle,
                              lectures: "0 Lectures",
                              items: []
                            };
                            setEditSections([...editSections, newSect]);
                            setNewSectionTitle("");
                          }}
                          className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-bold uppercase hover:bg-gray-800 dark:hover:bg-zinc-200 font-mono shrink-0"
                        >
                          + Add Module
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="pt-4 border-t border-black dark:border-white/20 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingCourse(null)}
                      className="flex-1 py-3 border border-black dark:border-white/20 text-black dark:text-white text-xs font-bold uppercase hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors rounded-sm font-mono"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-black dark:bg-white text-white dark:text-black text-xs font-bold uppercase hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors rounded-sm font-mono"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: MOCK TEST BUILDER */}
      {view === "admin-mocks" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-black dark:text-white">Mock Exam Configurator</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400">Design new CBT mock exams or select any published mock below to edit its settings and questions.</p>
            </div>
            {editingMock && (
              <button
                type="button"
                onClick={handleCancelEditMock}
                className="px-4 py-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white text-xs font-bold uppercase tracking-wider hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors font-mono cursor-pointer"
              >
                + Create New Mock Instead
              </button>
            )}
          </div>

          {/* Published Mocks Directory */}
          <div className="bg-white dark:bg-[#18181b] border border-black dark:border-white/20 overflow-hidden">
            <div className="px-5 py-3.5 bg-black dark:bg-zinc-900 text-white flex items-center justify-between border-b border-black dark:border-white/20">
              <span className="text-xs font-bold uppercase tracking-widest font-mono">
                Published Mock Tests ({(mocks || []).length})
              </span>
              <span className="text-[0.625rem] font-mono text-gray-300 dark:text-zinc-400">
                Click Edit Mock to modify title, timers, marks, or questions
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 dark:border-zinc-800 bg-surface-low dark:bg-zinc-900/60 font-mono uppercase text-[0.625rem] text-gray-600 dark:text-zinc-400">
                  <tr>
                    <th className="px-5 py-3">Assessment Title & ID</th>
                    <th className="px-5 py-3 text-center">Questions</th>
                    <th className="px-5 py-3 text-center">Duration</th>
                    <th className="px-5 py-3 text-center">Tag / Difficulty</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                  {(mocks || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-center text-gray-400 dark:text-zinc-500 font-mono">
                        No mock tests published yet. Use the configurator below to publish one.
                      </td>
                    </tr>
                  ) : (
                    (mocks || []).map((mock) => {
                      const isEditingThis = editingMock && String(editingMock.id) === String(mock.id);
                      const qCount = mock.questionsCount || (mock.sections ? mock.sections.reduce((s, sec) => s + (sec.questions?.length || 0), 0) : (mock.questions?.length || 0));
                      return (
                        <tr
                          key={mock.id}
                          className={isEditingThis ? "bg-amber-50/70 dark:bg-amber-950/30" : "hover:bg-surface-low dark:hover:bg-zinc-800/60"}
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-black dark:text-white">{mock.title}</p>
                            <span className="text-[0.625rem] font-mono text-gray-500 dark:text-zinc-400">
                              {mock.id} {mock.releaseDate ? `• ${mock.releaseDate}` : ""}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-black dark:text-white">
                            {qCount} Qs
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono text-black dark:text-zinc-200">
                            {mock.durationMinutes || 120} min
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className="px-2 py-0.5 text-[0.625rem] font-mono font-bold uppercase border border-black dark:border-white/20 bg-gray-100 dark:bg-zinc-800 text-black dark:text-white">
                              {mock.difficulty || mock.tag || "HARD"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleStartEditMock(mock)}
                              className={`px-3 py-1.5 text-[0.625rem] font-mono font-bold uppercase border transition-colors cursor-pointer ${
                                isEditingThis
                                  ? "bg-amber-600 text-white border-amber-600"
                                  : "border-black dark:border-white/20 bg-black dark:bg-white text-white dark:text-black hover:opacity-85"
                              }`}
                            >
                              {isEditingThis ? "Editing Now" : "Edit Mock"}
                            </button>
                            {onSelectMock && (
                              <button
                                type="button"
                                onClick={() => onSelectMock(mock)}
                                className="px-3 py-1.5 text-[0.625rem] font-mono font-bold uppercase border border-black dark:border-white/20 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                              >
                                Preview
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {editingMock && (
            <div
              ref={mockConfiguratorRef}
              className="p-4 border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-mono font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  Editing Existing Mock: {editingMock.title} ({editingMock.id})
                </p>
                <p className="text-[0.6875rem] text-amber-800 dark:text-amber-200/80">
                  Modify global timers, marks, or edit/add/remove questions below, then click "Save Mock Changes".
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelEditMock}
                className="px-3 py-1.5 border border-amber-700 text-amber-900 dark:text-amber-200 text-[0.625rem] font-mono font-bold uppercase hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer shrink-0"
              >
                Cancel Edit
              </button>
            </div>
          )}

          <div ref={!editingMock ? mockConfiguratorRef : undefined} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Configuration Settings */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white dark:bg-[#18181b] border border-black dark:border-white/20 p-6 space-y-4 text-black dark:text-white">
                <h4 className="font-bold text-xs uppercase tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white">Global Metrics</h4>
                <div className="space-y-3 text-xs">
                  <div>
                    <label htmlFor="mock-title" className="block font-semibold uppercase text-gray-500 dark:text-zinc-400 mb-1">Assessment Title</label>
                    <input
                      id="mock-title"
                      type="text"
                      value={mockTitle}
                      onChange={(e) => setMockTitle(e.target.value)}
                      className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label htmlFor="mock-varc-time" className="block font-semibold uppercase text-gray-500 dark:text-zinc-400 mb-1">Sectional Time Limits (Minutes)</label>
                    <div className="grid grid-cols-3 gap-2 font-mono">
                      <div>
                        <span className="text-[0.625rem] text-gray-400 dark:text-zinc-400 block uppercase">VARC</span>
                        <input
                          id="mock-varc-time"
                          type="number"
                          value={varcTimeLimit}
                          onChange={(e) => setVarcTimeLimit(e.target.value)}
                          aria-label="VARC Time Limit"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-1.5 outline-none font-bold text-center"
                        />
                      </div>
                      <div>
                        <span className="text-[0.625rem] text-gray-400 dark:text-zinc-400 block uppercase">LRDI</span>
                        <input
                          id="mock-lrdi-time"
                          type="number"
                          value={lrdiTimeLimit}
                          onChange={(e) => setLrdiTimeLimit(e.target.value)}
                          aria-label="LRDI Time Limit"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-1.5 outline-none font-bold text-center"
                        />
                      </div>
                      <div>
                        <span className="text-[0.625rem] text-gray-400 dark:text-zinc-400 block uppercase">Quant</span>
                        <input
                          id="mock-quant-time"
                          type="number"
                          value={quantTimeLimit}
                          onChange={(e) => setQuantTimeLimit(e.target.value)}
                          aria-label="Quant Time Limit"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-1.5 outline-none font-bold text-center"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="mock-pos-marks" className="block font-semibold uppercase text-gray-500 dark:text-zinc-400 mb-1">+ Positive Marks</label>
                      <input
                        id="mock-pos-marks"
                        type="number"
                        value={posMarks}
                        onChange={(e) => setPosMarks(e.target.value)}
                        aria-label="Positive Marks"
                        className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label htmlFor="mock-neg-marks" className="block font-semibold uppercase text-gray-500 dark:text-zinc-400 mb-1">- Negative Marks</label>
                      <input
                        id="mock-neg-marks"
                        type="number"
                        value={negMarks}
                        onChange={(e) => setNegMarks(e.target.value)}
                        aria-label="Negative Marks"
                        className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 p-2 outline-none font-mono font-bold text-red-600 dark:text-red-400"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block font-semibold uppercase text-gray-500 dark:text-zinc-400 mb-1">Target Difficulty</span>
                    <div className="flex gap-2 font-mono">
                      {["HARD", "MEDIUM", "ELITE"].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setMockDifficulty(lvl)}
                          className={`flex-1 py-1.5 text-[0.625rem] font-bold border ${
                            mockDifficulty === lvl
                              ? "bg-black dark:bg-white text-white dark:text-black border-black dark:border-white"
                              : "bg-white dark:bg-zinc-900 text-black dark:text-white border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-800"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Panel */}
              <div className="bg-black dark:bg-[#121214] text-white p-6 space-y-3 border border-black dark:border-white/20">
                <h4 className="font-bold text-xs uppercase tracking-widest border-b border-gray-600 dark:border-zinc-700 pb-2">Active Builder State</h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between font-mono">
                    <span>Questions Configured:</span>
                    <span className="font-bold">{questionsList.length}</span>
                  </div>
                  <div className="w-full border border-white/50 h-2.5">
                    <div className="bg-white h-full" style={{ width: `${Math.min(100, (questionsList.length / 15) * 100)}%` }}></div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateMock}
                    className="w-full mt-4 bg-white text-black py-2.5 font-bold uppercase tracking-wider text-xs hover:bg-gray-100 dark:hover:bg-zinc-200 active:scale-95 transition-transform cursor-pointer"
                  >
                    {editingMock ? "Save Mock Changes" : "Publish 3-Section Mock"}
                  </button>
                  {editingMock && (
                    <button
                      type="button"
                      onClick={handleCancelEditMock}
                      className="w-full mt-2 border border-white/40 text-white py-2 font-bold uppercase tracking-wider text-[0.6875rem] hover:bg-white/10 transition-colors cursor-pointer font-mono"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Question Panel */}
            <div className="lg:col-span-8 bg-white dark:bg-[#18181b] border border-black dark:border-white/20">
              {/* Question list head tabs */}
              <div className="flex border-b border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 overflow-x-auto text-xs font-mono font-bold">
                {["Verbal Ability", "LR DI", "Quant"].map((secName) => {
                  const count = questionsList.filter(q => q.section === secName).length;
                  return (
                    <button
                      key={secName}
                      type="button"
                      onClick={() => {
                        setActiveBuilderTab(secName);
                        setBuilderSection(secName);
                      }}
                      className={`px-6 py-4 uppercase transition-colors border-r border-black dark:border-white/20 ${
                        activeBuilderTab === secName
                          ? "bg-black dark:bg-white text-white dark:text-black"
                          : "hover:bg-gray-200 dark:hover:bg-zinc-800 text-black dark:text-white"
                      }`}
                    >
                      {secName} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="p-6 space-y-6">
                {/* Published List in Config for active section */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-black dark:text-white">
                    Questions in Config ({activeBuilderTab})
                  </h4>
                  {questionsList.filter(q => q.section === activeBuilderTab).length === 0 ? (
                    <p className="text-xs text-gray-400 dark:text-zinc-500 italic font-mono bg-surface-low dark:bg-zinc-900/60 p-4 border border-dashed border-gray-300 dark:border-zinc-700">
                      No questions added to {activeBuilderTab} section yet. Fill in the form below to add questions.
                    </p>
                  ) : (
                    questionsList
                      .filter(q => q.section === activeBuilderTab)
                      .map((q, idx) => (
                        <div key={q.id || `builder-q-${q.prompt.slice(0, 15)}-${idx}`} className="border border-gray-200 dark:border-zinc-700 p-4 bg-surface-low dark:bg-zinc-900 text-xs relative text-black dark:text-white space-y-2">
                          <div className="flex justify-between items-center font-bold">
                            <span className="font-mono text-[0.6875rem]">Question #{idx + 1} • [{q.section}]</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-gray-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 px-2 py-0.5 border border-gray-300 dark:border-zinc-700 text-[0.625rem]">
                                Correct: Key {q.correctKey} ({q.marks || "+3/-1"})
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartEditQuestion(q)}
                                className="text-black dark:text-white hover:opacity-75 font-mono text-[0.625rem] font-bold uppercase underline ml-1 cursor-pointer"
                                title="Edit this question"
                              >
                                ✎ Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteQuestionFromBuilder(q.id)}
                                className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-mono text-[0.625rem] font-bold uppercase underline ml-1 cursor-pointer"
                                title="Remove question from builder"
                              >
                                ✕ Remove
                              </button>
                            </div>
                          </div>

                          {/* Passage preview badge */}
                          {(q.passage || q.passageTitle) && (
                            <div className="p-2 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded text-[0.6875rem] space-y-1">
                              <div className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                                <span>📖 Passage:</span>
                                <span>{q.passageTitle || "Passage Context"}</span>
                              </div>
                              {q.passage && (
                                <p className="text-gray-700 dark:text-zinc-300 font-sans line-clamp-2 text-[0.625rem]">
                                  {q.passage}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Image preview badge */}
                          {(q.image || q.imageUrl) && (
                            <div className="p-2 bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 rounded flex items-center gap-3">
                              <img
                                src={q.image || q.imageUrl}
                                alt="Question diagram preview"
                                className="h-12 w-16 object-contain border border-purple-300 dark:border-purple-700 rounded bg-white"
                              />
                              <div>
                                <span className="text-[0.6875rem] font-bold text-purple-900 dark:text-purple-300 block">
                                  🖼️ Diagram / Image Attached
                                </span>
                                <span className="text-[0.5625rem] text-gray-500 dark:text-zinc-400 font-mono">Stored in DB</span>
                              </div>
                            </div>
                          )}

                          <p className="font-medium text-black dark:text-zinc-200">{q.prompt}</p>
                          <div className="grid grid-cols-2 gap-2 text-[0.6875rem] font-mono">
                            {q.options.map((opt) => (
                              <div key={opt.key} className={opt.key === q.correctKey ? "font-bold text-green-700 dark:text-green-400" : "text-black dark:text-zinc-300"}>
                                <span className="font-bold">{opt.key}:</span> {opt.text}
                              </div>
                            ))}
                          </div>
                          {q.explanation && (
                            <p className="text-[0.625rem] text-gray-500 dark:text-zinc-400 font-mono border-t border-gray-200 dark:border-zinc-700 pt-1">
                              <strong>Solution:</strong> {q.explanation}
                            </p>
                          )}
                        </div>
                      ))
                  )}
                </div>

                {/* Add / Edit Question Form */}
                <div className="border-t border-black dark:border-white/20 pt-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-black dark:text-white">
                      {editingQuestionId ? "Edit Selected Question" : "Add New Question"}
                    </h4>
                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor="q-section-sel" className="font-bold uppercase text-[0.625rem] text-gray-500 dark:text-zinc-400">Target Section:</label>
                      <select
                        id="q-section-sel"
                        value={builderSection}
                        onChange={(e) => {
                          setBuilderSection(e.target.value);
                          setActiveBuilderTab(e.target.value);
                        }}
                        aria-label="Target Section"
                        className="border border-black dark:border-white/20 p-1 text-xs font-bold font-mono outline-none bg-white dark:bg-zinc-900 text-black dark:text-white"
                      >
                        <option value="Verbal Ability">Verbal Ability</option>
                        <option value="LR DI">LR DI</option>
                        <option value="Quant">Quant</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4 text-xs">
                    {/* OPTIONAL PASSAGE ATTACHMENT CARD */}
                    <div className="border border-black dark:border-white/20 p-3 bg-surface-low dark:bg-zinc-900 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer font-bold text-xs uppercase tracking-wider text-black dark:text-white">
                          <input
                            type="checkbox"
                            checked={hasPassage}
                            onChange={(e) => setHasPassage(e.target.checked)}
                            className="w-4 h-4 accent-black dark:accent-white"
                          />
                          <span>📖 Attach Reading Comprehension Passage / Caselet</span>
                        </label>
                        {hasPassage && (
                          <label className="flex items-center gap-1.5 cursor-pointer text-[0.625rem] text-gray-600 dark:text-zinc-400 font-mono">
                            <input
                              type="checkbox"
                              checked={keepPassageForNext}
                              onChange={(e) => setKeepPassageForNext(e.target.checked)}
                              className="w-3.5 h-3.5 accent-black dark:accent-white"
                            />
                            <span>Keep passage for next question (RC / LRDI sets)</span>
                          </label>
                        )}
                      </div>

                      {hasPassage && (
                        <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-zinc-800">
                          <div>
                            <label className="block text-gray-500 dark:text-zinc-400 uppercase font-bold text-[0.625rem] mb-1">
                              Passage Title / Set Headline (Optional)
                            </label>
                            <input
                              type="text"
                              value={newQPassageTitle}
                              onChange={(e) => setNewQPassageTitle(e.target.value)}
                              placeholder="e.g. RC Set: Evolutionary Biology & Behavioral Game Theory"
                              className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 text-xs outline-none font-sans"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-500 dark:text-zinc-400 uppercase font-bold text-[0.625rem] mb-1">
                              Passage Body / Caselet Text
                            </label>
                            <textarea
                              rows="4"
                              value={newQPassage}
                              onChange={(e) => setNewQPassage(e.target.value)}
                              placeholder="Paste the full RC passage, LRDI scenario, or caselet background context here..."
                              className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 text-xs outline-none font-sans"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* OPTIONAL IMAGE / DIAGRAM ATTACHMENT CARD */}
                    <div className="border border-black dark:border-white/20 p-3 bg-surface-low dark:bg-zinc-900 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer font-bold text-xs uppercase tracking-wider text-black dark:text-white">
                          <input
                            type="checkbox"
                            checked={hasImage}
                            onChange={(e) => setHasImage(e.target.checked)}
                            className="w-4 h-4 accent-black dark:accent-white"
                          />
                          <span>🖼️ Attach Diagram / Chart / Figure Image</span>
                        </label>
                        {hasImage && (
                          <label className="flex items-center gap-1.5 cursor-pointer text-[0.625rem] text-gray-600 dark:text-zinc-400 font-mono">
                            <input
                              type="checkbox"
                              checked={keepImageForNext}
                              onChange={(e) => setKeepImageForNext(e.target.checked)}
                              className="w-3.5 h-3.5 accent-black dark:accent-white"
                            />
                            <span>Keep image for next question (e.g. Graph / LRDI sets)</span>
                          </label>
                        )}
                      </div>

                      {hasImage && (
                        <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-zinc-800">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-gray-500 dark:text-zinc-400 uppercase font-bold text-[0.625rem] mb-1">
                                Upload Image File (PNG, JPG, SVG, WebP)
                              </label>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageFileUpload}
                                className="w-full text-xs text-black dark:text-white file:mr-2 file:py-1 file:px-2 file:border file:border-black dark:file:border-white/20 file:text-[0.625rem] file:font-bold file:bg-black file:text-white dark:file:bg-white dark:file:text-black cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className="block text-gray-500 dark:text-zinc-400 uppercase font-bold text-[0.625rem] mb-1">
                                Or Paste Image URL
                              </label>
                              <input
                                type="text"
                                value={newQImage}
                                onChange={(e) => {
                                  setNewQImage(e.target.value);
                                  if (e.target.value) setHasImage(true);
                                }}
                                placeholder="https://iimaspirant.in/images/graph.png or data:image/..."
                                className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 text-xs outline-none font-mono"
                              />
                            </div>
                          </div>

                          {newQImage && (
                            <div className="flex items-start gap-4 p-2.5 bg-white dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700">
                              <img
                                src={newQImage}
                                alt="Uploaded preview"
                                className="h-20 max-w-[11.25rem] object-contain border border-gray-200 dark:border-zinc-700 bg-white"
                              />
                              <div className="flex-1 space-y-1">
                                <p className="text-[0.6875rem] font-bold text-green-700 dark:text-green-400">✓ Image ready to attach to question</p>
                                <p className="text-[0.625rem] text-gray-500 dark:text-zinc-400 font-mono break-all line-clamp-2">
                                  {newQImage.startsWith("data:") ? "Base64 Data URL (Stored in Firestore)" : newQImage}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setNewQImage("")}
                                  className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-[0.625rem] font-bold uppercase underline cursor-pointer"
                                >
                                  ✕ Remove Image
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="q-prompt-txt" className="block text-gray-500 dark:text-zinc-400 uppercase font-bold mb-1">Prompt / Question Text</label>
                      <textarea
                        id="q-prompt-txt"
                        rows="3"
                        value={newQPrompt}
                        onChange={(e) => setNewQPrompt(e.target.value)}
                        placeholder="e.g. Find the remainder when 3^100 is divided by 7."
                        aria-label="Prompt / Question Text"
                        className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-3 outline-none"
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="q-opt-a" className="block text-gray-500 dark:text-zinc-400 uppercase font-bold mb-1">Option A</label>
                        <input
                          id="q-opt-a"
                          type="text"
                          value={optA}
                          onChange={(e) => setOptA(e.target.value)}
                          placeholder="e.g. 1"
                          aria-label="Option A"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="q-opt-b" className="block text-gray-500 dark:text-zinc-400 uppercase font-bold mb-1">Option B</label>
                        <input
                          id="q-opt-b"
                          type="text"
                          value={optB}
                          onChange={(e) => setOptB(e.target.value)}
                          placeholder="e.g. 2"
                          aria-label="Option B"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="q-opt-c" className="block text-gray-500 dark:text-zinc-400 uppercase font-bold mb-1">Option C</label>
                        <input
                          id="q-opt-c"
                          type="text"
                          value={optC}
                          onChange={(e) => setOptC(e.target.value)}
                          placeholder="e.g. 3"
                          aria-label="Option C"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="q-opt-d" className="block text-gray-500 dark:text-zinc-400 uppercase font-bold mb-1">Option D</label>
                        <input
                          id="q-opt-d"
                          type="text"
                          value={optD}
                          onChange={(e) => setOptD(e.target.value)}
                          placeholder="e.g. 4"
                          aria-label="Option D"
                          className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="q-expl-txt" className="block text-gray-500 dark:text-zinc-400 uppercase font-bold mb-1">Solution Explanation (Optional)</label>
                      <input
                        id="q-expl-txt"
                        type="text"
                        value={newQExplanation}
                        onChange={(e) => setNewQExplanation(e.target.value)}
                        placeholder="e.g. 3^6 = 1 (mod 7). Therefore 3^100 = 3^4 = 81 = 4 (mod 7)."
                        aria-label="Solution Explanation"
                        className="w-full border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white p-2 outline-none font-mono text-xs"
                      />
                    </div>

                    <div className="flex justify-between items-center bg-surface-low dark:bg-zinc-900 p-3 border border-black dark:border-white/20">
                      <div className="flex items-center gap-2">
                        <span className="font-bold uppercase tracking-widest text-[0.625rem] text-black dark:text-white">Mark Correct Option</span>
                        <div className="flex gap-1 font-mono">
                          {["A", "B", "C", "D"].map((key) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setCorrectKey(key)}
                              className={`w-7 h-7 font-bold border ${
                                correctKey === key
                                  ? "bg-black dark:bg-white text-white dark:text-black border-black dark:border-white"
                                  : "bg-white dark:bg-zinc-800 text-black dark:text-white border-black dark:border-white/20 hover:bg-gray-100 dark:hover:bg-zinc-700"
                              }`}
                            >
                              {key}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {editingQuestionId && (
                          <button
                            type="button"
                            onClick={() => resetQuestionEditor(false)}
                            className="border border-black dark:border-white/20 text-black dark:text-white px-3 py-2 font-bold uppercase tracking-wider text-[0.6875rem] hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleAddQuestionToBuilder}
                          className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 font-bold uppercase tracking-wider text-[0.6875rem] hover:bg-gray-800 dark:hover:bg-zinc-200 active:scale-95 transition-transform cursor-pointer"
                        >
                          {editingQuestionId ? `✓ Update Question in ${builderSection}` : `+ Add Question to ${builderSection}`}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: STUDENT DIRECTORY */}
      {view === "admin-students" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-black dark:text-white">Student Directory</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400">View enrolled students list, trace target prep courses, and manage permissions.</p>
            </div>
            <button
              type="button"
              onClick={handleRefreshStudents}
              disabled={studentsSyncing}
              className="px-4 py-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white text-xs font-bold uppercase tracking-wider hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors font-mono cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span className={`material-symbols-outlined text-[0.9375rem] ${studentsSyncing ? 'animate-spin' : ''}`}>sync</span>
              <span>{studentsSyncing ? 'Syncing Firebase…' : 'Sync Firebase'}</span>
            </button>
          </div>

          {/* Search student bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-grow">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 dark:text-zinc-500">search</span>
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Search students by full name, email alias, or cohort..."
                aria-label="Search students"
                className="w-full pl-10 pr-4 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none focus:border-2 font-mono"
              />
            </div>
            <div className="flex gap-2 shrink-0">
              <button 
                type="button"
                onClick={() => setShowAddStudentModal(true)}
                className="flex-1 sm:flex-none bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors font-mono cursor-pointer"
              >
                Add Student
              </button>
              <button
                type="button"
                onClick={() => {
                  const filtered = (students || []).filter(s =>
                    !searchStudent.trim() ||
                    (s?.name || s?.username || '').toLowerCase().includes(searchStudent.toLowerCase()) ||
                    (s?.email || '').toLowerCase().includes(searchStudent.toLowerCase())
                  );
                  const headers = ['Name', 'Email', 'Cohort', 'Status', 'Courses', 'Mocks', 'Registered Date'];
                  const rows = filtered.map(s => [
                    s.name || s.username || 'Aspirant',
                    s.email || '',
                    s.targetExam || 'CAT 2026',
                    (s.verified || s.status === 'Active') ? 'Active' : (s.status || 'Pending'),
                    (s.enrolledCourses || []).join('; '),
                    (s.enrolledMocks || []).map(resolveMockTitle).join('; '),
                    s.registeredDate || ''
                  ]);
                  const csv = [headers, ...rows].map(r => r.map(escapeCsvCell).join(',')).join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.setAttribute('download', `students-directory-${new Date().toISOString().slice(0, 10)}.csv`);
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);
                }}
                className="flex-1 sm:flex-none bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors font-mono cursor-pointer"
              >
                Export CSV
              </button>
            </div>
          </div>

          {/* Directory Table Container */}
          <div className="bg-white dark:bg-[#18181b] border border-black dark:border-white/20 overflow-x-auto shadow-xs">
            <table className="w-full text-left min-w-[1120px] border-collapse">
              <thead className="bg-black dark:bg-zinc-900 text-white dark:text-zinc-100 text-[0.6875rem] font-bold uppercase font-mono tracking-wider border-b border-black dark:border-white/20">
                <tr>
                  <th className="px-5 py-3.5 whitespace-nowrap">Aspirant Name</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Email Address</th>
                  <th className="px-5 py-3.5 whitespace-nowrap text-center">Target Cohort</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Enrolled Active Courses</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Assigned Mock Tests</th>
                  <th className="px-5 py-3.5 whitespace-nowrap text-center">Status</th>
                  <th className="px-5 py-3.5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-zinc-800 text-xs">
                {(students || [])
                  .filter((s) => 
                    !searchStudent.trim() ||
                    (s?.name || s?.username || '').toLowerCase().includes(searchStudent.toLowerCase()) || 
                    (s?.email || '').toLowerCase().includes(searchStudent.toLowerCase())
                  )
                  .map((stu) => (
                    <tr key={stu.id || stu.email} className="hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-colors group">
                      <td className="px-5 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 shrink-0 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm font-display rounded-xs shadow-xs">
                            {stu.avatarInitials || (stu.name || 'ST').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-black dark:text-white truncate max-w-[10rem] text-xs leading-snug">
                              {stu.name || stu.username || 'Aspirant'}
                            </p>
                            <p className="text-[0.625rem] text-gray-400 dark:text-zinc-500 font-mono truncate max-w-[10rem]" title={stu.id}>
                              ID: {stu.id ? (stu.id.length > 12 ? `${stu.id.slice(0, 10)}…` : stu.id) : '—'} • {stu.registeredDate || 'Sep 22, 2026'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle font-mono text-xs text-gray-700 dark:text-zinc-300">
                        <span className="truncate max-w-[13.125rem] block" title={stu.email}>
                          {stu.email}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle text-center">
                        <span className="inline-block whitespace-nowrap px-2.5 py-1 text-[0.6875rem] font-bold font-mono uppercase bg-gray-100 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 text-black dark:text-white rounded-xs">
                          {stu.targetExam || 'CAT 2026'}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="space-y-1.5 max-w-[17.5rem]">
                          {(stu.enrolledCourses || []).length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {(stu.enrolledCourses || []).map((c, i) => (
                                <span
                                  key={`${stu.id}-${c}-${i}`}
                                  className="inline-flex items-center gap-1.5 bg-gray-100 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 text-gray-800 dark:text-zinc-200 text-[0.625rem] px-2 py-0.5 font-medium rounded-xs"
                                >
                                  <span className="truncate max-w-[8.75rem] font-sans" title={c}>{c}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickRemoveCourse(stu, c)}
                                    className="text-gray-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer text-xs font-bold leading-none p-0.5 transition-colors"
                                    title={`Revoke access to "${c}"`}
                                    aria-label={`Revoke ${c}`}
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-400 dark:text-zinc-500 italic font-mono text-[0.6875rem] block">
                              No active courses
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenManageCourses(stu, "courses")}
                            className="inline-flex items-center gap-1 text-[0.625rem] font-mono font-bold uppercase text-black dark:text-white hover:underline cursor-pointer transition-opacity opacity-80 hover:opacity-100"
                          >
                            <span className="material-symbols-outlined text-[0.8125rem]">school</span>
                            <span>{(stu.enrolledCourses || []).length > 0 ? "Edit Courses" : "+ Assign Course"}</span>
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="space-y-1.5 max-w-[16.25rem]">
                          {(stu.enrolledMocks || []).length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {(stu.enrolledMocks || []).map((mKey, i) => {
                                const mTitle = resolveMockTitle(mKey);
                                return (
                                  <span
                                    key={`${stu.id}-mock-${mKey}-${i}`}
                                    className="inline-flex items-center gap-1.5 bg-gray-100 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 text-gray-800 dark:text-zinc-200 text-[0.625rem] px-2 py-0.5 font-medium rounded-xs"
                                  >
                                    <span className="truncate max-w-[8.75rem] font-sans" title={mTitle}>{mTitle}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickRemoveMock(stu, mKey)}
                                      className="text-gray-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer text-xs font-bold leading-none p-0.5 transition-colors"
                                      title={`Revoke access to "${mTitle}"`}
                                      aria-label={`Revoke ${mTitle}`}
                                    >
                                      ✕
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-gray-400 dark:text-zinc-500 italic font-mono text-[0.6875rem] block">
                              No assigned mocks
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenManageCourses(stu, "mocks")}
                            className="inline-flex items-center gap-1 text-[0.625rem] font-mono font-bold uppercase text-black dark:text-white hover:underline cursor-pointer transition-opacity opacity-80 hover:opacity-100"
                          >
                            <span className="material-symbols-outlined text-[0.8125rem]">assignment_turned_in</span>
                            <span>{(stu.enrolledMocks || []).length > 0 ? "Edit Mocks" : "+ Assign Mock"}</span>
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle text-center whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 font-bold uppercase text-[0.625rem] tracking-wider px-2.5 py-1 rounded-full border ${
                          (stu.verified || stu.status === "Active")
                            ? "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border-green-300 dark:border-green-800"
                            : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            (stu.verified || stu.status === "Active") ? "bg-green-600 dark:bg-green-400" : "bg-amber-500 animate-pulse"
                          }`}></span>
                          {(stu.verified || stu.status === "Active") ? "Verified (Active)" : "Pending Approval"}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenManageCourses(stu, "courses")}
                            className="h-8 px-2.5 border border-black dark:border-white/20 bg-white dark:bg-zinc-800 text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors text-[0.625rem] uppercase font-bold flex items-center gap-1 font-mono cursor-pointer rounded-xs"
                            title="Assign or revoke courses for this student"
                            aria-label="Manage Student Courses"
                          >
                            <span className="material-symbols-outlined text-[0.875rem]">school</span>
                            <span>Courses ({(stu.enrolledCourses || []).length})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenManageCourses(stu, "mocks")}
                            className="h-8 px-2.5 border border-black dark:border-white/20 bg-white dark:bg-zinc-800 text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors text-[0.625rem] uppercase font-bold flex items-center gap-1 font-mono cursor-pointer rounded-xs"
                            title="Assign or revoke mock tests for this student"
                            aria-label="Manage Student Mocks"
                          >
                            <span className="material-symbols-outlined text-[0.875rem]">assignment_turned_in</span>
                            <span>Mocks ({(stu.enrolledMocks || []).length})</span>
                          </button>
                          {!(stu.verified || stu.status === "Active") ? (
                            <button
                              type="button"
                              onClick={() => handleApproveStudent(stu.id || stu.uid || stu.email, true)}
                              className="h-8 px-3 border border-black dark:border-white/20 bg-black dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-zinc-200 transition-colors text-[0.625rem] uppercase font-bold flex items-center gap-1 font-mono cursor-pointer rounded-xs"
                              title="Approve student login (sets verified: true in DB and unlocks account)"
                              aria-label="Approve Login"
                            >
                              <span className="material-symbols-outlined text-[0.875rem]">check_circle</span>
                              <span>Approve Login</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleApproveStudent(stu.id || stu.uid || stu.email, false)}
                              className="h-8 px-2.5 border border-amber-600 dark:border-amber-500 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors text-[0.625rem] uppercase font-bold flex items-center gap-1 font-mono cursor-pointer rounded-xs"
                              title="Revoke student login (sets verified: false in DB and blocks sign-in)"
                              aria-label="Revoke Login"
                            >
                              <span className="material-symbols-outlined text-[0.875rem]">block</span>
                              <span>Revoke</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(stu.id || stu.uid || stu.email)}
                            className="h-8 w-8 border border-red-600 dark:border-red-500 text-red-600 dark:text-red-400 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center cursor-pointer rounded-xs"
                            title="Remove Student Record"
                            aria-label="Remove Student"
                          >
                            <span className="material-symbols-outlined text-[0.9375rem]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* MODAL POPUP: ADD NEW STUDENT */}
          {showAddStudentModal && (
            <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-xs p-4">
              <div className="bg-white dark:bg-[#18181b] border-2 border-black dark:border-white/20 text-black dark:text-white w-full max-w-md animate-scaleUp">
                <div className="p-6 border-b border-black dark:border-white/20 flex justify-between items-center bg-black dark:bg-zinc-900 text-white">
                  <h3 className="font-display font-black text-sm uppercase tracking-wider">Register New Student</h3>
                  <button type="button" onClick={() => setShowAddStudentModal(false)} aria-label="Close modal" className="text-white hover:text-gray-300 font-bold">
                    <span className="material-symbols-outlined text-[1.125rem]">close</span>
                  </button>
                </div>
                <form onSubmit={handleAddStudent} className="p-6 space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="stu-add-name" className="block text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-zinc-400">Student Full Name</label>
                    <input
                      id="stu-add-name"
                      type="text"
                      required
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      placeholder="e.g. Ayush Mishra"
                      className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="stu-add-email" className="block text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-zinc-400">Email Address</label>
                    <input
                      id="stu-add-email"
                      type="email"
                      required
                      value={newStudentEmail}
                      onChange={(e) => setNewStudentEmail(e.target.value)}
                      placeholder="e.g. student@iimaspirant.in"
                      className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="stu-add-target" className="block text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-zinc-400">Target Cohort</label>
                      <select
                        id="stu-add-target"
                        value={newStudentTarget}
                        onChange={(e) => setNewStudentTarget(e.target.value)}
                        aria-label="Target Cohort"
                        className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                      >
                        <option value="CAT 2026">CAT 2026</option>
                        <option value="CAT 2025">CAT 2025</option>
                        <option value="GMAT Focus">GMAT Focus</option>
                        <option value="XAT 2025">XAT 2025</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="stu-add-status" className="block text-[0.625rem] font-bold uppercase tracking-widest text-gray-500 dark:text-zinc-400">Account Status</label>
                      <select
                        id="stu-add-status"
                        value={newStudentStatus}
                        onChange={(e) => setNewStudentStatus(e.target.value)}
                        aria-label="Account Status"
                        className="w-full px-3 py-2 text-xs border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white rounded-sm outline-none"
                      >
                        <option value="Active">Active</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-black dark:bg-white text-white dark:text-black py-3 text-xs font-bold uppercase tracking-widest hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors font-mono"
                  >
                    Register Student
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* MODAL POPUP: MANAGE & ASSIGN STUDENT COURSES & MOCK TESTS */}
          {managingStudentCourses && (
            <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center backdrop-blur-xs p-4 font-mono">
              <div className="bg-white dark:bg-[#18181b] border-2 border-black dark:border-white/20 text-black dark:text-white w-full max-w-xl max-h-[90vh] flex flex-col animate-scaleUp shadow-2xl">
                {/* Modal Header */}
                <div className="p-5 border-b border-black dark:border-white/20 flex justify-between items-center bg-black dark:bg-zinc-900 text-white shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-white text-black font-display font-black text-xs flex items-center justify-center rounded-xs shrink-0">
                      {managingStudentCourses.avatarInitials || "ST"}
                    </div>
                    <div>
                      <h3 className="font-display font-black text-sm uppercase tracking-wider">
                        Assign Courses & Mock Tests
                      </h3>
                      <p className="text-[0.6875rem] text-gray-300 font-mono">
                        {managingStudentCourses.name} • {managingStudentCourses.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setManagingStudentCourses(null)}
                    aria-label="Close modal"
                    className="text-white hover:text-gray-300 font-bold p-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[1.25rem] block">close</span>
                  </button>
                </div>

                {/* Access Category Tabs */}
                <div className="grid grid-cols-2 border-b border-black dark:border-white/20 text-xs font-bold uppercase shrink-0">
                  <button
                    type="button"
                    onClick={() => setAccessModalTab("courses")}
                    className={`py-3 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      accessModalTab === "courses"
                        ? "bg-black dark:bg-white text-white dark:text-black"
                        : "bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[1rem]">school</span>
                    <span>Courses ({selectedCoursesForStudent.length}/{courses.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccessModalTab("mocks")}
                    className={`py-3 flex items-center justify-center gap-2 border-l border-black dark:border-white/20 transition-colors cursor-pointer ${
                      accessModalTab === "mocks"
                        ? "bg-black dark:bg-white text-white dark:text-black"
                        : "bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[1rem]">assignment_turned_in</span>
                    <span>Mock Tests ({selectedMocksForStudent.length}/{(mocks || []).length})</span>
                  </button>
                </div>

                {/* Quick Info & Bulk Actions Bar */}
                <div className="p-4 bg-surface-low dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 flex flex-wrap justify-between items-center gap-2 text-xs shrink-0">
                  <div>
                    <span className="text-gray-500 dark:text-zinc-400 text-[0.625rem] uppercase font-bold block">Assigned Access:</span>
                    <span className="font-bold text-black dark:text-white">
                      {accessModalTab === "courses"
                        ? `${selectedCoursesForStudent.length} of ${courses.length} courses granted`
                        : `${selectedMocksForStudent.length} of ${(mocks || []).length} mock tests granted`}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (accessModalTab === "courses") {
                          setSelectedCoursesForStudent(courses.map(c => c.title));
                        } else {
                          setSelectedMocksForStudent((mocks || []).map(m => String(m.id)));
                        }
                      }}
                      className="px-2.5 py-1 text-[0.625rem] font-bold uppercase border border-black dark:border-white/20 bg-white dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (accessModalTab === "courses") {
                          setSelectedCoursesForStudent([]);
                        } else {
                          setSelectedMocksForStudent([]);
                        }
                      }}
                      className="px-2.5 py-1 text-[0.625rem] font-bold uppercase border border-red-500 text-red-600 dark:text-red-400 bg-white dark:bg-zinc-800 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {/* Selection List (Courses or Mock Tests) */}
                <div className="p-5 overflow-y-auto flex-1 space-y-2.5">
                  {accessModalTab === "courses" ? (
                    courses.length === 0 ? (
                      <p className="text-xs text-gray-400 italic p-4 text-center font-mono">No courses configured in catalog yet.</p>
                    ) : (
                      courses.map((course) => {
                        const isAssigned = selectedCoursesForStudent.includes(course.title);
                        return (
                          <label
                            key={course.id || course.title}
                            className={`flex items-start gap-3.5 p-3 rounded-xs border transition-all cursor-pointer select-none ${
                              isAssigned
                                ? "bg-green-50/70 dark:bg-green-950/30 border-green-600 dark:border-green-500"
                                : "bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800 hover:border-black dark:hover:border-white/40"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isAssigned}
                              onChange={() => handleToggleCourseForStudent(course.title)}
                              className="mt-1 w-4 h-4 accent-black dark:accent-white cursor-pointer"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-center gap-2 mb-1">
                                <span className="text-[0.5625rem] font-bold uppercase font-mono px-1.5 py-0.2 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700">
                                  {course.category}
                                </span>
                                <span className={`text-[0.625rem] font-bold uppercase font-mono px-2 py-0.5 border ${
                                  isAssigned 
                                    ? "bg-green-100 dark:bg-green-900/60 text-green-800 dark:text-green-300 border-green-400 dark:border-green-700" 
                                    : "bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 border-gray-300 dark:border-zinc-700"
                                }`}>
                                  {isAssigned ? "✓ Granted" : "Locked / Restricted"}
                                </span>
                              </div>
                              <h4 className="font-bold text-xs text-black dark:text-white leading-tight">
                                {course.title}
                              </h4>
                              <p className="text-[0.625rem] text-gray-500 dark:text-zinc-400 mt-0.5">
                                {course.duration || "Self-Paced"} • {course.instructor || "Senior Mentor"} • {(course.sections || []).length} Modules
                              </p>
                            </div>
                          </label>
                        );
                      })
                    )
                  ) : (
                    (mocks || []).length === 0 ? (
                      <p className="text-xs text-gray-400 italic p-4 text-center font-mono">No mock tests published yet.</p>
                    ) : (
                      (mocks || []).map((mock) => {
                        const isAssigned = isMockSelected(selectedMocksForStudent, mock);
                        const qCount = mock.questionsCount || (mock.sections ? mock.sections.reduce((sum, s) => sum + (s.questions?.length || 0), 0) : (mock.questions?.length || 0));
                        return (
                          <label
                            key={mock.id}
                            className={`flex items-start gap-3.5 p-3 rounded-xs border transition-all cursor-pointer select-none ${
                              isAssigned
                                ? "bg-green-50/70 dark:bg-green-950/30 border-green-600 dark:border-green-500"
                                : "bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800 hover:border-black dark:hover:border-white/40"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isAssigned}
                              onChange={() => handleToggleMockForStudent(mock)}
                              className="mt-1 w-4 h-4 accent-black dark:accent-white cursor-pointer"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-center gap-2 mb-1">
                                <span className="text-[0.5625rem] font-bold uppercase font-mono px-1.5 py-0.2 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700">
                                  {mock.difficulty || mock.tag || "CBT MOCK"}
                                </span>
                                <span className={`text-[0.625rem] font-bold uppercase font-mono px-2 py-0.5 border ${
                                  isAssigned 
                                    ? "bg-green-100 dark:bg-green-900/60 text-green-800 dark:text-green-300 border-green-400 dark:border-green-700" 
                                    : "bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 border-gray-300 dark:border-zinc-700"
                                }`}>
                                  {isAssigned ? "✓ Granted" : "Locked / Restricted"}
                                </span>
                              </div>
                              <h4 className="font-bold text-xs text-black dark:text-white leading-tight">
                                {mock.title}
                              </h4>
                              <p className="text-[0.625rem] text-gray-500 dark:text-zinc-400 mt-0.5">
                                {qCount} Questions • {mock.durationMinutes || 120} Minutes • {mock.id}
                              </p>
                            </div>
                          </label>
                        );
                      })
                    )
                  )}
                </div>

                {/* Modal Footer */}
                <div className="p-4 border-t border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 flex justify-between items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setManagingStudentCourses(null)}
                    className="px-4 py-2 border border-black dark:border-white/20 text-xs font-bold uppercase hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingCourses}
                    onClick={handleSaveStudentCourses}
                    className="px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">save</span>
                    <span>
                      {isSavingCourses
                        ? "Saving Access..."
                        : `Save Access (${selectedCoursesForStudent.length} Courses, ${selectedMocksForStudent.length} Mocks)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 5: ADMIN CALENDAR & MILESTONES */}
      {view === "admin-calendar" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-black dark:border-white/20 pb-4">
            <div>
              <h2 className="font-display font-black text-2xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined">calendar_month</span>
                <span>National CAT 2026 Milestones & Deadlines</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 font-mono">
                Manage mock testing releases, admit card downloads, and official CAT exam checkpoints.
              </p>
            </div>
            <button
              onClick={() => setShowAddEventModal(true)}
              className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-bold uppercase tracking-widest font-mono hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors flex items-center gap-1 shrink-0"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              <span>+ Add Milestone</span>
            </button>
          </div>

          {/* NATIONAL EXAM DAY COUNTER CONTROLLER */}
          <div className="border-2 border-black dark:border-white/20 bg-white dark:bg-[#18181b] p-6 text-black dark:text-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black dark:border-white/20 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-500">timer</span>
                  <h3 className="font-display font-black text-base uppercase tracking-wider text-black dark:text-white">
                    Official Exam Day Counter & Countdown Controller
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-zinc-400 font-mono mt-1">
                  Admins can set the target exam date and cohort label. Synchronizes in real time with all student dashboards.
                </p>
              </div>
              <div className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 font-mono text-xs font-black uppercase tracking-wider shrink-0 flex items-center gap-2 border border-black dark:border-white">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Active Counter: {counterPreview.days}d : {counterPreview.hours}h : {counterPreview.mins}m</span>
              </div>
            </div>

            <form onSubmit={handleSaveCounter} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-[0.625rem] font-bold uppercase tracking-wider font-mono text-gray-600 dark:text-zinc-300 mb-1.5">
                  Exam / Cohort Title
                </label>
                <input
                  type="text"
                  value={counterExamName}
                  onChange={(e) => setCounterExamName(e.target.value)}
                  placeholder="e.g. CAT 2026"
                  className="w-full border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 text-black dark:text-white px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[0.625rem] font-bold uppercase tracking-wider font-mono text-gray-600 dark:text-zinc-300 mb-1.5">
                  Exam Target Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={counterTargetDate}
                  onChange={(e) => setCounterTargetDate(e.target.value)}
                  className="w-full border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 text-black dark:text-white px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={counterSaving}
                  className="flex-1 bg-black dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-zinc-200 px-4 py-2 text-xs font-bold uppercase tracking-widest font-mono transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-sm">save</span>
                  <span>{counterSaving ? "Saving to DB..." : "Save Counter"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCounterTargetDate("2026-11-29T08:30");
                    setCounterExamName("CAT 2026");
                  }}
                  className="border border-black dark:border-white/20 bg-surface-low dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 text-black dark:text-white px-3 py-2 text-[0.625rem] font-bold uppercase font-mono cursor-pointer transition-colors"
                  title="Reset to official CAT 2026 target (29 Nov 2026, 08:30 AM)"
                >
                  Default
                </button>
              </div>
            </form>

            {counterFeedback && (
              <div className={`p-3 text-xs font-mono font-bold border ${
                counterFeedback.type === 'success' 
                  ? 'bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300 border-green-300 dark:border-green-800' 
                  : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800'
              }`}>
                {counterFeedback.text}
              </div>
            )}
          </div>

          {adminEventsLoading ? (
            <div className="p-12 text-center text-xs font-mono text-gray-500 dark:text-zinc-400">
              Loading calendar events from Firebase Firestore...
            </div>
          ) : (
            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#18181b] overflow-x-auto font-mono text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 text-[0.625rem] text-gray-600 dark:text-zinc-300 uppercase tracking-widest">
                    <th className="p-3">Date & Time</th>
                    <th className="p-3">Milestone Title</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Advisory / Source</th>
                    <th className="p-3">Link</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                  {(adminEvents || [])
                    .filter(e => e?.type !== 'alumni')
                    .map((evt, eIdx) => {
                      const eventId = evt?.id || evt?._id || `evt-${eIdx}`;
                      return (
                        <tr key={eventId} className="hover:bg-gray-50 dark:hover:bg-zinc-800/60">
                          <td className="p-3 whitespace-nowrap">
                            <span className="font-bold text-black dark:text-white block">{evt.date}</span>
                            <span className="text-[0.625rem] text-gray-400 dark:text-zinc-500">{evt.time}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-black dark:text-white block">{evt.title}</span>
                            <span className="text-[0.6875rem] text-gray-500 dark:text-zinc-400 font-sans line-clamp-1">{evt.description}</span>
                          </td>
                          <td className="p-3">
                            <span className="text-[0.5625rem] font-bold uppercase border border-black dark:border-white/20 px-2 py-0.5 bg-surface-low dark:bg-zinc-800 text-black dark:text-white">
                              {evt.category || evt.type}
                            </span>
                          </td>
                          <td className="p-3 text-gray-600 dark:text-zinc-300">
                            {evt.speaker?.name || "Official Convenor"}
                          </td>
                          <td className="p-3">
                            {sanitizeExternalUrl(evt.meetLink) ? (
                              <a href={sanitizeExternalUrl(evt.meetLink)} target="_blank" rel="noopener noreferrer" className="text-black dark:text-white underline text-[0.6875rem]">
                                Open Link
                              </a>
                            ) : (
                              <span className="text-gray-400 dark:text-zinc-500">—</span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteEvent(eventId)}
                              className="border border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 px-2.5 py-1 text-[0.625rem] font-bold uppercase cursor-pointer"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 6: ADMIN ALUMNI MEETS */}
      {view === "admin-alumni" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-black dark:border-white/20 pb-4">
            <div>
              <h2 className="font-display font-black text-2xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined">school</span>
                <span>IIM Alumni Mentorship Sessions & AMAs</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 font-mono">
                Schedule live webinars with scholars from IIM A, B, C, L, K, I and manage attendee reservations.
              </p>
            </div>
            <button
              onClick={() => setShowAddAlumniModal(true)}
              className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-bold uppercase tracking-widest font-mono hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors flex items-center gap-1 shrink-0"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              <span>+ Schedule Alumni Meet</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(adminEvents || [])
              .filter(e => e?.type === 'alumni')
              .map((session, sIdx) => {
                const sessionId = session?.id || session?._id || `session-${sIdx}`;
                return (
                  <div key={sessionId} className="border border-black dark:border-white/20 bg-white dark:bg-[#18181b] p-6 space-y-4 flex flex-col justify-between text-black dark:text-white">
                    <div className="space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-black text-sm border border-black dark:border-white/20 shrink-0">
                            {session.speaker?.avatarInitials || "IM"}
                          </div>
                          <div>
                            <h4 className="font-display font-black text-sm uppercase text-black dark:text-white leading-tight">
                              {session.speaker?.name}
                            </h4>
                            <p className="text-[0.6875rem] font-mono text-gray-500 dark:text-zinc-400">{session.speaker?.role}</p>
                          </div>
                        </div>
                        <span className="text-[0.5625rem] font-bold font-mono border border-black dark:border-white/20 bg-yellow-100 dark:bg-yellow-950/50 text-black dark:text-yellow-200 px-2 py-0.5 uppercase">
                          {session.speaker?.school || "IIM"}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 font-mono text-[0.625rem]">
                        <span className="bg-black dark:bg-white text-white dark:text-black px-2 py-0.5 font-bold">
                          {session.speaker?.catScore || "99+ %ile"}
                        </span>
                        <span className="border border-gray-300 dark:border-zinc-700 px-2 py-0.5 text-gray-600 dark:text-zinc-300">
                          {session.speaker?.batch || "Alumni"}
                        </span>
                        <span className="border border-black dark:border-white/20 px-2 py-0.5 font-bold uppercase text-black dark:text-white">
                          {session.category}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display font-bold text-sm uppercase text-black dark:text-white">
                          {session.title}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-zinc-300 font-sans mt-1 line-clamp-2">
                          {session.description}
                        </p>
                      </div>

                      <div className="border-t border-gray-100 dark:border-zinc-800 pt-2 flex items-center justify-between text-xs font-mono text-gray-600 dark:text-zinc-400">
                        <span>{session.date} • {session.time}</span>
                        <span className="font-bold text-black dark:text-white">{session.rsvps?.length || 0} RSVPs</span>
                      </div>
                    </div>

                    <div className="border-t border-black dark:border-white/20 pt-3 flex justify-between items-center">
                      {sanitizeExternalUrl(session.meetLink) ? (
                        <a href={sanitizeExternalUrl(session.meetLink)} target="_blank" rel="noopener noreferrer" className="text-xs font-mono font-bold underline text-black dark:text-white hover:text-gray-600 dark:hover:text-zinc-300">
                          Room Link ➔
                        </a>
                      ) : <span />}
                      <button
                        onClick={() => handleDeleteEvent(sessionId)}
                        className="border border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 px-3 py-1 text-[0.625rem] font-bold uppercase font-mono cursor-pointer"
                      >
                        Delete Session
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* VIEW 7: ADMIN ROLES & PRIVILEGES */}
      {view === "admin-roles" && (
        <div className="p-6 md:p-12 max-w-[75rem] mx-auto w-full space-y-8 animate-fadeIn">
          <div className="border-b border-black dark:border-white/20 pb-4">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-black dark:text-white flex items-center gap-2">
              <span className="material-symbols-outlined">admin_panel_settings</span>
              <span>Admin Creation & Role Provisioning</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 font-mono mt-1">
              Promote any student account to Administrator directly in Firebase Firestore.
            </p>
          </div>

          {/* Promote Form */}
          <div className="border border-black dark:border-white/20 bg-surface-low dark:bg-[#18181b] p-6 space-y-4 text-black dark:text-white">
            <h3 className="font-display font-black text-sm uppercase text-black dark:text-white">
              Promote User by Email Address
            </h3>
            <p className="text-xs text-gray-600 dark:text-zinc-300 font-mono">
              Enter any registered aspirant's email address to immediately grant Administrator privileges.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handlePromoteAdmin(adminEmailInput, true);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <label htmlFor="admin-email-input" className="sr-only">Administrator Email</label>
              <input
                id="admin-email-input"
                type="email"
                required
                placeholder="e.g. admin@iimaspirant.in"
                aria-label="Administrator Email"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                className="border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white px-4 py-2.5 text-xs font-mono grow focus:outline-none"
              />
              <button
                type="submit"
                disabled={adminRoleLoading || !adminEmailInput.trim()}
                className="bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-zinc-200 px-6 py-2.5 text-xs font-bold uppercase tracking-widest font-mono shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                {adminRoleLoading ? "Updating..." : "Grant Administrator ➔"}
              </button>
            </form>

            {adminRoleFeedback && (
              <div className={`p-3 text-xs font-mono font-bold border ${
                adminRoleFeedback.type === 'success' 
                  ? 'bg-green-100 dark:bg-green-950/40 text-green-900 dark:text-green-300 border-green-400 dark:border-green-800' 
                  : 'bg-red-100 dark:bg-red-950/40 text-red-900 dark:text-red-300 border-red-400 dark:border-red-800'
              }`}>
                {adminRoleFeedback.text}
              </div>
            )}
          </div>

          {/* Users Table */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <h3 className="font-display font-black text-base uppercase text-black dark:text-white">
                Registered Accounts & Role Status ({students.length})
              </h3>
              <input
                type="text"
                placeholder="Filter users..."
                aria-label="Filter users"
                value={adminUserFilter}
                onChange={(e) => setAdminUserFilter(e.target.value)}
                className="border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white px-3 py-1.5 text-xs font-mono w-full sm:w-60 focus:outline-none"
              />
            </div>

            <div className="border border-black dark:border-white/20 bg-white dark:bg-[#18181b] overflow-x-auto font-mono text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black dark:border-white/20 bg-surface-low dark:bg-zinc-900 text-[0.625rem] text-gray-600 dark:text-zinc-300 uppercase tracking-widest">
                    <th className="p-3">User</th>
                    <th className="p-3">Target Cohort</th>
                    <th className="p-3">Login Approval</th>
                    <th className="p-3">Current Role</th>
                    <th className="p-3 text-right">Privilege Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                  {students
                    .filter(s => 
                      !adminUserFilter.trim() || 
                      s.name?.toLowerCase().includes(adminUserFilter.toLowerCase()) || 
                      s.email?.toLowerCase().includes(adminUserFilter.toLowerCase())
                    )
                    .map((student) => {
                      const isAdmin = Boolean(student.isAdmin || student.role === 'admin');
                      const isApproved = Boolean(student.verified || student.status === 'Active');
                      return (
                        <tr key={student.id || student.email} className="hover:bg-gray-50 dark:hover:bg-zinc-800/60">
                          <td className="p-3">
                            <span className="font-bold text-black dark:text-white uppercase block">{student.name}</span>
                            <span className="text-[0.625rem] text-gray-400 dark:text-zinc-500">{student.email}</span>
                          </td>
                          <td className="p-3 text-gray-600 dark:text-zinc-300">{student.targetExam || 'CAT 2026'}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className={`text-[0.5625rem] font-bold px-2 py-0.5 border ${
                                isApproved
                                  ? 'bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300 border-green-300 dark:border-green-800' 
                                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                              }`}>
                                {isApproved ? 'Verified' : 'Pending'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleApproveStudent(student.email || student.id, !isApproved)}
                                className={`text-[0.5625rem] font-bold font-mono px-2 py-0.5 border uppercase cursor-pointer transition-colors ${
                                  !isApproved
                                    ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white hover:bg-neutral-800'
                                    : 'border-zinc-400 text-zinc-600 dark:text-zinc-400 hover:border-amber-600 hover:text-amber-600'
                                }`}
                                title={!isApproved ? 'Approve login in DB (verified: true)' : 'Revoke login in DB (verified: false)'}
                              >
                                {!isApproved ? 'Approve' : 'Revoke'}
                              </button>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className={`text-[0.5625rem] font-bold px-2 py-0.5 border uppercase ${
                              isAdmin ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white' : 'bg-surface-low dark:bg-zinc-800 text-black dark:text-white border-black dark:border-white/20'
                            }`}>
                              {isAdmin ? 'Admin' : 'Student'}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {isAdmin ? (
                              <button
                                onClick={() => handlePromoteAdmin(student.email, false)}
                                disabled={adminRoleLoading}
                                className="border border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 px-3 py-1 text-[0.625rem] font-bold uppercase cursor-pointer"
                              >
                                Revoke Admin
                              </button>
                            ) : (
                              <button
                                onClick={() => handlePromoteAdmin(student.email, true)}
                                disabled={adminRoleLoading}
                                className="border border-black dark:border-white/20 bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-zinc-200 px-3 py-1 text-[0.625rem] font-bold uppercase cursor-pointer"
                              >
                                Make Admin
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD CALENDAR EVENT */}
      {showAddEventModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#18181b] border-2 border-black dark:border-white/20 text-black dark:text-white max-w-lg w-full p-6 space-y-4 animate-scaleUp">
            <div className="flex justify-between items-center border-b border-black dark:border-white/20 pb-2">
              <h3 className="font-display font-black text-sm uppercase text-black dark:text-white">Add Calendar Milestone</h3>
              <button type="button" onClick={() => setShowAddEventModal(false)} aria-label="Close modal" className="text-black dark:text-white hover:text-gray-600 dark:hover:text-zinc-300 font-bold">✕</button>
            </div>
            <form onSubmit={handleCreateEvent} className="space-y-3 font-mono text-xs">
              <div>
                <label htmlFor="evt-title-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Event Title</label>
                <input id="evt-title-input" required type="text" value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="e.g. AIMCAT Mock 02 Release Window" aria-label="Event Title" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-type-select" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Type</label>
                  <select id="evt-type-select" value={newEventType} onChange={(e) => setNewEventType(e.target.value)} aria-label="Type" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1">
                    <option value="checkpoint">Checkpoint</option>
                    <option value="deadline">Deadline</option>
                    <option value="mock">Mock Test</option>
                    <option value="webinar">Webinar</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="evt-cat-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Category Tag</label>
                  <input id="evt-cat-input" type="text" value={newEventCategory} onChange={(e) => setNewEventCategory(e.target.value)} aria-label="Category Tag" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-date-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Date (YYYY-MM-DD)</label>
                  <input id="evt-date-input" required type="date" value={newEventDate} onChange={(e) => setNewEventDate(e.target.value)} aria-label="Date" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
                <div>
                  <label htmlFor="evt-time-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Time / Window</label>
                  <input id="evt-time-input" type="text" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} aria-label="Time / Window" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
              </div>
              <div>
                <label htmlFor="evt-desc-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Description</label>
                <textarea id="evt-desc-input" rows="2" value={newEventDesc} onChange={(e) => setNewEventDesc(e.target.value)} aria-label="Description" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1"></textarea>
              </div>
              <div>
                <label htmlFor="evt-link-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Meeting / External Link (Optional)</label>
                <input id="evt-link-input" type="url" value={newEventLink} onChange={(e) => setNewEventLink(e.target.value)} placeholder="https://iimaspirant.in/events/live-session" aria-label="Meeting / External Link" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
              </div>
              <button type="submit" className="w-full bg-black dark:bg-white text-white dark:text-black py-2.5 font-bold uppercase tracking-widest mt-2 hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors">
                Save Milestone to Database
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD ALUMNI MEET */}
      {showAddAlumniModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#18181b] border-2 border-black dark:border-white/20 text-black dark:text-white max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-scaleUp">
            <div className="flex justify-between items-center border-b border-black dark:border-white/20 pb-2">
              <h3 className="font-display font-black text-sm uppercase text-black dark:text-white">Schedule IIM Alumni Meet</h3>
              <button type="button" onClick={() => setShowAddAlumniModal(false)} aria-label="Close modal" className="text-black dark:text-white hover:text-gray-600 dark:hover:text-zinc-300 font-bold">✕</button>
            </div>
            <form onSubmit={handleCreateAlumniMeet} className="space-y-3 font-mono text-xs">
              <div>
                <label htmlFor="alumni-title-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Session Title</label>
                <input id="alumni-title-input" required type="text" value={newAlumniTitle} onChange={(e) => setNewAlumniTitle(e.target.value)} placeholder="e.g. Cracking DILR Sets under 12 Mins" aria-label="Session Title" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="alumni-spk-name-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Speaker Name</label>
                  <input id="alumni-spk-name-input" required type="text" value={newAlumniSpeakerName} onChange={(e) => setNewAlumniSpeakerName(e.target.value)} placeholder="e.g. Rohan Malhotra" aria-label="Speaker Name" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
                <div>
                  <label htmlFor="alumni-spk-role-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Speaker Current Role</label>
                  <input id="alumni-spk-role-input" type="text" value={newAlumniSpeakerRole} onChange={(e) => setNewAlumniSpeakerRole(e.target.value)} placeholder="e.g. Consultant, McKinsey" aria-label="Speaker Current Role" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="alumni-school-select" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">IIM Campus</label>
                  <select id="alumni-school-select" value={newAlumniSchool} onChange={(e) => setNewAlumniSchool(e.target.value)} aria-label="IIM Campus" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1">
                    <option value="IIM Ahmedabad">IIM Ahmedabad</option>
                    <option value="IIM Bangalore">IIM Bangalore</option>
                    <option value="IIM Calcutta">IIM Calcutta</option>
                    <option value="IIM Lucknow">IIM Lucknow</option>
                    <option value="IIM Kozhikode">IIM Kozhikode</option>
                    <option value="IIM Indore">IIM Indore</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="alumni-batch-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Batch</label>
                  <input id="alumni-batch-input" type="text" value={newAlumniBatch} onChange={(e) => setNewAlumniBatch(e.target.value)} placeholder="Class of 2023" aria-label="Batch" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
                <div>
                  <label htmlFor="alumni-score-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Verified Score</label>
                  <input id="alumni-score-input" type="text" value={newAlumniCatScore} onChange={(e) => setNewAlumniCatScore(e.target.value)} placeholder="99.8%ile" aria-label="Verified Score" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="alumni-date-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Date (YYYY-MM-DD)</label>
                  <input id="alumni-date-input" required type="date" value={newAlumniDate} onChange={(e) => setNewAlumniDate(e.target.value)} aria-label="Date" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
                <div>
                  <label htmlFor="alumni-time-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Time</label>
                  <input id="alumni-time-input" type="text" value={newAlumniTime} onChange={(e) => setNewAlumniTime(e.target.value)} aria-label="Time" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
                </div>
              </div>
              <div>
                <label htmlFor="alumni-cat-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Topic Category</label>
                <input id="alumni-cat-input" type="text" value={newAlumniCategory} onChange={(e) => setNewAlumniCategory(e.target.value)} aria-label="Topic Category" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
              </div>
              <div>
                <label htmlFor="alumni-desc-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Description / Key Takeaways</label>
                <textarea id="alumni-desc-input" rows="2" value={newAlumniDesc} onChange={(e) => setNewAlumniDesc(e.target.value)} aria-label="Description / Key Takeaways" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1"></textarea>
              </div>
              <div>
                <label htmlFor="alumni-link-input" className="block text-[0.625rem] font-bold uppercase text-gray-500 dark:text-zinc-400">Live Meeting Room Link</label>
                <input id="alumni-link-input" type="url" value={newAlumniLink} onChange={(e) => setNewAlumniLink(e.target.value)} aria-label="Live Meeting Room Link" className="w-full p-2 border border-black dark:border-white/20 bg-white dark:bg-zinc-900 text-black dark:text-white mt-1" />
              </div>
              <button type="submit" className="w-full bg-black dark:bg-white text-white dark:text-black py-2.5 font-bold uppercase tracking-widest mt-2 hover:bg-gray-800 dark:hover:bg-zinc-200 transition-colors">
                Schedule Alumni Session to Database
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
