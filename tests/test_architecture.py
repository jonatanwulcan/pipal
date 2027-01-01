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


def plugin_units() -> dict[str, list[pathlib.Path]]:
    units = {}
    for child in sorted((PKG / "plugins").iterdir()):
        if child.name.startswith(("_", ".")):
            continue
        if child.is_dir():
            units[child.name] = sorted(child.rglob("*.py"))
        elif child.suffix == ".py":
            units[child.stem] = [child]
    return units


class ArchitectureTest(unittest.TestCase):
    def test_finds_plugins(self):
        self.assertTrue({"spotify", "plejd", "facetime"} <= set(plugin_units()))

    def test_core_does_not_depend_on_plugins_or_main(self):
        for path in (PKG / "core").rglob("*.py"):
            for name in imports_of(path):
                self.assertFalse(within(name, "pipal.plugins"), f"{path.relative_to(ROOT)} imports {name}")
                self.assertFalse(within(name, "pipal.main"), f"{path.relative_to(ROOT)} imports {name}")

    def test_plugins_depend_only_on_core_and_themselves(self):
        for unit, files in plugin_units().items():
            for path in files:
                for name in imports_of(path):
                    if not within(name, "pipal"):
                        continue
                    allowed = within(name, "pipal.core") or within(name, f"pipal.plugins.{unit}") or name in (
                        "pipal", "pipal.plugins",
                    )
                    self.assertTrue(allowed, f"plugin '{unit}' ({path.relative_to(ROOT)}) imports {name}")

    def test_import_resolution(self):
        self.assertIn("pipal.core.plugin", imports_of(PKG / "core" / "registry.py"))
        self.assertIn("pipal.plugins.spotify.sonos", imports_of(PKG / "plugins" / "spotify" / "__init__.py"))

if __name__ == "__main__":
    unittest.main()
