FROM python:3.12.3


ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    POETRY_HOME="/opt/poetry" \
    POETRY_VIRTUALENVS_CREATE=false \
    POETRY_NO_INTERACTION=1

ENV PATH="$POETRY_HOME/bin:$PATH"


RUN pip install poetry


WORKDIR /app


COPY pyproject.toml poetry.lock* ./


RUN poetry install --no-root --no-directory


COPY . .


#CMD ["poetry", "run", "python", "src/backend/main.py"]
#CMD alembic upgrade head; poetry run python src/backend/main.py
CMD ["sh", "-c", "alembic upgrade head && uvicorn src.main:app --host 0.0.0.0 --port 8000"]