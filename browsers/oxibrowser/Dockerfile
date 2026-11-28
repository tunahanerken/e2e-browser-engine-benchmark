FROM debian:bookworm-slim AS builder

ENV DEBIAN_FRONTEND=noninteractive
ENV PATH="/root/.cargo/bin:${PATH}"

RUN printf 'Acquire::ForceIPv4 "true";\nAcquire::Retries "6";\nAcquire::http::Timeout "30";\n' > /etc/apt/apt.conf.d/99network-resilience \
    && apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    git \
    cmake \
    pkg-config \
    ca-certificates \
    libfontconfig1-dev \
    libfreetype-dev \
    libexpat1-dev \
    && rm -rf /var/lib/apt/lists/*

RUN curl -4 --retry 5 --retry-delay 3 --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --profile minimal --default-toolchain stable

RUN apt-get update && apt-get install -y --no-install-recommends python3 \
    && rm -rf /var/lib/apt/lists/*

RUN (apt-get update && apt-get install -y --no-install-recommends libclang-dev) \
    || (sleep 5 && apt-get update && apt-get install -y --fix-missing --no-install-recommends libclang-dev) \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/oxibrowser
RUN git clone --depth 1 --branch v0.28.0 https://github.com/project-oxi/oxibrowser.git . \
    && cargo build --release --features browser -p oxibrowser

FROM debian:bookworm-slim

COPY --from=builder /usr/src/oxibrowser/target/release/oxibrowser /usr/local/bin/oxibrowser

ENV DEBIAN_FRONTEND=noninteractive
RUN printf 'Acquire::ForceIPv4 "true";\nAcquire::Retries "6";\nAcquire::http::Timeout "30";\n' > /etc/apt/apt.conf.d/99network-resilience \
    && apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libfontconfig1 \
    libfreetype6 \
    libexpat1 \
    fonts-dejavu-core \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

EXPOSE 9222
ENTRYPOINT ["/usr/local/bin/oxibrowser"]
CMD ["serve"]
