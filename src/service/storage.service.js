const ImageKit = require('imagekit');

const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

async function uploadToImageKit({ fileBuffer, fileName, folder = '/products' }) {
  const res = await imagekit.upload({
    file: fileBuffer.toString('base64'),
    fileName,
    folder,
  });
  return res.url; // public URL
}

module.exports = { uploadToImageKit };
