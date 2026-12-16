'use client';

import React from 'react';

import heroIcon from '../../assets/icons/deeacc2b159f6bc30df705874659a35667fd0cde.png';
import certificateIcon from '../../assets/icons/certificate-icon.svg';
import learningIcon from '../../assets/icons/deeacc2b159f6bc30df705874659a35667fd0cde.png';
import downloadIcon from '../../assets/icons/downloaddvdxcvx 1.png';
import decorativeIcon from '../../assets/icons/Ellipse 933.png';
import educationIcon from '../../assets/icons/RobotWheel.png';
import premiumIcon from '../../assets/icons/Premium Vector___fdgvf 3.png';
// import robotIcon from '../../assets/icons/Robot.png';
import robotIcon from '../../assets/icons/Robot1.png';

type CustomIconName =
  | 'robot'
  | 'education'
  | 'learning'
  | 'certificate'
  | 'hero'
  | 'premium'
  | 'decorative'
  | 'download';

interface CustomIconProps {
  name: CustomIconName;
  size?: number;
  className?: string;
}

const iconMap: Record<CustomIconName, { src: string }> = {
  robot: robotIcon,
  education: educationIcon,
  learning: learningIcon,
  certificate: certificateIcon,
  hero: heroIcon,
  premium: premiumIcon,
  decorative: decorativeIcon,
  download: downloadIcon,
};

export const CustomIcon: React.FC<CustomIconProps> = ({ name, size = 80, className = '' }) => {
  return (
    <img
      src={iconMap[name].src}
      alt={`${name} icon`}
      width={size}
      height={size}
      className={`${className} object-contain`}
    />
  );
};
