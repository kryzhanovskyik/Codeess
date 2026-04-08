class CodeessException(Exception):
    """Base exception for Codeess application."""
    detail = "An error occurred"

    def __init__(self, *args, **kwargs):
        super().__init__(self.detail, *args, **kwargs)


class ObjectAlreadyExistsException(CodeessException):
    detail = "Object with these parameters already exists"

class UserAlreadyExistsException(ObjectAlreadyExistsException):
    detail = "User with this email already exists"


class ObjectNotFoundException(CodeessException):
    detail = "Object with these parameters not found"

class ProjectNotFoundException(CodeessException):
    detail = "Project with these parameters not found"

class ModuleNotFoundException(CodeessException):
    detail = "Module with these parameters not found"

class RunNotFoundException(CodeessException):
    detail = "Run with these parameters not found"


class NoFieldsProvidedException(CodeessException):
    detail = "No fields or incorrect fields provided for update"
