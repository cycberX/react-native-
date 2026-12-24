import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface SocialdineLogoProps {
  size?: number;
}

/**
 * Vector logo mark sourced from docs/logo.svg
 */
export function SocialdineLogo({ size = 36 }: SocialdineLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Rect width={64} height={64} rx={14} fill="#003629" />
      <Rect
        x={6}
        y={6}
        width={52}
        height={52}
        rx={10}
        stroke="#8ABDA9"
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      <Path
        d="M22 41.5C22 44.5 25.5 46 32 46C38.5 46 42 43.2 42 39.2C42 35.1 38.2 33.4 31.8 31.8C26.1 30.4 23 28.9 23 25.4C23 21.6 26.6 19 32 19C37.2 19 40.5 20.9 41 23.6"
        stroke="#FFF8F5"
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Circle cx={44} cy={20} r={3.5} fill="#FFAF71" />
    </Svg>
  );
}
