from fastapi import HTTPException


class CodeessHTTPException(HTTPException):
    """Base HTTP exception for Codeess application."""
    status_code: int = 500
    detail: str = "An error occurred"

    def __init__(self):
        super().__init__(status_code=self.status_code, detail=self.detail)


class ObjectAlreadyExistsHTTPException(CodeessHTTPException):
    status_code = 409
    detail = "Object with these parameters already exists"

class UserAlreadyExistsHTTPException(ObjectAlreadyExistsHTTPException):
    status_code = 409
    detail = "User with this email or username already exists"


class ObjectNotFoundHTTPException(CodeessHTTPException):
    status_code = 404
    detail = "Object with these parameters not found"

class ProjectNotFoundHTTPException(ObjectNotFoundHTTPException):
    status_code = 404
    detail = "Project with these parameters not found"

class ModuleNotFoundHTTPException(ObjectNotFoundHTTPException):
    status_code = 404
    detail = "Module with these parameters not found"

class RunNotFoundHTTPException(ObjectNotFoundHTTPException):
    status_code = 404
    detail = "Run with these parameters not found"


class NoFieldsProvidedHTTPException(CodeessHTTPException):
    status_code = 400
    detail = "No fields or incorrect fields provided for update"
