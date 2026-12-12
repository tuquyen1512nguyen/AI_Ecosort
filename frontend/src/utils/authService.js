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
import { doc, getDocFromServer, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";

const LOCAL_ACCOUNTS_KEY = "ecosort_local_accounts";
const LOCAL_SESSION_KEY = "ecosort_local_session";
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

  const newAccount = {
    uid: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    email: normalizedEmail,
    password,
    displayName: (displayName || "").trim() || normalizedEmail.split("@")[0],
    role: "user",
    ecoPoints: 0,
    photoURL: "🌱",
    emailVerified: true,
    isLocalAuth: true,
    createdAt: new Date().toISOString(),
  };

  accounts.push(newAccount);
  saveLocalAccounts(accounts);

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

export async function ensureFirebaseProfile(firebaseUser, displayName) {
  if (!firebaseUser?.email || auth.currentUser?.uid !== firebaseUser.uid) {
    throw new Error("Cần phiên Firebase hợp lệ để tạo hồ sơ.");
  }
  const ref = doc(db, "users", firebaseUser.uid);
  const email = firebaseUser.email.trim().toLowerCase();
  const name = displayName || firebaseUser.displayName || email.split("@")[0];

  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(ref)).exists()) return;
    transaction.set(ref, {
      uid: firebaseUser.uid,
      email,
      name,
      displayName: name,
      role: "user",
      status: "active",
      ecoPoints: 0,
      createdAt: serverTimestamp(),
    });
  });
}

async function enrichFirebaseUser(fbUser) {
  if (!fbUser) return null;
  const email = (fbUser.email || "").toLowerCase();
  let profileData = {};
  try {
    const snap = await getDocFromServer(doc(db, "users", fbUser.uid));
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
    role: profileData.role === "admin" ? "admin" : "user",
    status: profileData.status,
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

      await ensureFirebaseProfile(user, displayName);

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
