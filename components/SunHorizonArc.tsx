import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import {
  computeSunHorizonLayout,
  type SunHorizonLayoutInput,
} from '@/lib/sunHorizonLayout';

/** iOS / Android：react-native-svg（Web 使用 SunHorizonArc.web.tsx） */
export function SunHorizonArc(props: SunHorizonLayoutInput) {
  const layout = useMemo(
    () => computeSunHorizonLayout(props),
    [
      props.width,
      props.sunriseIso,
      props.sunsetIso,
      props.maxTempTimeIso,
      props.utcOffsetSeconds,
    ]
  );

  if (!layout) return null;

  const { width, h, hy, arcPath, pSr, pMx, pSs, horizonX1, horizonX2 } = layout;

  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'flex-start', marginBottom: 10 }}>
      <Svg width={width} height={h}>
        <Defs>
          <LinearGradient id="sunArcGrad" x1="0" y1="0" x2={String(width)} y2="0">
            <Stop offset="0" stopColor="rgba(120,185,255,0.95)" />
            <Stop offset="0.45" stopColor="rgba(255,214,140,0.98)" />
            <Stop offset="1" stopColor="rgba(255,150,85,0.95)" />
          </LinearGradient>
        </Defs>

        <Line
          x1={horizonX1}
          y1={hy}
          x2={horizonX2}
          y2={hy}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={1}
          strokeDasharray="4 5"
        />

        <Path
          d={arcPath}
          stroke="url(#sunArcGrad)"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />

        <Circle cx={pSr.x} cy={pSr.y} r={5} fill="rgba(255,220,150,0.95)" />
        <Circle cx={pSr.x} cy={pSr.y} r={2.5} fill="rgba(255,255,255,0.9)" />

        <Circle cx={pMx.x} cy={pMx.y} r={6} fill="rgba(255,200,90,0.98)" />
        <Circle cx={pMx.x} cy={pMx.y} r={2.5} fill="rgba(255,255,255,0.95)" />

        <Circle cx={pSs.x} cy={pSs.y} r={5} fill="rgba(255,160,95,0.95)" />
        <Circle cx={pSs.x} cy={pSs.y} r={2.5} fill="rgba(255,255,255,0.9)" />
      </Svg>
    </View>
  );
}
