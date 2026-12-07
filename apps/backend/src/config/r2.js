import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "./env.js";

/**
 * Cloudflare R2 is S3-compatible. Two logical buckets share one account:
 * - private: guest IDs, documents, check-in files (presigned URLs only)
 * - public: marketing videos served from R2_PUBLIC_BASE_URL
 */
const client = new S3Client({
  region: "auto",
  endpoint: `https://${env.r2.accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.r2.accessKeyId,
    secretAccessKey: env.r2.secretAccessKey,
  },
});

export const R2_BUCKET = env.r2.bucketName;

// Default to private so existing callers never accidentally expose guest data.
function bucketFor(scope) {
  return scope === "public" ? env.r2.publicBucketName : env.r2.bucketName;
}

function assertBucket(scope) {
  const bucket = bucketFor(scope);
  if (!bucket) {
    const err = new Error(
      scope === "public"
        ? "R2_PUBLIC_BUCKET_NAME is not configured"
        : "R2_BUCKET_NAME is not configured",
    );
    err.code = "R2_BUCKET_NOT_CONFIGURED";
    throw err;
  }
  return bucket;
}

/** Presigned upload URL. Callers must pass scope:"public" for marketing videos. */
export async function generateUploadUrl(
  key,
  { contentType, expiresIn, scope = "private" } = {},
) {
  const command = new PutObjectCommand({
    Bucket: assertBucket(scope),
    Key: key,
    ...(contentType ? { ContentType: contentType } : {}),
  });

  return getSignedUrl(client, command, {
    expiresIn: expiresIn || env.r2.urlTtlSeconds,
  });
}

/** Presigned download URL. Guest/docs callers must stay on the private scope. */
export async function generateDownloadUrl(
  key,
  { expiresIn, scope = "private" } = {},
) {
  const command = new GetObjectCommand({
    Bucket: assertBucket(scope),
    Key: key,
  });

  return getSignedUrl(client, command, {
    expiresIn: expiresIn || env.r2.urlTtlSeconds,
  });
}

/** Direct server-side put, used for small images that need a stable public URL. */
export async function putObject(
  key,
  body,
  { contentType, scope = "private" } = {},
) {
  const command = new PutObjectCommand({
    Bucket: assertBucket(scope),
    Key: key,
    Body: body,
    ...(contentType ? { ContentType: contentType } : {}),
  });
  await client.send(command);
  return publicObjectUrl(key);
}

export async function objectExists(key, { scope = "private" } = {}) {
  try {
    const result = await client.send(
      new HeadObjectCommand({ Bucket: assertBucket(scope), Key: key }),
    );
    return {
      exists: true,
      contentType: result.ContentType || "",
      size: Number(result.ContentLength || 0),
    };
  } catch (err) {
    if (err.name === "NotFound" || err.$metadata?.httpStatusCode === 404) {
      return { exists: false, contentType: "", size: 0 };
    }
    throw err;
  }
}

export async function deleteObject(key, { scope = "private" } = {}) {
  await client.send(
    new DeleteObjectCommand({ Bucket: assertBucket(scope), Key: key }),
  );
}

/** Best-effort deletion of R2 objects referenced by their keys. */
export async function deleteObjects(keys, { scope = "private" } = {}) {
  const bucket = assertBucket(scope);
  await Promise.allSettled(
    (keys || []).map((key) =>
      client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })),
    ),
  );
}

/** Used by the guest-doc exposure migration to copy objects between buckets. */
export async function copyObject(
  key,
  { from = "public", to = "private" } = {},
) {
  const source = `${assertBucket(from)}/${key}`;
  await client.send(
    new CopyObjectCommand({
      Bucket: assertBucket(to),
      Key: key,
      CopySource: encodeURIComponent(source).replace(/%2F/g, "/"),
    }),
  );
}

/** Public playback URL for uploaded marketing videos only. */
export function publicObjectUrl(key) {
  if (!env.r2.publicBaseUrl) return null;
  return `${env.r2.publicBaseUrl}/${String(key).replace(/^\/+/, "")}`;
}
