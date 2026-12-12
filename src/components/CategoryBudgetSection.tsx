import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_META, Category } from '../constants/categories';
import { COLORS } from '../constants/theme';
import { CategoryMetrics, formatVnd } from '../utils/finance';

export interface CategoryBudgetSectionProps {
  metrics: CategoryMetrics[];
  selectedCategory: Category | null;
  onSelectCategory: (category: Category | null) => void;
  onEditBudget: (category: Category, currentBudget: number | null) => void;
}

export function CategoryBudgetSection({
  metrics,
  selectedCategory,
  onSelectCategory,
  onEditBudget,
}: CategoryBudgetSectionProps) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Ngân sách theo danh mục</Text>
        <Text style={styles.subtitle}>Chạm danh mục để xem chi tiết & lọc</Text>
      </View>

      <View style={styles.list}>
        {metrics.map((item) => {
          const meta = CATEGORY_META[item.category];
          const isSelected = selectedCategory === item.category;
          const hasBudget = item.monthlyBudget !== null;
          const isOverBudget = item.exceededAmount > 0;
          const barWidthPercent = `${Math.round(item.progressRatio * 100)}%` as `${number}%`;

          return (
            <View
              key={item.category}
              style={[
                styles.itemCard,
                isSelected && styles.itemCardSelected,
              ]}
            >
              <Pressable
                onPress={() =>
                  onSelectCategory(isSelected ? null : item.category)
                }
                style={({ pressed }) => [
                  styles.itemPressable,
                  pressed && styles.itemPressed,
                ]}
              >
                <View style={styles.itemTopRow}>
                  <View style={styles.categoryLeft}>
                    <View
                      style={[
                        styles.iconWrap,
                        isSelected && styles.iconWrapSelected,
                      ]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={16}
                        color={isSelected ? '#FFFFFF' : COLORS.primaryDark}
                      />
                    </View>
                    <Text style={styles.categoryName}>{item.category}</Text>
                  </View>

                  <View style={styles.summaryRight}>
                    {hasBudget ? (
                      <Text style={styles.summaryAmount}>
                        {formatVnd(item.actualSpending)}{' '}
                        <Text style={styles.summaryBudgetTotal}>
                          / {formatVnd(item.monthlyBudget!)}
                        </Text>
                      </Text>
                    ) : (
                      <Text style={styles.noPlanText}>Chưa có kế hoạch</Text>
                    )}
                    <Ionicons
                      name={isSelected ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={COLORS.textMuted}
                    />
                  </View>
                </View>

                {hasBudget ? (
                  <View style={styles.progressSection}>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: barWidthPercent,
                            backgroundColor: isOverBudget
                              ? COLORS.danger
                              : item.progressRatio >= 0.85
                              ? COLORS.yellow
                              : COLORS.primary,
                          },
                        ]}
                      />
                    </View>
                    {isOverBudget ? (
                      <View style={styles.exceededRow}>
                        <Text style={styles.exceededText}>
                          Đã tiêu: {formatVnd(item.actualSpending)}
                        </Text>
                        <Text style={styles.exceededBadge}>
                          Vượt: {formatVnd(item.exceededAmount)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </Pressable>

              {isSelected ? (
                <View style={styles.detailBox}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ngân sách tháng</Text>
                    <View style={styles.budgetEditGroup}>
                      <Text style={styles.detailValue}>
                        {hasBudget
                          ? formatVnd(item.monthlyBudget!)
                          : 'Chưa có kế hoạch'}
                      </Text>
                      <Pressable
                        onPress={() =>
                          onEditBudget(item.category, item.monthlyBudget)
                        }
                        style={({ pressed }) => [
                          styles.budgetEditBtn,
                          pressed && styles.budgetEditBtnPressed,
                        ]}
                      >
                        <Ionicons
                          name="create-outline"
                          size={13}
                          color={COLORS.primaryDark}
                        />
                        <Text style={styles.budgetEditBtnText}>
                          {hasBudget ? 'Điều chỉnh' : 'Thiết lập'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Số tiền đã tiêu</Text>
                    <Text
                      style={[
                        styles.detailValue,
                        isOverBudget && styles.dangerValue,
                      ]}
                    >
                      {formatVnd(item.actualSpending)}
                    </Text>
                  </View>

                  {isOverBudget ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Số tiền vượt</Text>
                      <Text style={[styles.detailValue, styles.dangerValue]}>
                        {formatVnd(item.exceededAmount)}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Còn lại</Text>
                    <Text
                      style={[
                        styles.detailValue,
                        item.remainingBudget !== null &&
                          item.remainingBudget < 0 &&
                          styles.dangerValue,
                      ]}
                    >
                      {item.remainingBudget !== null
                        ? formatVnd(item.remainingBudget)
                        : '—'}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Còn lại/ngày</Text>
                    <Text
                      style={[
                        styles.detailValue,
                        item.remainingPerDay !== null &&
                          item.remainingPerDay < 0 &&
                          styles.dangerValue,
                      ]}
                    >
                      {item.remainingPerDay !== null
                        ? formatVnd(item.remainingPerDay)
                        : '—'}
                    </Text>
                  </View>

                  <View style={[styles.detailRow, styles.detailRowLast]}>
                    <Text style={styles.detailLabel}>
                      AOV ({item.transactionCount} giao dịch)
                    </Text>
                    <Text style={styles.detailValue}>
                      {formatVnd(item.aov)}
                    </Text>
                  </View>
                </View>
              ) : null}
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
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  list: {
    gap: 10,
  },
  itemCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
  },
  itemCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceGreen,
  },
  itemPressable: {
    padding: 12,
    gap: 9,
  },
  itemPressed: {
    opacity: 0.85,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapSelected: {
    backgroundColor: COLORS.primary,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  summaryAmount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  summaryBudgetTotal: {
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  noPlanText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  progressSection: {
    gap: 5,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DDE9E0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  exceededRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exceededText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  exceededBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  detailBox: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  dangerValue: {
    color: COLORS.danger,
  },
  budgetEditGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  budgetEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.yellowSoft,
    borderWidth: 1,
    borderColor: COLORS.yellow,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  budgetEditBtnPressed: {
    opacity: 0.8,
  },
  budgetEditBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.yellowText,
  },
});
