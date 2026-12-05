const Issue = require('../models/Issue');
const User = require('../models/User');
const Village = require('../models/Village');
const FundAllocation = require('../models/FundAllocation');
const Expenditure = require('../models/Expenditure');
const ActivityLog = require('../models/ActivityLog');

exports.getPublicStats = async (req, res, next) => {
  try {
    const [totalIssues, completedIssues, totalVillages, totalCitizens] = await Promise.all([
      Issue.countDocuments(),
      Issue.countDocuments({ status: 'Completed' }),
      Village.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'citizen', isActive: true })
    ]);

    res.json({
      success: true,
      data: {
        totalIssues,
        completedIssues,
        totalVillages,
        totalCitizens
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getDashboardReport = async (req, res, next) => {
  try {
    const role = req.user.role;
    const matchFilter = {};

    if (role === 'citizen') {
      matchFilter.reportedBy = req.user._id;
    } else if (role === 'staff') {
      const staffVillageId = req.user.villageId?._id || req.user.villageId;
      if (!staffVillageId) {
        return res.json({
          success: true,
          data: {
            counts: { total: 0, notStarted: 0, pending: 0, completed: 0, emergency: 0, normal: 0 },
            charts: { byCategory: [], byStatus: [], byVillage: [], monthlyTrends: [], fundVsExpenditure: [] },
            recentIssues: [],
            emergencyIssues: [],
            recentLogs: []
          }
        });
      }
      matchFilter.villageId = staffVillageId;
    }

    const [
      totalIssues,
      notStarted,
      pending,
      completed,
      emergencyCount,
      normalCount,
      byCategoryAgg,
      byStatusAgg,
      recentIssues,
      emergencyIssues
    ] = await Promise.all([
      Issue.countDocuments(matchFilter),
      Issue.countDocuments({ ...matchFilter, status: 'Not Started' }),
      Issue.countDocuments({ ...matchFilter, status: 'Pending' }),
      Issue.countDocuments({ ...matchFilter, status: 'Completed' }),
      Issue.countDocuments({ ...matchFilter, priority: 'Emergency' }),
      Issue.countDocuments({ ...matchFilter, priority: 'Normal' }),
      Issue.aggregate([
        { $match: matchFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Issue.aggregate([
        { $match: matchFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Issue.find(matchFilter)
        .populate('villageId', 'name code')
        .populate('reportedBy', 'fullName')
        .sort({ priority: 1, createdAt: -1 })
        .limit(6),
      Issue.find({ ...matchFilter, priority: 'Emergency', status: { $ne: 'Completed' } })
        .populate('villageId', 'name code')
        .populate('reportedBy', 'fullName mobileNumber')
        .sort({ createdAt: 1 })
        .limit(5)
    ]);

    const responseData = {
      counts: {
        total: totalIssues,
        notStarted,
        pending,
        completed,
        emergency: emergencyCount,
        normal: normalCount
      },
      charts: {
        byCategory: byCategoryAgg.map((item) => ({ name: item._id, count: item.count })),
        byStatus: ['Not Started', 'Pending', 'Completed'].map((st) => ({
          name: st,
          count: byStatusAgg.find((row) => row._id === st)?.count || 0
        }))
      },
      recentIssues,
      emergencyIssues
    };

    if (role === 'staff' || role === 'admin') {
      const fundMatch = role === 'staff' ? { villageId: matchFilter.villageId } : {};
      const [allocAgg, expAgg, monthlyAgg] = await Promise.all([
        FundAllocation.aggregate([
          { $match: fundMatch },
          { $group: { _id: null, total: { $sum: '$allocatedAmount' } } }
        ]),
        Expenditure.aggregate([
          { $match: fundMatch },
          { $group: { _id: null, total: { $sum: '$actualCost' } } }
        ]),
        Issue.aggregate([
          { $match: matchFilter },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' }
              },
              reported: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } }
            }
          },
          { $sort: { '_id.year': 1, '_id.month': 1 } },
          { $limit: 12 }
        ])
      ]);

      const totalAllocated = allocAgg[0]?.total || 0;
      const totalExpenditure = expAgg[0]?.total || 0;
      responseData.funds = {
        totalAllocated,
        totalExpenditure,
        remainingBalance: totalAllocated - totalExpenditure
      };

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      responseData.charts.monthlyTrends = monthlyAgg.map((m) => ({
        month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
        reported: m.reported,
        completed: m.completed
      }));
    }

    if (role === 'admin') {
      const [totalCitizens, totalStaff, totalVillages, byVillageAgg, villageFunds, villageExps, recentLogs] =
        await Promise.all([
          User.countDocuments({ role: 'citizen' }),
          User.countDocuments({ role: 'staff' }),
          Village.countDocuments(),
          Issue.aggregate([
            {
              $group: {
                _id: '$villageId',
                total: { $sum: 1 },
                completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
                emergency: { $sum: { $cond: [{ $eq: ['$priority', 'Emergency'] }, 1, 0] } }
              }
            },
            {
              $lookup: {
                from: 'villages',
                localField: '_id',
                foreignField: '_id',
                as: 'village'
              }
            },
            { $unwind: '$village' },
            {
              $project: {
                name: '$village.name',
                total: 1,
                completed: 1,
                emergency: 1
              }
            }
          ]),
          FundAllocation.aggregate([
            { $group: { _id: '$villageId', allocated: { $sum: '$allocatedAmount' } } }
          ]),
          Expenditure.aggregate([
            { $group: { _id: '$villageId', spent: { $sum: '$actualCost' } } }
          ]),
          ActivityLog.find().sort({ createdAt: -1 }).limit(10)
        ]);

      const villages = await Village.find().select('name').lean();
      const allocMap = new Map(villageFunds.map((f) => [String(f._id), f.allocated]));
      const expMap = new Map(villageExps.map((e) => [String(e._id), e.spent]));
      const villageIssueMap = new Map(byVillageAgg.map((v) => [String(v._id), v]));

      responseData.counts.totalCitizens = totalCitizens;
      responseData.counts.totalStaff = totalStaff;
      responseData.counts.totalVillages = totalVillages;
      responseData.charts.byVillage = villages.map((v) => {
        const row = villageIssueMap.get(String(v._id));
        return {
          name: v.name,
          total: row?.total || 0,
          completed: row?.completed || 0,
          emergency: row?.emergency || 0
        };
      });
      responseData.charts.fundVsExpenditure = villages.map((v) => ({
        name: v.name,
        allocated: allocMap.get(String(v._id)) || 0,
        expenditure: expMap.get(String(v._id)) || 0
      }));
      responseData.recentLogs = recentLogs;
    }

    res.json({ success: true, data: responseData });
  } catch (err) {
    next(err);
  }
};

exports.getVillageReport = async (req, res, next) => {
  try {
    const villageFilter = {};
    if (req.user.role === 'staff') {
      const staffVillageId = req.user.villageId?._id || req.user.villageId;
      if (!staffVillageId) return res.json({ success: true, data: [] });
      villageFilter._id = staffVillageId;
    }

    const villages = await Village.find(villageFilter).lean();
    const results = await Promise.all(
      villages.map(async (v) => {
        const [total, notStarted, pending, completed, emergency, allocAgg, expAgg] = await Promise.all([
          Issue.countDocuments({ villageId: v._id }),
          Issue.countDocuments({ villageId: v._id, status: 'Not Started' }),
          Issue.countDocuments({ villageId: v._id, status: 'Pending' }),
          Issue.countDocuments({ villageId: v._id, status: 'Completed' }),
          Issue.countDocuments({ villageId: v._id, priority: 'Emergency' }),
          FundAllocation.aggregate([
            { $match: { villageId: v._id } },
            { $group: { _id: null, total: { $sum: '$allocatedAmount' } } }
          ]),
          Expenditure.aggregate([
            { $match: { villageId: v._id } },
            { $group: { _id: null, total: { $sum: '$actualCost' } } }
          ])
        ]);

        const allocated = allocAgg[0]?.total || 0;
        const spent = expAgg[0]?.total || 0;

        return {
          village: v,
          issues: { total, notStarted, pending, completed, emergency },
          funds: { allocated, spent, remaining: allocated - spent }
        };
      })
    );

    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
};

exports.getExpenditureReport = async (req, res, next) => {
  try {
    const match = {};
    if (req.user.role === 'staff') {
      const staffVillageId = req.user.villageId?._id || req.user.villageId;
      if (!staffVillageId) {
        return res.json({
          success: true,
          data: { summary: { totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 }, projects: [] }
        });
      }
      match.villageId = staffVillageId;
    } else if (req.query.villageId) {
      match.villageId = req.query.villageId;
    }

    const allocations = await FundAllocation.find(match)
      .populate('villageId', 'name code')
      .lean();
    const expenditures = await Expenditure.find(match).lean();

    const expByFund = expenditures.reduce((acc, item) => {
      const key = String(item.fundAllocationId);
      acc[key] = (acc[key] || 0) + item.actualCost;
      return acc;
    }, {});

    let totalAllocated = 0;
    let totalExpenditure = 0;

    const projects = allocations.map((a) => {
      const spent = expByFund[String(a._id)] || 0;
      totalAllocated += a.allocatedAmount;
      totalExpenditure += spent;
      return {
        ...a,
        spent,
        remaining: a.allocatedAmount - spent
      };
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalAllocated,
          totalExpenditure,
          remainingBalance: totalAllocated - totalExpenditure
        },
        projects
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [logs, total] = await Promise.all([
      ActivityLog.find().sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      ActivityLog.countDocuments()
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)) || 1
      }
    });
  } catch (err) {
    next(err);
  }
};
