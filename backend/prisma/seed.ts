import { Prisma, PrismaClient, UserRole, NGOVerificationStatus, NGOMemberRole, ProjectStatus, DonationStatus, PaymentMethod, ExpenseStatus, EvidenceType, EvidenceStatus, MilestoneStatus, DonationEventType, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_SEED !== '1') {
    throw new Error('Demo seeding requires ALLOW_DEMO_SEED=1 and a development database');
  }
  await prisma.$transaction(seed, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
}

async function seed(prisma: Prisma.TransactionClient) {
  const existingDonations = await prisma.donation.findMany({
    where: { receiptNumber: { in: ['IMP-2026-10042', 'IMP-2026-10043'] } },
    select: { id: true },
  });
  if (existingDonations.length === 2) {
    console.log('Demo data is already present.');
    return;
  }
  if (await prisma.project.count() || await prisma.donation.count()) {
    throw new Error('Demo seed expects an empty project and donation ledger. Existing records were preserved.');
  }
  console.log('🌱 Starting database seeding for ImpactTrack...');

  // 1. Create Causes
  const causesData = [
    { name: 'Education & Literacy', slug: 'education', description: 'Empowering children and youth through quality learning resources and schooling.', icon: 'GraduationCap' },
    { name: 'Healthcare & Medical', slug: 'healthcare', description: 'Providing essential medical care, surgeries, and hygiene kits to vulnerable communities.', icon: 'HeartPulse' },
    { name: 'Food & Nutrition', slug: 'food-security', description: 'Combating malnutrition and hunger by distributing nutritious meals and ration kits.', icon: 'Utensils' },
    { name: 'Disaster Relief', slug: 'disaster-relief', description: 'Rapid emergency response, shelter kits, and essential rehabilitation supplies.', icon: 'ShieldAlert' },
    { name: 'Environment & Climate', slug: 'environment', description: 'Reforestation, clean water initiatives, and renewable sustainability campaigns.', icon: 'Trees' },
    { name: 'Animal Welfare', slug: 'animal-welfare', description: 'Rescue shelters, veterinary care, and sterilization programs for stray animals.', icon: 'PawPrint' },
    { name: 'Women Empowerment', slug: 'women-empowerment', description: 'Vocational training, legal aid, and micro-entrepreneurship programs for women.', icon: 'Sparkles' },
    { name: 'Child Welfare', slug: 'child-welfare', description: 'Orphanage support, safety shelters, and psychological rehabilitation for children.', icon: 'Baby' },
  ];

  const causes: Record<string, any> = {};
  for (const cause of causesData) {
    causes[cause.slug] = await prisma.cause.upsert({
      where: { slug: cause.slug },
      update: {},
      create: cause,
    });
  }
  console.log(`✅ Seeded ${Object.keys(causes).length} causes`);

  // 2. Create Users
  const passwordHash = await bcrypt.hash('password123', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@impacttrack.org' },
    update: {},
    create: {
      email: 'admin@impacttrack.org',
      passwordHash: adminPasswordHash,
      name: 'System Admin',
      role: UserRole.ADMIN,
      phone: '+91 9876543210',
      profileImageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    },
  });

  const shikshaAdmin = await prisma.user.upsert({
    where: { email: 'shiksha@ngo.org' },
    update: {},
    create: {
      email: 'shiksha@ngo.org',
      passwordHash,
      name: 'Dr. Sunita Sharma',
      role: UserRole.NGO_ADMIN,
      phone: '+91 9811223344',
      profileImageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    },
  });

  const aarogyaAdmin = await prisma.user.upsert({
    where: { email: 'aarogya@ngo.org' },
    update: {},
    create: {
      email: 'aarogya@ngo.org',
      passwordHash,
      name: 'Dr. Rajesh Patel',
      role: UserRole.NGO_ADMIN,
      phone: '+91 9822334455',
      profileImageUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150',
    },
  });

  const donor1 = await prisma.user.upsert({
    where: { email: 'rohit.mehta@example.com' },
    update: {},
    create: {
      email: 'rohit.mehta@example.com',
      passwordHash,
      name: 'Rohit Mehta',
      role: UserRole.DONOR,
      phone: '+91 9833445566',
      profileImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
  });

  const donor2 = await prisma.user.upsert({
    where: { email: 'ananya.iyer@example.com' },
    update: {},
    create: {
      email: 'ananya.iyer@example.com',
      passwordHash,
      name: 'Ananya Iyer',
      role: UserRole.DONOR,
      phone: '+91 9844556677',
      profileImageUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    },
  });
  console.log('✅ Seeded users (Admin, 2 NGO Admins, 2 Donors)');

  // 3. Create NGOs & NGOMembers
  const shikshaNGO = await prisma.nGO.upsert({
    where: { slug: 'shiksha-foundation' },
    update: {},
    create: {
      name: 'Shiksha Education Foundation',
      slug: 'shiksha-foundation',
      description: 'Dedicated to providing high-quality digital learning and STEM kits to underprivileged students across rural India.',
      registrationNumber: 'NGO-DEL-2018-88392',
      email: 'contact@shikshafoundation.org',
      phone: '+91 11 2345 6789',
      website: 'https://shikshafoundation.org',
      address: 'Plot 42, Institutional Area, Sector 62, Noida, UP',
      logoUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=150',
      bannerUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200',
      verificationStatus: NGOVerificationStatus.VERIFIED,
      verificationDocuments: ['https://example.com/docs/80g-certificate.pdf', 'https://example.com/docs/fcra-license.pdf'],
    },
  });

  await prisma.nGOMember.upsert({
    where: { userId_ngoId: { userId: shikshaAdmin.id, ngoId: shikshaNGO.id } },
    update: {},
    create: {
      userId: shikshaAdmin.id,
      ngoId: shikshaNGO.id,
      role: NGOMemberRole.OWNER,
    },
  });

  const aarogyaNGO = await prisma.nGO.upsert({
    where: { slug: 'aarogya-medical-trust' },
    update: {},
    create: {
      name: 'Aarogya Medical Trust',
      slug: 'aarogya-medical-trust',
      description: 'Delivering life-saving pediatric surgeries, mobile clinic vans, and emergency medical kits to marginalized communities.',
      registrationNumber: 'NGO-MUM-2015-10492',
      email: 'info@aarogyatrust.org',
      phone: '+91 22 8765 4321',
      website: 'https://aarogyatrust.org',
      address: 'Health Complex, Bandra West, Mumbai, MH',
      logoUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150',
      bannerUrl: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=1200',
      verificationStatus: NGOVerificationStatus.VERIFIED,
      verificationDocuments: ['https://example.com/docs/trust-deed.pdf', 'https://example.com/docs/12a-registration.pdf'],
    },
  });

  await prisma.nGOMember.upsert({
    where: { userId_ngoId: { userId: aarogyaAdmin.id, ngoId: aarogyaNGO.id } },
    update: {},
    create: {
      userId: aarogyaAdmin.id,
      ngoId: aarogyaNGO.id,
      role: NGOMemberRole.OWNER,
    },
  });
  console.log('✅ Seeded 2 verified NGOs with ownership memberships');

  // 4. Create Projects with Funding Categories
  const project1 = await prisma.project.upsert({
    where: { slug: 'smart-classrooms-for-rural-schools' },
    update: {},
    create: {
      ngoId: shikshaNGO.id,
      causeId: causes['education'].id,
      title: 'Smart Classrooms for 50 Rural Schools',
      slug: 'smart-classrooms-for-rural-schools',
      description: 'Equipping rural village schools with interactive digital whiteboards, solar-powered tablets, and localized STEM learning software to bridge the rural-urban digital divide.',
      location: 'Varanasi District, Uttar Pradesh',
      fundingGoal: 500000.00,
      amountRaised: 15000.00,
      amountUtilized: 10000.00,
      status: ProjectStatus.ACTIVE,
      coverImageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800',
      targetBeneficiaries: '3,500 Primary School Students',
      startDate: new Date('2026-01-10'),
      endDate: new Date('2026-12-31'),
      fundingCategories: {
        create: [
          { name: 'Hardware & Tablet Kits', description: 'Ruggedized Android tablets with pre-loaded NCERT curriculum', requiredAmount: 250000.00, allocatedAmount: 10000.00, utilizedAmount: 7500.00, unitCost: 5000.00, unitLabel: 'Per Student Tablet Kit' },
          { name: 'Solar Power Backup & UPS', description: '500W rooftop solar panels and battery backup per classroom', requiredAmount: 120000.00, allocatedAmount: 5000.00, utilizedAmount: 2500.00, unitCost: 24000.00, unitLabel: 'Per Classroom Solar Setup' },
          { name: 'Teacher STEM Training & Workshops', description: 'Certified interactive pedagogical training for 75 rural teachers', requiredAmount: 80000.00, unitCost: 1000.00, unitLabel: 'Per Teacher Training' },
          { name: 'Project Logistics & Field Audit', description: 'Transportation of fragile screens and third-party transparency audits', requiredAmount: 50000.00, unitCost: 1000.00, unitLabel: 'Per School Audit Visit' },
        ],
      },
      milestones: {
        create: [
          { title: 'School Site Surveys & Power Readiness', description: 'Inspection of 50 school electrical grids and solar mounting sites', status: MilestoneStatus.COMPLETED, completedAt: new Date('2026-02-15') },
          { title: 'Procurement of Batch 1 Tablets & Displays', description: 'Purchased 200 tablets from certified OEM vendor with warranty', status: MilestoneStatus.COMPLETED, completedAt: new Date('2026-04-02') },
          { title: 'Classroom Installation & Teacher Onboarding', description: 'Setup of interactive screens in 25 schools and training 40 teachers', status: MilestoneStatus.IN_PROGRESS, targetDate: new Date('2026-09-30') },
          { title: 'Final Phase Deployment & Impact Assessment', description: 'Equipping remaining 25 schools and publishing learning metric audit', status: MilestoneStatus.PENDING, targetDate: new Date('2026-12-15') },
        ],
      },
    },
    include: { fundingCategories: true },
  });

  const project2 = await prisma.project.upsert({
    where: { slug: 'pediatric-cardiac-surgeries' },
    update: {},
    create: {
      ngoId: aarogyaNGO.id,
      causeId: causes['healthcare'].id,
      title: 'Pediatric Heart Surgeries for Underprivileged Children',
      slug: 'pediatric-cardiac-surgeries',
      description: 'Funding critical life-saving cardiac surgeries for infants born with Congenital Heart Disease (CHD) whose families earn less than $2/day.',
      location: 'Mumbai & Pune Hospitals, Maharashtra',
      fundingGoal: 800000.00,
      amountRaised: 20000.00,
      amountUtilized: 0.00,
      status: ProjectStatus.ACTIVE,
      coverImageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800',
      targetBeneficiaries: '40 Children under age 12',
      startDate: new Date('2026-02-01'),
      endDate: new Date('2026-11-30'),
      fundingCategories: {
        create: [
          { name: 'Operation Theatre & Surgeon Charges', description: 'Subsidized hospital OT, anesthesia, and lead surgeon procedural fee', requiredAmount: 480000.00, allocatedAmount: 20000.00, unitCost: 20000.00, unitLabel: 'Per Child OT Procedure' },
          { name: 'ICU Post-Operative Care & Monitoring', description: '48-hour critical neonatal ICU monitoring, ventilator and nursing', requiredAmount: 200000.00, unitCost: 10000.00, unitLabel: 'Per Child ICU Recovery' },
          { name: 'Follow-up Medicines & Nutritional Kits', description: '6 months of specialized cardiac medications and high-protein nutrition', requiredAmount: 120000.00, unitCost: 3000.00, unitLabel: 'Per Patient Care Basket' },
        ],
      },
      milestones: {
        create: [
          { title: 'Screening 150 Critical CHD Pediatric Cases', description: 'Cardiology camps conducted across rural PHCs in Konkan region', status: MilestoneStatus.COMPLETED, completedAt: new Date('2026-03-01') },
          { title: 'Batch 1: 15 Surgeries Completed', description: '15 successful surgeries completed with 100% recovery rate', status: MilestoneStatus.COMPLETED, completedAt: new Date('2026-05-20') },
          { title: 'Batch 2: 15 Surgeries Scheduled', description: 'Admissions and pre-op clearance underway for second batch', status: MilestoneStatus.IN_PROGRESS, targetDate: new Date('2026-08-30') },
        ],
      },
    },
    include: { fundingCategories: true },
  });
  console.log('✅ Seeded 2 Active Projects with funding categories and milestones');

  // 5. Seed Verified Expenses & Evidence
  const catHardware = project1.fundingCategories.find(c => c.name.includes('Hardware'))!;
  const catSolar = project1.fundingCategories.find(c => c.name.includes('Solar'))!;

  const expense1 = await prisma.expense.create({
    data: {
      projectId: project1.id,
      fundingCategoryId: catHardware.id,
      amount: 7500.00,
      description: 'Bulk procurement of 28 Android 11 educational tablets and rugged bumper cases',
      expenseDate: new Date('2026-03-25'),
      vendorName: 'TechVision Solutions Pvt Ltd',
      status: ExpenseStatus.VERIFIED,
      createdById: shikshaAdmin.id,
      evidence: {
        create: [
          {
            fileUrl: 'https://images.unsplash.com/photo-1588702547923-7093a6c3ba33?w=800',
            fileType: EvidenceType.INVOICE,
            title: 'Tax Invoice #TVS-2026-0921',
            description: 'Itemized GST invoice from certified vendor showing 28 tablet serial numbers',
            uploadedById: shikshaAdmin.id,
            verificationStatus: EvidenceStatus.VERIFIED,
          },
          {
            fileUrl: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=800',
            fileType: EvidenceType.IMAGE,
            title: 'Classroom Delivery Proof Photos',
            description: 'Headmaster signing receipt log at Varanasi Primary School #4',
            uploadedById: shikshaAdmin.id,
            verificationStatus: EvidenceStatus.VERIFIED,
          },
        ],
      },
    },
  });

  const expense2 = await prisma.expense.create({
    data: {
      projectId: project1.id,
      fundingCategoryId: catSolar.id,
      amount: 2500.00,
      description: 'Installation of 2 rooftop solar inverter kits at remote schools with frequent power outages',
      expenseDate: new Date('2026-04-12'),
      vendorName: 'Surya Shakti Clean Energy Ltd',
      status: ExpenseStatus.VERIFIED,
      createdById: shikshaAdmin.id,
      evidence: {
        create: [
          {
            fileUrl: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800',
            fileType: EvidenceType.RECEIPT,
            title: 'Solar Panel Commissioning Certificate',
            description: 'Signed inspection note by certified electrical engineer',
            uploadedById: shikshaAdmin.id,
            verificationStatus: EvidenceStatus.VERIFIED,
          },
        ],
      },
    },
  });
  console.log('✅ Seeded Verified Expenses with Invoices and Proof Photos');

  // 6. Seed Project Updates
  await prisma.projectUpdate.createMany({
    data: [
      {
        projectId: project1.id,
        title: 'Batch 1 Tablets Distributed & First Coding Workshop Conducted!',
        content: 'We are thrilled to share that 28 children at Varanasi School #4 received their customized tablets today. Teachers noted a 40% jump in student attendance!',
        mediaUrls: ['https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800'],
        createdById: shikshaAdmin.id,
      },
      {
        projectId: project2.id,
        title: '15 Children Discharged with Healthy Smiles After Heart Surgeries',
        content: 'All 15 children from Batch 1 have successfully completed their post-operative observation period and have returned home to their families with glowing cardiac reports.',
        mediaUrls: ['https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800'],
        createdById: aarogyaAdmin.id,
      },
    ],
  });
  console.log('✅ Seeded NGO Project Updates');

  // 7. Seed Real Donations with Tracking Events & Allocations
  const donation1 = await prisma.donation.create({
    data: {
      donorId: donor1.id,
      ngoId: shikshaNGO.id,
      receiptNumber: 'IMP-2026-10042',
      totalAmount: 15000.00,
      status: DonationStatus.SUCCESS,
      paymentMethod: PaymentMethod.UPI,
      paymentRef: 'UPI-TXN-9988112233',
      donorName: 'Rohit Mehta',
      donorEmail: 'rohit.mehta@example.com',
      notes: 'Happy to support digital learning for rural kids!',
      recordedById: admin.id,
      allocations: {
        create: [
          { projectId: project1.id, fundingCategoryId: catHardware.id, amount: 10000.00 },
          { projectId: project1.id, fundingCategoryId: catSolar.id, amount: 5000.00 },
        ],
      },
      events: {
        create: [
          { eventType: DonationEventType.DONATION_RECEIVED, title: 'Contribution Recorded', description: 'Donation of ₹15,000 recorded via UPI payment confirmation.' },
          { eventType: DonationEventType.PAYMENT_RECORDED, title: 'Payment Verified & Reconciled', description: 'Admin verified bank receipt UPI-TXN-9988112233.' },
          { eventType: DonationEventType.FUNDS_ALLOCATED, title: 'Itemized Allocation Completed', description: '₹10,000 allocated to Tablet Kits (2 units) + ₹5,000 to Solar Setup.' },
          { eventType: DonationEventType.EXPENSE_RECORDED, title: 'Procurement Triggered', description: 'Shiksha Foundation logged purchase of 28 tablets under Invoice #TVS-2026-0921.' },
          { eventType: DonationEventType.EVIDENCE_UPLOADED, title: 'Vendor Invoices & Photo Evidence Attached', description: 'Official tax invoice and classroom delivery photos uploaded for public audit.' },
          { eventType: DonationEventType.EXPENSE_VERIFIED, title: 'Independent Admin Verification Completed', description: 'System auditor verified vendor serial numbers and approved fund release.' },
        ],
      },
    },
  });

  const donation2 = await prisma.donation.create({
    data: {
      donorId: donor2.id,
      ngoId: aarogyaNGO.id,
      receiptNumber: 'IMP-2026-10043',
      totalAmount: 20000.00,
      status: DonationStatus.SUCCESS,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      paymentRef: 'NEFT-HDFC-55443322',
      donorName: 'Ananya Iyer',
      donorEmail: 'ananya.iyer@example.com',
      notes: 'Dedicated in memory of late grandfather.',
      recordedById: admin.id,
      allocations: {
        create: [
          { projectId: project2.id, fundingCategoryId: project2.fundingCategories.find((category) => category.name === 'Operation Theatre & Surgeon Charges')!.id, amount: 20000.00 },
        ],
      },
      events: {
        create: [
          { eventType: DonationEventType.DONATION_RECEIVED, title: 'Contribution Recorded', description: 'Donation of ₹20,000 received via NEFT transfer.' },
          { eventType: DonationEventType.PAYMENT_RECORDED, title: 'Bank Settlement Verified', description: 'Receipt confirmed by admin under NEFT-HDFC-55443322.' },
          { eventType: DonationEventType.FUNDS_ALLOCATED, title: 'Fully Allocated to Pediatric Surgery', description: '100% of contribution reserved for Child OT procedure.' },
        ],
      },
    },
  });
  console.log('✅ Seeded Sample Donations with Full Activity Timelines');

  // 8. Seed Audit Log Trail
  await prisma.auditLog.createMany({
    data: [
      { actorId: admin.id, entityType: 'NGO', entityId: shikshaNGO.id, action: 'VERIFY_NGO', newValue: { verificationStatus: 'VERIFIED' } },
      { actorId: admin.id, entityType: 'Project', entityId: project1.id, action: 'APPROVE_PROJECT', newValue: { status: 'ACTIVE' } },
      { actorId: admin.id, entityType: 'Donation', entityId: donation1.id, action: 'RECORD_DONATION', newValue: { receiptNumber: 'IMP-2026-10042', amount: 15000.00 } },
      { actorId: admin.id, entityType: 'Expense', entityId: expense1.id, action: 'VERIFY_EXPENSE', newValue: { status: 'VERIFIED', amount: 7500.00 } },
    ],
  });
  console.log('✅ Seeded Immutable Audit Trail Entries');

  // 9. Seed Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: donor1.id,
        type: NotificationType.DONATION_SUCCESS,
        title: 'Donation Receipt Generated',
        message: 'Your donation of ₹15,000 (Receipt #IMP-2026-10042) has been confirmed.',
        link: '/track/IMP-2026-10042',
      },
      {
        userId: donor1.id,
        type: NotificationType.EXPENSE_VERIFIED,
        title: 'Proof Uploaded for Your Project!',
        message: 'Shiksha Foundation uploaded verified invoices and photos for Tablet Kits.',
        link: '/track/IMP-2026-10042',
      },
      {
        userId: shikshaAdmin.id,
        type: NotificationType.NGO_VERIFIED,
        title: 'NGO Verification Approved',
        message: 'Your NGO Shiksha Education Foundation is now officially verified on ImpactTrack.',
        link: '/dashboard/ngo',
      },
    ],
  });
  console.log('✅ Seeded In-App Notifications');

  console.log('✨ All seed data created successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
