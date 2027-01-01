def parse_bindings(raw) -> dict[str, list[dict]]:
    result = {}
    for key, steps in (raw or {}).items():
        if not isinstance(steps, list):
            continue
        valid = [
            {"plugin": s["plugin"], "action": s["action"], "params": s.get("params") or {}}
            for s in steps
            if isinstance(s, dict) and isinstance(s.get("plugin"), str) and isinstance(s.get("action"), str)
        ]
        if valid:
            result[key] = valid
    return result


def describe_changes(old: dict, new: dict) -> list[str]:
    lines = []
    for key in sorted(set(old) | set(new)):
        if old.get(key) == new.get(key):
            continue
        steps = new.get(key)
        summary = ", ".join(f"{s['plugin']}.{s['action']}" for s in steps) if steps else "(removed)"
        lines.append(f"  {key}: {summary}")
    return lines
