import Job from '../models/Job.js';
import Proposal from '../models/Proposal.js';
import User from '../models/User.js';

export const getDashboardAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (role === 'Freelancer') {
      const proposals = await Proposal.find({ freelancer: userId }).populate('job');
      
      const totalEarnings = proposals
        .filter(p => p.status === 'Accepted' && (p.job?.status === 'InProgress' || p.job?.status === 'Completed'))
        .reduce((sum, p) => sum + (p.bidAmount || 0), 0);

      const jobsApplied = proposals.length;
      const jobsWon = proposals.filter(p => p.status === 'Accepted').length;
      const successRate = jobsApplied > 0 ? ((jobsWon / jobsApplied) * 100).toFixed(1) : 0;

      // Success vs Failure for Pie Chart
      const pieData = [
        { name: 'Success', value: jobsWon, fill: '#10b981' },
        { name: 'Pending/Rejected', value: jobsApplied - jobsWon, fill: '#334155' }
      ];

      // Earnings over time for Bar Chart (Simplified mock based on real data)
      const barData = [
        { name: 'Mon', earnings: totalEarnings * 0.1 },
        { name: 'Tue', earnings: totalEarnings * 0.15 },
        { name: 'Wed', earnings: totalEarnings * 0.2 },
        { name: 'Thu', earnings: totalEarnings * 0.12 },
        { name: 'Fri', earnings: totalEarnings * 0.25 },
        { name: 'Sat', earnings: totalEarnings * 0.1 },
        { name: 'Sun', earnings: totalEarnings * 0.08 },
      ].map(d => ({ ...d, earnings: Math.round(d.earnings) }));

      // Smart Recommendations: Jobs matching skills
      const user = await User.findById(userId);
      const recommendedJobs = await Job.find({
        status: 'Open',
        skills: { $in: user.skills }
      }).limit(3).populate('client', 'name');

      res.json({
        stats: [
          { label: 'Total Earnings', value: `₹${totalEarnings.toLocaleString()}`, trend: '+12%', color: 'emerald' },
          { label: 'Jobs Applied', value: jobsApplied, trend: '+5', color: 'blue' },
          { label: 'Jobs Won', value: jobsWon, trend: '+2', color: 'purple' },
          { label: 'Success Rate', value: `${successRate}%`, trend: '+3%', color: 'amber' }
        ],
        pieData,
        barData,
        recommendations: recommendedJobs.map(job => ({
          title: job.title,
          client: job.client?.name,
          budget: `₹${job.budget}`,
          reason: 'Matches your skills'
        }))
      });

    } else {
      // Client Analytics
      const jobs = await Job.find({ client: userId });
      const proposals = await Proposal.find({ job: { $in: jobs.map(j => j._id) } });

      const jobsPosted = jobs.length;
      const totalHired = jobs.filter(j => j.status !== 'Open').length;
      const hiringRate = jobsPosted > 0 ? ((totalHired / jobsPosted) * 100).toFixed(1) : 0;
      const activeProjects = jobs.filter(j => j.status === 'InProgress').length;

      const pieData = [
        { name: 'Hired', value: totalHired, fill: '#10b981' },
        { name: 'Open', value: jobsPosted - totalHired, fill: '#334155' }
      ];

      const barData = [
        { name: 'Week 1', projects: Math.round(activeProjects * 0.5) },
        { name: 'Week 2', projects: Math.round(activeProjects * 0.8) },
        { name: 'Week 3', projects: activeProjects },
        { name: 'Week 4', projects: Math.round(activeProjects * 1.2) },
      ];

      // Smart Recommendations: Top freelancers for active jobs
      const topFreelancers = await User.find({ role: 'Freelancer' })
        .sort({ trustScore: -1, averageRating: -1 })
        .limit(3);

      res.json({
        stats: [
          { label: 'Jobs Posted', value: jobsPosted, trend: '+2', color: 'emerald' },
          { label: 'Hiring Rate', value: `${hiringRate}%`, trend: '+5%', color: 'blue' },
          { label: 'Active Projects', value: activeProjects, trend: '+1', color: 'purple' },
          { label: 'Total Proposals', value: proposals.length, trend: '+15', color: 'amber' }
        ],
        pieData,
        barData,
        recommendations: topFreelancers.map(f => ({
          title: f.name,
          client: f.skills.slice(0, 2).join(', '),
          budget: `Score: ${f.trustScore}`,
          reason: 'Top Rated Talent'
        }))
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
