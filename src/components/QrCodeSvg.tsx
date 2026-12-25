import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import Svg, { Path, Rect } from 'react-native-svg';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
}

export function QrCodeSvg({
  value,
  size = 104,
  color = '#003629',
  backgroundColor = '#FFFFFF',
}: QrCodeSvgProps) {
  const { pathData, moduleCount } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const data = qr.modules.data;
    const parts: string[] = [];

    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (data[row * count + col]) {
          parts.push(`M${col},${row}h1v1h-1z`);
        }
      }
    }

    return { pathData: parts.join(''), moduleCount: count };
  }, [value]);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${moduleCount} ${moduleCount}`}>
      <Rect width={moduleCount} height={moduleCount} fill={backgroundColor} />
      <Path d={pathData} fill={color} />
    </Svg>
  );
}
