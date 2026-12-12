import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, CATEGORY_META, Category } from '../constants/categories';
import { COLORS } from '../constants/theme';

export interface CategoryDropdownProps {
  value: Category;
  onChange: (category: Category) => void;
}

export function CategoryDropdown({ value, onChange }: CategoryDropdownProps) {
  const [open, setOpen] = useState(false);
  const selectedMeta = CATEGORY_META[value];

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [
          styles.trigger,
          open && styles.triggerOpen,
          pressed && styles.triggerPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Chọn danh mục"
      >
        <View style={styles.triggerLeft}>
          <View style={styles.iconBadge}>
            <Ionicons
              name={selectedMeta.icon}
              size={16}
              color={COLORS.primaryDark}
            />
          </View>
          <Text style={styles.triggerText}>{value}</Text>
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={COLORS.textSecondary}
        />
      </Pressable>

      {open ? (
        <View style={styles.menu}>
          {CATEGORIES.map((category, index) => {
            const meta = CATEGORY_META[category];
            const isSelected = category === value;
            return (
              <Pressable
                key={category}
                onPress={() => {
                  onChange(category);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.menuItem,
                  index < CATEGORIES.length - 1 && styles.menuItemBorder,
                  isSelected && styles.menuItemSelected,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons
                    name={meta.icon}
                    size={16}
                    color={isSelected ? COLORS.primaryDark : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.menuItemText,
                      isSelected && styles.menuItemTextSelected,
                    ]}
                  >
                    {category}
                  </Text>
                </View>
                {isSelected ? (
                  <Ionicons
                    name="checkmark"
                    size={16}
                    color={COLORS.primary}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  trigger: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  triggerOpen: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceGreen,
  },
  triggerPressed: {
    opacity: 0.85,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  menu: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  menuItem: {
    minHeight: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuItemSelected: {
    backgroundColor: COLORS.surfaceGreen,
  },
  menuItemPressed: {
    backgroundColor: COLORS.surfaceMuted,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  menuItemTextSelected: {
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
});
