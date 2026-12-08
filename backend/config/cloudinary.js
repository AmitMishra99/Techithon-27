import { v2 as cloudinary } from "cloudinary";

let isConfigured = false;

export const isCloudinaryConfigured = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  return Boolean(cloudName && apiKey && apiSecret);
};

export const getCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
      api_key: process.env.CLOUDINARY_API_KEY.trim(),
      api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
      secure: true,
    });
    isConfigured = true;
  }

  return cloudinary;
};

export const uploadSponsorLogoFile = async (filePath, publicId) => {
  const client = getCloudinary();
  if (!client) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env."
    );
  }

  const result = await client.uploader.upload(filePath, {
    folder: "techithon-27/sponsors",
    public_id: publicId,
    overwrite: true,
    resource_type: "image",
  });

  return {
    imageUrl: result.secure_url,
    imagePublicId: result.public_id,
  };
};

export const uploadSponsorLogoBuffer = async (buffer, publicId) => {
  const client = getCloudinary();
  if (!client) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env."
    );
  }

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder: "techithon-27/sponsors",
        public_id: publicId,
        overwrite: true,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed"));
          return;
        }
        resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
};
