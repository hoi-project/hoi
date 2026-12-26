# The sandbox image: a hub (hoi-node) and the pentest harness (hoi-sim) in one small container.
# Build from the core/ directory so the Cargo workspace is the context:
#     docker build -f sandbox/Dockerfile -t hoi-sandbox core
# The hoi-sandbox script does this for you.
FROM rust:1.100-slim-bookworm@sha256:7c7d4eb4d05b7781187a327809466cfddf29753f6defdc3d19a0e291951b7a37 AS build
WORKDIR /src
COPY . .
RUN cargo build --release --locked -p hoi-node -p hoi-sim

FROM debian:bookworm-slim@sha256:8fc23199a66929a35c183c2592c022cd5a99f07fd512fc0e1b9cee4b7329fe2c
# A non-root user; the sandbox containers also drop all capabilities and run read-only.
RUN useradd --system --home-dir /data --shell /usr/sbin/nologin hoi && mkdir -p /data && chown hoi /data
COPY --from=build /src/target/release/hoi-node /usr/local/bin/hoi-node
COPY --from=build /src/target/release/hoi-sim  /usr/local/bin/hoi-sim
USER hoi
WORKDIR /data
VOLUME /data
EXPOSE 7842
# No default entrypoint command: the hub runs `hoi-node …`, agents run `hoi-sim agent …`.
ENTRYPOINT []
