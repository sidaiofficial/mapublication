import app from '../server/src/index.js';

// Disable Vercel's built-in bodyParser so Express JSON (including rawBody for
// Razorpay webhooks) and Multer multipart PDF uploads work identically to Node.
export const config = {
  api: {
    bodyParser: false,
  },
};

export default function handler(req, res) {
  return app(req, res);
}
