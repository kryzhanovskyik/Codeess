class CodeessHTTPException(Exception):
    """Base HTTP exception for Codeess application."""
    status_code: int = 500
    detail: str = "An error occurred"


class ProjectNotFoundHTTPException(CodeessHTTPException):
    status_code = 404
    detail = "Project with these parameters not found"