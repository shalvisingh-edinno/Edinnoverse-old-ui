/** Models for the Password Authentication simulation (school campus + gate). */
export const SECURE_ACCESS_MODELS = {
  school: '/models/motion-detection-light/high_school.glb',
  /**
   * Girl and boy each ship as a matching walk + button-push pair on one skeleton.
   * Do not mix boy clips onto the girl mesh (or the reverse) — bone names differ.
   */
  walkGirl: '/models/password-authentication/walking.glb',
  pushGirl: '/models/password-authentication/button-push.glb',
  walkBoy: '/models/password-authentication/walking-boy.glb',
  pushBoy: '/models/password-authentication/button-push-boy.glb',
  teacher: '/models/password-authentication/female-teacher.glb',
  doorLock: '/models/password-authentication/keypad-door-lock.glb',
  /** Animated classroom gate — opens only when password is correct. */
  classroomDoor: '/models/password-authentication/wooden-door-animated.glb',
  classroom: '/models/password-authentication/classroom.glb',
  /** Ambient crowd — corridor + campus (static / looped idle). */
  studentSolo: '/models/password-authentication/student.glb',
  studentPair: '/models/password-authentication/student_2.glb',
  studentGroup: '/models/password-authentication/a_group_of_student.glb',
  ps1Student: '/models/password-authentication/ps1_psx_high_school_character.glb',
  schoolBus: '/models/password-authentication/school_bus.glb',
  keypadPanel: '/models/common/4x4%20keypad%20).glb',
  lcd: '/models/common/16x2%20LCD%20display.glb',
  arduino: '/models/common/arduino-uno.glb',
  led: '/models/common/led.glb',
  buzzer: '/models/common/Buzzer.glb',
} as const;

/**
 * First-floor hall slab after a correct SkeletonUtils fit of high_school.glb
 * (storey above ground: ~3.54). Keep in sync with controlRoomTypes.
 */
export const SCHOOL_FLOOR_Y = 3.56;
