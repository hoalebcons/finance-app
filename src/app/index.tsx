import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddTransactionSection } from '../components/AddTransactionSection';
import { BalanceAndDailySection } from '../components/BalanceAndDailySection';
import { CategoryBudgetSection } from '../components/CategoryBudgetSection';
import { HealthGaugeCard } from '../components/HealthGaugeCard';
import { NumericKeypadModal } from '../components/NumericKeypadModal';
import { TransactionHistorySection } from '../components/TransactionHistorySection';
import { Category } from '../constants/categories';
import { COLORS, DEFAULT_STANDARD_DAILY_SPENDING } from '../constants/theme';
import {
  addTransactionAndDeductBalance,
  AppPersistedState,
  deleteAllTransactions,
  deleteTransactionAndRefundBalance,
  loadAppState,
  setCategoryBudget,
  setCurrentBalance,
  setStandardDailySpending,
  updateTransactionAndAdjustBalance,
} from '../db/database';
import {
  calculateAllCategoryMetrics,
  calculateHealthRatio,
  calculateRemainingPerDay,
  getCurrentYearMonth,
  getFirstDayOfNextMonthIso,
  getRemainingDaysInMonth,
} from '../utils/finance';

interface KeypadConfig {
  visible: boolean;
  title: string;
  subtitle?: string;
  initialValue: number;
  allowZero: boolean;
  allowClearPlan: boolean;
  onConfirm: (value: number) => void;
  onClearPlan?: () => void;
}

const INITIAL_KEYPAD: KeypadConfig = {
  visible: false,
  title: '',
  initialValue: 0,
  allowZero: false,
  allowClearPlan: false,
  onConfirm: () => {},
};

export default function MoneyScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [state, setState] = useState<AppPersistedState>({
    transactions: [],
    currentBalance: 0,
    standardDailySpending: DEFAULT_STANDARD_DAILY_SPENDING,
    budgets: {},
  });
  const [loaded, setLoaded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null
  );
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const [keypad, setKeypad] = useState<KeypadConfig>(INITIAL_KEYPAD);

  const refreshState = useCallback(async () => {
    const nextState = await loadAppState(db);
    setState(nextState);
    setLoaded(true);
  }, [db]);

  useEffect(() => {
    let active = true;
    void loadAppState(db).then((nextState) => {
      if (active) {
        setState(nextState);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [db]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        setNowDate(new Date());
        void refreshState();
      }
    });
    return () => subscription.remove();
  }, [refreshState]);

  const remainingDays = useMemo(
    () => getRemainingDaysInMonth(nowDate),
    [nowDate]
  );
  const currentYearMonth = useMemo(
    () => getCurrentYearMonth(nowDate),
    [nowDate]
  );
  const nextMonthFirstIso = useMemo(
    () => getFirstDayOfNextMonthIso(nowDate),
    [nowDate]
  );

  const remainingPerDay = useMemo(
    () => calculateRemainingPerDay(state.currentBalance, remainingDays),
    [state.currentBalance, remainingDays]
  );

  const healthRatio = useMemo(
    () => calculateHealthRatio(remainingPerDay, state.standardDailySpending),
    [remainingPerDay, state.standardDailySpending]
  );

  const categoryMetrics = useMemo(
    () =>
      calculateAllCategoryMetrics(
        state.transactions,
        state.budgets,
        currentYearMonth,
        remainingDays
      ),
    [state.transactions, state.budgets, currentYearMonth, remainingDays]
  );

  const handleOpenAmountKeypad = useCallback(
    (
      currentAmount: number,
      onConfirmed: (amount: number) => void,
      title = 'Nhập số tiền giao dịch'
    ) => {
      setKeypad({
        visible: true,
        title,
        subtitle: 'Số nguyên dương (VND)',
        initialValue: currentAmount,
        allowZero: false,
        allowClearPlan: false,
        onConfirm: onConfirmed,
      });
    },
    []
  );

  const handleAddTransaction = useCallback(
    async (payload: {
      transactionDate: string;
      name: string;
      category: Category;
      amount: number;
    }) => {
      await addTransactionAndDeductBalance(db, payload);
      await refreshState();
    },
    [db, refreshState]
  );

  const handleUpdateTransaction = useCallback(
    async (input: {
      id: number;
      transactionDate: string;
      name: string;
      category: Category;
      amount: number;
    }) => {
      await updateTransactionAndAdjustBalance(db, input);
      await refreshState();
    },
    [db, refreshState]
  );

  const handleDeleteTransaction = useCallback(
    async (transactionId: number) => {
      await deleteTransactionAndRefundBalance(db, transactionId);
      await refreshState();
    },
    [db, refreshState]
  );

  const handleDeleteAllTransactions = useCallback(async () => {
    await deleteAllTransactions(db);
    await refreshState();
  }, [db, refreshState]);

  const handleEditBalance = useCallback(() => {
    setKeypad({
      visible: true,
      title: 'Điều chỉnh số dư hiện tại',
      subtitle: 'Thiết lập mốc số dư mới (VND)',
      initialValue: Math.max(0, state.currentBalance),
      allowZero: true,
      allowClearPlan: false,
      onConfirm: (newBalance) => {
        void setCurrentBalance(db, newBalance).then(refreshState);
      },
    });
  }, [db, refreshState, state.currentBalance]);

  const handleEditStandardDaily = useCallback(() => {
    setKeypad({
      visible: true,
      title: 'Chi tiêu chuẩn mỗi ngày',
      subtitle: 'Mặc định: 200.000 ₫/ngày',
      initialValue: state.standardDailySpending,
      allowZero: false,
      allowClearPlan: false,
      onConfirm: (newAmount) => {
        void setStandardDailySpending(db, newAmount).then(refreshState);
      },
    });
  }, [db, refreshState, state.standardDailySpending]);

  const handleEditCategoryBudget = useCallback(
    (category: Category, currentBudget: number | null) => {
      setKeypad({
        visible: true,
        title: `Ngân sách: ${category}`,
        subtitle: `Kế hoạch chi tiêu tháng ${currentYearMonth}`,
        initialValue: currentBudget ?? 0,
        allowZero: false,
        allowClearPlan: currentBudget !== null,
        onConfirm: (newBudget) => {
          void setCategoryBudget(db, category, newBudget).then(refreshState);
        },
        onClearPlan: () => {
          void setCategoryBudget(db, category, null).then(refreshState);
        },
      });
    },
    [currentYearMonth, db, refreshState]
  );

  const closeKeypad = useCallback(() => {
    setKeypad((prev) => ({ ...prev, visible: false }));
  }, []);

  const currentMonthLabel = `${String(nowDate.getMonth() + 1).padStart(
    2,
    '0'
  )}/${nowDate.getFullYear()}`;

  if (!loaded) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 16 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.appHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <View style={styles.brandDot} />
            </View>
            <Text style={styles.brandName}>Money</Text>
          </View>
          <View style={styles.monthBadge}>
            <Text style={styles.monthBadgeText}>Tháng {currentMonthLabel}</Text>
          </View>
        </View>

        {/* A. Add New Transaction */}
        <AddTransactionSection
          onOpenAmountKeypad={handleOpenAmountKeypad}
          onAddTransaction={handleAddTransaction}
        />

        {/* B. Current Balance & C. Remaining Amount Per Day */}
        <BalanceAndDailySection
          currentBalance={state.currentBalance}
          remainingPerDay={remainingPerDay}
          remainingDays={remainingDays}
          nextMonthFirstIso={nextMonthFirstIso}
          onEditBalance={handleEditBalance}
        />

        {/* D. Financial Health Gauge */}
        <HealthGaugeCard
          remainingPerDay={remainingPerDay}
          standardDailySpending={state.standardDailySpending}
          healthRatio={healthRatio}
          onEditStandard={handleEditStandardDaily}
        />

        {/* E. Category Budget Progress */}
        <CategoryBudgetSection
          metrics={categoryMetrics}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onEditBudget={handleEditCategoryBudget}
        />

        {/* F. Transaction History */}
        <TransactionHistorySection
          transactions={state.transactions}
          selectedCategory={selectedCategory}
          onClearCategoryFilter={() => setSelectedCategory(null)}
          onDeleteAllTransactions={handleDeleteAllTransactions}
          onUpdateTransaction={handleUpdateTransaction}
          onDeleteTransaction={handleDeleteTransaction}
          onOpenAmountKeypad={handleOpenAmountKeypad}
        />
      </ScrollView>

      <NumericKeypadModal
        visible={keypad.visible}
        title={keypad.title}
        subtitle={keypad.subtitle}
        initialValue={keypad.initialValue}
        allowZero={keypad.allowZero}
        allowClearPlan={keypad.allowClearPlan}
        onConfirm={keypad.onConfirm}
        onClearPlan={keypad.onClearPlan}
        onClose={closeKeypad}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 14,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.yellowBright,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primaryDark,
    letterSpacing: -0.4,
  },
  monthBadge: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  monthBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
