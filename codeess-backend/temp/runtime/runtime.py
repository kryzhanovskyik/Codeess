class Runtime:
    def __init__(self):
        self.variables: dict[str, object] = {}
        self.output: list[str] = []