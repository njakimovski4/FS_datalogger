import { useMemo } from 'react';

const TrackMap = ({ currentPosition = 0, totalDistance = 4000 }) => {
  // Simple track outline - a generic race track shape
  const trackPath = useMemo(() => {
    // Create a simple track shape with curves and straights
    const path = [];
    const width = 200;
    const height = 150;
    
    // Start point (top straight)
    path.push(`M ${width * 0.2} ${height * 0.1}`);
    // Right curve
    path.push(`Q ${width * 0.8} ${height * 0.1} ${width * 0.9} ${height * 0.3}`);
    // Right straight
    path.push(`L ${width * 0.9} ${height * 0.7}`);
    // Bottom right curve
    path.push(`Q ${width * 0.9} ${height * 0.9} ${width * 0.7} ${height * 0.9}`);
    // Bottom straight
    path.push(`L ${width * 0.3} ${height * 0.9}`);
    // Bottom left curve
    path.push(`Q ${width * 0.1} ${height * 0.9} ${width * 0.1} ${height * 0.7}`);
    // Left straight
    path.push(`L ${width * 0.1} ${height * 0.3}`);
    // Top left curve
    path.push(`Q ${width * 0.1} ${height * 0.1} ${width * 0.2} ${height * 0.1}`);
    path.push('Z');
    
    return path.join(' ');
  }, []);

  // Calculate position on track (simplified - maps distance to position on track path)
  const position = useMemo(() => {
    if (!totalDistance || totalDistance === 0) return { x: 60, y: 20 };
    const progress = (currentPosition % totalDistance) / totalDistance;
    
    // Map progress around the track (simplified positioning)
    const width = 200;
    const height = 150;
    
    // Calculate position based on progress around track
    if (progress < 0.25) {
      // Top section
      const t = progress * 4;
      return { x: 40 + t * 140, y: 15 };
    } else if (progress < 0.5) {
      // Right section
      const t = (progress - 0.25) * 4;
      return { x: 180, y: 15 + t * 60 };
    } else if (progress < 0.75) {
      // Bottom section
      const t = (progress - 0.5) * 4;
      return { x: 180 - t * 140, y: 135 };
    } else {
      // Left section
      const t = (progress - 0.75) * 4;
      return { x: 20, y: 135 - t * 60 };
    }
  }, [currentPosition, totalDistance]);

  return (
    <div className="relative" style={{ width: '200px', height: '150px' }}>
      <svg
        width="200"
        height="150"
        viewBox="0 0 200 150"
        className="absolute inset-0"
      >
        {/* Track outline */}
        <path
          d={trackPath}
          fill="none"
          stroke="white"
          strokeWidth="2"
          opacity="0.8"
        />
        {/* Car position indicator */}
        <circle
          cx={position.x}
          cy={position.y}
          r="4"
          fill="#ef4444"
          stroke="white"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
};

export default TrackMap;




