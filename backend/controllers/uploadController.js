const asyncHandler = require("../utils/asyncHandler");

exports.createUploadIntent = asyncHandler(async (req, res) => {
  const { fileName = "upload", type = "image" } = req.body;
  res.status(201).json({
    provider: process.env.CLOUDINARY_CLOUD_NAME ? "cloudinary" : "simulation",
    uploadId: `UP-${Date.now().toString(36).toUpperCase()}`,
    fileName,
    type,
    url: `https://storage.agriconnect.local/${type}/${encodeURIComponent(fileName)}`,
    fields: {
      folder: "agriconnect",
      resource_type: type === "video" || type === "voice" ? "video" : "image",
    },
  });
});
