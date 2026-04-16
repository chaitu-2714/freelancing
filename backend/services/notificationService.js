import Notification from '../models/Notification.js';

export const createNotification = async (app, data) => {
  try {
    const { recipient, sender, type, title, message, link } = data;
    
    // 1. Create in DB
    const notification = new Notification({
      recipient,
      sender,
      type,
      title,
      message,
      link
    });
    await notification.save();

    // 2. Emit via Socket.io
    const io = app.get('io');
    if (io) {
      // Emit to the recipient's specific room (user ID)
      io.to(recipient.toString()).emit('notification_received', notification);
      console.log(`[NOTIFICATION] Pushed to ${recipient}: ${title}`);
    }

    return notification;
  } catch (error) {
    console.error('Notification Service Error:', error);
  }
};
