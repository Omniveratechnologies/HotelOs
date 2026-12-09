import test from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests_32chars";
process.env.MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/hotelos_test";

const { normalizeVideoLink } = await import("./services/content.service.js");
const { presignUploadBodySchema, updateVideoSlotBodySchema } =
  await import("./schemas.js");

test("video links are normalized to safe embeddable sources", () => {
  assert.deepEqual(normalizeVideoLink("https://youtu.be/abc123XYZ"), {
    kind: "youtube",
    src: "https://www.youtube-nocookie.com/embed/abc123XYZ",
  });
  assert.deepEqual(
    normalizeVideoLink("https://www.youtube.com/watch?v=abc123XYZ"),
    {
      kind: "youtube",
      src: "https://www.youtube-nocookie.com/embed/abc123XYZ",
    },
  );
  assert.deepEqual(normalizeVideoLink("https://vimeo.com/123456789"), {
    kind: "vimeo",
    src: "https://player.vimeo.com/video/123456789",
  });
  assert.deepEqual(normalizeVideoLink("https://cdn.example.com/tour.mp4"), {
    kind: "mp4",
    src: "https://cdn.example.com/tour.mp4",
  });
  assert.throws(() => normalizeVideoLink("http://example.com/tour.mp4"));
  assert.throws(() => normalizeVideoLink("javascript:alert(1)"));
  assert.throws(() => normalizeVideoLink("https://example.com/page"));
});

test("video upload requests only allow mp4/webm up to 250 MB", () => {
  const base = {
    slot: "home",
    fileName: "tour.mp4",
    contentType: "video/mp4",
    size: 1024,
  };
  assert.equal(presignUploadBodySchema.safeParse(base).success, true);
  assert.equal(
    presignUploadBodySchema.safeParse({ ...base, contentType: "image/png" })
      .success,
    false,
  );
  assert.equal(
    presignUploadBodySchema.safeParse({
      ...base,
      size: 250 * 1024 * 1024 + 1,
    }).success,
    false,
  );
  assert.equal(
    updateVideoSlotBodySchema.safeParse({ slot: "home", mode: "LINK" }).success,
    false,
  );
});
