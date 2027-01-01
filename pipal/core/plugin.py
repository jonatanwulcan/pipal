import os
from abc import ABC, abstractmethod

CREDENTIALS_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class Plugin(ABC):
    name: str

    is_busy: bool = False

    def start(self) -> None:
        pass

    def stop(self) -> None:
        pass

    @abstractmethod
    def execute(self, action: str, params: dict) -> None:
        pass
