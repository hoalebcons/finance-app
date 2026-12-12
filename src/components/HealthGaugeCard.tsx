import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { COLORS } from '../constants/theme';
import {
  formatVnd,
  getHealthStatus,
  HealthLabel,
} from '../utils/finance';

export interface HealthGaugeCardProps {
  remainingPerDay: number;
  standardDailySpending: number;
  healthRatio: number;
  onEditStandard: () => void;
}

const SCALE_LABELS: { label: HealthLabel; color: string }[] = [
  { label: 'Very Bad', color: '#DC2626' },
  { label: 'Bad', color: '#EA580C' },
  { label: 'Moderate', color: '#CA8A04' },
  { label: 'Good', color: '#65A30D' },
  { label: 'Very Good', color: '#16A34A' },
];

export function HealthGaugeCard({
  standardDailySpending,
  healthRatio,
  onEditStandard,
}: HealthGaugeCardProps) {
  const status = getHealthStatus(healthRatio);

  // Semi-circular gauge geometry
  const width = 260;
  const height = 148;
  const cx = width / 2;
  const cy = 128;
  const radius = 104;
  const strokeWidth = 18;

  const clampedProgress = Math.max(0, Math.min(1, healthRatio));
  const theta = Math.PI * (1 - clampedProgress);
  const pointerX = cx + radius * Math.cos(theta);
  const pointerY = cy - radius * Math.sin(theta);

  const needleRadius = radius - 22;
  const needleTipX = cx + needleRadius * Math.cos(theta);
  const needleTipY = cy - needleRadius * Math.sin(theta);

  const arcPath = `M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>Sức khỏe tài chính</Text>
          <Text style={styles.standardText}>
            Chuẩn ngày: {formatVnd(standardDailySpending)}
          </Text>
        </View>

        <Pressable
          onPress={onEditStandard}
          style={({ pressed }) => [
            styles.editBtn,
            pressed && styles.editBtnPressed,
          ]}
        >
          <Ionicons
            name="options-outline"
            size={14}
            color={COLORS.primaryDark}
          />
          <Text style={styles.editBtnText}>Điều chỉnh</Text>
        </Pressable>
      </View>

      <View style={styles.gaugeWrap}>
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <LinearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#EF4444" />
              <Stop offset="45%" stopColor="#F59E0B" />
              <Stop offset="70%" stopColor="#EAB308" />
              <Stop offset="88%" stopColor="#84CC16" />
              <Stop offset="100%" stopColor="#16A34A" />
            </LinearGradient>
          </Defs>

          {/* Subtle outer track */}
          <Path
            d={arcPath}
            fill="none"
            stroke={COLORS.surfaceMuted}
            strokeWidth={strokeWidth + 6}
            strokeLinecap="round"
          />

          {/* Main Red -> Yellow -> Green gradient arc */}
          <Path
            d={arcPath}
            fill="none"
            stroke="url(#healthGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Needle indicator */}
          <Line
            x1={cx}
            y1={cy}
            x2={needleTipX}
            y2={needleTipY}
            stroke={COLORS.text}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Circle cx={cx} cy={cy} r={6} fill={COLORS.text} />

          {/* Active position marker on arc */}
          <Circle
            cx={pointerX}
            cy={pointerY}
            r={9}
            fill="#FFFFFF"
            stroke={status.color}
            strokeWidth={4}
          />
        </Svg>

        <View style={styles.centerStatus}>
          <View
            style={[styles.statusBadge, { backgroundColor: status.badgeBg }]}
          >
            <Text style={[styles.statusBadgeText, { color: status.badgeText }]}>
              {status.label}
            </Text>
          </View>
          <Text style={styles.ratioText}>
            Tỷ lệ: {Math.max(0, healthRatio).toFixed(2)}x
          </Text>
        </View>
      </View>

      <View style={styles.scaleRow}>
        {SCALE_LABELS.map((item, idx) => {
          const isActive = idx === status.levelIndex;
          return (
            <View
              key={item.label}
              style={[
                styles.scaleItem,
                isActive && {
                  backgroundColor: status.badgeBg,
                  borderColor: item.color,
                },
              ]}
            >
              <View
                style={[styles.scaleDot, { backgroundColor: item.color }]}
              />
              <Text
                style={[
                  styles.scaleText,
                  isActive && { color: COLORS.text, fontWeight: '700' },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  standardText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceGreen,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  editBtnPressed: {
    opacity: 0.8,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  gaugeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStatus: {
    alignItems: 'center',
    marginTop: -6,
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 15,
    fontWeight: '800',
  },
  ratioText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    fontVariant: ['tabular-nums'],
  },
  scaleRow: {
    flexDirection: 'row',
    gap: 4,
  },
  scaleItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: COLORS.background,
  },
  scaleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  scaleText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
