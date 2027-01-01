import json
import os
import queue
import smtplib
import threading
from email.message import EmailMessage

from pipal.core.plugin import CREDENTIALS_DIR, Plugin
from pipal.core.secrets import SecretDoc

SMTP_HOST = "smtp.mail.me.com"
SMTP_PORT = 587

CREDENTIALS_FILE = os.path.join(CREDENTIALS_DIR, "facetime_credentials.json")


class FacetimePlugin(Plugin):
    """Sends a trigger email to the iPad's own iCloud account. Each contact name
    maps to a high-entropy random subject line; a Shortcuts automation on the
    iPad matches on that subject to start a FaceTime call to the right person."""

    name = "facetime"

    def __init__(self, credentials_file: str = CREDENTIALS_FILE):
        with open(credentials_file) as f:
            creds = json.load(f)
        self._username = creds["username"]
        self._password = creds["password"]
        self._contacts = SecretDoc("facetime")
        self._queue = queue.SimpleQueue()
        self._thread = threading.Thread(target=self._run, daemon=True)
        self.is_busy = False

    def start(self):
        self._contacts.start()
        self._thread.start()

    def execute(self, action: str, params: dict):
        if action != "call":
            raise ValueError(f"unknown action '{action}'")
        contact = params.get("contact")
        if not isinstance(contact, str) or not contact:
            raise ValueError("call needs a 'contact'")
        self._queue.put(contact)

    def stop(self):
        self._queue.put(None)
        self._thread.join()
        self._contacts.stop()

    def _run(self):
        while True:
            contact_name = self._queue.get()
            if contact_name is None:
                return

            self.is_busy = True
            try:
                self._send(contact_name)
            except Exception as e:
                print(f"Facetime error: {e}", flush=True)
            finally:
                self.is_busy = False

    def _send(self, contact_name: str):
        subject = (self._contacts.data.get("contacts") or {}).get(contact_name)
        if not subject:
            print(f"Facetime: no trigger configured for contact '{contact_name}'", flush=True)
            return

        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = self._username
        msg["To"] = self._username
        msg.set_content("pipal trigger")

        print(f"Facetime: sending trigger for '{contact_name}'", flush=True)
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as smtp:
            smtp.starttls()
            smtp.login(self._username, self._password)
            smtp.send_message(msg)
        print(f"Facetime: trigger sent for '{contact_name}'", flush=True)
