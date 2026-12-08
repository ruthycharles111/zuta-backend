FROM alpine:3.20 AS fetch
ARG PB_VERSION=0.40.6
ARG LITESTREAM_VERSION=0.5.19
# FIX: Hardcode the exact asset name so Render doesn't need to pass it
ARG LITESTREAM_ASSET=litestream-0.5.18-linux-x86_64.tar.gz

RUN apk add --no-cache wget unzip tar

RUN test -n "$PB_VERSION" || (echo "PB_VERSION is empty" && exit 1)
RUN wget -q -O /tmp/pb.zip \
      "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" \
 && unzip /tmp/pb.zip -d /out

RUN test -n "$LITESTREAM_VERSION" || (echo "LITESTREAM_VERSION is empty" && exit 1)
RUN wget -q -O /tmp/litestream.tar.gz \
      "https://github.com/benbjohnson/litestream/releases/download/v${LITESTREAM_VERSION}/${LITESTREAM_ASSET}" \
 && tar -xzf /tmp/litestream.tar.gz -C /out litestream

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata

COPY --from=fetch /out/pocketbase /pb/pocketbase
COPY --from=fetch /out/litestream /usr/local/bin/litestream
COPY litestream.yml /etc/litestream.yml
COPY scripts/entrypoint.sh /entrypoint.sh
COPY pb_migrations /pb/pb_migrations
COPY pb_hooks /pb/pb_hooks

RUN chmod +x /entrypoint.sh /pb/pocketbase /usr/local/bin/litestream
WORKDIR /pb
EXPOSE 8090
ENTRYPOINT ["/entrypoint.sh"]
