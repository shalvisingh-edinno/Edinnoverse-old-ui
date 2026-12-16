/** Homepage copy — aligned to Edinnoverse marketing screenshot. */

export const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Learning Journey', href: '#journey' },
  { label: 'Domains', href: '#domains' },
  { label: 'Platform', href: '#platform' },
  { label: 'For Schools', href: '#schools' },
] as const;

export const VIDEO_HEADER = {
  title: 'Edinnoverse',
  body: 'A Futuristic Learning Platform that combines curriculum, robotics, coding, virtual simulations, assessments and learning analytics into one unified platform.',
  cta: 'Exploring',
  ctaHref: '#intro',
} as const;

export const HERO = {
  brand: 'Edinnoverse',
  mainHeading: 'STEM and Robotics platform',
  headline: 'A playful STEM and Robotics universe where students learn, build, code, and simulate',
  body: 'Edinnoverse brings together guided learning, DIY projects, coding, simulations, and assessments in one connected platform. Teachers can manage classes and monitor progress, while schools get a structured system for implementation and reporting.',
  tags: [
    { label: 'Explore interests', href: '#domains', accent: 'sky' },
    { label: 'Watch & learn', href: '#journey', accent: 'orange' },
    { label: 'Build & code', href: '#platform', accent: 'sky' },
    { label: 'Earn certificates', href: '#journey', accent: 'orange' },
  ] as const,
} as const;

export const JOURNEY = {
  eyebrow: 'Journey to Excellence',
  title: 'More than lessons. A complete journey from exploration to execution.',
  body: 'Edinnoverse turns curiosity into expertise with a holistic path — discover interests, learn concepts, build projects, write code, apply knowledge, and achieve milestones.',
} as const;

export const ADVANTAGE = {
  eyebrow: 'The learning journey',
  steps: ['Discover', 'Learn', 'Build', 'Code', 'Apply', 'Achieve'] as const,
  items: [
    {
      title: 'Discover interests',
      body: 'Explore multiple domains and find the path that sparks your interest.',
      lines: [
        'Short scenario-based questions to surface curiosity areas.',
        'Interactive recommendations that suggest each learner’s interests.',
        'An adaptive profile that guides students into relevant robotics and STEM simulations.',
      ],
    },
    {
      title: 'Learn concepts',
      body: 'Build a strong foundation in robotics, coding, and hands-on STEM through guided lessons.',
      lines: [
        'Structured courses that sequence videos, eBooks, and DIY projects for each topic.',
        'Concept explanations paired with project stories to connect theory with practice.',
        'Quizzes and Assessments after each module to reinforce understanding before moving on.',
      ],
    },
    {
      title: 'Build projects',
      body: 'Turn ideas into reality through hands-on projects and experimentation.',
      lines: [
        'Step-by-step DIY flows that guide students from idea to build.',
        'Visual instructions that link concepts to real components and actions.',
        'Project checkpoints and reflections to capture what learners built and learned.',
      ],
    },
    {
      title: 'Code solutions',
      body: 'Develop logical thinking and problem-solving through code challenges.',
      lines: [
        'Drag-and-drop code blocks to build programs without syntax barriers.',
        'Visual debugging to see how each block affects the robot’s behavior or simulation.',
      ],
    },
    {
      title: 'Run simulations',
      body: 'Test and experience your build in an interactive virtual environment.',
      lines: [
        'Test how your build and code behave inside a virtual simulation environment.',
        'Explore motion, logic, and interactions before moving to real-world execution.',
        'Learn through safe experimentation and repeatable simulation runs.',
      ],
    },
    {
      title: 'Achieve milestones',
      body: 'Complete challenges, earn certifications, and showcase your achievements.',
      lines: [
        'Built-in assessments aligned with each learning path.',
        'Certificates issued on completion so students can see and share achievements.',
        'Progress dashboards that help learners review what they’ve finished and what comes next.',
      ],
    },
  ],
} as const;

export const DOMAINS = {
  eyebrow: 'Learning Domains',
  title: 'Explore the Edinnoverse domains',
  body: 'Seven immersive worlds — each with its own Edibot guide, challenges, and STEM adventures.',
} as const;

export const AUDIENCE = {
  eyebrow: 'Tailored Experiences',
  title: 'One platform. Different experiences for students, teachers, and schools.',
  items: [
    {
      role: 'For Students',
      body: 'A space to learn at your own pace and turn effort into visible progress.',
      lines: [
        'Follow guided lessons supported by videos, eBooks, quizzes, and project stories.',
        'Get help while building, coding, and working through practical activities.',
        'See your progress clearly through assessments, certificates, and learning milestones.',
      ],
    },
    {
      role: 'For Teachers',
      body: 'Everything needed to run structured STEM learning with better visibility across the classroom.',
      lines: [
        'Organize classes and assign the right courses to the right learners.',
        'Monitor progress and conduct assessments with a clear view of student performance.',
      ],
    },
    {
      role: 'For Schools',
      body: 'A structured platform to manage users, courses, and implementation across the institution.',
      lines: [
        'Manage students and teachers through one centralized system.',
        'Organize courses and support consistent classroom rollout across teams.',
        'View implementation reports to track platform adoption and delivery.',
      ],
    },
  ],
} as const;

export const HOW_IT_WORKS = {
  eyebrow: 'Interactive Showcase',
  title: 'Watch how Edinnoverse works.',
  subtitle: 'Follow one complete DIY Lab journey — from problem story to virtual arena.',
  cards: [
    {
      step: '01',
      title: 'Problem Statement',
      tag: 'Discover the need',
      body: 'Every DIY Lab begins with a real-world scenario that shows why the challenge matters.',
      detail: 'Students explore the problem with Edibot guidance, understand the need, and get ready to design a STEM solution.',
      image: '/diy-flow/problem.png',
    },
    {
      step: '02',
      title: 'Interactive Quiz',
      tag: 'Check understanding',
      body: 'Short project-linked quizzes confirm students grasp the scenario, concepts, and goals before they start building.',
      detail: 'Questions reinforce key ideas so learners move into assembly with clear intent and stronger foundations.',
      image: '/diy-flow/quiz.png',
    },
    {
      step: '03',
      title: 'Project Assembly',
      tag: 'Build the circuit',
      body: 'Students assemble components in the DIY Lab — placing sensors, modules, and wiring the circuit step by step.',
      detail: 'Guided connections and progress checkpoints teach hardware thinking while keeping every learner on track.',
      image: '/diy-flow/assembly.png',
    },
    {
      step: '04',
      title: 'Block Programming',
      tag: 'Define the logic',
      body: 'Drag-and-drop code blocks define how the project behaves — sense inputs, make decisions, and control outputs.',
      detail: 'Visual debugging and live code output help students see exactly how each block shapes robot and circuit behavior.',
      image: '/diy-flow/block-programming.png',
    },
    {
      step: '05',
      title: 'Virtual Arena',
      tag: 'See it come alive',
      body: 'Run the finished build in a virtual environment so students experience how the project would work in the real world.',
      detail: 'Test logic safely through repeatable simulations before moving from screen to physical deployment.',
      image: '/diy-flow/virtual-arena.png',
    },
  ],
} as const;

export const SCHOOLS = {
  eyebrow: 'For Schools',
  title: 'Bring Edinnoverse to your school',
  body: 'Partner with us to bring a complete STEM learning universe to your classrooms — DIY, coding, simulation, and measurable outcomes.',
  submit: 'Submit Details',
  highlights: [
    {
      title: 'Classroom-ready STEM',
      body: 'DIY kits, block programming, and simulations aligned to your curriculum.',
    },
    {
      title: 'Teacher visibility',
      body: 'Track class progress, assessments, and project completion in one place.',
    },
    {
      title: 'School-wide reporting',
      body: 'Scale across grades with analytics leaders can act on.',
    },
  ],
  fields: [
    'School Name',
    'Coordinator Name',
    'Work Email',
    'Phone Number',
    'City / Location',
    'School Type',
    'Message',
  ] as const,
} as const;

export const FINAL_CTA = {
  eyebrow: 'Your next chapter starts here',
  title: 'Enter the Edinnoverse.',
  body: 'The future of STEM learning is here. Join our community and start your journey today.',
  signIn: 'Sign In',
  signUp: 'Sign Up',
} as const;

export const FOOTER = {
  brand: 'Edinnoverse',
  tagline: 'Empowering every learner with future-ready skills in STEM and beyond.',
  links: ['Home', 'Learning Journey', 'Platform', 'For Schools', 'Privacy', 'Terms'] as const,
  note: '© 2026 Edinnoverse. All rights reserved.',
} as const;

/** Locked common palette — styling only, never shown as homepage copy. */
export const PALETTE = {
  primary: '#1A2B8C',
  cta: '#F5A623',
  background: '#E8F4FD',
  surface: '#FFFFFF',
  muted: '#F5F6FA',
  body: '#6B7280',
  border: '#D1D5DB',
  error: '#EF4444',
  success: '#10B981',
} as const;
