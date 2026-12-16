'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/obstacle-alert-system/scene-1-launch.png',
  scene2: '/assets/problem-story/obstacle-alert-system/scene-2-exploring.png',
  scene3: '/assets/problem-story/obstacle-alert-system/scene-3-close-call.png',
  scene4: '/assets/problem-story/obstacle-alert-system/scene-4-question.png',
  problemStatement:
    '/assets/problem-story/obstacle-alert-system/problem-statement-v1.png',
} as const;

export const obstacleAlertProblemStory: DiyProblemStoryConfig = {
  storyTitle: "Rover Close Call",
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'big-launch',
      sceneNumber: 1,
      title: 'The Big Launch',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        "ISRO's most exciting mission yet — Rover — has just launched into space. It is built to explore the dark and rocky surface of the Moon and send back data that no human has ever collected before.",
    },
    {
      id: 'exploring-unknown',
      sceneNumber: 2,
      title: 'Exploring the Unknown',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        "Rover moves through the Moon's surface carefully — taking photos, collecting data and sending signals back to Earth. But the Moon is full of surprises — sharp rocks, deep craters and sudden drops.",
    },
    {
      id: 'close-call',
      sceneNumber: 3,
      title: 'The Close Call',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        "Deep inside a dark crater, a sharp boulder appears right in its path. The team at mission control screams — STOP! But by the time the signal reaches Rover, it is already too close. It needs to think for itself.",
    },
    {
      id: 'the-question',
      sceneNumber: 4,
      title: 'The Question',
      imageUrl: SCENE_IMAGES.scene4,
      narration:
        'If only Rover had an onboard system — something that could detect an obstacle right in front of it and send an alert instantly, before it is too late. A sensor. A signal. A saved mission.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      "Rover is exploring the Moon's surface on a critical ISRO mission — but the 3-second signal delay means mission control cannot stop in time when an obstacle appears. It needs an onboard Obstacle Alert System that can detect any rock or block in its path and trigger an alert immediately — so the mission stays safe and keeps moving forward.",
    studentChallenge:
      "Build an Obstacle Alert System using an Arduino Uno, an ultrasonic sensor and a buzzer, so that Rover automatically detects any obstacle in its path and triggers an alert before a collision occurs — keeping the mission alive and safe on the Moon's surface.",
    highlightTerms: [
      { term: 'Obstacle Alert System', className: 'font-bold text-amber-300' },
      { term: 'Rover Arjun', className: 'font-bold text-sky-300' },
      { term: 'Arduino Uno', className: 'font-bold text-violet-300' },
      { term: 'ultrasonic sensor', className: 'font-bold text-cyan-300' },
      { term: 'buzzer', className: 'font-bold text-orange-300' },
    ],
  },
  startCta: 'Start Quiz',
};
