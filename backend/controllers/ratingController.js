import Rating from '../models/Rating.js';
import User from '../models/User.js';
import Job from '../models/Job.js';

export const addRating = async (req, res) => {
  try {
    const { jobId, toUserId, score, review } = req.body;

    // Check if the user has already rated for this job
    const existing = await Rating.findOne({ job: jobId, fromUser: req.user._id });
    if (existing) {
      return res.status(400).json({ message: 'You have already submitted a review for this project.' });
    }

    const rating = new Rating({
      job: jobId,
      fromUser: req.user._id,
      toUser: toUserId,
      score,
      review
    });

    await rating.save();

    // Update target user's (Freelancer) average rating
    const targetUser = await User.findById(toUserId);
    if (targetUser) {
      const currentTotalScore = (targetUser.averageRating || 0) * (targetUser.totalReviews || 0);
      targetUser.totalReviews = (targetUser.totalReviews || 0) + 1;
      targetUser.averageRating = (currentTotalScore + score) / targetUser.totalReviews;
      await targetUser.save();
    }

    res.status(201).json({ message: 'Review submitted successfully', rating });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFreelancerRatings = async (req, res) => {
  try {
    const ratings = await Rating.find({ toUser: req.params.freelancerId })
      .populate('fromUser', 'name profileImage')
      .sort({ createdAt: -1 });
    res.json(ratings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
