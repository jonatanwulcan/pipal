import os

from google.cloud import firestore
from google.oauth2 import service_account

from .plugin import CREDENTIALS_DIR

SERVICE_ACCOUNT_FILE = os.path.join(CREDENTIALS_DIR, "firebase_service_account.json")


class SecretDoc:
    def __init__(self, name: str, service_account_file: str = SERVICE_ACCOUNT_FILE):
        credentials = service_account.Credentials.from_service_account_file(service_account_file)
        self._db = firestore.Client(project="pipal-app", credentials=credentials)
        self._ref = self._db.collection("secrets").document(name)
        self._name = name
        self.data: dict = {}
        self._watch = None

    def start(self):
        snap = self._ref.get()
        self.data = snap.to_dict() or {}
        self._watch = self._ref.on_snapshot(self._on_snapshot)

    def stop(self):
        if self._watch:
            self._watch.unsubscribe()

    def _on_snapshot(self, doc_snapshots, changes, read_time):
        for snap in doc_snapshots:
            self.data = snap.to_dict() or {}
            print(f"Secrets: '{self._name}' updated", flush=True)
