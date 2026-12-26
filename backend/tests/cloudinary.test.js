import assert from "node:assert/strict";
import test from "node:test";
import cloudinary, {
  uploadImageDataUrl,
  validateCloudinaryEnv,
} from "../config/cloudinary.js";

const withCloudinaryEnv = async (overrides, fn) => {
  const keys = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  Object.assign(process.env, {
    CLOUDINARY_CLOUD_NAME: "demo-cloud",
    CLOUDINARY_API_KEY: "123456789",
    CLOUDINARY_API_SECRET: "test-secret",
    ...overrides,
  });

  try {
    return await fn();
  } finally {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
};

test("validateCloudinaryEnv throws when required variables are missing", async () => {
  await withCloudinaryEnv({ CLOUDINARY_API_SECRET: "" }, async () => {
    assert.throws(() => validateCloudinaryEnv(), /CLOUDINARY_API_SECRET/);
  });
});

test("uploadImageDataUrl rejects invalid data URLs", async () => {
  await withCloudinaryEnv({}, async () => {
    await assert.rejects(
      () => uploadImageDataUrl("https://example.com/not-a-data-url.png"),
      /valid image base64 dataUrl/,
    );
  });
});

test("uploadImageDataUrl returns secure HTTPS URL from Cloudinary", async () => {
  const origUpload = cloudinary.uploader.upload;
  cloudinary.uploader.upload = async (_dataUrl, options) => {
    assert.equal(options.folder, "automateai/chat/user-1");
    assert.equal(options.resource_type, "image");
    return {
      secure_url: "https://res.cloudinary.com/demo-cloud/image/upload/v1/automateai/chat/user-1/sample.png",
      public_id: "automateai/chat/user-1/sample",
      format: "png",
      width: 1080,
      height: 1080,
    };
  };

  try {
    await withCloudinaryEnv({}, async () => {
      const result = await uploadImageDataUrl("data:image/png;base64,aGVsbG8=", {
        folder: "automateai/chat/user-1",
      });
      assert.equal(
        result.url,
        "https://res.cloudinary.com/demo-cloud/image/upload/v1/automateai/chat/user-1/sample.png",
      );
      assert.equal(result.publicId, "automateai/chat/user-1/sample");
      assert.equal(result.width, 1080);
    });
  } finally {
    cloudinary.uploader.upload = origUpload;
  }
});
