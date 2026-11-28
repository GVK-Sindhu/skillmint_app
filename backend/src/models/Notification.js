const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: {
      type: String,
      enum: ['session', 'learning', 'hackathon', 'internship', 'announcement', 'system'],
      default: 'system',
    },
    isRead: { type: Boolean, default: false },
    actionRoute: { type: String, default: '' },
  },
  { timestamps: true, collection: 'Notifications' }
);

module.exports = mongoose.model('Notification', notificationSchema);
