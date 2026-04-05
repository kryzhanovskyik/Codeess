class CodeessException(Exception):
    """Base exception for Codeess application."""
    detail = "An error occurred"

    def __init__(self, *args, **kwargs):
        super().__init__(self.detail, *args, **kwargs)


class ObjectAlreadyExistsException(CodeessException):
    detail = "Object with these parameters already exists"


class UserAlreadyExistsException(ObjectAlreadyExistsException):
    detail = "User with this email already exists"
