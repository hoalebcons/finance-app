import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Category } from '../constants/categories';
import { COLORS } from '../constants/theme';
import { formatVnd, TransactionRecord } from '../utils/finance';
import { CategoryDropdown } from './CategoryDropdown';
import { DatePickerModal } from './DatePickerModal';

export type TransactionSortMode =
  | 'date_desc'
  | 'date_asc'
  | 'amount_desc'
  | 'amount_asc';

interface EditableTransaction {
  id: number;
  transactionDate: string;
  name: string;
  category: Category;
  amount: number;
}

export interface TransactionHistorySectionProps {
  transactions: TransactionRecord[];
  selectedCategory: Category | null;
  onClearCategoryFilter: () => void;
  onDeleteAllTransactions: () => Promise<void>;
  onUpdateTransaction: (input: EditableTransaction) => Promise<void>;
  onDeleteTransaction: (transactionId: number) => Promise<void>;
  onOpenAmountKeypad: (
    currentAmount: number,
    onConfirmed: (amount: number) => void,
    title?: string
  ) => void;
}

export function TransactionHistorySection({
  transactions,
  selectedCategory,
  onClearCategoryFilter,
  onDeleteAllTransactions,
  onUpdateTransaction,
  onDeleteTransaction,
  onOpenAmountKeypad,
}: TransactionHistorySectionProps) {
  const [sortMode, setSortMode] = useState<TransactionSortMode>('date_desc');
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const [activeTransaction, setActiveTransaction] =
    useState<TransactionRecord | null>(null);
  const [actionVisible, setActionVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [deleteOneVisible, setDeleteOneVisible] = useState(false);
  const [editDateVisible, setEditDateVisible] = useState(false);

  const [editDate, setEditDate] = useState('');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<Category>('Sinh hoạt');
  const [editAmount, setEditAmount] = useState(0);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteOneError, setDeleteOneError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingOne, setDeletingOne] = useState(false);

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
    setSortMode((prev) => (prev === 'date_desc' ? 'date_asc' : 'date_desc'));
  };

  const toggleAmountSort = () => {
    setSortMode((prev) =>
      prev === 'amount_desc' ? 'amount_asc' : 'amount_desc'
    );
  };

  const openTransactionActions = (transaction: TransactionRecord) => {
    Keyboard.dismiss();
    setActiveTransaction(transaction);
    setDeleteOneError(null);
    setActionVisible(true);
  };

  const openEditTransaction = () => {
    if (!activeTransaction) return;

    setEditDate(activeTransaction.transactionDate);
    setEditName(activeTransaction.name);
    setEditCategory(activeTransaction.category);
    setEditAmount(activeTransaction.amount);
    setEditError(null);
    setActionVisible(false);
    setEditVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!activeTransaction) return;

    const cleanName = editName.trim();
    if (!cleanName) {
      setEditError('Vui lòng nhập tên giao dịch.');
      return;
    }
    if (!Number.isFinite(editAmount) || editAmount <= 0) {
      setEditError('Số tiền phải lớn hơn 0.');
      return;
    }

    Keyboard.dismiss();
    setSavingEdit(true);
    setEditError(null);

    try {
      await onUpdateTransaction({
        id: activeTransaction.id,
        transactionDate: editDate,
        name: cleanName,
        category: editCategory,
        amount: Math.round(editAmount),
      });
      setEditVisible(false);
      setActiveTransaction(null);
    } catch (error) {
      setEditError(
        error instanceof Error
          ? error.message
          : 'Không thể cập nhật giao dịch. Vui lòng thử lại.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteOne = async () => {
    if (!activeTransaction) return;

    setDeletingOne(true);
    setDeleteOneError(null);

    try {
      await onDeleteTransaction(activeTransaction.id);
      setDeleteOneVisible(false);
      setActiveTransaction(null);
    } catch (error) {
      setDeleteOneError(
        error instanceof Error
          ? error.message
          : 'Không thể xóa giao dịch. Vui lòng thử lại.'
      );
    } finally {
      setDeletingOne(false);
    }
  };

  const handleConfirmDeleteAll = async () => {
    setDeletingAll(true);
    try {
      await onDeleteAllTransactions();
      setConfirmVisible(false);
    } finally {
      setDeletingAll(false);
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
          <Pressable onPress={toggleDateSort} style={styles.colDate}>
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
                <View style={styles.transactionNameWrap}>
                  <Text style={styles.cellName} numberOfLines={2}>
                    {tx.name}
                  </Text>
                  <Pressable
                    onPress={() => openTransactionActions(tx)}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.rowActionButton,
                      pressed && styles.rowActionButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Thao tác giao dịch ${tx.name}`}
                  >
                    <Ionicons
                      name="ellipsis-vertical"
                      size={17}
                      color={COLORS.textSecondary}
                    />
                  </Pressable>
                </View>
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
        disabled={!hasTransactions || deletingAll}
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

      {/* Actions for one selected transaction */}
      <Modal
        visible={actionVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setActionVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setActionVisible(false)}
          />
          <View style={styles.modalCard}>
            <View style={styles.actionHeader}>
              <Text style={styles.modalTitle}>Giao dịch</Text>
              <Pressable
                onPress={() => setActionVisible(false)}
                hitSlop={8}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={19}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            {activeTransaction ? (
              <View style={styles.transactionSummary}>
                <Text style={styles.summaryName}>
                  {activeTransaction.name}
                </Text>
                <Text style={styles.summaryAmount}>
                  {formatVnd(activeTransaction.amount)}
                </Text>
                <Text style={styles.summaryMeta}>
                  {activeTransaction.transactionDate} · {activeTransaction.category}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={openEditTransaction}
              style={({ pressed }) => [
                styles.primaryActionButton,
                pressed && styles.modalBtnPressed,
              ]}
            >
              <Ionicons
                name="create-outline"
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.primaryActionText}>Chỉnh sửa giao dịch</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setActionVisible(false);
                setDeleteOneError(null);
                setDeleteOneVisible(true);
              }}
              style={({ pressed }) => [
                styles.dangerActionButton,
                pressed && styles.modalBtnPressed,
              ]}
            >
              <Ionicons
                name="trash-outline"
                size={18}
                color={COLORS.danger}
              />
              <Text style={styles.dangerActionText}>Xóa giao dịch</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Edit transaction form */}
      <Modal
        visible={editVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!savingEdit) setEditVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              if (!savingEdit) setEditVisible(false);
            }}
          />
          <View style={styles.editCard}>
            <View style={styles.actionHeader}>
              <Text style={styles.modalTitle}>Sửa giao dịch</Text>
              <Pressable
                onPress={() => setEditVisible(false)}
                disabled={savingEdit}
                hitSlop={8}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={19}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <View style={styles.editFieldGroup}>
              <Text style={styles.fieldLabel}>Ngày giao dịch</Text>
              <Pressable
                onPress={() => setEditDateVisible(true)}
                style={styles.editInputButton}
              >
                <Ionicons
                  name="calendar-outline"
                  size={17}
                  color={COLORS.primaryMid}
                />
                <Text style={styles.editInputText}>{editDate}</Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={COLORS.textMuted}
                />
              </Pressable>
            </View>

            <View style={styles.editFieldGroup}>
              <Text style={styles.fieldLabel}>Tên giao dịch</Text>
              <TextInput
                value={editName}
                onChangeText={(value) => {
                  setEditName(value);
                  if (editError) setEditError(null);
                }}
                placeholder="Nhập tên giao dịch"
                placeholderTextColor={COLORS.textMuted}
                style={styles.editTextInput}
                returnKeyType="done"
                onSubmitEditing={() => Keyboard.dismiss()}
              />
            </View>

            <View style={styles.editFieldGroup}>
              <Text style={styles.fieldLabel}>Danh mục</Text>
              <CategoryDropdown
                value={editCategory}
                onChange={setEditCategory}
              />
            </View>

            <View style={styles.editFieldGroup}>
              <Text style={styles.fieldLabel}>Số tiền</Text>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  onOpenAmountKeypad(
                    editAmount,
                    (amount) => {
                      setEditAmount(amount);
                      setEditError(null);
                    },
                    'Sửa số tiền giao dịch'
                  );
                }}
                style={styles.editInputButton}
              >
                <Text style={styles.editAmountText}>
                  {formatVnd(editAmount)}
                </Text>
                <Ionicons
                  name="keypad-outline"
                  size={17}
                  color={COLORS.primaryDark}
                />
              </Pressable>
            </View>

            {editError ? (
              <Text style={styles.errorText}>{editError}</Text>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditVisible(false)}
                disabled={savingEdit}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.modalBtnPressed,
                ]}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSaveEdit()}
                disabled={savingEdit}
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && styles.modalBtnPressed,
                  savingEdit && styles.confirmDeleteBtnDisabled,
                ]}
              >
                <Ionicons
                  name="checkmark"
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.saveButtonText}>
                  {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <DatePickerModal
        visible={editDateVisible}
        selectedDate={editDate}
        onSelectDate={setEditDate}
        onClose={() => setEditDateVisible(false)}
      />

      {/* Confirm deleting one transaction */}
      <Modal
        visible={deleteOneVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deletingOne) setDeleteOneVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              if (!deletingOne) setDeleteOneVisible(false);
            }}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons
                name="trash-outline"
                size={24}
                color={COLORS.danger}
              />
            </View>
            <Text style={styles.modalTitle}>Xóa giao dịch này?</Text>
            <Text style={styles.modalMessage}>
              {activeTransaction
                ? `Bạn muốn xóa “${activeTransaction.name}” (${formatVnd(activeTransaction.amount)})? Số tiền sẽ được hoàn lại vào số dư hiện tại.`
                : 'Bạn có chắc chắn muốn xóa giao dịch này?'}
            </Text>
            {deleteOneError ? (
              <Text style={styles.errorText}>{deleteOneError}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setDeleteOneVisible(false)}
                disabled={deletingOne}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.modalBtnPressed,
                ]}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleDeleteOne()}
                disabled={deletingOne}
                style={({ pressed }) => [
                  styles.confirmDeleteBtn,
                  pressed && styles.modalBtnPressed,
                  deletingOne && styles.confirmDeleteBtnDisabled,
                ]}
              >
                <Text style={styles.confirmDeleteBtnText}>
                  {deletingOne ? 'Đang xóa...' : 'Xóa giao dịch'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Existing delete-all confirmation */}
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deletingAll) setConfirmVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              if (!deletingAll) setConfirmVisible(false);
            }}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons
                name="warning-outline"
                size={24}
                color={COLORS.danger}
              />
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
                disabled={deletingAll}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.modalBtnPressed,
                ]}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleConfirmDeleteAll()}
                disabled={deletingAll}
                style={({ pressed }) => [
                  styles.confirmDeleteBtn,
                  pressed && styles.modalBtnPressed,
                  deletingAll && styles.confirmDeleteBtnDisabled,
                ]}
              >
                <Text style={styles.confirmDeleteBtnText}>
                  {deletingAll ? 'Đang xóa...' : 'Xóa tất cả'}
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
  transactionNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  rowActionButton: {
    width: 26,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowActionButtonPressed: {
    backgroundColor: COLORS.surfaceMuted,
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
    flex: 1,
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
    gap: 12,
  },
  editCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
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
  transactionSummary: {
    width: '100%',
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.surfaceMuted,
    gap: 4,
    alignItems: 'center',
  },
  summaryName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  summaryMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  primaryActionButton: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dangerActionButton: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
  editFieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  editInputButton: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editInputText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  editAmountText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  editTextInput: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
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
  saveButton: {
    flex: 1.4,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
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
