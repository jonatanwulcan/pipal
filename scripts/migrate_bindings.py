import json
import sys

from google.auth.credentials import AnonymousCredentials
from google.cloud import firestore

LETTER_KEYS = {
    **{c: f"KEY_{c}" for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ"},
    "Å": "KEY_LEFTBRACE", "Ä": "KEY_APOSTROPHE", "Ö": "KEY_SEMICOLON",
}

FACETIME_CONTACTS = {
    "KEY_INSERT": "Farmor", "KEY_HOME": "Farfar", "KEY_PAGEUP": "Pappa",
    "KEY_DELETE": "Mamma", "KEY_END": "Farbror Elle", "KEY_PAGEDOWN": "Faster Judit",
    "KEY_NUMLOCK": "Faster Sara",
}


def step(plugin, action, **params):
    return {"plugin": plugin, "action": action, "params": params}


def build_bindings(old_keybindings):
    bindings = {}
    for letter, key in LETTER_KEYS.items():
        v = old_keybindings.get(letter) or {}
        if v.get("trackId"):
            kind, spotify_id = "track", v["trackId"]
        elif v.get("albumId"):
            kind, spotify_id = "album", v["albumId"]
        else:
            continue
        play = step("spotify", "play", kind=kind, id=spotify_id)
        play["params"]["name"] = v.get("name", "")
        bindings[key] = [play]

    for i in range(12):
        bindings[f"KEY_F{i + 1}"] = [step("plejd", "set_dim", percent=round(100 * i / 11))]
    bindings["KEY_ESC"] = [step("plejd", "off")]
    bindings["KEY_SPACE"] = [step("spotify", "story")]
    for key, contact in FACETIME_CONTACTS.items():
        bindings[key] = [
            step("facetime", "call", contact=contact),
            step("plejd", "set_dim", percent=100),
            step("spotify", "stop"),
        ]
    return bindings


def main():
    write = "--write" in sys.argv
    if write:
        db = firestore.Client(project="pipal-app")
    else:
        db = firestore.Client(project="pipal-app", credentials=AnonymousCredentials())
    ref = db.collection("configuration").document("main")
    snap = ref.get()
    old = (snap.to_dict() or {}).get("keybindings") or {}
    bindings = build_bindings(old)
    print(json.dumps(bindings, indent=2, ensure_ascii=False))
    print(f"\n{len(bindings)} keys ({sum(1 for v in old.values() if v.get('trackId') or v.get('albumId'))} song keys migrated)")
    if write:
        ref.set({"bindings": bindings}, merge=True)
        print("Written to configuration/main.bindings")
    else:
        print("Dry run. Pass --write to save.")

if __name__ == "__main__":
    main()
