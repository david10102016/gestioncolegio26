require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const cors = require('cors');
const app = express();

const PORT = process.env.PORT || 4000;

if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.warn('Warning: CLOUDINARY_* env vars are not fully set. Proxy will fail without them.');
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// CORS: allow origin defined via env or allow all for public hosting (set in prod)
const allowedOrigin = process.env.ALLOWED_ORIGIN || '*';
app.use(cors({ origin: allowedOrigin }));
app.use(morgan('tiny'));

// Health
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Proxy PDF by public_id (raw resource)
// Usage: /api/proxy/pdf?public_id=folder/name
app.get('/api/proxy/pdf', async (req, res) => {
  const publicId = req.query.public_id;
  if (!publicId) return res.status(400).json({ error: 'missing public_id' });

  try {
    // Fetch resource metadata via Admin API (raw resource)
    const info = await cloudinary.api.resource(publicId, { resource_type: 'raw' });
    const url = info.secure_url || info.url;
    if (!url) return res.status(404).json({ error: 'resource has no url' });

    // Only allow Cloudinary URLs to be proxied (basic safety)
    if (!url.includes('res.cloudinary.com') && !url.includes('cloudinary.com')) {
      return res.status(403).json({ error: 'forbidden_resource' });
    }

    // Stream the file from the resolved URL to the client
    const resp = await axios.get(url, { responseType: 'stream' });

    // Forward headers
    res.setHeader('content-type', resp.headers['content-type'] || 'application/octet-stream');
    if (resp.headers['content-length']) res.setHeader('content-length', resp.headers['content-length']);

    // Prefer publicId as filename
    let filename = publicId.split('/').pop() || 'download';
    res.setHeader('content-disposition', `inline; filename="${filename}"`);

    resp.data.pipe(res);
  } catch (err) {
    console.error('proxy error', err && err.response && err.response.data ? err.response.data : err.message);
    // If Cloudinary returned an error with http_code, forward it
    if (err && err.http_code) return res.status(err.http_code).json({ error: err.message });
    return res.status(500).json({ error: 'proxy_error', detail: (err && err.message) || err });
  }
});

app.listen(PORT, () => {
  console.log('Proxy server running on port', PORT);
});
