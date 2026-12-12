import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { formatVnd } from '../utils/finance';

export interface NumericKeypadModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  initialValue: number;
  allowZero?: boolean;
  allowClearPlan?: boolean;
  onConfirm: (value: number) => void;
  onClearPlan?: () => void;
  onClose: () => void;
}

const MAX_DIGITS = 12;

function KeypadSheetContent({
  title,
  subtitle,
  initialValue,
  allowZero = false,
  allowClearPlan = false,
  onConfirm,
  onClearPlan,
  onClose,
}: Omit<NumericKeypadModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const [digits, setDigits] = useState(() => {
    const clean = Math.max(0, Math.round(initialValue));
    return clean > 0 ? String(clean) : '0';
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const numericValue = Number.parseInt(digits, 10) || 0;

  const triggerHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const appendDigits = (chunk: string) => {
    triggerHaptic();
    setErrorMsg(null);
    setDigits((prev) => {
      const base = prev === '0' ? '' : prev;
      const next = base + chunk;
      if (next === '' || /^0+$/.test(next)) {
        return '0';
      }
      if (next.length > MAX_DIGITS) {
        return prev;
      }
      return next;
    });
  };

  const handleClear = () => {
    triggerHaptic();
    setErrorMsg(null);
    setDigits('0');
  };

  const handleEnter = () => {
    triggerHaptic();
    if (!allowZero && numericValue <= 0) {
      setErrorMsg('Số tiền phải là số nguyên dương lớn hơn 0.');
      return;
    }
    onConfirm(numericValue);
    onClose();
  };

  const digitRows: string[][] = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <View
      style={[
        styles.sheet,
        { paddingBottom: Math.max(insets.bottom, 16) + 8 },
      ]}
    >
      <View style={styles.handle} />

      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          style={styles.closeBtn}
          accessibilityLabel="Đóng bàn phím số"
        >
          <Ionicons name="close" size={20} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.displayBox}>
        <Text style={styles.displayLabel}>GIÁ TRỊ NHẬP (VND)</Text>
        <Text
          style={styles.displayValue}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatVnd(numericValue)}
        </Text>
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <View style={styles.grid}>
        {digitRows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((key) => (
              <Pressable
                key={key}
                onPress={() => appendDigits(key)}
                style={({ pressed }) => [
                  styles.keyBtn,
                  pressed && styles.keyBtnPressed,
                ]}
              >
                <Text style={styles.keyText}>{key}</Text>
              </Pressable>
            ))}
          </View>
        ))}

        <View style={styles.row}>
          <Pressable
            onPress={handleClear}
            style={({ pressed }) => [
              styles.keyBtn,
              styles.clearKeyBtn,
              pressed && styles.clearKeyBtnPressed,
            ]}
          >
            <Text style={styles.clearKeyText}>Clear</Text>
          </Pressable>

          <Pressable
            onPress={() => appendDigits('0')}
            style={({ pressed }) => [
              styles.keyBtn,
              pressed && styles.keyBtnPressed,
            ]}
          >
            <Text style={styles.keyText}>0</Text>
          </Pressable>

          <Pressable
            onPress={() => appendDigits('000')}
            style={({ pressed }) => [
              styles.keyBtn,
              styles.tripleZeroBtn,
              pressed && styles.tripleZeroBtnPressed,
            ]}
          >
            <Text style={styles.tripleZeroText}>000</Text>
          </Pressable>
        </View>

        <View style={styles.actionRow}>
          {allowClearPlan && onClearPlan ? (
            <Pressable
              onPress={() => {
                triggerHaptic();
                onClearPlan();
                onClose();
              }}
              style={({ pressed }) => [
                styles.removePlanBtn,
                pressed && styles.removePlanBtnPressed,
              ]}
            >
              <Text style={styles.removePlanText}>Xóa kế hoạch</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleEnter}
            style={({ pressed }) => [
              styles.enterBtn,
              pressed && styles.enterBtnPressed,
            ]}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.enterBtnText}>Enter</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function NumericKeypadModal({
  visible,
  onClose,
  ...rest
}: NumericKeypadModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        {visible ? <KeypadSheetContent onClose={onClose} {...rest} /> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 31, 20, 0.45)',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  displayBox: {
    backgroundColor: COLORS.surfaceGreen,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 10,
  },
  displayLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: COLORS.primaryMid,
    marginBottom: 4,
  },
  displayValue: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.primaryDark,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  grid: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  keyBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyBtnPressed: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  keyText: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  clearKeyBtn: {
    backgroundColor: COLORS.yellowSoft,
    borderColor: '#FDE047',
  },
  clearKeyBtnPressed: {
    backgroundColor: '#FEF08A',
  },
  clearKeyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.yellowText,
  },
  tripleZeroBtn: {
    backgroundColor: COLORS.surfaceYellow,
    borderColor: COLORS.yellow,
  },
  tripleZeroBtnPressed: {
    backgroundColor: COLORS.yellowSoft,
  },
  tripleZeroText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.yellowText,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  removePlanBtn: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePlanBtnPressed: {
    opacity: 0.8,
  },
  removePlanText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
  enterBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  enterBtnPressed: {
    backgroundColor: COLORS.primaryMid,
  },
  enterBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
