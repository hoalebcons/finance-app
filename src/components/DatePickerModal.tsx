import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { formatIsoDate, getTodayIsoDate } from '../utils/finance';

export interface DatePickerModalProps {
  visible: boolean;
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (isoDate: string) => void;
  onClose: () => void;
  /** Render the calendar inline inside another screen or modal. */
  embedded?: boolean;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function parseIsoDateParts(iso: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
    };
  }
  return {
    year: Number.parseInt(match[1], 10),
    month: Number.parseInt(match[2], 10) - 1,
    day: Number.parseInt(match[3], 10),
  };
}

function CalendarCard({
  selectedDate,
  onSelectDate,
  onClose,
}: Omit<DatePickerModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const todayIso = getTodayIsoDate();
  const initialParts = parseIsoDateParts(selectedDate);
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first offset (0 = Mon ... 6 = Sun)
    const jsDay = firstDay.getDay();
    const leadingEmpty = (jsDay + 6) % 7;

    const cells: { key: string; day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push({ key: `empty-${i}`, day: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = formatIsoDate(new Date(viewYear, viewMonth, day));
      cells.push({ key: iso, day, iso });
    }
    while (cells.length % 7 !== 0) {
      cells.push({
        key: `trail-${cells.length}`,
        day: null,
        iso: null,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectAndClose = (iso: string) => {
    onSelectDate(iso);
    onClose();
  };

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayIso = formatIsoDate(yesterdayDate);

  return (
    <View
      style={[
        styles.card,
        { marginBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>Chọn ngày giao dịch</Text>
        <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
          <Ionicons name="close" size={18} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.quickRow}>
        <Pressable
          onPress={() => selectAndClose(todayIso)}
          style={[
            styles.quickPill,
            selectedDate === todayIso && styles.quickPillActive,
          ]}
        >
          <Text
            style={[
              styles.quickPillText,
              selectedDate === todayIso && styles.quickPillTextActive,
            ]}
          >
            Hôm nay ({todayIso})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => selectAndClose(yesterdayIso)}
          style={[
            styles.quickPill,
            selectedDate === yesterdayIso && styles.quickPillActive,
          ]}
        >
          <Text
            style={[
              styles.quickPillText,
              selectedDate === yesterdayIso && styles.quickPillTextActive,
            ]}
          >
            Hôm qua
          </Text>
        </Pressable>
      </View>

      <View style={styles.monthBar}>
        <Pressable onPress={goPrevMonth} style={styles.navBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={18} color={COLORS.text} />
        </Pressable>
        <Text style={styles.monthTitle}>
          Tháng {String(viewMonth + 1).padStart(2, '0')}/{viewYear}
        </Text>
        <Pressable onPress={goNextMonth} style={styles.navBtn} hitSlop={8}>
          <Ionicons name="chevron-forward" size={18} color={COLORS.text} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((dayName) => (
          <Text key={dayName} style={styles.weekDayText}>
            {dayName}
          </Text>
        ))}
      </View>

      <View style={styles.daysGrid}>
        {calendarCells.map((cell) => {
          if (!cell.day || !cell.iso) {
            return <View key={cell.key} style={styles.dayCell} />;
          }
          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayIso;
          return (
            <Pressable
              key={cell.key}
              onPress={() => selectAndClose(cell.iso!)}
              style={[
                styles.dayCell,
                isToday && !isSelected && styles.todayCell,
                isSelected && styles.selectedCell,
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  isToday && !isSelected && styles.todayText,
                  isSelected && styles.selectedText,
                ]}
              >
                {cell.day}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function DatePickerModal({
  visible,
  selectedDate,
  onSelectDate,
  onClose,
  embedded = false,
}: DatePickerModalProps) {
  if (embedded) {
    return visible ? (
      <CalendarCard
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        onClose={onClose}
      />
    ) : null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        {visible ? (
          <CalendarCard
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
            onClose={onClose}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 31, 20, 0.45)',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickPillActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  quickPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  quickPillTextActive: {
    color: COLORS.primaryDark,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  todayCell: {
    backgroundColor: COLORS.yellowSoft,
    borderWidth: 1,
    borderColor: COLORS.yellow,
  },
  selectedCell: {
    backgroundColor: COLORS.primary,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  todayText: {
    color: COLORS.yellowText,
    fontWeight: '700',
  },
  selectedText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
