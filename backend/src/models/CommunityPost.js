const mongoose = require('mongoose');

const communityPostSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['Discussion', 'Question', 'Announcement', 'Resource', 'Study Group'],
      default: 'Discussion',
    },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    tags: [{ type: String }],
    resourceUrl: { type: String, default: '' },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replies: [
      {
        authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        authorName: String,
        authorRole: String,
        content: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    reports: [
      {
        reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    moderationStatus: {
      type: String,
      enum: ['visible', 'flagged', 'hidden'],
      default: 'visible',
    },
  },
  { timestamps: true, collection: 'CommunityPosts' }
);

module.exports = mongoose.model('CommunityPost', communityPostSchema);
