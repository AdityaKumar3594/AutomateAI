import { v2 as cloudinary } from "cloudinary";

export const validateCloudinaryEnv = () => {
  const missing = [];
  if (!process.env.CLOUDINARY_CLOUD_NAME) missing.push("CLOUDINARY_CLOUD_NAME");
  if (!process.env.CLOUDINARY_API_KEY) missing.push("CLOUDINARY_API_KEY");
  if (!process.env.CLOUDINARY_API_SECRET) missing.push("CLOUDINARY_API_SECRET");

  if (missing.length > 0) {
    throw new Error(
      `Missing Cloudinary environment variables: ${missing.join(", ")}`,
    );
  }
};

export const configureCloudinary = () => {
  validateCloudinaryEnv();
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
};

export const uploadImageDataUrl = async (dataUrl, { folder = "automateai/chat", publicId } = {}) => {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
    throw new Error("A valid image base64 dataUrl is required");
  }

  const client = configureCloudinary();
  const result = await client.uploader.upload(dataUrl, {
    folder,
    resource_type: "image",
    ...(publicId ? { public_id: publicId } : {}),
  });

  if (!result?.secure_url) {
    throw new Error("Cloudinary upload did not return a secure_url");
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
  };
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return null;
  const client = configureCloudinary();
  return client.uploader.destroy(publicId, { resource_type: "image" });
};

export default cloudinary;
