const express = require('express');
const { body, param, validationResult } = require('express-validator');
const multer = require('multer');
const Product = require('../models/Product.model');
const { auth, requireAdmin } = require('../middleware/auth');
const { uploadToImageKit } = require('../service/storage.service');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

/**
 * PUBLIC: GET /api/products
 */
router.get('/', async (req, res, next) => {
  try {
    const items = await Product.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(items);
  } catch (e) { next(e); }
});

/**
 * ADMIN: POST /api/products
 * Accepts multipart/form-data with "image" file
 * Body fields: category, name, description, price, quantity, sizes (JSON array or comma list), color
 */
router.post(
  '/',
  auth(true), requireAdmin,
  upload.single('image'),
  body('category').isString().notEmpty(),
  body('name').isString().notEmpty(),
  body('price').isFloat({ min: 0 }),
  body('quantity').isInt({ min: 0 }),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      if (!req.file) return res.status(400).json({ message: 'Image file is required (field name: image)' });

      const fileName = `${Date.now()}-${req.file.originalname}`;
      const image_url = await uploadToImageKit({ fileBuffer: req.file.buffer, fileName });

      const parseSizes = (s) => {
        if (!s) return [];
        try { return Array.isArray(s) ? s : JSON.parse(s); }
        catch { return String(s).split(',').map(v => v.trim()).filter(Boolean); }
      };

      const product = await Product.create({
        category: req.body.category,
        name: req.body.name,
        description: req.body.description || '',
        price: Number(req.body.price),
        quantity: Number(req.body.quantity),
        image_url,
        sizes: parseSizes(req.body.sizes),
        color: req.body.color || undefined,
      });

      res.status(201).json(product);
    } catch (e) { next(e); }
  }
);

/**
 * ADMIN: PUT /api/products/:id
 * Can optionally replace image
 */
router.put(
  '/:id',
  auth(true), requireAdmin,
  upload.single('image'),
  param('id').isMongoId(),
  async (req, res, next) => {
    try {
      const update = {
        category: req.body.category,
        name: req.body.name,
        description: req.body.description,
        price: req.body.price != null ? Number(req.body.price) : undefined,
        quantity: req.body.quantity != null ? Number(req.body.quantity) : undefined,
        color: req.body.color,
      };

      // sanitize undefineds
      Object.keys(update).forEach(k => update[k] === undefined && delete update[k]);

      if (req.body.sizes !== undefined) {
        try { update.sizes = Array.isArray(req.body.sizes) ? req.body.sizes : JSON.parse(req.body.sizes); }
        catch { update.sizes = String(req.body.sizes).split(',').map(v => v.trim()).filter(Boolean); }
      }

      if (req.file) {
        const fileName = `${Date.now()}-${req.file.originalname}`;
        update.image_url = await uploadToImageKit({ fileBuffer: req.file.buffer, fileName });
      }

      const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true });
      if (!product) return res.status(404).json({ message: 'Product not found' });

      res.json(product);
    } catch (e) { next(e); }
  }
);

/**
 * ADMIN: DELETE /api/products/:id
 */
router.delete(
  '/:id',
  auth(true), requireAdmin,
  param('id').isMongoId(),
  async (req, res, next) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product) return res.status(404).json({ message: 'Product not found' });
      res.json({ message: 'Deleted', id: req.params.id });
    } catch (e) { next(e); }
  }
);

module.exports = router;
