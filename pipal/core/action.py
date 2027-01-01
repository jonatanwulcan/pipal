from abc import ABC, abstractmethod


class ActionPlugin(ABC):
    name: str

    @abstractmethod
    def execute(self, action: str, params: dict) -> None:
        pass
