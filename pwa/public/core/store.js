import { doc, onSnapshot, updateDoc, setDoc, deleteField }
  from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';

export function createStore(db) {
  const ref = doc(db, 'configuration', 'main');
  return {
    subscribe(onChange, onError) {
      return onSnapshot(ref, snap => onChange(snap.exists() ? (snap.data().bindings ?? {}) : {}), onError);
    },
    subscribeSecret(pluginId, onChange, onError) {
      return onSnapshot(doc(db, 'secrets', pluginId), snap => onChange(snap.exists() ? snap.data() : {}), onError);
    },
    saveSecret(pluginId, field, map) {
      return setDoc(doc(db, 'secrets', pluginId), { [field]: map }, { merge: true });
    },
    save(keyId, steps) {
      return updateDoc(ref, { [`bindings.${keyId}`]: steps.length ? steps : deleteField() });
    },
  };
}
