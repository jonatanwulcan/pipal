from .action import ActionPlugin
from .tool import Tool


class Registry:
    def __init__(self, tools: list[Tool] = (), action_plugins: list[ActionPlugin] = ()):
        self._tools = list(tools)
        self._action_plugins: dict[str, ActionPlugin] = {}
        for plugin in action_plugins:
            if plugin.name in self._action_plugins:
                raise ValueError(f"duplicate action plugin '{plugin.name}'")
            self._action_plugins[plugin.name] = plugin

    def start(self) -> None:
        for tool in self._tools:
            tool.start()

    def stop(self) -> None:
        for tool in self._tools:
            tool.stop()

    @property
    def is_busy(self) -> bool:
        return any(t.is_busy for t in self._tools)

    def dispatch(self, binding: dict) -> None:
        name = binding.get("plugin")
        plugin = self._action_plugins.get(name)
        if plugin is None:
            print(f"Core: no action plugin '{name}'", flush=True)
            return
        try:
            plugin.execute(binding.get("action"), binding.get("params") or {})
        except Exception as e:
            print(f"Core: {name}.{binding.get('action')} failed: {e}", flush=True)
