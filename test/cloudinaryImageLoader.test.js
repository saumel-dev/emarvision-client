import assert from "node:assert/strict";
import test from "node:test";
import { canTransformCloudinaryImage, cloudinaryImageLoader } from "../src/app/lib/cloudinaryImageLoader.js";

const publicImage = "https://res.cloudinary.com/demo/image/upload/v1234567890/catalog/cover.jpg";

test("Cloudinary loader adds automatic format/quality and a no-upscale width limit", () => {
  assert.equal(canTransformCloudinaryImage(publicImage), true);
  assert.equal(
    cloudinaryImageLoader({ src: publicImage, width: 640, quality: 75 }),
    "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1234567890/catalog/cover.jpg",
  );
});

test("local, non-Cloudinary, signed, authenticated, and already-transformed URLs are left unchanged", () => {
  const unchanged = [
    "/assets/product-cover.svg",
    "https://images.example.com/cover.jpg",
    "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_320/v1234567890/cover.jpg",
    "https://res.cloudinary.com/demo/image/upload/authenticated/s--signed--/v1234567890/private.pdf",
    "https://res.cloudinary.com/demo/image/upload/v1234567890/cover.jpg?signature=secret&expires=123",
    "https://res.cloudinary.com.evil.example/demo/image/upload/v1234567890/cover.jpg",
  ];

  for (const src of unchanged) {
    assert.equal(canTransformCloudinaryImage(src), false, src);
    assert.equal(cloudinaryImageLoader({ src, width: 640 }), src, src);
  }
});
