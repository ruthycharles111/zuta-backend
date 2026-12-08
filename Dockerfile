FROM alpine:3.20 AS fetch

RUN apk add --no-cache wget unzip tar

# 1. Download PocketBase v0.40.6 (Hardcoded URL)
RUN wget -q -O /tmp/pb.zip \
      "https://github.com/pocketbase/pocketbase/releases/download/v0.40.6/pocketbase_0.40.6_linux_amd64.zip" \
 && unzip /tmp/pb.zip -d /out

# 2. Download Litestream v0.5.19 (Hardcoded URL - NO VARIABLES)
RUN wget -q -O /tmp/litestream.tar.gz \
      "https://github.com/benbjohnson/litestream/releases/download/v0.5.19/litestream-0.5.19-linux-x86_64.tar.gz" \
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
