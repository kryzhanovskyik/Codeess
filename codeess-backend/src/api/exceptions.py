from fastapi import HTTPException


class CodeessHTTPException(HTTPException):
    """Base HTTP exception for Codeess application."""
    status_code: int = 500
    detail: str = "An error occurred"

    def __init__(self):
        super().__init__(status_code=self.status_code, detail=self.detail)


class ProjectNotFoundHTTPException(CodeessHTTPException):
    status_code = 404
    detail = "Project with these parameters not found"


class NoFieldsProvidedHTTPException(CodeessHTTPException):
    status_code = 400
    detail = "No fields or incorrect fields provided for update"