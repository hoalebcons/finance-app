import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Category } from '../constants/categories';
import { COLORS } from '../constants/theme';
import { formatVnd, TransactionRecord } from '../utils/finance';

export type TransactionSortMode = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export interface TransactionHistorySectionProps {
  transactions: TransactionRecord[];
  selectedCategory: Category | null;
  onClearCategoryFilter: () => void;
  onDeleteAllTransactions: () => Promise<void>;
}

export function TransactionHistorySection({
  transactions,
  selectedCategory,
  onClearCategoryFilter,
  onDeleteAllTransactions,
}: TransactionHistorySectionProps) {
  const [sortMode, setSortMode] = useState<TransactionSortMode>('date_desc');
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const visibleTransactions = useMemo(() => {
    const filtered = selectedCategory
      ? transactions.filter((tx) => tx.category === selectedCategory)
      : transactions;

    if (sortMode === 'date_desc') {
      return [...filtered].sort((a, b) => {
        if (a.transactionDate !== b.transactionDate) {
          return a.transactionDate < b.transactionDate ? 1 : -1;
        }
        return b.id - a.id;
      });
    }

    if (sortMode === 'date_asc') {
      return [...filtered].sort((a, b) => {
        if (a.transactionDate !== b.transactionDate) {
          return a.transactionDate > b.transactionDate ? 1 : -1;
        }
        return b.id - a.id;
      });
    }

    if (sortMode === 'amount_desc') {
      return [...filtered].sort((a, b) => {
        if (a.amount !== b.amount) {
          return b.amount - a.amount;
        }
        return b.id - a.id;
      });
    }

    return [...filtered].sort((a, b) => {
      if (a.amount !== b.amount) {
        return a.amount - b.amount;
      }
      return b.id - a.id;
    });
  }, [transactions, selectedCategory, sortMode]);

  const toggleDateSort = () => {
    setSortMode((prev) => {
      if (prev === 'date_desc') return 'date_asc';
      return 'date_desc';
    });
  };

  const toggleAmountSort = () => {
    setSortMode((prev) => {
      if (prev === 'amount_desc') return 'amount_asc';
      return 'amount_desc';
    });
  };

  const handleConfirmDeleteAll = async () => {
    setDeleting(true);
    try {
      await onDeleteAllTransactions();
      setConfirmVisible(false);
    } finally {
      setDeleting(false);
    }
  };

  const hasTransactions = transactions.length > 0;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Lịch sử giao dịch</Text>
        <View style={styles.sortControls}>
          <Pressable
            onPress={toggleDateSort}
            style={[
              styles.sortPill,
              sortMode.startsWith('date_') && styles.sortPillActive,
            ]}
          >
            <Text
              style={[
                styles.sortPillText,
                sortMode.startsWith('date_') && styles.sortPillTextActive,
              ]}
            >
              {sortMode === 'date_asc' ? 'Ngày ↑' : 'Ngày ↓'}
            </Text>
          </Pressable>

          <Pressable
            onPress={toggleAmountSort}
            style={[
              styles.sortPill,
              sortMode.startsWith('amount_') && styles.sortPillActive,
            ]}
          >
            <Text
              style={[
                styles.sortPillText,
                sortMode.startsWith('amount_') && styles.sortPillTextActive,
              ]}
            >
              {sortMode === 'amount_asc' ? 'Số tiền ↑' : 'Số tiền ↓'}
            </Text>
          </Pressable>
        </View>
      </View>

      {selectedCategory ? (
        <View style={styles.filterBanner}>
          <Text style={styles.filterText}>
            Đang lọc danh mục:{' '}
            <Text style={styles.filterCategoryName}>{selectedCategory}</Text>
          </Text>
          <Pressable onPress={onClearCategoryFilter} hitSlop={8}>
            <Text style={styles.clearFilterText}>Xem tất cả</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Pressable
            onPress={toggleDateSort}
            style={styles.colDate}
          >
            <Text style={styles.headerCellText}>Ngày giao dịch</Text>
          </Pressable>
          <View style={styles.colName}>
            <Text style={styles.headerCellText}>Tên giao dịch</Text>
          </View>
          <Pressable onPress={toggleAmountSort} style={styles.colAmount}>
            <Text style={[styles.headerCellText, styles.alignRight]}>
              Số tiền
            </Text>
          </Pressable>
        </View>

        {visibleTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons
              name="receipt-outline"
              size={24}
              color={COLORS.textMuted}
            />
            <Text style={styles.emptyText}>
              {selectedCategory
                ? `Chưa có giao dịch trong danh mục ${selectedCategory}.`
                : 'Chưa có giao dịch nào.'}
            </Text>
          </View>
        ) : (
          visibleTransactions.map((tx, index) => (
            <View
              key={tx.id}
              style={[
                styles.tableRow,
                index < visibleTransactions.length - 1 && styles.tableRowBorder,
              ]}
            >
              <View style={styles.colDate}>
                <Text style={styles.cellDate}>{tx.transactionDate}</Text>
              </View>
              <View style={styles.colName}>
                <Text style={styles.cellName} numberOfLines={2}>
                  {tx.name}
                </Text>
              </View>
              <View style={styles.colAmount}>
                <Text
                  style={[styles.cellAmount, styles.alignRight]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {formatVnd(tx.amount)}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      <Pressable
        onPress={() => setConfirmVisible(true)}
        disabled={!hasTransactions || deleting}
        style={({ pressed }) => [
          styles.deleteAllBtn,
          !hasTransactions && styles.deleteAllBtnDisabled,
          pressed && hasTransactions && styles.deleteAllBtnPressed,
        ]}
      >
        <Ionicons
          name="trash-outline"
          size={16}
          color={hasTransactions ? COLORS.danger : COLORS.textMuted}
        />
        <Text
          style={[
            styles.deleteAllBtnText,
            !hasTransactions && styles.deleteAllBtnTextDisabled,
          ]}
        >
          Xóa toàn bộ giao dịch
        </Text>
      </Pressable>

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setConfirmVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              if (!deleting) setConfirmVisible(false);
            }}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="warning-outline" size={24} color={COLORS.danger} />
            </View>
            <Text style={styles.modalTitle}>Xóa toàn bộ giao dịch?</Text>
            <Text style={styles.modalMessage}>
              Bạn có chắc chắn muốn xóa toàn bộ {transactions.length} giao dịch
              không? Thao tác này không thể hoàn tác. Số dư hiện tại và ngân sách
              danh mục vẫn được giữ nguyên.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setConfirmVisible(false)}
                disabled={deleting}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.modalBtnPressed,
                ]}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmDeleteAll}
                disabled={deleting}
                style={({ pressed }) => [
                  styles.confirmDeleteBtn,
                  pressed && styles.modalBtnPressed,
                  deleting && styles.confirmDeleteBtnDisabled,
                ]}
              >
                <Text style={styles.confirmDeleteBtnText}>
                  {deleting ? 'Đang xóa...' : 'Xóa tất cả'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  sortControls: {
    flexDirection: 'row',
    gap: 6,
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortPillActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  sortPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sortPillTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  filterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.yellowSoft,
    borderWidth: 1,
    borderColor: '#FDE047',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  filterText: {
    fontSize: 12,
    color: COLORS.yellowText,
  },
  filterCategoryName: {
    fontWeight: '800',
  },
  clearFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  table: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerCellText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  colDate: {
    width: 90,
    paddingRight: 6,
  },
  colName: {
    flex: 1,
    paddingRight: 8,
  },
  colAmount: {
    width: 102,
  },
  alignRight: {
    textAlign: 'right',
  },
  cellDate: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  cellName: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.text,
  },
  cellAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  deleteAllBtn: {
    minHeight: 44,
    marginTop: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: COLORS.dangerSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteAllBtnDisabled: {
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  deleteAllBtnPressed: {
    opacity: 0.8,
  },
  deleteAllBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.danger,
  },
  deleteAllBtnTextDisabled: {
    color: COLORS.textMuted,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 31, 20, 0.45)',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  modalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  confirmDeleteBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteBtnDisabled: {
    opacity: 0.65,
  },
  confirmDeleteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBtnPressed: {
    opacity: 0.85,
  },
});
