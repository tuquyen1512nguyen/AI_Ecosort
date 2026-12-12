import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp } from "firebase/app";
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer,
  getDocsFromServer, getFirestore, runTransaction, serverTimestamp, setDoc, terminate,
  Timestamp, updateDoc,
} from "firebase/firestore";

const projectId = "demo-ecosort-history";
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(emulator ?? "", /^(127\.0\.0\.1|localhost):\d+$/);
const [host, port] = emulator.split(":");
const run = randomUUID();
const apps = [];
const denied = { code: "permission-denied" };

function authenticatedContext(name, email = null) {
  const uid = `${name}-${run}`;
  const app = initializeApp({ projectId }, uid);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, Number(port), email ? { mockUserToken: { sub: uid, email } } : {});
  apps.push({ app, db });
  return { uid, db, email };
}

const owner = authenticatedContext("owner", "Owner@example.test");
const other = authenticatedContext("other", "other@example.test");
const guest = authenticatedContext("guest");
const admin = authenticatedContext("admin", "admin@example.test");
const legacy = authenticatedContext("legacy", "legacy@example.test");
const locked = authenticatedContext("locked", "locked@example.test");

const userRef = (context, uid = context.uid) => doc(context.db, "users", uid);
const reportRef = (context, id) => doc(context.db, "misclassifications", `${run}-${id}`);

function profile(context, fields = {}) {
  return { uid: context.uid, email: context.email.toLowerCase(), role: "user", status: "active",
    ecoPoints: 0, createdAt: serverTimestamp(), name: "Test", ...fields };
}

function report(fields = {}) {
  return {
    reporterUid: owner.uid, predictedClass: "plastic", predictedType: "RECYCLABLE",
    confidence: 42, reason: "wrong_item", suggestedClass: "paper",
    suggestedCategory: "RECYCLABLE", userNote: "Emulator fixture",
    serverTimestamp: serverTimestamp(), status: "PENDING", ...fields,
  };
}

function review(context, status) {
  return { status, reviewedByUid: context.uid, reviewedAt: serverTimestamp() };
}

async function seed(context, status) {
  // Emulator-only privileged REST token. All tested requests below use client tokens.
  const path = `http://${emulator}/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(context.uid)}`;
  const response = await fetch(path, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: {
      email: { stringValue: context.email },
      role: { stringValue: "admin" },
      status: { stringValue: status },
      name: { stringValue: context.uid },
    } }),
  });
  assert.ok(response.ok, await response.text());
}

before(async () => {
  await Promise.all([seed(admin, "active"), seed(legacy, "Hoạt động"), seed(locked, "locked")]);
  await setDoc(userRef(owner), profile(owner));
  await setDoc(userRef(other), profile(other));
  await setDoc(reportRef(owner, "original"), report());
});

after(async () => {
  await Promise.all(apps.map(async ({ app, db }) => {
    await terminate(db);
    await deleteApp(app);
  }));
});

test("users: owner reads and creation accepts case-insensitive token email", async () => {
  assert.equal((await getDocFromServer(userRef(owner))).data().email, "owner@example.test");
});
test("users: other user denied get", async () => assert.rejects(getDocFromServer(userRef(other, owner.uid)), denied));
test("users: guest denied get", async () => assert.rejects(getDocFromServer(userRef(guest, owner.uid)), denied));
test("users: owner writes allowed fields", async () => {
  await updateDoc(userRef(owner), { displayName: "New name", photoURL: "🌱" });
  assert.equal((await getDocFromServer(userRef(owner))).data().displayName, "New name");
});
for (const [field, value] of Object.entries({ role: "admin", status: "locked", email: "other@example.test" })) {
  test(`users: owner cannot update ${field}`, async () => {
    await assert.rejects(updateDoc(userRef(owner), { [field]: value }), denied);
  });
}
for (const [name, fields] of Object.entries({
  "admin role": { role: "admin" },
  "extra field": { extra: true },
  "invalid createdAt": { createdAt: Timestamp.fromMillis(1) },
  "mismatched email": { email: "unrelated@example.test" },
})) {
  test(`users: creation with ${name} denied`, async () => {
    const context = authenticatedContext(`new-${Object.keys(fields)[0]}`, "new@example.test");
    await assert.rejects(setDoc(userRef(context), profile(context, fields)), denied);
  });
}
test("users: Admin changes another role and locks/unlocks", async () => {
  const ref = userRef(admin, other.uid);
  await updateDoc(ref, { role: "admin", status: "locked" });
  assert.equal((await getDocFromServer(ref)).data().role, "admin");
  assert.equal((await getDocFromServer(ref)).data().status, "locked");
  await updateDoc(ref, { role: "user", status: "active" });
});
test("users: Admin edits another name and email", async () => {
  const ref = userRef(admin, other.uid);
  await updateDoc(ref, { name: "Moderated", email: "edited@example.test" });
  assert.equal((await getDocFromServer(ref)).data().email, "edited@example.test");
});
test("users: Admin deletes another profile", async () => {
  const target = authenticatedContext("delete-target", "delete@example.test");
  await setDoc(userRef(target), profile(target));
  await deleteDoc(userRef(admin, target.uid));
  assert.equal((await getDocFromServer(userRef(admin, target.uid))).exists(), false);
});
test("users: Admin self-demotion denied", async () => assert.rejects(updateDoc(userRef(admin), { role: "user" }), denied));
test("users: Admin self-lock denied", async () => assert.rejects(updateDoc(userRef(admin), { status: "locked" }), denied));
test("users: Admin self-delete denied", async () => assert.rejects(deleteDoc(userRef(admin)), denied));
test("users: locked Admin denied Admin privileges", async () => {
  await assert.rejects(updateDoc(userRef(locked, other.uid), { role: "admin" }), denied);
  await assert.rejects(getDocsFromServer(collection(locked.db, "users")), denied);
});
test("users: Admin lists profiles", async () => assert.ok((await getDocsFromServer(collection(admin.db, "users"))).size));
test("users: regular user denied list", async () => assert.rejects(getDocsFromServer(collection(owner.db, "users")), denied));
test('users: legacy Admin status "Hoạt động" can list and edit', async () => {
  assert.ok((await getDocsFromServer(collection(legacy.db, "users"))).size);
  await updateDoc(userRef(legacy, other.uid), { name: "Legacy Admin verified" });
});

test("reports: owner creates PENDING report with own UID", async () => setDoc(reportRef(owner, "create"), report()));
test("reports: impersonating different reporter denied", async () => assert.rejects(setDoc(reportRef(owner, "wrong-uid"), report({ reporterUid: other.uid })), denied));
test("reports: pre-reviewed report creation denied", async () => assert.rejects(setDoc(reportRef(owner, "wrong-status"), report({ status: "APPROVED" })), denied));
test("reports: missing field denied", async () => {
  const { userNote, ...incomplete } = report();
  await assert.rejects(setDoc(reportRef(owner, "missing"), incomplete), denied);
});
test("reports: extra field denied", async () => assert.rejects(setDoc(reportRef(owner, "extra"), report({ extra: true })), denied));
test("reports: owner reads own report", async () => assert.equal((await getDocFromServer(reportRef(owner, "original"))).data().status, "PENDING"));
test("reports: other user denied get", async () => assert.rejects(getDocFromServer(reportRef(other, "original")), denied));
test("reports: guest denied create and get", async () => {
  await assert.rejects(setDoc(reportRef(guest, "guest"), report()), denied);
  await assert.rejects(getDocFromServer(reportRef(guest, "original")), denied);
});
test("reports: reporter cannot update status or list reports", async () => {
  await assert.rejects(updateDoc(reportRef(owner, "original"), review(owner, "APPROVED")), denied);
  await assert.rejects(getDocsFromServer(collection(owner.db, "misclassifications")), denied);
});
test("reports: Admin lists and approves then rejects using server timestamps", async () => {
  const ref = reportRef(admin, "original");
  assert.ok((await getDocsFromServer(collection(admin.db, "misclassifications"))).size);
  for (const status of ["APPROVED", "REJECTED"]) {
    await updateDoc(ref, review(admin, status));
    const saved = (await getDocFromServer(ref)).data();
    assert.equal(saved.status, status);
    assert.equal(saved.reviewedByUid, admin.uid);
    assert.ok(saved.reviewedAt instanceof Timestamp);
  }
});
test("reports: Admin review with client timestamp denied", async () => {
  await assert.rejects(updateDoc(reportRef(admin, "original"),
    { ...review(admin, "APPROVED"), reviewedAt: Timestamp.fromMillis(1) }), denied);
});
test("reports: every client role denied delete", async () => {
  for (const actor of [owner, other, guest, admin, legacy, locked]) {
    await assert.rejects(deleteDoc(reportRef(actor, "original")), denied);
  }
});

test("users: legacy profile without createdAt, ecoPoints or status remains editable", async () => {
  const target = authenticatedContext("legacy-profile", "legacy-profile@example.test");
  const path = `http://${emulator}/v1/projects/${projectId}/databases/(default)/documents/users/${target.uid}`;
  const response = await fetch(path, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { name: { stringValue: "Old profile" }, role: { stringValue: "user" } } }),
  });
  assert.ok(response.ok, await response.text());
  assert.deepEqual((await getDocFromServer(userRef(target))).data(), { name: "Old profile", role: "user" });
  await updateDoc(userRef(target), { displayName: "New profile name" });
  await updateDoc(userRef(legacy, target.uid), { role: "admin" });
  assert.deepEqual((await getDocFromServer(userRef(target))).data(), {
    name: "Old profile", role: "admin", displayName: "New profile name",
  });
});

test("users: signed-in account with missing profile can initialize then update", async () => {
  for (const [scenario, changes] of Object.entries({
    profile: { displayName: "Recovered profile" },
    location: { address: "Emulator fixture", latitude: 16, longitude: 108 },
    clearLocation: { latitude: null, longitude: null, location_source: null, location_updated_at: null },
  })) {
    const actor = authenticatedContext(`missing-${scenario}`, "Missing@example.test");
    const ref = userRef(actor);
    await runTransaction(actor.db, async (transaction) => {
      assert.equal((await transaction.get(ref)).exists(), false);
      transaction.set(ref, profile(actor, { displayName: "Test" }));
    });
    await updateDoc(ref, changes);
    const saved = (await getDocFromServer(ref)).data();
    assert.equal(saved.role, "user");
    assert.equal(saved.status, "active");
    assert.equal(saved.ecoPoints, 0);
    assert.equal(saved.email, "missing@example.test");
    assert.ok(saved.createdAt instanceof Timestamp);
    for (const [key, value] of Object.entries(changes)) assert.equal(saved[key], value);
  }
});

test("reports: AdminDashboard legacy reviewedBy payload denied for both decisions", async () => {
  const ref = reportRef(legacy, "dashboard-review");
  await setDoc(reportRef(owner, "dashboard-review"), report());
  for (const status of ["APPROVED", "REJECTED"]) {
    await assert.rejects(updateDoc(ref, { status, reviewedBy: legacy.email }), (error) => {
      assert.equal(error.code, "permission-denied");
      console.log(`${status}: ${error.code}: ${error.message}`);
      return true;
    });
    assert.equal((await getDocFromServer(ref)).data().status, "PENDING");
  }
});

for (const [field, value] of Object.entries({
  uid: other.uid,
  createdAt: Timestamp.fromMillis(1),
  ecoPoints: 99,
})) {
  test(`users: owner cannot update ${field}`, async () => {
    await assert.rejects(updateDoc(userRef(owner), { [field]: value }), denied);
  });
}

test("users: Admin cannot assign an unsupported role", async () => {
  await assert.rejects(updateDoc(userRef(admin, other.uid), { role: "moderator" }), denied);
});

test("users: Admin cannot assign an unsupported status", async () => {
  await assert.rejects(updateDoc(userRef(admin, other.uid), { status: "inactive" }), denied);
});
