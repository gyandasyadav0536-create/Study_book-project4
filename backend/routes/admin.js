const express = require('express');
const { PDFDocument } = require('pdf-lib');
const Book = require('../models/Book');
const Category = require('../models/Category');
const User = require('../models/User');
const ReadingProgress = require('../models/ReadingProgress');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadFile } = require('../config/storage');

const router = express.Router();

router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [totalBooks, totalUsers, totalCategories, aggStats, recentBooks, booksByCategory] =
      await Promise.all([
        Book.countDocuments(),
        User.countDocuments({ role: 'student' }),
        Category.countDocuments(),
        Book.aggregate([
          {
            $group: {
              _id: null,
              totalViews: { $sum: '$views' },
              totalDownloads: { $sum: '$downloads' },
            },
          },
        ]),
        Book.find()
          .populate('category', 'name slug')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
        Book.aggregate([
          { $group: { _id: '$category', count: { $sum: 1 }, views: { $sum: '$views' } } },
          {
            $lookup: {
              from: 'categories',
              localField: '_id',
              foreignField: '_id',
              as: 'category',
            },
          },
          { $unwind: '$category' },
          {
            $project: {
              name: '$category.name',
              accentColor: '$category.accentColor',
              count: 1,
              views: 1,
            },
          },
          { $sort: { count: -1 } },
        ]),
      ]);

    res.json({
      stats: {
        totalBooks,
        totalStudents: totalUsers,
        totalCategories,
        totalViews: aggStats[0]?.totalViews || 0,
        totalDownloads: aggStats[0]?.totalDownloads || 0,
      },
      recentBooks,
      booksByCategory,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/books
router.get('/books', async (req, res, next) => {
  try {
    const books = await Book.find()
      .populate('category', 'name slug accentColor')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ books });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/books
router.post(
  '/books',
  upload.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const {
        title,
        author,
        description,
        category,
        classLevel,
        subject,
        coverUrl: bodyCoverUrl,
        pdfUrl: bodyPdfUrl,
        allowDownload,
        isTrending,
        isRecommended,
        tags,
      } = req.body;

      if (!title || !author || !category || !subject) {
        return res.status(400).json({ message: 'Title, author, category, and subject are required.' });
      }

      const pdfFile = req.files?.pdf?.[0];
      const coverFile = req.files?.cover?.[0];

      if (!pdfFile && !bodyPdfUrl) {
        return res.status(400).json({ message: 'A PDF file upload or PDF URL is required.' });
      }

      let finalPdfUrl = bodyPdfUrl || '';
      let pageCount = parseInt(req.body.pageCount, 10) || 10;

      if (pdfFile) {
        try {
          const pdfDoc = await PDFDocument.load(pdfFile.buffer, { ignoreEncryption: true });
          pageCount = pdfDoc.getPageCount();
        } catch {
          // Keep default pageCount if PDF metadata cannot be parsed
        }
        const uploadedPdf = await uploadFile({
          buffer: pdfFile.buffer,
          originalname: pdfFile.originalname,
          folder: 'pdfs',
          resourceType: 'raw',
        });
        finalPdfUrl = uploadedPdf.url;
      }

      let finalCoverUrl = bodyCoverUrl || '';
      if (coverFile) {
        const uploadedCover = await uploadFile({
          buffer: coverFile.buffer,
          originalname: coverFile.originalname,
          folder: 'covers',
          resourceType: 'image',
        });
        finalCoverUrl = uploadedCover.url;
      }

      const parsedTags = typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim()).filter(Boolean)
        : Array.isArray(tags) ? tags : [];

      const book = await Book.create({
        title: title.trim(),
        author: author.trim(),
        description: (description || '').trim(),
        category,
        classLevel: (classLevel || 'General').trim(),
        subject: subject.trim(),
        coverUrl: finalCoverUrl,
        pdfUrl: finalPdfUrl,
        pageCount,
        allowDownload: allowDownload === undefined ? true : String(allowDownload) === 'true',
        isTrending: String(isTrending) === 'true',
        isRecommended: String(isRecommended) === 'true',
        tags: parsedTags,
        createdBy: req.user._id,
      });

      const populated = await Book.findById(book._id).populate('category', 'name slug accentColor');
      res.status(201).json({ book: populated, message: 'Book uploaded successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/admin/books/:id
router.put(
  '/books/:id',
  upload.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const book = await Book.findById(req.params.id);
      if (!book) {
        return res.status(404).json({ message: 'Book not found.' });
      }

      const {
        title,
        author,
        description,
        category,
        classLevel,
        subject,
        coverUrl,
        allowDownload,
        isTrending,
        isRecommended,
        tags,
      } = req.body;

      if (title !== undefined) book.title = title.trim();
      if (author !== undefined) book.author = author.trim();
      if (description !== undefined) book.description = description.trim();
      if (category !== undefined) book.category = category;
      if (classLevel !== undefined) book.classLevel = classLevel.trim();
      if (subject !== undefined) book.subject = subject.trim();
      if (coverUrl !== undefined && !req.files?.cover?.[0]) book.coverUrl = coverUrl.trim();
      if (allowDownload !== undefined) book.allowDownload = String(allowDownload) === 'true';
      if (isTrending !== undefined) book.isTrending = String(isTrending) === 'true';
      if (isRecommended !== undefined) book.isRecommended = String(isRecommended) === 'true';
      if (tags !== undefined) {
        book.tags = typeof tags === 'string'
          ? tags.split(',').map((t) => t.trim()).filter(Boolean)
          : tags;
      }

      const pdfFile = req.files?.pdf?.[0];
      if (pdfFile) {
        try {
          const pdfDoc = await PDFDocument.load(pdfFile.buffer, { ignoreEncryption: true });
          book.pageCount = pdfDoc.getPageCount();
        } catch {
          // ignore
        }
        const uploadedPdf = await uploadFile({
          buffer: pdfFile.buffer,
          originalname: pdfFile.originalname,
          folder: 'pdfs',
          resourceType: 'raw',
        });
        book.pdfUrl = uploadedPdf.url;
      }

      const coverFile = req.files?.cover?.[0];
      if (coverFile) {
        const uploadedCover = await uploadFile({
          buffer: coverFile.buffer,
          originalname: coverFile.originalname,
          folder: 'covers',
          resourceType: 'image',
        });
        book.coverUrl = uploadedCover.url;
      }

      await book.save();
      const populated = await Book.findById(book._id).populate('category', 'name slug accentColor');
      res.json({ book: populated, message: 'Book updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/admin/books/:id
router.delete('/books/:id', async (req, res, next) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }
    await ReadingProgress.deleteMany({ book: book._id });
    await User.updateMany(
      {},
      {
        $pull: {
          savedBooks: book._id,
          libraryBooks: book._id,
          recentlyViewed: { book: book._id },
        },
      }
    );
    res.json({ message: 'Book deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/categories
router.post('/categories', async (req, res, next) => {
  try {
    const { name, description, icon, accentColor, isPopular, order } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const existing = await Category.findOne({ slug });
    if (existing) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: (description || '').trim(),
      icon: icon || 'BookOpen',
      accentColor: accentColor || '#2563EB',
      isPopular: isPopular !== undefined ? Boolean(isPopular) : true,
      order: Number(order) || 0,
    });

    res.status(201).json({ category, message: 'Category created.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/categories/:id
router.put('/categories/:id', async (req, res, next) => {
  try {
    const { name, description, icon, accentColor, isPopular, order } = req.body;
    const updates = {};
    if (name && name.trim()) {
      updates.name = name.trim();
      updates.slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (description !== undefined) updates.description = description.trim();
    if (icon !== undefined) updates.icon = icon;
    if (accentColor !== undefined) updates.accentColor = accentColor;
    if (isPopular !== undefined) updates.isPopular = Boolean(isPopular);
    if (order !== undefined) updates.order = Number(order);

    const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    res.json({ category, message: 'Category updated.' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/categories/:id
router.delete('/categories/:id', async (req, res, next) => {
  try {
    const bookCount = await Book.countDocuments({ category: req.params.id });
    if (bookCount > 0) {
      return res.status(400).json({
        message: `Cannot delete category with ${bookCount} assigned book(s). Reassign or delete those books first.`,
      });
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', async (req, res, next) => {
  try {
    const { isActive, role } = req.body;
    const updates = {};
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (role && ['student', 'admin'].includes(role)) updates.role = role;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user, message: 'User updated.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
