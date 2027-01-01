import ast
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PKG = ROOT / "pipal"


def module_name(path: pathlib.Path) -> str:
    parts = list(path.relative_to(ROOT).with_suffix("").parts)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def imports_of(path: pathlib.Path) -> set[str]:
    tree = ast.parse(path.read_text(), filename=str(path))
    package = module_name(path).split(".")
    if path.name != "__init__.py":
        package = package[:-1]
    found = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            found.update(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            if node.level:
                base = package[: len(package) - (node.level - 1)]
                module = ".".join(base + ([node.module] if node.module else []))
            else:
                module = node.module or ""
            found.add(module)
            found.update(f"{module}.{alias.name}" for alias in node.names)
    return found


def within(name: str, prefix: str) -> bool:
    return name == prefix or name.startswith(prefix + ".")


def units(layer: str) -> dict[str, list[pathlib.Path]]:
    found = {}
    for child in sorted((PKG / layer).iterdir()):
        if child.name.startswith(("_", ".")):
            continue
        if child.is_dir():
            found[child.name] = sorted(child.rglob("*.py"))
        elif child.suffix == ".py":
            found[child.stem] = [child]
    return found


class ArchitectureTest(unittest.TestCase):
    def test_finds_units(self):
        self.assertTrue({"spotify", "plejd", "facetime"} <= set(units("tools")))
        self.assertTrue({"spotify", "plejd", "facetime"} <= set(units("actions")))

    def test_core_depends_on_nothing_above_it(self):
        for path in (PKG / "core").rglob("*.py"):
            for name in imports_of(path):
                for forbidden in ("pipal.tools", "pipal.actions", "pipal.main"):
                    self.assertFalse(within(name, forbidden), f"{path.relative_to(ROOT)} imports {name}")

    def test_tools_depend_only_on_core_and_themselves(self):
        for unit, files in units("tools").items():
            for path in files:
                for name in imports_of(path):
                    if not within(name, "pipal"):
                        continue
                    allowed = within(name, "pipal.core") or within(name, f"pipal.tools.{unit}") or name in ("pipal", "pipal.tools")
                    self.assertTrue(allowed, f"tool '{unit}' ({path.relative_to(ROOT)}) imports {name}")

    def test_actions_depend_only_on_core_tools_and_themselves(self):
        for unit, files in units("actions").items():
            for path in files:
                for name in imports_of(path):
                    if not within(name, "pipal"):
                        continue
                    allowed = (
                        within(name, "pipal.core")
                        or within(name, "pipal.tools")
                        or within(name, f"pipal.actions.{unit}")
                        or name in ("pipal", "pipal.actions")
                    )
                    self.assertTrue(allowed, f"action '{unit}' ({path.relative_to(ROOT)}) imports {name}")

    def test_import_resolution(self):
        self.assertIn("pipal.core.action", imports_of(PKG / "core" / "registry.py"))
        self.assertIn("pipal.actions.spotify.stories", imports_of(PKG / "actions" / "spotify" / "__init__.py"))


if __name__ == "__main__":
    unittest.main()
