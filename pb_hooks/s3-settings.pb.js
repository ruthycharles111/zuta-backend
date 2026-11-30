/// <reference path="../pb_data/types.d.ts" />

onBootstrap((e) => {
  e.next();

  const bucket = $os.getenv("S3_BUCKET");
  if (!bucket) return;

  const settings = e.app.settings();
  settings.s3.enabled = true;
  settings.s3.bucket = bucket;
  settings.s3.region = $os.getenv("S3_REGION") || "us-east-1";
  settings.s3.endpoint = $os.getenv("S3_ENDPOINT");
  settings.s3.accessKey = $os.getenv("S3_ACCESS_KEY");
  settings.s3.secret = $os.getenv("S3_SECRET");
  settings.s3.forcePathStyle = true;

  e.app.save(settings);
});
