const express = require('express');
const Category = require('../models/Category');
const Book = require('../models/Book');

const router = express.Router();

// GET /api/categories
router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
    const counts = await Book.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      bookCount: countMap.get(String(cat._id)) || 0,
    }));

    res.json({ categories: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/categories/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug }).lean();
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    const books = await Book.find({ category: category._id })
      .populate('category', 'name slug accentColor')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ category, books });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
