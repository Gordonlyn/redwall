import React, { createElement as el, useMemo } from 'react';
import { View } from 'react-native';

import {
  computeSunHorizonLayout,
  type SunHorizonLayoutInput,
} from '@/lib/sunHorizonLayout';

/** Web：DOM &lt;svg&gt;，避免 Metro 解析 react-native-svg 失败 */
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

  const svg = el(
    'svg',
    {
      width,
      height: h,
      style: { display: 'block' as const },
    },
    el(
      'defs',
      null,
      el(
        'linearGradient',
        { id: 'sunArcGrad', x1: '0', y1: '0', x2: String(width), y2: '0' },
        el('stop', { offset: '0', stopColor: 'rgba(120,185,255,0.95)' }),
        el('stop', { offset: '0.45', stopColor: 'rgba(255,214,140,0.98)' }),
        el('stop', { offset: '1', stopColor: 'rgba(255,150,85,0.95)' })
      )
    ),
    el('line', {
      x1: horizonX1,
      y1: hy,
      x2: horizonX2,
      y2: hy,
      stroke: 'rgba(255,255,255,0.2)',
      strokeWidth: 1,
      strokeDasharray: '4 5',
    }),
    el('path', {
      d: arcPath,
      stroke: 'url(#sunArcGrad)',
      strokeWidth: 3,
      strokeLinecap: 'round',
      fill: 'none',
    }),
    el('circle', { cx: pSr.x, cy: pSr.y, r: 5, fill: 'rgba(255,220,150,0.95)' }),
    el('circle', { cx: pSr.x, cy: pSr.y, r: 2.5, fill: 'rgba(255,255,255,0.9)' }),
    el('circle', { cx: pMx.x, cy: pMx.y, r: 6, fill: 'rgba(255,200,90,0.98)' }),
    el('circle', { cx: pMx.x, cy: pMx.y, r: 2.5, fill: 'rgba(255,255,255,0.95)' }),
    el('circle', { cx: pSs.x, cy: pSs.y, r: 5, fill: 'rgba(255,160,95,0.95)' }),
    el('circle', { cx: pSs.x, cy: pSs.y, r: 2.5, fill: 'rgba(255,255,255,0.9)' })
  );

  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'flex-start', marginBottom: 10 }}>{svg}</View>
  );
}
