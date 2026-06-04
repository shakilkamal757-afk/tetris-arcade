# Use an official lightweight Python runtime as a base image
FROM python:3.10-slim

# Set working directory inside the container
WORKDIR /app

# Copy dependency files first to utilize Docker build cache
COPY requirements.txt .

# Install dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy all application assets to the working container directory
COPY . .

# Expose the application port
EXPOSE 5000

# Set environment variable to tell Flask we are in production
ENV PORT=5000
ENV FLASK_ENV=production

# Run the application using gunicorn for production safety
CMD ["gunicorn", "-w", "1", "-b", "0.0.0.0:5000", "app:app"]
