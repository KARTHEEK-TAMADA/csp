require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Village = require('../models/Village');
const Issue = require('../models/Issue');
const IssueHistory = require('../models/IssueHistory');
const FundAllocation = require('../models/FundAllocation');
const Expenditure = require('../models/Expenditure');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, message: 'Database already contains data.' };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Village.deleteMany({}),
      Issue.deleteMany({}),
      IssueHistory.deleteMany({}),
      FundAllocation.deleteMany({}),
      Expenditure.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({})
    ]);
  }

  // 1. Create Villages
  const villages = await Village.create([
    {
      name: 'Mangalagiri Rural',
      code: 'MGR-01',
      mandal: 'Mangalagiri',
      district: 'Guntur',
      state: 'Andhra Pradesh',
      pincode: '522503',
      population: 8450,
      latitude: 16.4307,
      longitude: 80.5681
    },
    {
      name: 'Tadepalli Panchayat',
      code: 'TDP-02',
      mandal: 'Tadepalli',
      district: 'Guntur',
      state: 'Andhra Pradesh',
      pincode: '522501',
      population: 7200,
      latitude: 16.4667,
      longitude: 80.6000
    },
    {
      name: 'Amaravati Grama',
      code: 'AMR-03',
      mandal: 'Amaravati',
      district: 'Palnadu',
      state: 'Andhra Pradesh',
      pincode: '522020',
      population: 6150,
      latitude: 16.5730,
      longitude: 80.3575
    }
  ]);

  const [v1, v2, v3] = villages;

  // 2. Create Admin, Staff, and Citizens
  const admin = await User.create({
    fullName: 'District Nodal Administrator',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@gramaseva.gov.in',
    mobileNumber: process.env.SEED_ADMIN_MOBILE || '9000000001',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    role: 'admin',
    designation: 'District Panchayat Officer',
    isActive: true
  });

  const staff1 = await User.create({
    fullName: 'Srinivas Rao K.',
    email: 'staff.mangalagiri@gramaseva.gov.in',
    mobileNumber: '9000000002',
    password: 'Staff@12345',
    role: 'staff',
    villageId: v1._id,
    designation: 'Panchayat Secretary',
    isActive: true
  });

  const staff2 = await User.create({
    fullName: 'Padmavathi Devi M.',
    email: 'staff.tadepalli@gramaseva.gov.in',
    mobileNumber: '9000000003',
    password: 'Staff@12345',
    role: 'staff',
    villageId: v2._id,
    designation: 'Engineering Assistant',
    isActive: true
  });

  const citizen1 = await User.create({
    fullName: 'Ravi Kumar Reddy',
    email: 'ravi.citizen@example.com',
    mobileNumber: '9876543210',
    password: 'Citizen@123',
    role: 'citizen',
    villageId: v1._id,
    isActive: true
  });

  const citizen2 = await User.create({
    fullName: 'Lakshmi Narayana P.',
    email: 'lakshmi.citizen@example.com',
    mobileNumber: '9876543211',
    password: 'Citizen@123',
    role: 'citizen',
    villageId: v2._id,
    isActive: true
  });

  // Link assignedStaff on villages
  v1.assignedStaff.push(staff1._id);
  v2.assignedStaff.push(staff2._id);
  await Promise.all([v1.save(), v2.save()]);

  // 3. Fund Allocations
  const fund1 = await FundAllocation.create({
    villageId: v1._id,
    projectName: 'Rural Road & Culvert Repair Grant',
    financialYear: '2026-27',
    allocatedAmount: 500000,
    allocationDate: new Date('2026-04-05'),
    description: 'Panchayat Raj grant for internal village roads and emergency drainage repairs.',
    allocatedBy: admin._id
  });

  const fund2 = await FundAllocation.create({
    villageId: v1._id,
    projectName: 'Drinking Water & LED Streetlight Scheme',
    financialYear: '2026-27',
    allocatedAmount: 350000,
    allocationDate: new Date('2026-05-10'),
    description: 'Maintenance of overhead water pipelines and solar/LED streetlights.',
    allocatedBy: admin._id
  });

  const fund3 = await FundAllocation.create({
    villageId: v2._id,
    projectName: 'Clean Village Sanitation & Water Fund',
    financialYear: '2026-27',
    allocatedAmount: 420000,
    allocationDate: new Date('2026-04-18'),
    description: 'Solid waste collection vehicles, drain desilting, and drinking water taps.',
    allocatedBy: admin._id
  });

  // 4. Sample Issues
  const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

  const issue1 = await Issue.create({
    complaintCode: 'CIR-2026-0001',
    title: 'Main drinking water pipeline burst near High School',
    description:
      'High-pressure drinking water line broke near ZP High School gate, flooding the road and cutting supply to Ward 3 households.',
    category: 'Drinking Water Problems',
    priority: 'Emergency',
    latitude: 16.4321,
    longitude: 80.5695,
    villageId: v1._id,
    reportedBy: citizen1._id,
    assignedTo: staff1._id,
    status: 'Pending',
    estimatedCost: 28000,
    progressNotes: [
      {
        note: 'Water valve shut off to stop wastage. Replacement HDPE pipe joints procured.',
        addedBy: staff1._id,
        statusAtTime: 'Pending',
        createdAt: daysAgo(1)
      }
    ],
    createdAt: daysAgo(2),
    updatedAt: daysAgo(1)
  });

  const issue2 = await Issue.create({
    complaintCode: 'CIR-2026-0002',
    title: 'Fallen electric pole wire near Temple Street',
    description:
      'Low-hanging live service wire after heavy winds near Sri Lakshmi Temple junction. Immediate hazard for pedestrians and school children.',
    category: 'Electricity Problems',
    priority: 'Emergency',
    latitude: 16.4295,
    longitude: 80.5662,
    villageId: v1._id,
    reportedBy: citizen1._id,
    assignedTo: staff1._id,
    status: 'Not Started',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1)
  });

  const issue3 = await Issue.create({
    complaintCode: 'CIR-2026-0003',
    title: '12 Streetlights non-functional along Rythu Bazaar Road',
    description:
      'LED streetlights from the bus shelter to Rythu Bazaar have been off for 4 nights, making evening commute unsafe.',
    category: 'Streetlight Problems',
    priority: 'Normal',
    latitude: 16.4334,
    longitude: 80.5712,
    villageId: v1._id,
    reportedBy: citizen1._id,
    assignedTo: staff1._id,
    status: 'Completed',
    estimatedCost: 18500,
    actualCost: 17200,
    completionDescription:
      'Replaced 12 faulty LED drivers and repaired timer junction box. All streetlights tested and operational.',
    completedAt: daysAgo(3),
    progressNotes: [
      {
        note: 'Electrician inspected feeder pillar and identified burnt timer relay.',
        addedBy: staff1._id,
        statusAtTime: 'Pending',
        createdAt: daysAgo(5)
      },
      {
        note: 'All 12 fixtures restored and verified at 7:00 PM.',
        addedBy: staff1._id,
        statusAtTime: 'Completed',
        createdAt: daysAgo(3)
      }
    ],
    createdAt: daysAgo(7),
    updatedAt: daysAgo(3)
  });

  const issue4 = await Issue.create({
    complaintCode: 'CIR-2026-0004',
    title: 'Blocked storm drain causing waterlogging in Ward 5',
    description:
      'Silt and plastic debris blocked the side culvert near Ambedkar Colony, causing stagnant water and mosquito breeding.',
    category: 'Drainage Problems',
    priority: 'Normal',
    latitude: 16.4682,
    longitude: 80.6015,
    villageId: v2._id,
    reportedBy: citizen2._id,
    assignedTo: staff2._id,
    status: 'Pending',
    estimatedCost: 14000,
    progressNotes: [
      {
        note: 'Sanitation team scheduled desilting tractor for clearing 120m stretch.',
        addedBy: staff2._id,
        statusAtTime: 'Pending',
        createdAt: daysAgo(2)
      }
    ],
    createdAt: daysAgo(4),
    updatedAt: daysAgo(2)
  });

  const issue5 = await Issue.create({
    complaintCode: 'CIR-2026-0005',
    title: 'Deep potholes on Panchayat Office approach road',
    description:
      'Multiple deep potholes on the main approach road causing two-wheeler skids and difficulty for tractors.',
    category: 'Damaged Roads',
    priority: 'Normal',
    latitude: 16.4288,
    longitude: 80.5725,
    villageId: v1._id,
    reportedBy: citizen1._id,
    assignedTo: staff1._id,
    status: 'Not Started',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5)
  });

  // 5. IssueHistory
  await IssueHistory.create([
    {
      issueId: issue1._id,
      previousStatus: null,
      newStatus: 'Not Started',
      updatedBy: citizen1._id,
      remarks: 'Emergency issue submitted by citizen.',
      createdAt: daysAgo(2)
    },
    {
      issueId: issue1._id,
      previousStatus: 'Not Started',
      newStatus: 'Pending',
      updatedBy: staff1._id,
      remarks: 'Valve isolated and pipeline excavation started.',
      createdAt: daysAgo(1)
    },
    {
      issueId: issue2._id,
      previousStatus: null,
      newStatus: 'Not Started',
      updatedBy: citizen1._id,
      remarks: 'Emergency issue submitted by citizen.',
      createdAt: daysAgo(1)
    },
    {
      issueId: issue3._id,
      previousStatus: null,
      newStatus: 'Not Started',
      updatedBy: citizen1._id,
      remarks: 'Issue submitted by citizen.',
      createdAt: daysAgo(7)
    },
    {
      issueId: issue3._id,
      previousStatus: 'Not Started',
      newStatus: 'Pending',
      updatedBy: staff1._id,
      remarks: 'Assigned electrical technician for inspection.',
      createdAt: daysAgo(5)
    },
    {
      issueId: issue3._id,
      previousStatus: 'Pending',
      newStatus: 'Completed',
      updatedBy: staff1._id,
      remarks: 'Replaced 12 faulty LED drivers and repaired timer junction box.',
      createdAt: daysAgo(3)
    }
  ]);

  // 6. Expenditures
  await Expenditure.create([
    {
      issueId: issue3._id,
      fundAllocationId: fund2._id,
      villageId: v1._id,
      projectName: fund2.projectName,
      estimatedCost: 18500,
      actualCost: 17200,
      description: 'Purchase of 12 LED streetlamp drivers, 1 automatic timer switch, and installation labor.',
      recordedBy: staff1._id,
      expenditureDate: daysAgo(3)
    },
    {
      issueId: issue1._id,
      fundAllocationId: fund2._id,
      villageId: v1._id,
      projectName: fund2.projectName,
      estimatedCost: 28000,
      actualCost: 12500,
      description: 'Advance procurement of HDPE coupling joints and clamps for burst water pipeline.',
      recordedBy: staff1._id,
      expenditureDate: daysAgo(1)
    },
    {
      issueId: issue4._id,
      fundAllocationId: fund3._id,
      villageId: v2._id,
      projectName: fund3.projectName,
      estimatedCost: 14000,
      actualCost: 11800,
      description: 'Tractor desilting and culvert debris clearance at Ward 5.',
      recordedBy: staff2._id,
      expenditureDate: daysAgo(2)
    }
  ]);

  // 7. Notifications
  await Notification.create([
    {
      recipientId: citizen1._id,
      title: 'Complaint Status Updated',
      message: `Your complaint ${issue1.complaintCode} status changed to Pending.`,
      type: 'status_change',
      priority: 'normal',
      relatedIssueId: issue1._id,
      isRead: false
    },
    {
      recipientId: citizen1._id,
      title: 'Complaint Resolved',
      message: `Your complaint ${issue3.complaintCode} has been marked Completed.`,
      type: 'completed',
      priority: 'normal',
      relatedIssueId: issue3._id,
      isRead: true
    },
    {
      recipientId: staff1._id,
      title: 'Emergency Complaint Alert',
      message: `Emergency issue ${issue2.complaintCode}: Fallen electric pole wire near Temple Street.`,
      type: 'emergency',
      priority: 'high',
      relatedIssueId: issue2._id,
      isRead: false
    },
    {
      recipientId: admin._id,
      title: 'New Emergency Issue Reported',
      message: `Emergency issue ${issue2.complaintCode} reported in Mangalagiri Rural.`,
      type: 'emergency',
      priority: 'high',
      relatedIssueId: issue2._id,
      isRead: false
    }
  ]);

  // 8. Activity Logs
  await ActivityLog.create([
    {
      actorId: admin._id,
      actorName: admin.fullName,
      actorRole: 'admin',
      action: 'INITIAL_SEED',
      entityType: 'System',
      details: 'Seeded initial villages, staff, citizens, funds, and sample issues.'
    },
    {
      actorId: staff1._id,
      actorName: staff1.fullName,
      actorRole: 'staff',
      action: 'ISSUE_COMPLETED',
      entityType: 'Issue',
      entityId: issue3._id,
      details: `Marked ${issue3.complaintCode} as Completed.`
    }
  ]);

  return { seeded: true, message: 'Sample data seeded successfully.' };
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase({ force: process.argv.includes('--force') }))
    .then((res) => {
      console.log(res.message);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
