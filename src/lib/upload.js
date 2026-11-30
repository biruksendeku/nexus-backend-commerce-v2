import cloudinary from "../config/storage/cloudinary.js";
import { BadRequestError } from "./errors.js";

const MAX_IMAGES = Number(process.env.MAX_IMAGE_LIMIT || 5);
const MAX_IMAGE_BYTES = Number(process.env.MAX_IMAGE_SIZE || 5) * 1024 * 1024;

/**
 * Validate and upload browser File objects to Cloudinary.
 * Returns an array of `{ url, public_id }` objects (the shape stored on products).
 */
export async function uploadProductImages(files = []) {
  if (!Array.isArray(files) || files.length === 0) {
    throw new BadRequestError("At least one product image is required");
  }

  if (files.length > MAX_IMAGES) {
    throw new BadRequestError(`Max ${MAX_IMAGES} images allowed`);
  }

  for (const file of files) {
    if (!file?.type?.startsWith("image/")) {
      throw new BadRequestError("Not an image! Please upload an image.");
    }

    if (file.size > MAX_IMAGE_BYTES) {
      throw new BadRequestError(
        `Each image must be smaller than ${MAX_IMAGE_BYTES / 1024 / 1024}MB`,
      );
    }
  }

  const results = await Promise.allSettled(
    files.map(async (file) => {
      const buffer = Buffer.from(await file.arrayBuffer());

      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: process.env.CLOUDINARY_FOLDER_NAME,
            resource_type: "image",
          },
          (error, result) => (error ? reject(error) : resolve(result)),
        );

        stream.end(buffer);
      });
    }),
  );

  const failed = results.filter((result) => result.status === "rejected");
  const succeeded = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);

  if (failed.length > 0) {
    await destroyImages(succeeded.map((image) => image.public_id));
    throw new Error(`Upload failed: ${failed[0].reason?.message || "unknown error"}`);
  }

  return succeeded.map((image) => ({
    url: image.secure_url,
    public_id: image.public_id,
  }));
}

export async function destroyImages(publicIds = []) {
  await Promise.allSettled(
    publicIds.filter(Boolean).map((publicId) => cloudinary.uploader.destroy(publicId)),
  );
}
