const cloudinary = require("../config/cloudinary");

const uploadImage = (buffer, folder = "wellness-clinic") =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ width: 800, crop: "limit" }],
      },
      (err, result) =>
        err
          ? reject(err)
          : resolve({ url: result.secure_url, publicId: result.public_id }),
    );
    stream.end(buffer);
  });

module.exports = { uploadImage };
