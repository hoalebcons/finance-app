import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { formatVnd } from '../utils/finance';

export interface BalanceAndDailySectionProps {
  currentBalance: number;
  remainingPerDay: number;
  remainingDays: number;
  nextMonthFirstIso: string;
  onEditBalance: () => void;
}

export function BalanceAndDailySection({
  currentBalance,
  remainingPerDay,
  remainingDays,
  nextMonthFirstIso,
  onEditBalance,
}: BalanceAndDailySectionProps) {
  const isNegative = currentBalance < 0;

  return (
    <View style={styles.wrapper}>
      {/* B. Current Balance */}
      <View style={styles.balanceCard}>
        <View style={styles.balanceTopRow}>
          <View style={styles.labelRow}>
            <View style={styles.dotGreen} />
            <Text style={styles.balanceLabel}>Số dư hiện tại</Text>
          </View>
          <Pressable
            onPress={onEditBalance}
            style={({ pressed }) => [
              styles.adjustBtn,
              pressed && styles.adjustBtnPressed,
            ]}
          >
            <Ionicons
              name="create-outline"
              size={14}
              color={COLORS.primaryDark}
            />
            <Text style={styles.adjustBtnText}>Điều chỉnh</Text>
          </Pressable>
        </View>

        <Text
          style={[styles.balanceValue, isNegative && styles.negativeValue]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatVnd(currentBalance)}
        </Text>
      </View>

      {/* C. Remaining Amount Per Day */}
      <View style={styles.dailyCard}>
        <View style={styles.dailyHeaderRow}>
          <View style={styles.labelRow}>
            <View style={styles.dotYellow} />
            <Text style={styles.dailyLabel}>Còn lại mỗi ngày</Text>
          </View>
          <View style={styles.daysBadge}>
            <Text style={styles.daysBadgeText}>
              Còn {remainingDays} ngày
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.dailyValue,
            remainingPerDay < 0 && styles.negativeDailyValue,
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatVnd(remainingPerDay)}
        </Text>

        <Text style={styles.dailyMeta}>
          Tính từ hôm nay đến hết tháng (trước ngày {nextMonthFirstIso})
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  balanceCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 20,
    padding: 16,
    gap: 10,
  },
  balanceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dotGreen: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.yellowBright,
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#D1FAE5',
  },
  adjustBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.yellowBright,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  adjustBtnPressed: {
    opacity: 0.85,
  },
  adjustBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  balanceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  negativeValue: {
    color: '#FCA5A5',
  },
  dailyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  dailyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dotYellow: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  dailyLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  daysBadge: {
    backgroundColor: COLORS.surfaceGreen,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  daysBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  dailyValue: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.primaryMid,
    fontVariant: ['tabular-nums'],
  },
  negativeDailyValue: {
    color: COLORS.danger,
  },
  dailyMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
