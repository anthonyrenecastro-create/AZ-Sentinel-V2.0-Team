FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/root/.cargo/bin:${PATH}"

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    git \
    pkg-config \
    && rm -rf /var/lib/apt/lists/* \
    && curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal

COPY requirements-dev.txt /app/requirements-dev.txt
RUN python -m pip install --upgrade pip && python -m pip install -r /app/requirements-dev.txt

# Build the Rust engine into a wheel and install it (maturin develop needs a venv; build+install is container-safe)
COPY rust /app/rust
RUN cd /app/rust && maturin build --release --out /tmp/wheels && python -m pip install /tmp/wheels/phase_lock_core-*.whl && rm -rf /tmp/wheels

COPY gateway /app/gateway
COPY README.md /app/README.md

EXPOSE 8000
CMD ["uvicorn", "gateway.main:app", "--host", "0.0.0.0", "--port", "8000"]
