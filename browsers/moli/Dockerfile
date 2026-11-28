FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
RUN printf 'Acquire::ForceIPv4 "true";\nAcquire::Retries "6";\n' > /etc/apt/apt.conf.d/99network-resilience \
    && apt-get update && apt-get install -y --no-install-recommends curl ca-certificates tar gzip \
    && ARCH="$(dpkg --print-architecture)" \
    && if [ "$ARCH" = "arm64" ]; then TARGET="aarch64-unknown-linux-gnu"; else TARGET="x86_64-unknown-linux-gnu"; fi \
    && curl -4 --retry 5 --retry-delay 3 -fsSL "https://github.com/lexmount/moli/releases/download/v1.1.28/moli-${TARGET}.tar.gz" -o /tmp/moli.tar.gz \
    && tar -xzf /tmp/moli.tar.gz -C /tmp \
    && find /tmp -maxdepth 3 -type f -name moli -exec mv {} /usr/local/bin/moli \; \
    && chmod +x /usr/local/bin/moli \
    && rm -rf /tmp/moli* /var/lib/apt/lists/*

RUN apt-get update && apt-get install -y --no-install-recommends \
    libfontconfig1 \
    fonts-dejavu-core \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

EXPOSE 9222
ENTRYPOINT ["/usr/local/bin/moli"]
CMD ["serve", "--layout"]
