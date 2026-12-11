FROM python:3.13-slim
WORKDIR /atlas
COPY backend/requirements.txt /atlas/backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend /atlas/backend
COPY data /atlas/data
RUN useradd --system --uid 10001 atlas && mkdir -p /atlas/backend/.runtime && chown -R atlas:atlas /atlas
USER atlas
EXPOSE 8000
CMD ["uvicorn", "backend.app:app", "--host", "0.0.0.0", "--port", "8000"]
