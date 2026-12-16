interface StoryboardSceneImageProps {
  src: string;
  index: number;
  cols?: number;
  rows?: number;
  alt: string;
  className?: string;
}

/** Crops one panel from a storyboard grid image (e.g. 3×2 scene sheet). */
export function StoryboardSceneImage({
  src,
  index,
  cols = 3,
  rows = 2,
  alt,
  className = '',
}: StoryboardSceneImageProps) {
  const col = index % cols;
  const row = Math.floor(index / cols);
  const xPercent = cols <= 1 ? 0 : (col / (cols - 1)) * 100;
  const yPercent = rows <= 1 ? 0 : (row / (rows - 1)) * 100;

  return (
    <div
      className={`h-full w-full bg-contain bg-center bg-no-repeat ${className}`}
      style={{
        backgroundImage: `url(${src})`,
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${xPercent}% ${yPercent}%`,
      }}
      role="img"
      aria-label={alt}
    />
  );
}
