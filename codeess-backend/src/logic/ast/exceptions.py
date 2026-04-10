class BreakSignal(BaseException):
    pass

class ContinueSignal(BaseException):
    pass


class ReturnSignal(BaseException):
    def __init__(self, value):
        self.value = value