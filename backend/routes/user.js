const express = require('express');
const User = require('../models/User');
const ReadingProgress = require('../models/ReadingProgress');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/user/library
router.get('/library', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'savedBooks',
        populate: { path: 'category', select: 'name slug accentColor' },
      })
      .populate({
        path: 'libraryBooks',
        populate: { path: 'category', select: 'name slug accentColor' },
      })
      .populate({
        path: 'recentlyViewed.book',
        populate: { path: 'category', select: 'name slug accentColor' },
      })
      .lean();

    const progressList = await ReadingProgress.find({ user: req.user._id })
      .populate({
        path: 'book',
        populate: { path: 'category', select: 'name slug accentColor' },
      })
      .sort({ lastReadAt: -1 })
      .lean();

    const readingHistory = progressList
      .filter((p) => p.book)
      .map((p) => ({
        book: p.book,
        lastPage: p.lastPage,
        totalPages: p.totalPages || p.book.pageCount || 1,
        bookmarkedPages: p.bookmarkedPages || [],
        lastReadAt: p.lastReadAt,
      }));

    const recentlyViewed = (user.recentlyViewed || [])
      .filter((item) => item.book)
      .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
      .map((item) => ({
        ...item.book,
        viewedAt: item.viewedAt,
      }));

    res.json({
      savedBooks: (user.savedBooks || []).filter(Boolean),
      libraryBooks: (user.libraryBooks || []).filter(Boolean),
      recentlyViewed,
      readingHistory,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
