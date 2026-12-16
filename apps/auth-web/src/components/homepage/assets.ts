/** Public Edibot / mascot assets copied from school-web icons. */
export const EDIBOT = {
  smile: '/edibot/edibotsmile.png',
  happy: '/edibot/edibothappy.png',
  happyCutout: '/edibot/edibothappy-cutout.png',
  playful: '/edibot/edibotplayful.png',
  love: '/edibot/edibotlovehands.png',
  confident: '/edibot/edibotconfident.png',
  sad: '/edibot/edibotsad.png',
  angry: '/edibot/edibotangry.png',
  crying: '/edibot/edibotcrying.png',
} as const;

export const MEDIA = {
  allRobots: '/edibot/allrobots.png',
  robot1: '/edibot/Robot1.png',
  robot: '/edibot/Robot.png',
  robotWheel: '/edibot/RobotWheel.png',
  maskot: '/edibot/maskot.png',
  clouds: '/edibot/Clouds.png',
  cloud2: '/edibot/Cloud2.png',
  aeroplane: '/edibot/aeroplane.png',
  question: '/edibot/questionmark.png',
  cartoon: '/edibot/cartoon.png',
  platformVideo: '/videos/edinnoverse-platform.mp4',
  storiesVideo: '/videos/edinnoverse-stories.mp4',
  simVideo: '/videos/edinnoverse-sim.mp4',
  mentorVideo: '/videos/edinnoverse-mentor.mp4',
  hardwareVideo: '/videos/edinnoverse-hardware.mp4',
  heroVideo: '/videos/edinnoverse-hero.mp4',
  heroIllustration: '/scenes/hero-platform.png',
} as const;

export const INTRO_ICONS = [
  { src: '/intro/robot.png', title: 'ROBOT', subtitle: 'HANDS-ON BUILDS' },
  { src: '/intro/orbit.png', title: 'ORBIT', subtitle: 'DOMAIN WORLDS' },
  { src: '/intro/bits.png', title: 'BITS', subtitle: 'BLOCK CODING' },
  { src: '/intro/sprout.png', title: 'SPROUT', subtitle: 'REAL PROJECTS' },
] as const;

export const INTRO_ILLUSTRATION = '/intro/hero-watercolor.png';

export const CTA_BACKGROUNDS = [
  { word: 'Learn', src: '/cta/learn.png' },
  { word: 'Build', src: '/cta/build.png' },
  { word: 'Code', src: '/cta/code.png' },
  { word: 'Simulate', src: '/cta/simulate.png' },
  { word: 'Achieve', src: '/cta/achieve.png' },
] as const;

export const AUDIENCE_IMAGES = [
  '/audience/students.png',
  '/audience/teachers.png',
  '/audience/schools.png',
] as const;

export const JOURNEY_MEDIA = [
  {
    image: '/journey/journey-discover.png',
    video: MEDIA.storiesVideo,
    kind: 'image' as const,
    fit: 'cover' as const,
    stage: 'dark' as const,
  },
  {
    image: '/journey/journey-learn.png',
    video: MEDIA.mentorVideo,
    kind: 'video' as const,
    fit: 'cover' as const,
    stage: 'dark' as const,
  },
  {
    image: '/journey/journey-build.png',
    video: MEDIA.hardwareVideo,
    kind: 'video' as const,
    fit: 'cover' as const,
    stage: 'dark' as const,
  },
  {
    image: '/journey/journey-code.png',
    video: MEDIA.simVideo,
    kind: 'image' as const,
    fit: 'cover' as const,
    stage: 'dark' as const,
  },
  {
    image: '/journey/journey-apply.png',
    video: MEDIA.platformVideo,
    kind: 'image' as const,
    fit: 'contain' as const,
    stage: 'dark' as const,
  },
  {
    image: '/journey/journey-achieve.png',
    video: MEDIA.storiesVideo,
    kind: 'image' as const,
    fit: 'contain' as const,
    stage: 'light' as const,
  },
] as const;

export const EDIBOT_MOODS = [
  { src: EDIBOT.smile, label: 'Smile' },
  { src: EDIBOT.happy, label: 'Happy' },
  { src: EDIBOT.playful, label: 'Playful' },
  { src: EDIBOT.love, label: 'Love' },
  { src: EDIBOT.confident, label: 'Confident' },
] as const;

export const EDIBOT_GALLERY = Object.values(EDIBOT);
