from pipal.core.action import ActionPlugin
from pipal.tools.plejd import PlejdTool


class PlejdActions(ActionPlugin):
    name = "plejd"

    def __init__(self, plejd: PlejdTool):
        self._plejd = plejd

    def execute(self, action: str, params: dict):
        if action == "set_dim":
            percent = params.get("percent")
            if not isinstance(percent, (int, float)):
                raise ValueError("set_dim needs a numeric 'percent'")
            self._plejd.set_dim(percent)
        elif action == "off":
            self._plejd.off()
        else:
            raise ValueError(f"unknown action '{action}'")
