def parse_bindings(raw) -> dict[str, dict]:
    result = {}
    for key, binding in (raw or {}).items():
        if isinstance(binding, dict) and isinstance(binding.get("plugin"), str) and isinstance(binding.get("action"), str):
            result[key] = {"plugin": binding["plugin"], "action": binding["action"], "params": binding.get("params") or {}}
    return result


def describe_changes(old: dict, new: dict) -> list[str]:
    lines = []
    for key in sorted(set(old) | set(new)):
        if old.get(key) == new.get(key):
            continue
        binding = new.get(key)
        summary = f"{binding['plugin']}.{binding['action']}" if binding else "(removed)"
        lines.append(f"  {key}: {summary}")
    return lines
