# syntax=docker/dockerfile:1

FROM ubuntu:22.04

# Install app dependencies
RUN apt-get update && \
    apt-get install -y python3 python3-pip gunicorn ffmpeg

COPY requirements.txt /

COPY tiny.en.pt /root/.cache/whisper/tiny.en.pt 

# Install Python dependencies with USTC mirror
RUN pip install --no-cache-dir -i https://pypi.mirrors.ustc.edu.cn/simple/ -r /requirements.txt

COPY chatapp /chatapp
COPY whisper /chatapp/whisper
COPY chatbot.py /chatapp
COPY whisper.py /chatapp/whisper.py
COPY Qwen /chatapp/Qwen

# Expose port for the app
EXPOSE 8005

# Set working directory for the app
WORKDIR /chatapp

# Start the app with Gunicorn and Uvicorn worker
CMD ["gunicorn", "-w", "4", "-k", "uvicorn.workers.UvicornWorker", "app:app", "--bind", "0.0.0.0:8005"]
