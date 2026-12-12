# The sandbox image: a hub (hoi-node) and the pentest harness (hoi-sim) in one small container.
# Build from the core/ directory so the Cargo workspace is the context:
#     docker build -f sandbox/Dockerfile -t hoi-sandbox core
# The hoi-sandbox script does this for you.
FROM rust:1.100-slim-bookworm@sha256:e7e97f5b70b6b2ddad4aa07a235d2cf56863618ea254483aebf9e93fbac6f3bc AS build
WORKDIR /src
COPY . .
RUN cargo build --release --locked -p hoi-node -p hoi-sim

FROM debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e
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
