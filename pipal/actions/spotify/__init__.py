import random
import re

from pipal.core.action import ActionPlugin
from pipal.tools.spotify import SpotifyTool

from .stories import STORIES

_SPOTIFY_ID = re.compile(r"^[A-Za-z0-9]{22}$")


class SpotifyActions(ActionPlugin):
    name = "spotify"

    def __init__(self, spotify: SpotifyTool):
        self._spotify = spotify

    def execute(self, action: str, params: dict):
        if action == "play":
            kind, spotify_id = params.get("kind"), params.get("id")
            if kind not in ("track", "album") or not isinstance(spotify_id, str) or not _SPOTIFY_ID.match(spotify_id):
                raise ValueError(f"play needs kind track|album and a 22-char id, got {params}")
            self._spotify.play(f"https://open.spotify.com/{kind}/{spotify_id}")
        elif action == "story":
            story = random.choice(STORIES)
            print(f"Story: {story['title']}", flush=True)
            self._spotify.play([f"https://open.spotify.com/track/{t}" for t in story["tracks"]])
        elif action == "stop":
            self._spotify.stop_playback()
        else:
            raise ValueError(f"unknown action '{action}'")
