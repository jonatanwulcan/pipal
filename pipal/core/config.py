from google.auth.credentials import AnonymousCredentials
from google.cloud import firestore

from .bindings import describe_changes, parse_bindings


class BindingsStore:
    def __init__(self):
        self.bindings: dict[str, list[dict]] = {}
        self._db = None

    def load_and_watch(self) -> None:
        print("Firestore: connecting...", flush=True)
        self._db = firestore.Client(project="pipal-app", credentials=AnonymousCredentials())
        ref = self._db.collection("configuration").document("main")

        snap = ref.get()
        if not snap.exists:
            raise RuntimeError("Firestore: configuration document not found")
        self.bindings = parse_bindings(snap.get("bindings"))
        print(f"Firestore: loaded bindings for {len(self.bindings)} keys", flush=True)
        for line in describe_changes({}, self.bindings):
            print(line, flush=True)

        ref.on_snapshot(self._on_snapshot)
        print("Firestore: live listener started", flush=True)

    def _on_snapshot(self, doc_snapshots, changes, read_time):
        for snap in doc_snapshots:
            if not snap.exists:
                print("Firestore: configuration document missing in snapshot", flush=True)
                continue
            try:
                new = parse_bindings(snap.get("bindings"))
                lines = describe_changes(self.bindings, new)
                self.bindings = new
                if lines:
                    print(f"Firestore: {len(lines)} key(s) updated:", flush=True)
                    for line in lines:
                        print(line, flush=True)
                else:
                    print("Firestore: snapshot received, no changes", flush=True)
            except Exception as e:
                print(f"Firestore: error processing snapshot: {e}", flush=True)
