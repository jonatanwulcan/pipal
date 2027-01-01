import json
import sys

from google.cloud import firestore


def convert(bindings):
    return {key: steps[0] for key, steps in bindings.items() if isinstance(steps, list) and steps}


def main():
    write = "--write" in sys.argv
    db = firestore.Client(project="pipal-app")
    ref = db.collection("configuration").document("main")
    actions = convert((ref.get().to_dict() or {}).get("bindings") or {})
    print(json.dumps(actions, indent=2, ensure_ascii=False))
    print(f"\n{len(actions)} keys")
    if write:
        ref.set({"actions": actions}, merge=True)
        print("Written to configuration/main.actions")
    else:
        print("Dry run. Pass --write to save.")


if __name__ == "__main__":
    main()
