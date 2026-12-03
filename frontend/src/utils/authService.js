/**
 * Dịch Vụ Xác Thực Hợp Nhất (Unified Auth Service) - EcoSort AI
 *
 * - Tự động sử dụng Firebase Auth nếu đã cấu hình API Key thực trong `frontend/.env`.
 * - Tự động chuyển sang Chế Độ Xác Thực Cục Bộ (Local Auth Fallback) khi chưa cấu hình
 *   Firebase API Key hoặc gặp lỗi `auth/api-key-not-valid`, đảm bảo đăng ký / đăng nhập /
 *   đăng xuất và phân quyền 3 cấp (Khách / User / Admin) hoạt động mượt mà 100%.
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";
import { DEFAULT_ADMIN_EMAILS } from "./authRoles";

const LOCAL_ACCOUNTS_KEY = "ecosort_local_accounts";
const LOCAL_SESSION_KEY = "ecosort_local_session";
const ADMIN_USERS_KEY = "ecosort_admin_users";
const AUTH_EVENT = "ecosort-auth-changed";

// Tài khoản kiểm thử mặc định đồng bộ với Login.jsx & AdminDashboard.jsx
const SEED_LOCAL_ACCOUNTS = [
  {
    uid: "usr_admin_master",
    email: "admin@ecosort.ai",
    password: "Admin@123456",
    displayName: "Tổng Quản Trị Hệ Thống",
    role: "admin",
    ecoPoints: 680,
    photoURL: "👑",
    createdAt: "2026-09-01T08:00:00.000Z",
  },
  {
    uid: "usr_green_citizen_01",
    email: "hoangnam.eco@gmail.com",
    password: "User@123456",
    displayName: "Lê Hoàng Nam",
    role: "user",
    ecoPoints: 385,
    photoURL: "🌱",
    createdAt: "2026-09-12T10:15:00.000Z",
  },
];

function isInvalidApiKeyError(err) {
  const code = err?.code || "";
  const message = err?.message || "";
  return (
    code === "auth/api-key-not-valid" ||
    code === "auth/invalid-api-key" ||
    code === "auth/configuration-not-found" ||
    message.includes("api-key-not-valid") ||
    message.includes("invalid-api-key")
  );
}

function getLocalAccounts() {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(SEED_LOCAL_ACCOUNTS));
      return [...SEED_LOCAL_ACCOUNTS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(SEED_LOCAL_ACCOUNTS));
      return [...SEED_LOCAL_ACCOUNTS];
    }
    return parsed;
  } catch {
    return [...SEED_LOCAL_ACCOUNTS];
  }
}

function saveLocalAccounts(accounts) {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (err) {
    console.warn("Không thể lưu ecosort_local_accounts:", err);
  }
}

function syncUserToAdminList(userObj) {
  try {
    const existing = JSON.parse(localStorage.getItem(ADMIN_USERS_KEY) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    const idx = list.findIndex(
      (u) => u.uid === userObj.uid || u.email?.toLowerCase() === userObj.email.toLowerCase()
    );
    const adminEntry = {
      uid: userObj.uid,
      email: userObj.email,
      displayName: userObj.displayName,
      role: userObj.role || "user",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ecoPoints: userObj.ecoPoints || 0,
      ecoStreak: 1,
      avatar: userObj.role === "admin" ? "👑" : "🌱",
      joinedAt: userObj.createdAt || new Date().toISOString(),
      status: "active",
    };

    if (idx >= 0) {
      list[idx] = { ...list[idx], ...adminEntry };
    } else {
      list.unshift(adminEntry);
    }
    localStorage.setItem(ADMIN_USERS_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn("Lỗi đồng bộ ecosort_admin_users:", err);
  }
}

export function getLocalSessionUser() {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setLocalSessionUser(userObj) {
  try {
    if (userObj) {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(userObj));
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
  } catch (err) {
    console.warn("Lỗi cập nhật phiên đăng nhập cục bộ:", err);
  }
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: userObj }));
}

function registerLocalUser({ email, password, displayName }) {
  const normalizedEmail = email.trim().toLowerCase();
  const accounts = getLocalAccounts();

  if (accounts.some((acc) => acc.email.toLowerCase() === normalizedEmail)) {
    const dupError = new Error("Email này đã được sử dụng. Vui lòng đăng nhập hoặc chọn email khác.");
    dupError.code = "auth/email-already-in-use";
    throw dupError;
  }

  const assignedRole =
    normalizedEmail.endsWith("@ecosort.ai") || DEFAULT_ADMIN_EMAILS.includes(normalizedEmail)
      ? "admin"
      : "user";

  const newAccount = {
    uid: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    email: normalizedEmail,
    password,
    displayName: (displayName || "").trim() || normalizedEmail.split("@")[0],
    role: assignedRole,
    ecoPoints: assignedRole === "admin" ? 500 : 0,
    photoURL: assignedRole === "admin" ? "👑" : "🌱",
    emailVerified: true,
    isLocalAuth: true,
    createdAt: new Date().toISOString(),
  };

  accounts.push(newAccount);
  saveLocalAccounts(accounts);
  syncUserToAdminList(newAccount);

  const { password: _pwd, ...sessionUser } = newAccount;
  setLocalSessionUser(sessionUser);
  return sessionUser;
}

function loginLocalUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const accounts = getLocalAccounts();
  const matched = accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail);

  if (!matched || matched.password !== password) {
    const invalidError = new Error("Email hoặc mật khẩu không chính xác. Vui lòng thử lại.");
    invalidError.code = "auth/invalid-credential";
    throw invalidError;
  }

  const { password: _pwd, ...sessionUser } = {
    ...matched,
    emailVerified: true,
    isLocalAuth: true,
  };
  setLocalSessionUser(sessionUser);
  return sessionUser;
}

async function enrichFirebaseUser(fbUser) {
  if (!fbUser) return null;
  const email = (fbUser.email || "").toLowerCase();
  const defaultRole =
    email.endsWith("@ecosort.ai") || DEFAULT_ADMIN_EMAILS.includes(email)
      ? "admin"
      : "user";

  let profileData = {};
  try {
    const snap = await getDoc(doc(db, "users", fbUser.uid));
    if (snap.exists()) {
      profileData = snap.data() || {};
    }
  } catch (err) {
    console.warn("Không thể đọc hồ sơ users từ Firestore:", err);
  }

  const merged = {
    uid: fbUser.uid,
    email: fbUser.email,
    displayName: fbUser.displayName || profileData.displayName || profileData.name || email.split("@")[0],
    name: profileData.name || fbUser.displayName || email.split("@")[0],
    photoURL: fbUser.photoURL || profileData.photoURL || null,
    emailVerified: fbUser.emailVerified,
    role: profileData.role || defaultRole,
    getIdToken: (...args) => fbUser.getIdToken(...args),
  };

  try {
    localStorage.setItem(
      "currentUser",
      JSON.stringify({
        uid: merged.uid,
        email: merged.email,
        displayName: merged.displayName,
        name: merged.name,
        role: merged.role,
      })
    );
  } catch {
    // ignore storage errors
  }

  return merged;
}

/**
 * Đăng ký thành viên mới (Firebase Auth nếu hợp lệ, tự động fallback Local Auth nếu chưa có API Key)
 */
export async function registerUser({ email, password, displayName }) {
  const normalizedEmail = email.trim().toLowerCase();

  if (isFirebaseConfigured) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      const user = userCredential.user;

      if (displayName) {
        await updateProfile(user, { displayName });
      }

      const assignedRole =
        normalizedEmail.endsWith("@ecosort.ai") || DEFAULT_ADMIN_EMAILS.includes(normalizedEmail)
          ? "admin"
          : "user";

      try {
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          name: displayName || normalizedEmail.split("@")[0],
          displayName: displayName || normalizedEmail.split("@")[0],
          email: user.email,
          ecoPoints: assignedRole === "admin" ? 500 : 0,
          role: assignedRole,
          status: "Hoạt động",
          createdAt: serverTimestamp(),
        });
      } catch (dbErr) {
        console.warn("Không thể ghi hồ sơ Firestore khi đăng ký:", dbErr);
      }

      return await enrichFirebaseUser(user);
    } catch (err) {
      if (!isInvalidApiKeyError(err)) {
        throw err;
      }
      console.warn("Firebase API Key chưa hợp lệ -> chuyển sang đăng ký Cục Bộ (Local Auth).");
    }
  }

  return registerLocalUser({ email: normalizedEmail, password, displayName });
}

/**
 * Đăng nhập tài khoản (Firebase Auth nếu hợp lệ, tự động fallback Local Auth nếu chưa có API Key)
 */
export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  if (isFirebaseConfigured) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      return await enrichFirebaseUser(userCredential.user);
    } catch (err) {
      if (!isInvalidApiKeyError(err)) {
        throw err;
      }
      console.warn("Firebase API Key chưa hợp lệ -> chuyển sang đăng nhập Cục Bộ (Local Auth).");
    }
  }

  return loginLocalUser({ email: normalizedEmail, password });
}

/**
 * Đăng xuất tài khoản khỏi cả Firebase và phiên cục bộ
 */
export async function logoutUser() {
  try {
    if (isFirebaseConfigured && auth.currentUser) {
      await signOut(auth);
    }
  } catch (err) {
    console.warn("Bỏ qua lỗi đăng xuất Firebase:", err);
  }
  localStorage.removeItem("ecosort_current_role");
  localStorage.removeItem("currentUser");
  setLocalSessionUser(null);
}

/**
 * Lắng nghe trạng thái đăng nhập đồng bộ từ Firebase Auth (kèm Firestore role) & Local Auth
 */
export function subscribeAuthState(callback) {
  let firebaseUser = null;
  let isMounted = true;

  const notify = () => {
    if (!isMounted) return;
    const localUser = getLocalSessionUser();
    callback(firebaseUser || localUser || null);
  };

  let unsubscribeFirebase = () => {};
  try {
    unsubscribeFirebase = onAuthStateChanged(
      auth,
      async (user) => {
        if (user) {
          firebaseUser = await enrichFirebaseUser(user);
        } else {
          firebaseUser = null;
        }
        notify();
      },
      () => {
        notify();
      }
    );
  } catch {
    notify();
  }

  const handleLocalChange = () => notify();
  window.addEventListener(AUTH_EVENT, handleLocalChange);
  window.addEventListener("storage", handleLocalChange);

  if (!isFirebaseConfigured) {
    notify();
  }

  return () => {
    isMounted = false;
    unsubscribeFirebase();
    window.removeEventListener(AUTH_EVENT, handleLocalChange);
    window.removeEventListener("storage", handleLocalChange);
  };
}
