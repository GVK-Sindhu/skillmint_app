const express = require('express');
const CommunityPost = require('../models/CommunityPost');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/community
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { type } = req.query;
    const filter = { moderationStatus: { $ne: 'hidden' } };
    if (type && type !== 'All') filter.type = type;

    const posts = await CommunityPost.find(filter)
      .populate('authorId', 'fullName role avatarInitials')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = posts.map((p) => ({
      ...p,
      authorName: p.authorId?.fullName || 'SkillMint Member',
      authorRole: p.authorId?.role || 'student',
      authorInitials: p.authorId?.avatarInitials || 'SM',
      likesCount: (p.likes || []).length,
      isLiked: (p.likes || []).some((id) => id.toString() === req.user._id.toString()),
    }));

    res.json({ success: true, posts: enriched });
  } catch (err) {
    next(err);
  }
});

// POST /api/community
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { type = 'Discussion', title, content, tags = [], resourceUrl = '' } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }
    if (type === 'Announcement' && req.user.role === 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only mentors and admins can publish official announcements.',
      });
    }

    const parsedTags = Array.isArray(tags)
      ? tags
      : String(tags).split(',').map((t) => t.trim()).filter(Boolean);

    const post = await CommunityPost.create({
      authorId: req.user._id,
      type,
      title: title.trim(),
      content: content.trim(),
      tags: parsedTags,
      resourceUrl,
    });

    res.status(201).json({
      success: true,
      post: {
        ...post.toObject(),
        authorName: req.user.fullName,
        authorRole: req.user.role,
        authorInitials: req.user.avatarInitials,
        likesCount: 0,
        isLiked: false,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/community/:id/like
router.post('/:id/like', authenticate, async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

    const idx = post.likes.findIndex((id) => id.toString() === req.user._id.toString());
    let isLiked = false;
    if (idx >= 0) post.likes.splice(idx, 1);
    else {
      post.likes.push(req.user._id);
      isLiked = true;
    }
    await post.save();
    res.json({ success: true, isLiked, likesCount: post.likes.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/community/:id/reply
router.post('/:id/reply', authenticate, async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Reply content is required.' });
    }
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

    post.replies.push({
      authorId: req.user._id,
      authorName: req.user.fullName,
      authorRole: req.user.role,
      content: content.trim(),
    });
    await post.save();

    res.status(201).json({ success: true, replies: post.replies });
  } catch (err) {
    next(err);
  }
});

// POST /api/community/:id/report
router.post('/:id/report', authenticate, async (req, res, next) => {
  try {
    const { reason = 'Inappropriate or off-topic content' } = req.body;
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

    post.reports.push({ reportedBy: req.user._id, reason });
    post.moderationStatus = 'flagged';
    await post.save();

    res.json({ success: true, message: 'Post flagged for admin review.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/community/notifications
router.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    res.json({ success: true, notifications });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/community/notifications/:id/read
router.patch('/notifications/:id/read', authenticate, async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/community/notifications/read-all
router.patch('/notifications/read-all', authenticate, async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
