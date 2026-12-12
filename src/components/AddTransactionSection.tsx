import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CATEGORIES, Category } from '../constants/categories';
import { COLORS } from '../constants/theme';
import { formatVnd, getTodayIsoDate } from '../utils/finance';
import { CategoryDropdown } from './CategoryDropdown';
import { DatePickerModal } from './DatePickerModal';

export interface AddTransactionSectionProps {
  onOpenAmountKeypad: (
    currentAmount: number,
    onConfirmed: (amount: number) => void
  ) => void;
  onAddTransaction: (payload: {
    transactionDate: string;
    name: string;
    category: Category;
    amount: number;
  }) => Promise<void>;
}

export function AddTransactionSection({
  onOpenAmountKeypad,
  onAddTransaction,
}: AddTransactionSectionProps) {
  const [transactionDate, setTransactionDate] = useState<string>(() =>
    getTodayIsoDate()
  );
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [amount, setAmount] = useState<number>(0);
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleOpenAmount = () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    onOpenAmountKeypad(amount, (confirmedAmount) => {
      setAmount(confirmedAmount);
      setErrorMsg(null);
    });
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Vui lòng nhập tên giao dịch.');
      return;
    }
    if (amount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddTransaction({
        transactionDate,
        name: trimmedName,
        category,
        amount,
      });
      setName('');
      setAmount(0);
      setTransactionDate(getTodayIsoDate());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTag}>
          <Ionicons name="add-circle" size={14} color={COLORS.primaryDark} />
          <Text style={styles.sectionTagText}>NHẬP NHANH</Text>
        </View>
        <Text style={styles.sectionTitle}>Thêm giao dịch</Text>
      </View>

      <View style={styles.rowTwoCol}>
        <View style={styles.dateCol}>
          <Text style={styles.fieldLabel}>Ngày giao dịch</Text>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setDateModalVisible(true);
            }}
            style={({ pressed }) => [
              styles.inputBox,
              styles.dateButton,
              pressed && styles.pressedBox,
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color={COLORS.primaryMid}
            />
            <Text style={styles.dateText}>{transactionDate}</Text>
          </Pressable>
        </View>

        <View style={styles.amountCol}>
          <Text style={styles.fieldLabel}>Số tiền</Text>
          <Pressable
            onPress={handleOpenAmount}
            style={({ pressed }) => [
              styles.inputBox,
              styles.amountButton,
              amount > 0 && styles.amountButtonFilled,
              pressed && styles.pressedBox,
            ]}
          >
            <Text
              style={[
                styles.amountText,
                amount === 0 && styles.amountPlaceholder,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {amount > 0 ? formatVnd(amount) : 'Nhập số tiền'}
            </Text>
            <Ionicons
              name="keypad-outline"
              size={16}
              color={amount > 0 ? COLORS.primaryDark : COLORS.textMuted}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Tên giao dịch</Text>
        <TextInput
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="VD: Cà phê sáng, Ăn trưa, Đổ xăng..."
          placeholderTextColor={COLORS.textMuted}
          style={[styles.inputBox, styles.textInput]}
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Danh mục</Text>
        <CategoryDropdown value={category} onChange={setCategory} />
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <Pressable
        onPress={handleSubmit}
        disabled={submitting}
        style={({ pressed }) => [
          styles.submitBtn,
          pressed && styles.submitBtnPressed,
          submitting && styles.submitBtnDisabled,
        ]}
      >
        <Ionicons name="checkmark-sharp" size={19} color="#FFFFFF" />
        <Text style={styles.submitBtnText}>
          {submitting ? 'Đang lưu...' : 'Thêm giao dịch'}
        </Text>
      </Pressable>

      <DatePickerModal
        visible={dateModalVisible}
        selectedDate={transactionDate}
        onSelectDate={setTransactionDate}
        onClose={() => setDateModalVisible(false)}
      />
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.yellowSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE047',
  },
  sectionTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: COLORS.yellowText,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  rowTwoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  dateCol: {
    flex: 1.05,
    gap: 6,
  },
  amountCol: {
    flex: 1.25,
    gap: 6,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  inputBox: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
  },
  pressedBox: {
    opacity: 0.8,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  amountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  amountButtonFilled: {
    backgroundColor: COLORS.surfaceGreen,
    borderColor: COLORS.primary,
  },
  amountText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  amountPlaceholder: {
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  textInput: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  submitBtnPressed: {
    backgroundColor: COLORS.primaryMid,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
