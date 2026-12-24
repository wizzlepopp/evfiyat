# Küçük boyutlu resmi Python imajı
FROM python:3.12-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1

# Önce bağımlılıklar: kod değişince bu katman yeniden kurulmaz
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .
COPY templates/ templates/
COPY static/ static/

# Güvenlik için root olmayan kullanıcı
RUN useradd --no-create-home uygulama
USER uygulama

EXPOSE 8000

# Bulut platformu PORT değişkeni verirse onu, vermezse 8000'i kullan
CMD ["sh", "-c", "exec gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 2 app:app"]
