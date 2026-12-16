import { PrismaClient, Role, PlanTier, SubscriptionStatus, TransferMethod, ComponentCategory } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Tenant ────────────────────────────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'dev-school-district' },
    update: {},
    create: {
      name: 'Dev School District',
      slug: 'dev-school-district',
      plan_tier: PlanTier.pro,
      max_students: 500,
      billing_email: 'billing@devdistrict.example',
      subscription_status: SubscriptionStatus.active,
    },
  });
  console.log('✅ Tenant:', tenant.name);

  // ── School ────────────────────────────────────────────────────────────────
  const school = await prisma.school.upsert({
    where: { id: 'school-dev-001' },
    update: {},
    create: {
      id: 'school-dev-001',
      tenant_id: tenant.id,
      name: 'Dev Model School',
      city: 'Mumbai',
      state: 'Maharashtra',
    },
  });
  console.log('✅ School:', school.name);

  // ── Users ─────────────────────────────────────────────────────────────────
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@devschool.example' },
    update: {},
    create: {
      tenant_id: tenant.id,
      cognito_sub: 'dev-cognito-sub-admin',
      role: Role.school_admin,
      name: 'Dev Admin',
      email: 'admin@devschool.example',
      school_id: school.id,
    },
  });

  const teacherUser = await prisma.user.upsert({
    where: { email: 'teacher@devschool.example' },
    update: {},
    create: {
      tenant_id: tenant.id,
      cognito_sub: 'dev-cognito-sub-teacher',
      role: Role.teacher,
      name: 'Priya Sharma',
      email: 'teacher@devschool.example',
      school_id: school.id,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'student@devschool.example' },
    update: {},
    create: {
      tenant_id: tenant.id,
      cognito_sub: 'dev-cognito-sub-student',
      role: Role.student,
      name: 'Arjun Dev',
      email: 'student@devschool.example',
      school_id: school.id,
      grade: 8,
    },
  });
  console.log('✅ Users: admin, teacher, student');

  // ── Classroom ─────────────────────────────────────────────────────────────
  const classroom = await prisma.classroom.upsert({
    where: { class_code: 'DEV8A' },
    update: {},
    create: {
      school_id: school.id,
      name: '8A Science',
      grade: 8,
      section: 'A',
      academic_year: '2026-27',
      class_code: 'DEV8A',
      teacher_id: teacherUser.id,
    },
  });

  await prisma.classroomStudent.upsert({
    where: { classroom_id_student_id: { classroom_id: classroom.id, student_id: studentUser.id } },
    update: {},
    create: { classroom_id: classroom.id, student_id: studentUser.id },
  });
  console.log('✅ Classroom:', classroom.name);

  // ── Components ────────────────────────────────────────────────────────────
  const arduinoUno = await prisma.component.upsert({
    where: { id: 'comp-arduino-uno' },
    update: {},
    create: {
      id: 'comp-arduino-uno',
      name: 'Arduino UNO R3',
      category: ComponentCategory.controller,
      unit_cost_inr: 850,
    },
  });

  const ledRed = await prisma.component.upsert({
    where: { id: 'comp-led-red' },
    update: {},
    create: {
      id: 'comp-led-red',
      name: 'LED Red 5mm',
      category: ComponentCategory.actuator,
      unit_cost_inr: 5,
    },
  });

  const resistor220 = await prisma.component.upsert({
    where: { id: 'comp-resistor-220' },
    update: {},
    create: {
      id: 'comp-resistor-220',
      name: 'Resistor 220Ω',
      category: ComponentCategory.sensor,
      unit_cost_inr: 2,
    },
  });
  console.log('✅ Components seeded');

  // ── Sample Project ────────────────────────────────────────────────────────
  const project = await prisma.projectCatalog.upsert({
    where: { project_slug: 'grade8-traffic-light' },
    update: {},
    create: {
      grade: 8,
      project_num: 1,
      title: 'Traffic Light Controller',
      description: 'Build a 3-LED traffic light system with Arduino UNO and program the timing sequence using block-based coding.',
      difficulty: 1,
      cost_inr: 900,
      theme: 'smart_city',
      transfer_method: TransferMethod.usb_serial,
      virtual_tool: 'circuit_3d',
      board_type: 'arduino_uno',
      is_interactive: true,
      has_simulation: true,
      project_slug: 'grade8-traffic-light',
      simulation_config: {
        sim_type: 'circuit_3d',
        scene: {
          board: 'arduino_uno',
          components: [
            { type: 'led', color: 'red', pin: 9, position: [0, 0.5, 0] },
            { type: 'led', color: 'yellow', pin: 10, position: [0.3, 0.5, 0] },
            { type: 'led', color: 'green', pin: 11, position: [0.6, 0.5, 0] },
          ],
        },
        emulator: { type: 'avr8js', clock_mhz: 16 },
        validation: {
          expected_sequence: ['D9:HIGH', 'D10:HIGH', 'D11:HIGH'],
          timing_tolerance_ms: 200,
        },
      },
    },
  });

  await prisma.projectComponent.upsert({
    where: { project_id_component_id: { project_id: project.id, component_id: arduinoUno.id } },
    update: {},
    create: { project_id: project.id, component_id: arduinoUno.id, quantity: 1 },
  });
  await prisma.projectComponent.upsert({
    where: { project_id_component_id: { project_id: project.id, component_id: ledRed.id } },
    update: {},
    create: { project_id: project.id, component_id: ledRed.id, quantity: 3 },
  });
  await prisma.projectComponent.upsert({
    where: { project_id_component_id: { project_id: project.id, component_id: resistor220.id } },
    update: {},
    create: { project_id: project.id, component_id: resistor220.id, quantity: 3 },
  });

  await prisma.projectStep.createMany({
    skipDuplicates: true,
    data: [
      { project_id: project.id, tab: 'circuit', order_index: 1, title: 'Wire the LEDs', instructions: 'Connect LEDs to pins 9, 10, 11 via 220Ω resistors.', hint_text: 'Each LED anode connects to the digital pin; cathode to GND via resistor.', max_xp: 50 },
      { project_id: project.id, tab: 'blocks', order_index: 2, title: 'Program the Sequence', instructions: 'Use blocks to set each LED HIGH in sequence with 1 second delays.', hint_text: 'Use the "set pin HIGH" block inside a loop with a 1000ms delay.', max_xp: 50 },
      { project_id: project.id, tab: 'simulate', order_index: 3, title: 'Run Simulation', instructions: 'Click Run and verify LEDs light up in red → yellow → green order.', max_xp: 75 },
    ],
  });
  console.log('✅ Project:', project.title);

  // ── Badges ────────────────────────────────────────────────────────────────
  const badges = [
    { name: 'First Build', description: 'Complete your first project (any mode)', icon_url: 'assets/badges/first-build.webp', criteria: { type: 'project_complete', count: 1 }, xp_threshold: 0 },
    { name: 'Circuit Master', description: 'Complete 5 circuit steps without any hints', icon_url: 'assets/badges/circuit-master.webp', criteria: { type: 'circuit_steps_no_hints', count: 5 }, xp_threshold: 50 },
    { name: 'Block Wizard', description: 'Build a complete Blockly program without hints', icon_url: 'assets/badges/block-wizard.webp', criteria: { type: 'blocks_complete_no_hints', count: 1 }, xp_threshold: 50 },
    { name: 'Code Switcher', description: 'Complete a project using the Code tab instead of Blocks', icon_url: 'assets/badges/code-switcher.webp', criteria: { type: 'code_tab_complete', count: 1 }, xp_threshold: 75 },
    { name: 'ML Pioneer', description: 'Train and deploy a model to a physical device', icon_url: 'assets/badges/ml-pioneer.webp', criteria: { type: 'ml_deployed_to_device', count: 1 }, xp_threshold: 100 },
    { name: 'Independent Builder', description: 'Complete a full project with zero hint requests', icon_url: 'assets/badges/independent-builder.webp', criteria: { type: 'full_project_no_hints', count: 1 }, xp_threshold: 100 },
    { name: 'Streak Starter', description: 'Log in 3 days in a row', icon_url: 'assets/badges/streak-starter.webp', criteria: { type: 'streak', days: 3 }, xp_threshold: 0 },
    { name: 'Week Warrior', description: 'Log in 7 days in a row', icon_url: 'assets/badges/week-warrior.webp', criteria: { type: 'streak', days: 7 }, xp_threshold: 50 },
    { name: 'Month Master', description: 'Log in 30 days in a row', icon_url: 'assets/badges/month-master.webp', criteria: { type: 'streak', days: 30 }, xp_threshold: 200 },
    { name: 'Early Bird', description: 'Submit an assignment 48+ hours before due date', icon_url: 'assets/badges/early-bird.webp', criteria: { type: 'early_submission', hours: 48 }, xp_threshold: 25 },
    { name: 'Hardware Hero', description: 'Successfully upload firmware to physical hardware 3 times', icon_url: 'assets/badges/hardware-hero.webp', criteria: { type: 'hw_upload_success', count: 3 }, xp_threshold: 75 },
    { name: 'Agri Explorer', description: 'Complete 3 projects in the Agri domain', icon_url: 'assets/badges/agri-explorer.webp', criteria: { type: 'domain_project_complete', domain: 'agri', count: 3 }, xp_threshold: 0 },
    { name: 'Aero Explorer', description: 'Complete 3 projects in the Aerospace domain', icon_url: 'assets/badges/aero-explorer.webp', criteria: { type: 'domain_project_complete', domain: 'aerospace', count: 3 }, xp_threshold: 0 },
    { name: 'Health Explorer', description: 'Complete 3 projects in the Health domain', icon_url: 'assets/badges/health-explorer.webp', criteria: { type: 'domain_project_complete', domain: 'health', count: 3 }, xp_threshold: 0 },
    { name: 'City Explorer', description: 'Complete 3 projects in the Smart City domain', icon_url: 'assets/badges/city-explorer.webp', criteria: { type: 'domain_project_complete', domain: 'smart_city', count: 3 }, xp_threshold: 0 },
    { name: 'Domain Master', description: 'Complete 5 projects in any single domain', icon_url: 'assets/badges/domain-master.webp', criteria: { type: 'domain_project_complete_any', count: 5 }, xp_threshold: 100 },
    { name: 'Cross-Domain Builder', description: 'Complete at least 1 project in 3 different domains', icon_url: 'assets/badges/cross-domain.webp', criteria: { type: 'distinct_domains_complete', count: 3 }, xp_threshold: 75 },
    { name: 'Forum Publisher', description: 'Get first post approved to the Collaboration Forum', icon_url: 'assets/badges/forum-publisher.webp', criteria: { type: 'forum_post_approved', count: 1 }, xp_threshold: 30 },
    { name: 'Community Star', description: 'Receive 10 likes across Forum posts', icon_url: 'assets/badges/community-star.webp', criteria: { type: 'forum_likes_received', count: 10 }, xp_threshold: 20 },
    { name: 'Innovator Level', description: 'Reach XP Level 4 (1,300 XP)', icon_url: 'assets/badges/innovator-level.webp', criteria: { type: 'total_xp', threshold: 1300 }, xp_threshold: 0 },
    { name: 'Engineer Level', description: 'Reach XP Level 5 (2,200 XP)', icon_url: 'assets/badges/engineer-level.webp', criteria: { type: 'total_xp', threshold: 2200 }, xp_threshold: 0 },
    { name: 'Legend', description: 'Reach XP Level 10 (18,000 XP)', icon_url: 'assets/badges/legend.webp', criteria: { type: 'total_xp', threshold: 18000 }, xp_threshold: 500 },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: {},
      create: badge,
    });
  }
  console.log(`✅ Badges seeded: ${badges.length}`);

  console.log('\n🎉 Seed complete.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
