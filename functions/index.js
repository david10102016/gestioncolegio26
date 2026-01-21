const functions = require('firebase-functions');
const express = require('express');
const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const morgan = require('morgan');
const cors = require('cors');

const app = express();
app.use(cors({ origin: true }));
app.use(morgan('tiny'));

// Configure Cloudinary from env or functions config
const cfg = (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) ? {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
} : (functions.config().cloudinary || {});

cloudinary.config(cfg);

app.get('/proxy/pdf', async (req, res) => {
  const publicId = req.query.public_id;
  if (!publicId) return res.status(400).json({ error: 'missing public_id' });

  try {
    const info = await cloudinary.api.resource(publicId, { resource_type: 'raw' });
    const url = info.secure_url || info.url;
    if (!url) return res.status(404).json({ error: 'resource has no url' });

    if (!url.includes('res.cloudinary.com') && !url.includes('cloudinary.com')) {
      return res.status(403).json({ error: 'forbidden_resource' });
    }

    const resp = await axios.get(url, { responseType: 'stream' });
    res.setHeader('content-type', resp.headers['content-type'] || 'application/octet-stream');
    if (resp.headers['content-length']) res.setHeader('content-length', resp.headers['content-length']);
    let filename = publicId.split('/').pop() || 'download';
    res.setHeader('content-disposition', `inline; filename="${filename}"`);
    resp.data.pipe(res);
  } catch (err) {
    console.error('proxy error', err && err.response && err.response.data ? err.response.data : err.message);
    if (err && err.http_code) return res.status(err.http_code).json({ error: err.message });
    return res.status(500).json({ error: 'proxy_error', detail: (err && err.message) || err });
  }
});

exports.proxy = functions.https.onRequest(app);
