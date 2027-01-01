from .plugin import Plugin


class PluginRegistry:
    def __init__(self, plugins: list[Plugin] = ()):
        self._plugins: dict[str, Plugin] = {}
        for plugin in plugins:
            self.register(plugin)

    def register(self, plugin: Plugin) -> None:
        if plugin.name in self._plugins:
            raise ValueError(f"duplicate plugin '{plugin.name}'")
        self._plugins[plugin.name] = plugin

    def start(self) -> None:
        for plugin in self._plugins.values():
            plugin.start()

    def stop(self) -> None:
        for plugin in self._plugins.values():
            plugin.stop()

    @property
    def is_busy(self) -> bool:
        return any(p.is_busy for p in self._plugins.values())

    def dispatch(self, step: dict) -> None:
        name = step.get("plugin")
        plugin = self._plugins.get(name)
        if plugin is None:
            print(f"Core: no plugin '{name}' (step skipped)", flush=True)
            return
        try:
            plugin.execute(step.get("action"), step.get("params") or {})
        except Exception as e:
            print(f"Core: {name}.{step.get('action')} failed: {e}", flush=True)
