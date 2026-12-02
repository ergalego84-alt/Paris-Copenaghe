import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged,
  signInWithPopup, signInWithRedirect, getRedirectResult,
  setPersistence, browserLocalPersistence, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, onSnapshot,
  setDoc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAZ59UucO09oBIP3pJEHDj94jWKGCH-Pso",
  authDomain: "viaje-paris-copenhague.firebaseapp.com",
  projectId: "viaje-paris-copenhague",
  storageBucket: "viaje-paris-copenhague.firebasestorage.app",
  messagingSenderId: "294192926375",
  appId: "1:294192926375:web:2db8c77110f1a4659d1582",
  measurementId: "G-8WVDMQ3DGG"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

let session = { status: "loading", user: null, role: null, member: null, error: null };
const stateListeners = new Set();
let memberUnsubscribe = null;
let bootstrapAttemptForUid = null;
let redirectError = null;
let authReadyResolve;
const authReady = new Promise(resolve => { authReadyResolve = resolve; });

function publish(next) {
  session = next;
  for (const listener of stateListeners) {
    try { listener(session); } catch (error) { console.error("TripCloud listener:", error); }
  }
  window.dispatchEvent(new CustomEvent("trip-cloud-state", { detail: session }));
}

function describeError(error) {
  const code = error?.code || "";
  if (code === "auth/operation-not-allowed") return "Activa el proveedor Google en Firebase Authentication.";
  if (code === "auth/unauthorized-domain") return "Añade ergalego84-alt.github.io a Firebase Authentication → Configuración → Dominios autorizados.";
  if (code === "auth/web-storage-unsupported") return "El navegador está bloqueando el almacenamiento necesario para mantener la sesión. Abre la web en Chrome y permite cookies y almacenamiento.";
  if (code === "auth/network-request-failed") return "No se pudo conectar con Google/Firebase. Comprueba la conexión y vuelve a intentarlo.";
  if (code === "auth/popup-blocked") return "El navegador ha bloqueado la ventana de Google. Vuelve a pulsar para usar la redirección.";
  if (code === "auth/popup-closed-by-user") return "Se cerró la ventana de Google antes de terminar el acceso.";
  if (code === "permission-denied") return "Firebase ha denegado el acceso. Revisa las reglas de Firestore y la cuenta autorizada.";
  if (code === "auth/invalid-api-key") return "La clave de Firebase no es válida. Revisa la configuración del proyecto.";
  if (code === "auth/invalid-credential") return "Google no ha devuelto credenciales válidas. Comprueba el proveedor Google en Firebase.";
  return error?.message || code || "Error de conexión con Firebase.";
}

function onState(listener) {
  stateListeners.add(listener);
  listener(session);
  return () => stateListeners.delete(listener);
}

function startMemberCheck(user) {
  if (memberUnsubscribe) memberUnsubscribe();
  memberUnsubscribe = null;

  if (!user) {
    bootstrapAttemptForUid = null;
    if (redirectError) {
      publish({ status: "auth-error", user: null, role: null, member: null, error: redirectError });
    } else {
      publish({ status: "signed-out", user: null, role: null, member: null, error: null });
    }
    return;
  }

  redirectError = null;
  if (!user.email || !user.emailVerified) {
    publish({ status: "unverified", user, role: null, member: null, error: null });
    return;
  }

  const email = user.email.trim().toLowerCase();
  publish({ status: "checking", user, role: null, member: null, error: null });
  memberUnsubscribe = onSnapshot(doc(db, "members", email), snapshot => {
    if (!snapshot.exists()) {
      if (bootstrapAttemptForUid === user.uid) return;
      bootstrapAttemptForUid = user.uid;
      getDoc(doc(db, "config", "bootstrap")).then(bootstrap => {
        const adminEmail = String(bootstrap.data()?.adminEmail || "").trim().toLowerCase();
        if (!bootstrap.exists() || adminEmail !== email) {
          publish({ status: "not-invited", user, role: null, member: null, error: null });
          return;
        }
        return setDoc(doc(db, "members", email), {
          email,
          displayName: user.displayName || "Administrador",
          role: "admin",
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }).catch(error => publish({ status: "error", user, role: null, member: null, error }));
      return;
    }
    bootstrapAttemptForUid = null;
    const member = snapshot.data();
    if (member.active !== true || !["admin", "member"].includes(member.role)) {
      publish({ status: "disabled", user, role: null, member, error: null });
      return;
    }
    publish({ status: "member", user, role: member.role, member, error: null });
  }, error => publish({ status: "error", user, role: null, member: null, error }));
}

/*
 * Firebase redirect completion must be processed on the return page.
 * Do this before subscribing to auth state so the UI does not settle on
 * signed-out while the redirect result is still being restored.
 */
async function initializeAuth() {
  try {
    await setPersistence(auth, browserLocalPersistence);
    const result = await getRedirectResult(auth);
    if (result?.user) {
      console.info("TripCloud: Google redirect completed", result.user.email || "");
    }
  } catch (error) {
    redirectError = error;
    console.error("TripCloud: no se pudo recuperar el acceso de Google", error);
  } finally {
    onAuthStateChanged(auth, user => {
      startMemberCheck(user);
    }, error => {
      redirectError = error;
      publish({ status: "auth-error", user: auth.currentUser || null, role: null, member: null, error });
    });
    authReadyResolve();
  }
}

function isMobileBrowser() {
  const ua = navigator.userAgent || "";
  const mobileOS = /Android|iPhone|iPad|iPod/i.test(ua);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
  return mobileOS || (standalone && /Mobile/i.test(ua));
}

async function signIn() {
  await authReady;
  redirectError = null;
  if (isMobileBrowser()) {
    publish({ status: "redirecting", user: null, role: null, member: null, error: null });
    await signInWithRedirect(auth, provider);
    return;
  }
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    if (error?.code === "auth/popup-blocked" || error?.code === "auth/cancelled-popup-request") {
      publish({ status: "redirecting", user: null, role: null, member: null, error: null });
      await signInWithRedirect(auth, provider);
      return;
    }
    throw error;
  }
}

function listenDocument(collectionName, documentId, onValue, onError = console.error) {
  if (session.status !== "member") return () => {};
  return onSnapshot(doc(db, collectionName, documentId), snapshot => {
    onValue(snapshot.exists() ? snapshot.data().value : null, snapshot);
  }, onError);
}

async function writeDocument(collectionName, documentId, value) {
  if (session.status !== "member") throw new Error("Inicia sesión con una cuenta autorizada para sincronizar.");
  await setDoc(doc(db, collectionName, documentId), {
    value,
    updatedAt: serverTimestamp(),
    updatedBy: session.user.uid
  });
}

async function inviteMember(emailInput, displayNameInput = "") {
  if (session.role !== "admin") throw new Error("Solo el administrador puede invitar miembros.");
  const email = String(emailInput || "").trim().toLowerCase();
  const displayName = String(displayNameInput || "").trim().slice(0, 60);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
    throw new Error("Escribe una dirección de correo válida.");
  }
  if (email === session.user.email.toLowerCase()) throw new Error("Esa cuenta ya es la administradora.");
  const ref = doc(db, "members", email);
  const existing = await getDoc(ref);
  if (existing.exists() && existing.data().role === "admin") throw new Error("No se puede cambiar el acceso del administrador desde aquí.");
  await setDoc(ref, {
    email,
    displayName,
    role: "member",
    active: true,
    updatedAt: serverTimestamp(),
    ...(existing.exists() ? {} : { createdAt: serverTimestamp() })
  });
}

async function listMembers() {
  if (session.role !== "admin") throw new Error("Solo el administrador puede ver la lista de miembros.");
  const snapshot = await getDocs(collection(db, "members"));
  return snapshot.docs.map(item => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(a.displayName || a.email).localeCompare(String(b.displayName || b.email), "es"));
}

async function setMemberActive(emailInput, active) {
  if (session.role !== "admin") throw new Error("Solo el administrador puede cambiar el acceso.");
  const email = String(emailInput || "").trim().toLowerCase();
  if (email === session.user.email.toLowerCase()) throw new Error("No puedes desactivar tu propia cuenta administradora.");
  await updateDoc(doc(db, "members", email), { active: Boolean(active), updatedAt: serverTimestamp() });
}

window.TripCloud = {
  auth, db, onState, signIn, describeError,
  signOut: () => signOut(auth),
  listenDocument, writeDocument, inviteMember, listMembers, setMemberActive,
  getSession: () => session
};
window.__db = db;
window.__fs = { collection, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc, serverTimestamp };
window.dispatchEvent(new Event("firebase-ready"));
initializeAuth();
