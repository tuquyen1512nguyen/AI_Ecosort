import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import { deleteApp, initializeApp } from "firebase/app";
import {
  collection,
  collectionGroup,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  runTransaction,
  setDoc,
  terminate,
  updateDoc,
} from "firebase/firestore";

const projectId = "demo-ecosort-history";
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(emulator ?? "", /^(127\.0\.0\.1|localhost):\d+$/, "Start the local Firestore Emulator first");
const [host, port] = emulator.split(":");
const accountA = `owner-${randomUUID()}`;
const accountB = `other-${randomUUID()}`;
const apps = [];

function client(name, uid) {
  const app = initializeApp({ projectId }, name);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, Number(port), uid ? { mockUserToken: { sub: uid } } : {});
  apps.push({ app, db });
  return db;
}

const owner = client("owner", accountA);
const other = client("other", accountB);
const guest = client("guest");
const history = (db) => collection(db, "users", accountA, "history");
const scan = { class: "plastic", type: "RECYCLABLE", createdAt: 1 };
const denied = { code: "permission-denied" };

after(async () => {
  await Promise.all(apps.map(async ({ app, db }) => {
    await terminate(db);
    await deleteApp(app);
  }));
});

test("owner can create, list, read, update and delete scan documents", async () => {
  const entry = doc(history(owner), "owner-scan");
  await setDoc(entry, scan);
  assert.deepEqual((await getDocFromServer(entry)).data(), scan);
  assert.equal((await getDocsFromServer(history(owner))).docs.some((item) => item.id === entry.id), true);
  await updateDoc(entry, { confidence: 80 });
  assert.equal((await getDocFromServer(entry)).data().confidence, 80);
  await deleteDoc(entry);
  assert.equal((await getDocFromServer(entry)).exists(), false);
});

test("another account cannot read or modify the owner's history", async () => {
  const ref = doc(history(owner), "private-scan");
  await setDoc(ref, scan);
  const entry = doc(history(other), ref.id);
  await assert.rejects(getDocFromServer(entry), denied);
  await assert.rejects(getDocsFromServer(history(other)), denied);
  await assert.rejects(getDocsFromServer(collectionGroup(other, "history")), denied);
  await assert.rejects(setDoc(doc(history(other), "foreign-scan"), scan), denied);
  await assert.rejects(updateDoc(entry, { confidence: 80 }), denied);
  await assert.rejects(deleteDoc(entry), denied);
});

test("a signed-out client cannot read or modify history", async () => {
  const ref = doc(history(owner), "signed-out-scan");
  await setDoc(ref, scan);
  const entry = doc(history(guest), ref.id);
  await assert.rejects(getDocFromServer(entry), denied);
  await assert.rejects(getDocsFromServer(history(guest)), denied);
  await assert.rejects(setDoc(doc(history(guest), "guest-scan"), scan), denied);
  await assert.rejects(updateDoc(entry, { confidence: 80 }), denied);
  await assert.rejects(deleteDoc(entry), denied);
});

test("an owner can store a private migration receipt in the same transaction as a scan", async () => {
  const marker = doc(history(owner), "_local_migration_v1");
  const entry = doc(history(owner), "legacy-test-scan");
  await runTransaction(owner, async (transaction) => {
    const receipt = await transaction.get(marker);
    assert.equal(receipt.exists(), false);
    transaction.set(entry, scan);
    transaction.set(marker, { imported: { [entry.id]: true } });
  });
  await deleteDoc(entry);
  assert.deepEqual((await getDocFromServer(marker)).data(), { imported: { [entry.id]: true } });
  const otherMarker = doc(history(other), marker.id);
  await assert.rejects(getDocFromServer(otherMarker), denied);
  await assert.rejects(updateDoc(otherMarker, { imported: {} }), denied);
  await assert.rejects(deleteDoc(otherMarker), denied);
});
