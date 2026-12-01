/// <reference path="../pb_data/types.d.ts" />

onBootstrap((e) => {
  // ✅ MUST be called FIRST. Touching e.app before this = segfault.
  e.next();

  // Now e.app and e.app.settings() are safe to use.
  try {
    const bucket = $os.getenv("S3_BUCKET");
    if (!bucket) return;

    const settings = e.app.settings();
    settings.s3.enabled        = true;
    settings.s3.bucket         = bucket;
    settings.s3.region         = $os.getenv("S3_REGION")    || "us-east-1";
    settings.s3.endpoint       = $os.getenv("S3_ENDPOINT");
    settings.s3.accessKey      = $os.getenv("S3_ACCESS_KEY");
    settings.s3.secret         = $os.getenv("S3_SECRET");
    settings.s3.forcePathStyle = true;

    e.app.save(settings);
  } catch (err) {
    // Do not re-throw – a settings save failure must not kill the process.
    console.error("S3 bootstrap configuration failed:", err);
  }
});
