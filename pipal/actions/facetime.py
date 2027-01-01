from pipal.core.action import ActionPlugin
from pipal.tools.facetime import FacetimeTool
from pipal.tools.plejd import PlejdTool
from pipal.tools.spotify import SpotifyTool


class FacetimeActions(ActionPlugin):
    name = "facetime"

    def __init__(self, facetime: FacetimeTool, plejd: PlejdTool, spotify: SpotifyTool):
        self._facetime = facetime
        self._plejd = plejd
        self._spotify = spotify

    def execute(self, action: str, params: dict):
        if action != "call":
            raise ValueError(f"unknown action '{action}'")
        contact = params.get("contact")
        if not isinstance(contact, str) or not contact:
            raise ValueError("call needs a 'contact'")
        self._facetime.call(contact)
        self._plejd.set_dim(100)
        self._spotify.stop_playback()
