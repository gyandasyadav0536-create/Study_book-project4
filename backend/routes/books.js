const express = require('express');
const mongoose = require('mongoose');
const Book = require('../models/Book');
const Category = require('../models/Category');
const User = require('../models/User');
const ReadingProgress = require('../models/ReadingProgress');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/books/home
router.get('/home', optionalAuth, async (req, res, next) => {
  try {
    const [popularCategories, recentlyAdded, recommended, trending, allBooks] = await Promise.all([
      Category.find({ isPopular: true }).sort({ order: 1 }).limit(8).lean(),
      Book.find().populate('category', 'name slug accentColor').sort({ createdAt: -1 }).limit(8).lean(),
      Book.find({ isRecommended: true }).populate('category', 'name slug accentColor').sort({ views: -1 }).limit(8).lean(),
      Book.find({ isTrending: true }).populate('category', 'name slug accentColor').sort({ views: -1 }).limit(8).lean(),
      Book.find().populate('category', 'name slug accentColor').lean(),
    ]);

    const counts = await Book.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const categoriesWithCount = popularCategories.map((cat) => ({
      ...cat,
      bookCount: countMap.get(String(cat._id)) || 0,
    }));

    // Build class-wise collections
    const classOrder = ['Class 12', 'Class 11', 'Class 10', 'Class 9', 'Class 8', 'Class 6-8', 'Class 1-5', 'Competitive'];
    const classMap = new Map();
    for (const book of allBooks) {
      const cls = book.classLevel || 'General';
      if (!classMap.has(cls)) classMap.set(cls, []);
      classMap.get(cls).push(book);
    }

    const classCollections = Array.from(classMap.entries())
      .sort((a, b) => {
        const idxA = classOrder.indexOf(a[0]);
        const idxB = classOrder.indexOf(b[0]);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a[0].localeCompare(b[0]);
      })
      .map(([classLevel, books]) => ({
        classLevel,
        count: books.length,
        books: books.slice(0, 6),
      }));

    res.json({
      popularCategories: categoriesWithCount,
      recentlyAdded,
      recommended,
      trending,
      classCollections,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/books
router.get('/', async (req, res, next) => {
  try {
    const {
      q,
      category,
      classLevel,
      subject,
      trending,
      recommended,
      sort = 'newest',
      limit = 40,
      page = 1,
    } = req.query;

    const filter = {};

    if (category) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({ slug: String(category).toLowerCase() }).lean();
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return res.json({ books: [], total: 0, page: 1, pages: 0 });
        }
      }
    }

    if (classLevel && classLevel !== 'All') {
      filter.classLevel = { $regex: new RegExp(classLevel, 'i') };
    }

    if (subject && subject !== 'All') {
      filter.subject = { $regex: new RegExp(subject, 'i') };
    }

    if (trending === 'true') filter.isTrending = true;
    if (recommended === 'true') filter.isRecommended = true;

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { author: regex },
        { subject: regex },
        { classLevel: regex },
        { description: regex },
        { tags: regex },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'popular' || sort === 'views') sortObj = { views: -1, createdAt: -1 };
    if (sort === 'title') sortObj = { title: 1 };

    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 40, 1), 100);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate('category', 'name slug accentColor')
        .sort(sortObj)
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Book.countDocuments(filter),
    ]);

    res.json({
      books,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/books/:id
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const book = await Book.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('category', 'name slug accentColor')
      .lean();

    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    let readingProgress = null;
    if (req.user) {
      // Update recentlyViewed (keep latest 12 unique)
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { recentlyViewed: { book: book._id } },
      });
      await User.findByIdAndUpdate(req.user._id, {
        $push: {
          recentlyViewed: {
            $each: [{ book: book._id, viewedAt: new Date() }],
            $position: 0,
            $slice: 12,
          },
        },
      });

      readingProgress = await ReadingProgress.findOne({
        user: req.user._id,
        book: book._id,
      }).lean();
    }

    res.json({ book, readingProgress });
  } catch (err) {
    next(err);
  }
});

// POST /api/books/:id/download
router.post('/:id/download', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }
    if (!book.allowDownload) {
      return res.status(403).json({ message: 'Download is disabled for this book.' });
    }
    book.downloads += 1;
    await book.save();
    res.json({
      allowDownload: true,
      pdfUrl: book.pdfUrl,
      downloads: book.downloads,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/books/:id/bookmark
router.post('/:id/bookmark', protect, async (req, res, next) => {
  try {
    const bookId = req.params.id;
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: 'Book not found.' });

    const user = await User.findById(req.user._id);
    const exists = user.savedBooks.some((id) => String(id) === String(bookId));

    if (exists) {
      user.savedBooks = user.savedBooks.filter((id) => String(id) !== String(bookId));
    } else {
      user.savedBooks.push(bookId);
    }
    await user.save();

    res.json({
      isBookmarked: !exists,
      savedBooks: user.savedBooks,
      message: !exists ? 'Added to Bookmarks.' : 'Removed from Bookmarks.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/books/:id/library
router.post('/:id/library', protect, async (req, res, next) => {
  try {
    const bookId = req.params.id;
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: 'Book not found.' });

    const user = await User.findById(req.user._id);
    const exists = user.libraryBooks.some((id) => String(id) === String(bookId));

    if (exists) {
      user.libraryBooks = user.libraryBooks.filter((id) => String(id) !== String(bookId));
    } else {
      user.libraryBooks.push(bookId);
    }
    await user.save();

    res.json({
      inLibrary: !exists,
      libraryBooks: user.libraryBooks,
      message: !exists ? 'Added to My Library.' : 'Removed from My Library.',
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/books/:id/progress
router.get('/:id/progress', protect, async (req, res, next) => {
  try {
    const progress = await ReadingProgress.findOne({
      user: req.user._id,
      book: req.params.id,
    }).lean();
    res.json({ progress });
  } catch (err) {
    next(err);
  }
});

// PUT /api/books/:id/progress
router.put('/:id/progress', protect, async (req, res, next) => {
  try {
    const { lastPage, totalPages } = req.body;
    const bookId = req.params.id;

    const progress = await ReadingProgress.findOneAndUpdate(
      { user: req.user._id, book: bookId },
      {
        $set: {
          lastPage: Math.max(1, parseInt(lastPage, 10) || 1),
          ...(totalPages ? { totalPages: Math.max(1, parseInt(totalPages, 10)) } : {}),
          lastReadAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    // Ensure book is in user's libraryBooks
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { libraryBooks: bookId },
    });

    res.json({ progress });
  } catch (err) {
    next(err);
  }
});

// POST /api/books/:id/page-bookmarks
router.post('/:id/page-bookmarks', protect, async (req, res, next) => {
  try {
    const pageNum = parseInt(req.body.page, 10);
    const label = (req.body.label || '').trim();
    if (!pageNum || pageNum < 1) {
      return res.status(400).json({ message: 'Valid page number is required.' });
    }

    let progress = await ReadingProgress.findOne({
      user: req.user._id,
      book: req.params.id,
    });

    if (!progress) {
      progress = await ReadingProgress.create({
        user: req.user._id,
        book: req.params.id,
        lastPage: pageNum,
        bookmarkedPages: [{ page: pageNum, label: label || `Page ${pageNum}` }],
      });
      return res.json({ progress, added: true });
    }

    const existingIdx = progress.bookmarkedPages.findIndex((bp) => bp.page === pageNum);
    let added = false;
    if (existingIdx !== -1) {
      progress.bookmarkedPages.splice(existingIdx, 1);
    } else {
      progress.bookmarkedPages.push({ page: pageNum, label: label || `Page ${pageNum}` });
      progress.bookmarkedPages.sort((a, b) => a.page - b.page);
      added = true;
    }

    await progress.save();
    res.json({ progress, added });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
