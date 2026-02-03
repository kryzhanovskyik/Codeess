from abc import ABC, abstractmethod
from typing import Any


class ASTNode(ABC):
    pass

class Expression(ASTNode):
    @abstractmethod
    def eval(self, runtime) -> Any:
        pass

class Statement(ASTNode):
    @abstractmethod
    def execute(self, runtime):
        pass