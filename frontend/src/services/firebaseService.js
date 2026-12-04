import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  GoogleAuthProvider,
  signInWithPopup,
  setPersistence,
  browserSessionPersistence
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { isConfiguredSuperAdminEmail } from '../utils/adminUtils';
import {
  INITIAL_COURSES,
  INITIAL_MOCKS,
  INITIAL_STUDENTS,
  INITIAL_RECENT_ACTIVITIES
} from '../data';

// ==========================================
// 1. AUTHENTICATION SERVICES
// ==========================================

// Tracks active sign-in / registration / Google popup flows so onAuthStateChanged
// does not sign out a user mid-flight before their Firestore profile is written.
let activeAuthFlows = 0;

async function waitForActiveAuthFlows() {
  let checks = 0;
  while (activeAuthFlows > 0 && checks < 50) {
    await new Promise(resolve => setTimeout(resolve, 100));
    checks += 1;
  }
}

async function findUserDocsByEmail(email) {
  const cleanEmail = email ? email.toLowerCase().trim() : '';
  if (!cleanEmail) return [];
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.filter(d => d.data().email?.toLowerCase().trim() === cleanEmail);
}

function mergeStudentRecords(existing, incoming) {
  if (!existing) return incoming;
  const mergedCourses = Array.from(new Set([
    ...(existing.enrolledCourses || []),
    ...(incoming.enrolledCourses || [])
  ]));
  const mergedMocks = Array.from(new Set([
    ...(existing.enrolledMocks || []),
    ...(incoming.enrolledMocks || [])
  ]));
  const preferIncoming = (incoming.uid && incoming.id === incoming.uid) || (!existing.uid || existing.id !== existing.uid);
  const primary = preferIncoming ? incoming : existing;
  const secondary = preferIncoming ? existing : incoming;
  return {
    ...secondary,
    ...primary,
    enrolledCourses: mergedCourses,
    enrolledMocks: mergedMocks,
    verified: Boolean(primary.verified || secondary.verified || primary.status === 'Active'),
    isBlocked: Boolean(primary.isBlocked || primary.status === 'Revoked' || primary.status === 'Suspended')
  };
}

export async function checkIfUserBlocked(email, uid) {
  try {
    const cleanEmail = email ? email.toLowerCase().trim() : null;
    const cleanUid = uid ? String(uid).trim() : null;

    // 1. Check in 'users' collection first
    let userDocData = null;
    if (cleanUid) {
      const userDoc = await getDoc(doc(db, 'users', cleanUid));
      if (userDoc.exists()) {
        userDocData = userDoc.data();
      }
    }

    if (!userDocData && cleanEmail) {
      const matchedDocs = await findUserDocsByEmail(cleanEmail);
      if (matchedDocs.length > 0) {
        userDocData = matchedDocs[0].data();
      }
    }

    // If user document exists in 'users' collection:
    if (userDocData) {
      // Admin accounts are never blocked
      if (userDocData.isAdmin || userDocData.role === 'admin') {
        return false;
      }
      // If explicitly revoked, suspended, or blocked
      if (userDocData.status === 'Revoked' || userDocData.status === 'Suspended' || userDocData.status === 'Deleted' || userDocData.isBlocked === true) {
        return true;
      }
      // If Pending -> NOT blocked (just awaiting admin approval)
      if (userDocData.status === 'Pending') {
        return false;
      }
      // If Active or verified -> ALLOW access and clean up any remaining blacklist entries
      if (userDocData.status === 'Active' || userDocData.verified === true) {
        if (cleanEmail) {
          try { await deleteDoc(doc(db, 'deleted_users', cleanEmail)); } catch (e) {}
        }
        if (cleanUid) {
          try { await deleteDoc(doc(db, 'deleted_users', cleanUid)); } catch (e) {}
        }
        return false;
      }
    }

    // 2. If user doc NOT found in 'users' collection (only blocked if explicitly in deleted_users with status === 'Revoked'):
    if (cleanEmail) {
      const deletedEmailDoc = await getDoc(doc(db, 'deleted_users', cleanEmail));
      if (deletedEmailDoc.exists() && deletedEmailDoc.data()?.status === 'Revoked') return true;
    }
    if (cleanUid) {
      const deletedUidDoc = await getDoc(doc(db, 'deleted_users', cleanUid));
      if (deletedUidDoc.exists() && deletedUidDoc.data()?.status === 'Revoked') return true;
    }
  } catch (e) {
    console.warn("Could not check blocked user status:", e);
  }
  return false;
}

export async function sendOtpToMailbox(email, name = 'Aspirant', customCode = null) {
  const cleanEmail = email.trim().toLowerCase();
  const code = customCode || Math.floor(100000 + Math.random() * 900000).toString();
  
  // 1. Store OTP in Firestore 'email_otps' with 15 min expiry
  try {
    await setDoc(doc(db, 'email_otps', cleanEmail), {
      email: cleanEmail,
      name: name.trim(),
      otp: code,
      createdAt: serverTimestamp(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });
  } catch (err) {
    console.warn("Could not store OTP in Firestore:", err);
  }

  // 2. Dispatch email to student's mailbox if Web3Forms key is configured via env
  const web3formsKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
  if (web3formsKey) {
    try {
      await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: web3formsKey,
          subject: `IIMaspirant.in - Your Registration Verification OTP: ${code}`,
          from_name: 'IIMaspirant.in Admissions',
          to_email: cleanEmail,
          reply_to: 'support@iimaspirant.in',
          email: cleanEmail,
          name: name,
          message: `Hello ${name},\n\nYour 6-digit verification OTP code for IIMaspirant.in is:\n\n${code}\n\nEnter this code on the registration page to activate your MBA preparation account.\n\nBest regards,\nIIMaspirant.in Team`
        })
      });
    } catch (mailErr) {
      console.warn("Mail dispatch attempt logged:", mailErr);
    }
  }

  return { success: true, email: cleanEmail };
}

export async function verifyEmailOtp(email, enteredOtp, localCode = null) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanEntered = String(enteredOtp).trim();

  if (localCode && cleanEntered === String(localCode).trim()) {
    return true;
  }

  try {
    const otpRef = doc(db, 'email_otps', cleanEmail);
    const otpDoc = await getDoc(otpRef);
    if (otpDoc.exists()) {
      const data = otpDoc.data();
      const expiresAtMs = data.expiresAt ? new Date(data.expiresAt).getTime() : 0;
      const isExpired = !expiresAtMs || Date.now() > expiresAtMs;
      if (!isExpired && String(data.otp).trim() === cleanEntered) {
        // Consume single-use OTP immediately
        try { await deleteDoc(otpRef); } catch (e) {}
        return true;
      }
    }
  } catch (e) {
    console.warn("Could not verify OTP against Firestore:", e);
  }

  return false;
}

export async function signInWithGoogle() {
  try {
    await setPersistence(auth, browserSessionPersistence);
  } catch (pErr) {
    console.warn("Could not set browser session persistence:", pErr);
  }

  activeAuthFlows += 1;
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Mark session start timestamp
    markUserActive();

    // 1. Check if user is blocked or revoked
    const isBlocked = await checkIfUserBlocked(user.email, user.uid);
    if (isBlocked) {
      await signOut(auth);
      throw new Error('Your student account access has been revoked or removed by the administration. Please contact support@iimaspirant.in.');
    }

    const userDocRef = doc(db, 'users', user.uid);
    const userSnapshot = await getDoc(userDocRef);

    const isAdmin = isConfiguredSuperAdminEmail(user.email);

    let profile = {
      id: user.uid,
      uid: user.uid,
      email: user.email?.toLowerCase().trim(),
      username: user.displayName || user.email?.split('@')[0] || 'Aspirant',
      name: user.displayName || user.email?.split('@')[0] || 'Aspirant',
      role: isAdmin ? 'admin' : 'student',
      isAdmin: isAdmin,
      status: isAdmin ? 'Active' : 'Pending',
      verified: isAdmin,
      targetExam: 'CAT 2026',
      enrolledCourses: []
    };

    if (userSnapshot.exists()) {
      profile = { ...profile, ...userSnapshot.data(), id: user.uid, uid: user.uid };
    } else {
      // Check if admin pre-created or student previously registered under another doc ID
      const matchedDocs = await findUserDocsByEmail(user.email);
      if (matchedDocs.length > 0) {
        const mergedData = matchedDocs.reduce((acc, d) => mergeStudentRecords(acc, { id: d.id, ...d.data() }), null);
        profile = {
          ...profile,
          ...mergedData,
          id: user.uid,
          uid: user.uid,
          email: user.email?.toLowerCase().trim()
        };
        await setDoc(userDocRef, { ...profile, updatedAt: serverTimestamp() }, { merge: true });
      } else {
        await setDoc(userDocRef, {
          ...profile,
          registeredDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          createdAt: serverTimestamp()
        }, { merge: true });

        await addActivity({
          type: 'registration',
          userId: user.uid,
          userEmail: user.email,
          user: profile.username,
          text: `${profile.username} registered via Google (${isAdmin ? 'Active' : 'Pending Approval'}).`,
          time: 'Just now',
          icon: 'person_add'
        });

        if (!isAdmin) {
          await signOut(auth);
          throw new Error('Your Google registration was submitted successfully and is pending administrator approval. Once approved by the admin in the Student Directory, you will be able to sign in.');
        }
      }
    }

    if (!profile.isAdmin) {
      if (profile.status === 'Pending' || profile.verified === false) {
        await signOut(auth);
        throw new Error('Your account is currently pending administrator approval. Please wait for an administrator to approve your access in the Student Directory.');
      }
      if (profile.status === 'Revoked' || profile.status === 'Suspended' || profile.status === 'Deleted' || profile.isBlocked === true) {
        await signOut(auth);
        throw new Error('Your student account access has been revoked by the administration. Please contact support@iimaspirant.in.');
      }
    }

    return profile;
  } finally {
    activeAuthFlows = Math.max(0, activeAuthFlows - 1);
  }
}

export async function loginUser(email, password) {
  const cleanEmail = email.trim().toLowerCase();

  try {
    await setPersistence(auth, browserSessionPersistence);
  } catch (pErr) {
    console.warn("Could not set browser session persistence:", pErr);
  }

  // 1. Check if user is blocked or revoked
  const isBlocked = await checkIfUserBlocked(cleanEmail, null);
  if (isBlocked) {
    throw new Error('Your student account access has been revoked or removed by the administration. Please contact support@iimaspirant.in.');
  }

  activeAuthFlows += 1;
  try {
    const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const user = userCredential.user;

    // Mark session start timestamp
    markUserActive();

    // 2. Check UID
    const isUidBlocked = await checkIfUserBlocked(user.email, user.uid);
    if (isUidBlocked) {
      await signOut(auth);
      throw new Error('Your student account access has been revoked or removed by the administration. Please contact support@iimaspirant.in.');
    }

    // Fetch Firestore user profile
    const userDocRef = doc(db, 'users', user.uid);
    const userSnapshot = await getDoc(userDocRef);

    let profile = {
      id: user.uid,
      uid: user.uid,
      email: user.email?.toLowerCase().trim() || cleanEmail,
      username: user.displayName || cleanEmail.split('@')[0],
      name: user.displayName || cleanEmail.split('@')[0],
      role: 'student',
      isAdmin: false,
      status: 'Pending',
      verified: false,
      targetExam: 'CAT 2026',
      enrolledCourses: []
    };

    if (userSnapshot.exists()) {
      profile = { ...profile, ...userSnapshot.data(), id: user.uid, uid: user.uid };
    } else {
      const matchedDocs = await findUserDocsByEmail(cleanEmail);
      if (matchedDocs.length > 0) {
        const mergedData = matchedDocs.reduce((acc, d) => mergeStudentRecords(acc, { id: d.id, ...d.data() }), null);
        profile = { ...profile, ...mergedData, id: user.uid, uid: user.uid };
        await setDoc(userDocRef, { ...profile, updatedAt: serverTimestamp() }, { merge: true });
      } else {
        const isAdmin = isConfiguredSuperAdminEmail(cleanEmail);
        profile.role = isAdmin ? 'admin' : 'student';
        profile.isAdmin = isAdmin;
        profile.status = isAdmin ? 'Active' : 'Pending';
        profile.verified = isAdmin;
        await setDoc(userDocRef, {
          ...profile,
          registeredDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          createdAt: serverTimestamp()
        }, { merge: true });
      }
    }

    // Check approval and revocation status (unless admin)
    if (!profile.isAdmin) {
      if (profile.status === 'Pending' || profile.verified === false) {
        await signOut(auth);
        throw new Error('Your account is currently pending administrator approval. Please wait for an administrator to approve your access in the Student Directory. Remember your credentials.');
      }
      if (profile.status === 'Revoked' || profile.status === 'Suspended' || profile.status === 'Deleted' || profile.isBlocked === true) {
        await signOut(auth);
        throw new Error('Your student account access has been revoked by the administration. Please contact support@iimaspirant.in.');
      }
    }

    return profile;
  } finally {
    activeAuthFlows = Math.max(0, activeAuthFlows - 1);
  }
}

export async function registerUser(name, email, password, extraOptions = {}) {
  const cleanEmail = email.trim().toLowerCase();

  // If there was any stale deleted_users blacklist entry, remove it so registration proceeds
  try {
    await deleteDoc(doc(db, 'deleted_users', cleanEmail));
  } catch (e) {}

  const isBlocked = await checkIfUserBlocked(cleanEmail, null);
  if (isBlocked) {
    throw new Error('This email address has been restricted by the administration. Please contact support@iimaspirant.in.');
  }

  activeAuthFlows += 1;
  try {
    let userCredential;
    let user;
    try {
      userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      user = userCredential.user;
    } catch (authErr) {
      // If user already exists in Firebase Auth, sign in to link & update their Firestore student record
      if (authErr.code === 'auth/email-already-in-use') {
        try {
          const signinResult = await signInWithEmailAndPassword(auth, cleanEmail, password);
          user = signinResult.user;
        } catch (signInErr) {
          throw authErr;
        }
      } else {
        throw authErr;
      }
    }

    // Preserve any existing student record created earlier by Admin (e.g., courses/approval)
    let existingData = {};
    try {
      const matchedDocs = await findUserDocsByEmail(cleanEmail);
      if (matchedDocs.length > 0) {
        existingData = matchedDocs.reduce((acc, d) => mergeStudentRecords(acc, { id: d.id, ...d.data() }), {}) || {};
      }
    } catch (lookupErr) {
      console.warn('Could not check existing student profile during registration:', lookupErr);
    }

    const isAdmin = isConfiguredSuperAdminEmail(cleanEmail);
    const wasPreApproved = existingData.status === 'Active' && existingData.verified === true;
    const initialStatus = isAdmin ? 'Active' : (wasPreApproved ? 'Active' : (extraOptions.status || 'Pending'));
    const initialVerified = isAdmin ? true : (wasPreApproved ? true : (extraOptions.verified !== undefined ? extraOptions.verified : false));

    const userProfile = {
      id: user.uid,
      uid: user.uid,
      username: name.trim(),
      name: name.trim(),
      email: cleanEmail,
      role: existingData.role || (isAdmin ? 'admin' : 'student'),
      isAdmin: Boolean(existingData.isAdmin || isAdmin),
      status: initialStatus,
      verified: initialVerified,
      isBlocked: false,
      targetExam: extraOptions.targetExam || existingData.targetExam || 'CAT 2026',
      enrolledCourses: extraOptions.enrolledCourses || existingData.enrolledCourses || [],
      enrolledMocks: extraOptions.enrolledMocks || existingData.enrolledMocks || [],
      registeredDate: existingData.registeredDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      createdAt: existingData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(doc(db, 'users', user.uid), userProfile, { merge: true });

    // Trigger Firebase verification email cleanly while still authenticated
    if (!user.emailVerified) {
      try {
        await sendEmailVerification(user);
      } catch (verErr) {
        console.warn('Could not send Firebase verification email:', verErr);
      }
    }

    // Clean up non-UID placeholder doc once merged into users/{uid}
    if (existingData.id && existingData.id !== user.uid) {
      try { await deleteDoc(doc(db, 'users', String(existingData.id))); } catch (e) {}
    }

    // Add activity log
    await addActivity({
      type: 'registration',
      userId: user.uid,
      userEmail: userProfile.email,
      user: name.trim(),
      text: `${name.trim()} registered as student (${initialStatus}).`,
      time: 'Just now',
      icon: 'person_add'
    });

    // If registering as pending student, sign out immediately so they wait for admin approval
    if (!userProfile.isAdmin && !initialVerified && !extraOptions.autoLogin) {
      await signOut(auth);
    }

    return userProfile;
  } finally {
    activeAuthFlows = Math.max(0, activeAuthFlows - 1);
  }
}

export const SESSION_IDLE_TIMEOUT_MS = 20 * 60 * 1000; // 20 minutes idle timeout

export function markUserActive() {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem('iimaspirant_last_active', String(Date.now()));
    } catch (e) {}
  }
}

export function isSessionExpired() {
  if (typeof window === 'undefined') return false;
  try {
    const lastActiveStr = sessionStorage.getItem('iimaspirant_last_active');
    if (!lastActiveStr) return false;
    const elapsed = Date.now() - Number(lastActiveStr);
    return elapsed > SESSION_IDLE_TIMEOUT_MS;
  } catch (e) {
    return false;
  }
}

export async function refreshAndVerifySession(uid, email) {
  try {
    if (!auth.currentUser) return { valid: false, reason: 'no_auth' };
    
    // Refresh Firebase ID token
    await auth.currentUser.getIdToken(true);

    // Verify status in Firestore
    const isBlocked = await checkIfUserBlocked(email, uid);
    if (isBlocked) {
      await signOut(auth);
      return { valid: false, reason: 'revoked' };
    }

    const userDocRef = doc(db, 'users', uid || auth.currentUser.uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      if (!data.isAdmin && (data.status === 'Revoked' || data.status === 'Suspended' || data.isBlocked === true || data.status === 'Deleted')) {
        await signOut(auth);
        return { valid: false, reason: 'revoked' };
      }
    }
    return { valid: true };
  } catch (err) {
    console.warn("Session token refresh check warning:", err);
    return { valid: true };
  }
}

export async function resetUserPassword(email) {
  return sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function logoutUser() {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.clear();
      localStorage.removeItem('iimaspirant_last_active');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    } catch (e) {}
  }
  return signOut(auth);
}

export function subscribeToAuthState(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback(null);
      return;
    }
    try {
      await waitForActiveAuthFlows();
      if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
        callback(null);
        return;
      }

      // Check if session has expired due to inactivity
      if (isSessionExpired()) {
        await signOut(auth);
        callback(null);
        return;
      }

      // Check blacklist
      const isBlocked = await checkIfUserBlocked(user.email, user.uid);
      if (isBlocked) {
        await signOut(auth);
        callback(null);
        return;
      }

      const userDocRef = doc(db, 'users', user.uid);
      const userSnapshot = await getDoc(userDocRef);
      let userData = userSnapshot.exists() ? userSnapshot.data() : null;

      // Fallback lookup by email if UID doc wasn't created yet (e.g. admin-added student)
      if (!userData && user.email) {
        const matchedDocs = await findUserDocsByEmail(user.email);
        if (matchedDocs.length > 0) {
          userData = matchedDocs.reduce((acc, d) => mergeStudentRecords(acc, { id: d.id, ...d.data() }), null);
          if (userData) {
            await setDoc(userDocRef, { ...userData, id: user.uid, uid: user.uid, updatedAt: serverTimestamp() }, { merge: true });
          }
        }
      }

      if (userData) {
        if (!userData.isAdmin && (userData.status === 'Pending' || userData.verified === false || userData.status === 'Revoked' || userData.status === 'Suspended' || userData.status === 'Deleted' || userData.isBlocked === true)) {
          await signOut(auth);
          callback(null);
          return;
        }
        markUserActive();
        callback({ ...userData, id: user.uid, uid: user.uid });
      } else {
        const isAdmin = isConfiguredSuperAdminEmail(user.email);
        if (isAdmin) {
          const defaultAdminProfile = {
            id: user.uid,
            uid: user.uid,
            email: user.email,
            username: user.displayName || user.email?.split('@')[0] || 'Admin',
            name: user.displayName || user.email?.split('@')[0] || 'Admin',
            role: 'admin',
            isAdmin: true,
            status: 'Active',
            verified: true,
            targetExam: 'CAT 2026',
            enrolledCourses: []
          };
          markUserActive();
          callback(defaultAdminProfile);
        } else {
          // If a student exists in Auth without an approved profile doc, terminate session
          await signOut(auth);
          callback(null);
        }
      }
    } catch (e) {
      console.error('Error fetching auth user profile:', e);
      try { await signOut(auth); } catch (ign) {}
      callback(null);
    }
  });
}

// ==========================================
// 2. COURSES SERVICE
// ==========================================

export async function fetchCourses() {
  try {
    const q = collection(db, 'courses');
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Could not fetch courses from Firestore, using initial dataset:', err);
  }
  return INITIAL_COURSES;
}

export async function saveCourse(course) {
  try {
    const courseId = course.id ? String(course.id) : `CRS-${Date.now()}`;
    const courseRef = doc(db, 'courses', courseId);
    const dataToSave = { ...course, id: courseId, updatedAt: serverTimestamp() };
    await setDoc(courseRef, dataToSave, { merge: true });
    return dataToSave;
  } catch (err) {
    console.error('Failed to save course to Firestore:', err);
    throw err;
  }
}

export async function deleteCourseDoc(courseId) {
  try {
    await deleteDoc(doc(db, 'courses', String(courseId)));
  } catch (err) {
    console.error('Failed to delete course in Firestore:', err);
    throw err;
  }
}

// ==========================================
// 3. MOCK TESTS SERVICE
// ==========================================

export async function fetchMocks() {
  try {
    const q = collection(db, 'mocks');
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Could not fetch mocks from Firestore, using initial dataset:', err);
  }
  return INITIAL_MOCKS;
}

export async function saveMock(mock) {
  try {
    const mockId = mock.id ? String(mock.id) : `MOCK-${Date.now()}`;
    const mockRef = doc(db, 'mocks', mockId);
    const dataToSave = { ...mock, id: mockId, updatedAt: serverTimestamp() };
    await setDoc(mockRef, dataToSave, { merge: true });
    return dataToSave;
  } catch (err) {
    console.error('Failed to save mock test to Firestore:', err);
    throw err;
  }
}

// ==========================================
// 4. STUDENTS / USERS MANAGEMENT
// ==========================================

export async function fetchStudents() {
  try {
    const studentsMap = new Map();

    // 1. Fetch from 'users' collection
    const q = collection(db, 'users');
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      snapshot.docs.forEach(d => {
        const data = d.data();
        const initials = (data.username || data.name || 'ST').split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'ST';
        const email = (data.email || '').toLowerCase().trim();
        const studentObj = {
          ...data,
          id: d.id,
          uid: data.uid || d.id,
          name: data.username || data.name || (email ? email.split('@')[0] : 'Aspirant'),
          username: data.username || data.name || (email ? email.split('@')[0] : 'Aspirant'),
          email: email || data.email,
          avatarInitials: initials,
          targetExam: data.targetExam || 'CAT 2026',
          enrolledCourses: Array.isArray(data.enrolledCourses) ? data.enrolledCourses : [],
          enrolledMocks: Array.isArray(data.enrolledMocks) ? data.enrolledMocks : [],
          status: data.status || (data.verified ? 'Active' : 'Pending'),
          verified: Boolean(data.verified || data.status === 'Active'),
          isBlocked: Boolean(data.isBlocked || data.status === 'Revoked' || data.status === 'Suspended'),
          isAdmin: Boolean(data.isAdmin),
          registeredDate: data.registeredDate || 'Recent'
        };
        const mapKey = email || d.id;
        studentsMap.set(mapKey, mergeStudentRecords(studentsMap.get(mapKey), studentObj));
      });
    }

    // 2. Also check 'deleted_users' collection to surface any revoked/deleted users directly in the admin panel
    try {
      const deletedSnap = await getDocs(collection(db, 'deleted_users'));
      if (!deletedSnap.empty) {
        deletedSnap.docs.forEach(d => {
          const data = d.data();
          const email = (data.email || (d.id.includes('@') ? d.id : '')).toLowerCase().trim();
          const key = email || d.id;
          if (key && !studentsMap.has(key)) {
            const name = data.name || data.username || (email ? email.split('@')[0] : 'Revoked Student');
            const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'RV';
            studentsMap.set(key, {
              id: d.id,
              uid: data.uid || d.id,
              name: name,
              username: name,
              email: email || d.id,
              avatarInitials: initials,
              targetExam: 'CAT 2026',
              enrolledCourses: [],
              enrolledMocks: [],
              status: 'Revoked',
              verified: false,
              isBlocked: true,
              isAdmin: false,
              registeredDate: 'Removed / Revoked'
            });
          }
        });
      }
    } catch (errDeleted) {
      console.warn('Could not fetch deleted_users:', errDeleted);
    }

    if (studentsMap.size > 0) {
      return Array.from(studentsMap.values());
    }
  } catch (err) {
    console.warn('Could not fetch students from Firestore:', err);
  }
  return INITIAL_STUDENTS;
}

export async function saveStudentDoc(studentData) {
  try {
    const studentEmail = (studentData.email || '').trim().toLowerCase();
    const studentId = studentData.id ? String(studentData.id) : `STU-${Date.now().toString().slice(-6)}`;

    // Check if there is already a user document with this email
    let docId = studentId;
    let existingData = {};
    if (studentEmail) {
      const q = collection(db, 'users');
      const snapshot = await getDocs(q);
      const matched = snapshot.docs.find(d => 
        d.id === studentId || 
        d.data().email?.toLowerCase() === studentEmail
      );
      if (matched) {
        docId = matched.id;
        existingData = matched.data();
      }
    }

    const docRef = doc(db, 'users', docId);
    const initials = studentData.avatarInitials || (studentData.name || 'ST').split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "ST";

    const cleanStudent = {
      ...existingData,
      id: docId,
      uid: existingData.uid || docId,
      name: (studentData.name || existingData.name || 'Aspirant').trim(),
      username: (studentData.name || existingData.username || 'Aspirant').trim(),
      email: studentEmail || existingData.email,
      avatarInitials: initials,
      targetExam: studentData.targetExam || existingData.targetExam || 'CAT 2026',
      enrolledCourses: studentData.enrolledCourses || existingData.enrolledCourses || [],
      enrolledMocks: studentData.enrolledMocks || existingData.enrolledMocks || [],
      status: studentData.status || existingData.status || 'Active',
      verified: studentData.status === 'Active' || studentData.verified === true,
      isBlocked: studentData.status === 'Revoked' || studentData.status === 'Suspended',
      role: existingData.role || 'student',
      isAdmin: Boolean(existingData.isAdmin),
      registeredDate: studentData.registeredDate || existingData.registeredDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      createdAt: existingData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(docRef, cleanStudent, { merge: true });

    // If active status, clean any blacklist records
    if (cleanStudent.status === 'Active') {
      if (studentEmail) {
        try { await deleteDoc(doc(db, 'deleted_users', studentEmail)); } catch (e) {}
      }
      try { await deleteDoc(doc(db, 'deleted_users', docId)); } catch (e) {}
    }

    return cleanStudent;
  } catch (err) {
    console.error('Failed to save student document to Firestore:', err);
    throw err;
  }
}

export async function approveStudent(studentId, shouldVerify = true) {
  try {
    const newStatus = shouldVerify ? 'Active' : 'Revoked';
    const targetEmails = new Set();
    const targetUids = new Set([String(studentId)]);

    const studentRef = doc(db, 'users', String(studentId));
    const snap = await getDoc(studentRef);
    let studentData = snap.exists() ? snap.data() : null;

    if (studentData) {
      const email = studentData.email;
      if (email) targetEmails.add(email.toLowerCase().trim());
      if (studentData.uid) targetUids.add(String(studentData.uid));
      await updateDoc(studentRef, {
        status: newStatus,
        verified: Boolean(shouldVerify),
        isBlocked: !shouldVerify,
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    const q = collection(db, 'users');
    const snapshot = await getDocs(q);
    for (const d of snapshot.docs) {
      const data = d.data();
      const match = d.id === String(studentId) || 
                    data.id === String(studentId) ||
                    data.uid === String(studentId) ||
                    data.email?.toLowerCase() === String(studentId).toLowerCase();
      if (match) {
        if (data.email) targetEmails.add(data.email.toLowerCase().trim());
        if (data.uid) targetUids.add(String(data.uid));
        targetUids.add(d.id);
        studentData = data;
        await updateDoc(doc(db, 'users', d.id), {
          status: newStatus,
          verified: Boolean(shouldVerify),
          isBlocked: !shouldVerify,
          approvedAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    }

    // If student was not found in users (e.g. was only in deleted_users), create doc in users!
    if (!studentData && String(studentId).includes('@')) {
      const emailStr = String(studentId).toLowerCase().trim();
      targetEmails.add(emailStr);
      await setDoc(doc(db, 'users', emailStr), {
        id: emailStr,
        email: emailStr,
        name: emailStr.split('@')[0],
        username: emailStr.split('@')[0],
        role: 'student',
        isAdmin: false,
        status: newStatus,
        verified: Boolean(shouldVerify),
        isBlocked: !shouldVerify,
        targetExam: 'CAT 2026',
        enrolledCourses: [],
        registeredDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    }

    // When approving (un-revoking), remove from deleted_users blacklist completely!
    if (shouldVerify) {
      for (const email of targetEmails) {
        try { await deleteDoc(doc(db, 'deleted_users', email)); } catch (e) {}
      }
      for (const uid of targetUids) {
        try { await deleteDoc(doc(db, 'deleted_users', uid)); } catch (e) {}
      }
    } else {
      // When revoking, register all variations in deleted_users blocklist
      for (const email of targetEmails) {
        try {
          await setDoc(doc(db, 'deleted_users', email), {
            email,
            status: 'Revoked',
            deletedAt: serverTimestamp()
          });
        } catch (e) {}
      }
      for (const uid of targetUids) {
        try {
          await setDoc(doc(db, 'deleted_users', uid), {
            uid,
            status: 'Revoked',
            deletedAt: serverTimestamp()
          });
        } catch (e) {}
      }
    }
  } catch (err) {
    console.error('Failed to approve/revoke student in Firestore:', err);
    throw err;
  }
}

export async function makeStudentAdmin(studentEmail, shouldMakeAdmin = true) {
  try {
    const cleanEmail = String(studentEmail || '').trim().toLowerCase();
    if (!cleanEmail) throw new Error('Email is required');
    const q = collection(db, 'users');
    const snapshot = await getDocs(q);
    const matchingDocs = snapshot.docs.filter(d =>
      d.data().email?.toLowerCase().trim() === cleanEmail ||
      d.id === studentEmail
    );
    await Promise.all(
      matchingDocs.map(d =>
        updateDoc(doc(db, 'users', d.id), {
          role: shouldMakeAdmin ? 'admin' : 'student',
          isAdmin: Boolean(shouldMakeAdmin),
          updatedAt: serverTimestamp()
        })
      )
    );
  } catch (err) {
    console.error('Failed to update admin role in Firestore:', err);
    throw err;
  }
}

export async function deleteOwnAccount(password = '') {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to delete your account.');
  }

  const providerIds = (user.providerData || []).map(p => p.providerId);
  if (providerIds.includes('password')) {
    if (!password) {
      throw new Error('Please enter your current password to confirm account deletion.');
    }
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
  } else if (providerIds.includes('google.com')) {
    const provider = new GoogleAuthProvider();
    await reauthenticateWithPopup(user, provider);
  }

  const userEmail = user.email ? user.email.toLowerCase().trim() : '';
  const uid = user.uid;

  // Delete Firestore user profile documents while authenticated
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (e) {}

  if (userEmail) {
    try {
      const matched = await findUserDocsByEmail(userEmail);
      await Promise.all(matched.map(d => deleteDoc(doc(db, 'users', d.id))));
    } catch (e) {}
  }

  // Delete Firebase Auth account and clear client session state
  await deleteUser(user);
  await logoutUser();
}

export async function deleteStudentDoc(studentId) {
  try {
    const targetEmails = new Set();
    const targetUids = new Set([String(studentId)]);

    const studentRef = doc(db, 'users', String(studentId));
    const snap = await getDoc(studentRef);
    if (snap.exists()) {
      if (snap.data().email) targetEmails.add(snap.data().email.toLowerCase().trim());
      if (snap.data().uid) targetUids.add(String(snap.data().uid));
      await deleteDoc(studentRef);
    }

    const q = collection(db, 'users');
    const snapshot = await getDocs(q);
    for (const d of snapshot.docs) {
      const data = d.data();
      const match = d.id === String(studentId) || 
                    data.id === String(studentId) ||
                    data.uid === String(studentId) ||
                    data.email?.toLowerCase() === String(studentId).toLowerCase();
      if (match) {
        if (data.email) targetEmails.add(data.email.toLowerCase().trim());
        if (data.uid) targetUids.add(String(data.uid));
        await deleteDoc(doc(db, 'users', d.id));
      }
    }

    // Clear any deleted_users blacklist entries so that deleted users can sign in / register and enter the pending approval workflow
    for (const email of targetEmails) {
      try {
        await deleteDoc(doc(db, 'deleted_users', email));
      } catch (e) {}
    }
    for (const uid of targetUids) {
      try {
        await deleteDoc(doc(db, 'deleted_users', uid));
      } catch (e) {}
    }
  } catch (err) {
    console.error('Failed to delete student from Firestore:', err);
    throw err;
  }
}

async function updateStudentFields(studentId, fields) {
  const idStr = String(studentId || '').trim();
  const matchedEmails = new Set(idStr.includes('@') ? [idStr.toLowerCase()] : []);

  const studentRef = doc(db, 'users', idStr);
  const snap = await getDoc(studentRef);
  if (snap.exists()) {
    const snapEmail = snap.data()?.email?.toLowerCase().trim();
    if (snapEmail) matchedEmails.add(snapEmail);
  }

  // Update all matching documents in 'users' so placeholder IDs and UID docs stay in sync
  const snapshot = await getDocs(collection(db, 'users'));
  const updates = snapshot.docs
    .filter(d => {
      const data = d.data();
      const docEmail = data.email?.toLowerCase().trim();
      return (
        d.id === idStr ||
        data.id === idStr ||
        data.uid === idStr ||
        (docEmail && matchedEmails.has(docEmail))
      );
    })
    .map(d =>
      updateDoc(doc(db, 'users', d.id), {
        ...fields,
        updatedAt: serverTimestamp()
      })
    );

  await Promise.all(updates);
}

export async function updateStudentCourses(studentId, courseTitles) {
  try {
    await updateStudentFields(studentId, { enrolledCourses: courseTitles });
  } catch (err) {
    console.error('Failed to update student courses in Firestore:', err);
    throw err;
  }
}

export async function updateStudentMocks(studentId, mockIds) {
  try {
    await updateStudentFields(studentId, { enrolledMocks: mockIds });
  } catch (err) {
    console.error('Failed to update student mocks in Firestore:', err);
    throw err;
  }
}

export async function updateStudentAccess(studentId, { enrolledCourses, enrolledMocks }) {
  try {
    await updateStudentFields(studentId, { enrolledCourses, enrolledMocks });
  } catch (err) {
    console.error('Failed to update student access in Firestore:', err);
    throw err;
  }
}

// ==========================================
// 5. TEST ATTEMPTS
// ==========================================

export async function saveTestAttempt(userId, attempt) {
  try {
    const attemptData = {
      ...attempt,
      userId: userId || 'anonymous',
      attemptedAt: serverTimestamp(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
    await addDoc(collection(db, 'attempts'), attemptData);

    // Also record activity
    await addActivity({
      type: 'test',
      userId: userId || attempt.userId,
      userEmail: attempt.email || attempt.userEmail,
      user: attempt.studentName || 'Aspirant',
      text: `Submitted ${attempt.testTitle || 'Mock Test'} scoring ${attempt.score || 0} pts (${attempt.percentile || '90+'} %ile).`,
      time: 'Just now',
      icon: 'fact_check'
    });

    return attemptData;
  } catch (err) {
    console.error('Failed to save test attempt in Firestore:', err);
    return attempt;
  }
}

export async function fetchUserAttempts(userId) {
  if (!userId) return [];
  try {
    const snapshot = await getDocs(collection(db, 'attempts'));
    const all = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    return all.filter(a => a.userId === userId || a.email === userId);
  } catch (err) {
    console.warn('Could not fetch user attempts:', err);
    return [];
  }
}

export async function fetchLeaderboard() {
  try {
    const [attemptsSnap, usersSnap] = await Promise.all([
      getDocs(collection(db, 'attempts')),
      getDocs(collection(db, 'users'))
    ]);

    // Map registered users for enrichments
    const usersMap = new Map();
    if (!usersSnap.empty) {
      usersSnap.docs.forEach(docSnap => {
        const u = docSnap.data();
        const emailKey = u.email ? u.email.toLowerCase().trim() : null;
        if (emailKey) usersMap.set(emailKey, { uid: docSnap.id, ...u });
        if (docSnap.id) usersMap.set(docSnap.id, { uid: docSnap.id, ...u });
      });
    }

    if (!attemptsSnap.empty) {
      const attempts = attemptsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Group attempts by student
      const studentAttemptsMap = {};

      attempts.forEach(att => {
        const emailKey = (att.userEmail || att.email || '').toLowerCase().trim();
        const userKey = att.userId || emailKey || att.studentName || 'Aspirant';
        const groupKey = emailKey || userKey;

        if (!studentAttemptsMap[groupKey]) {
          studentAttemptsMap[groupKey] = [];
        }
        studentAttemptsMap[groupKey].push(att);
      });

      const aggregatedList = Object.entries(studentAttemptsMap).map(([groupKey, attList]) => {
        // Sort chronologically
        attList.sort((a, b) => {
          const timeA = a.attemptedAt ? (a.attemptedAt.seconds ? a.attemptedAt.seconds * 1000 : new Date(a.attemptedAt).getTime()) : (a.date ? new Date(a.date).getTime() : 0);
          const timeB = b.attemptedAt ? (b.attemptedAt.seconds ? b.attemptedAt.seconds * 1000 : new Date(b.date).getTime()) : (b.date ? new Date(b.date).getTime() : 0);
          return timeA - timeB;
        });

        const totalAttempts = attList.length;
        const totalScore = attList.reduce((sum, a) => sum + (Number(a.score) || 0), 0);
        const totalMaxScore = attList.reduce((sum, a) => sum + (Number(a.maxScore) || 198), 0);
        const cumulativePercentage = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;

        const totalAccuracy = attList.reduce((sum, a) => sum + (Number(a.accuracy) || 0), 0);
        const avgAccuracy = totalAttempts > 0 ? Math.round(totalAccuracy / totalAttempts) : 0;

        const totalPercentile = attList.reduce((sum, a) => sum + (parseFloat(a.percentile) || 90.0), 0);
        const avgPercentile = totalAttempts > 0 ? Number((totalPercentile / totalAttempts).toFixed(1)) : 90.0;

        // Calculate progress from first to latest mock attempt
        const earliestScore = Number(attList[0].score) || 0;
        const latestScore = Number(attList[totalAttempts - 1].score) || 0;
        const scoreDelta = latestScore - earliestScore;
        const improvementRate = earliestScore > 0 
          ? Number(((scoreDelta / earliestScore) * 100).toFixed(1))
          : (scoreDelta > 0 ? 100 : 0);

        const improvementText = totalAttempts > 1
          ? (scoreDelta >= 0 ? `+${scoreDelta} pts (+${improvementRate}%)` : `${scoreDelta} pts (${improvementRate}%)`)
          : 'Baseline (1 Mock)';

        const latestAttempt = attList[totalAttempts - 1];
        const studentEmail = latestAttempt.userEmail || latestAttempt.email || (groupKey.includes('@') ? groupKey : '');
        const userProfile = usersMap.get(studentEmail.toLowerCase()) || usersMap.get(latestAttempt.userId) || {};

        const studentName = userProfile.username || userProfile.name || latestAttempt.studentName || latestAttempt.user || 'Aspirant';
        const targetCohort = userProfile.targetExam || latestAttempt.targetExam || 'CAT 2026';
        const isUserAdmin = Boolean(userProfile.isAdmin || userProfile.role === 'admin' || isConfiguredSuperAdminEmail(studentEmail));

        const benchmarkTitle = totalAttempts > 1
          ? `${latestAttempt.testTitle || 'Mock Test'} (+${totalAttempts - 1} more)`
          : (latestAttempt.testTitle || 'Diagnostic Mock 01');

        return {
          id: latestAttempt.userId || groupKey,
          userId: latestAttempt.userId || groupKey,
          name: studentName,
          email: studentEmail,
          targetExam: targetCohort,
          testTitle: benchmarkTitle,
          score: totalScore,
          maxScore: totalMaxScore,
          avgScore: totalAttempts > 0 ? Math.round(totalScore / totalAttempts) : 0,
          percentage: cumulativePercentage,
          accuracy: avgAccuracy,
          percentile: avgPercentile,
          totalAttempts: totalAttempts,
          improvementRate: improvementRate,
          improvementText: improvementText,
          isAdmin: isUserAdmin,
          badge: isUserAdmin ? 'Administrator' : 'Student',
          avatar: latestAttempt.avatar || '/logo.png',
          recentAttempts: attList
        };
      });

      // Sort by cumulative score (primary) and cumulative percentage / accuracy (secondary)
      aggregatedList.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return b.totalAttempts - a.totalAttempts;
      });

      return aggregatedList.map((item, idx) => ({ ...item, rank: idx + 1 }));
    }
  } catch (err) {
    console.warn('Could not compute cumulative leaderboard from Firestore:', err);
  }
  return [];
}

// ==========================================
// 6. ACTIVITIES SERVICE
// ==========================================

export async function fetchActivities() {
  try {
    const snapshot = await getDocs(collection(db, 'activities'));
    if (!snapshot.empty) {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort newest first
      return docs.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.timestamp?.seconds ? a.timestamp.seconds * 1000 : 0);
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.timestamp?.seconds ? b.timestamp.seconds * 1000 : 0);
        return timeB - timeA;
      }).slice(0, 30);
    }
  } catch (err) {
    console.warn('Could not fetch activities from Firestore:', err);
  }
  return INITIAL_RECENT_ACTIVITIES;
}

export async function addActivity(activity) {
  try {
    const now = new Date();
    await addDoc(collection(db, 'activities'), {
      ...activity,
      userId: activity.userId || activity.email || null,
      userEmail: activity.userEmail || activity.email || null,
      user: activity.user || 'Aspirant',
      createdAt: activity.createdAt || now.toISOString(),
      timestamp: serverTimestamp(),
      time: activity.time || now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    });
  } catch (err) {
    console.warn('Failed to log activity in Firestore:', err);
  }
}

// ==========================================
// 7. EVENTS SERVICE
// ==========================================

export async function fetchEvents() {
  try {
    const snapshot = await getDocs(collection(db, 'events'));
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Could not fetch events from Firestore:', err);
  }
  return [
    {
      id: 'EVT-1',
      title: 'IIM Ahmedabad Strategy & VARC Masterclass',
      speaker: 'Ayush Sharma (CAT 99.87, IIM-A)',
      date: 'Tomorrow, 7:00 PM IST',
      type: 'Live Masterclass',
      attendees: 142,
      rsvps: []
    },
    {
      id: 'EVT-2',
      title: 'QA DILR Rapid Speed & Accuracy Sprint',
      speaker: 'Faculty Panel (IIM-C Alumni)',
      date: 'Saturday, 5:00 PM IST',
      type: 'Workshop',
      attendees: 88,
      rsvps: []
    }
  ];
}

export async function saveEventDoc(event) {
  try {
    const eventId = event.id ? String(event.id) : `EVT-${Date.now()}`;
    const eventRef = doc(db, 'events', eventId);
    const dataToSave = { ...event, id: eventId, updatedAt: serverTimestamp() };
    await setDoc(eventRef, dataToSave, { merge: true });
    return dataToSave;
  } catch (err) {
    console.error('Failed to save event to Firestore:', err);
    throw err;
  }
}

export async function deleteEventDoc(eventId) {
  try {
    await deleteDoc(doc(db, 'events', String(eventId)));
  } catch (err) {
    console.error('Failed to delete event in Firestore:', err);
    throw err;
  }
}

export async function rsvpEvent(eventId, studentDetails) {
  try {
    const eventRef = doc(db, 'events', String(eventId));
    const eventSnap = await getDoc(eventRef);
    if (eventSnap.exists()) {
      const data = eventSnap.data();
      const currentRsvps = data.rsvps || [];
      const updatedRsvps = [...currentRsvps, studentDetails];
      await updateDoc(eventRef, {
        rsvps: updatedRsvps,
        attendees: (data.attendees || 0) + 1
      });
    }
  } catch (err) {
    console.warn('Failed to record RSVP in Firestore:', err);
  }
}

// ==========================================
// 8. SITE SETTINGS & COUNTER
// ==========================================

export async function fetchCounter() {
  try {
    const snap = await getDoc(doc(db, 'settings', 'counter'));
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.warn('Could not fetch counter:', err);
  }
  return {
    targetDate: '2026-11-29T08:30:00+05:30',
    examName: 'CAT 2026',
    count: 2480
  };
}

export async function updateCounter(payload) {
  try {
    const dataToSave = typeof payload === 'object' ? payload : { count: Number(payload) };
    await setDoc(doc(db, 'settings', 'counter'), { 
      ...dataToSave, 
      updatedAt: serverTimestamp() 
    }, { merge: true });
  } catch (err) {
    console.warn('Failed to update counter in Firestore:', err);
  }
}

