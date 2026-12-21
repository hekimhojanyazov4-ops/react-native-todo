import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppTheme } from "../theme/themes";
import { LANGUAGE_OPTIONS, Translations } from "../i18n/translations";
import { LanguageCode, ThemeMode } from "../types/todo";
import { SaveButton, SaveStatus } from "./SaveButton";

interface Props {
  theme: AppTheme;
  t: Translations;
  themeMode: ThemeMode;
  language: LanguageCode;
  notesCount: number;
  tasksCount: number;
  vaultConfigured: boolean;
  saveStatus: SaveStatus;
  onChangeTheme: (mode: ThemeMode) => void;
  onChangeLanguage: (code: LanguageCode) => void;
  onOpenVault: () => void;
  onChangeVaultPassword: () => void;
  onSaveAll: () => void;
}

export const SettingsView = React.memo(function SettingsView({
  theme,
  t,
  themeMode,
  language,
  notesCount,
  tasksCount,
  vaultConfigured,
  saveStatus,
  onChangeTheme,
  onChangeLanguage,
  onOpenVault,
  onChangeVaultPassword,
  onSaveAll,
}: Props) {
  const switchAnim = useRef(
    new Animated.Value(themeMode === "dark" ? 1 : 0),
  ).current;

  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: themeMode === "dark" ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [themeMode, switchAnim]);

  const knobTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 24],
  });

  const isDark = themeMode === "dark";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTextBlock}>
          <Text style={[styles.eyebrow, { color: theme.primary }]}>
            {t.settingsEyebrow}
          </Text>
          <Text style={[styles.heading, { color: theme.title }]}>
            {t.settingsHeading}
          </Text>
          <Text style={[styles.subtitle, { color: theme.text }]}>
            {t.settingsSubtitle}
          </Text>
        </View>

        <View
          style={[styles.headerBadge, { backgroundColor: theme.primarySoft }]}
        >
          <Ionicons name="options-outline" size={22} color={theme.primary} />
        </View>
      </View>

      {/* Appearance & Theme */}
      <Text style={[styles.sectionLabel, { color: theme.muted }]}>
        {t.appearanceSection}
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.settingRow,
            pressed && styles.rowPressed,
          ]}
          onPress={() => onChangeTheme(isDark ? "light" : "dark")}
        >
          <View
            style={[
              styles.iconTile,
              {
                backgroundColor: isDark ? theme.primarySoft : theme.accentSoft,
              },
            ]}
          >
            <Ionicons
              name={isDark ? "moon" : "sunny"}
              size={20}
              color={isDark ? theme.primaryLight : theme.primary}
            />
          </View>

          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.title }]}>
              {t.themeLabel}
            </Text>
            <Text style={[styles.rowSubtitle, { color: theme.text }]}>
              {isDark ? t.themeDark : t.themeLight}
            </Text>
          </View>

          <View
            style={[
              styles.toggleTrack,
              {
                backgroundColor: isDark
                  ? theme.primary
                  : theme.surfaceSecondary,
                borderColor: isDark ? theme.primary : theme.border,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.toggleKnob,
                {
                  backgroundColor: theme.white,
                  transform: [{ translateX: knobTranslateX }],
                },
              ]}
            >
              <Ionicons
                name={isDark ? "moon" : "sunny"}
                size={12}
                color={theme.primary}
              />
            </Animated.View>
          </View>
        </Pressable>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.themePreviewRow}>
          <Pressable
            onPress={() => onChangeTheme("light")}
            style={({ pressed }) => [
              styles.themeOption,
              {
                backgroundColor: "#F2F6FC",
                borderColor: !isDark ? theme.primary : theme.border,
                borderWidth: !isDark ? 2 : 1,
              },
              pressed && styles.optionPressed,
            ]}
          >
            <View style={styles.previewSwatchRow}>
              <View style={[styles.swatchDot, { backgroundColor: "#FFFFFF" }]} />
              <View style={[styles.swatchDot, { backgroundColor: "#1D6CF2" }]} />
              <View style={[styles.swatchDot, { backgroundColor: "#06B6D4" }]} />
            </View>
            <Text style={[styles.themeOptionLabel, { color: "#0B1B33" }]}>
              {t.themeLight}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onChangeTheme("dark")}
            style={({ pressed }) => [
              styles.themeOption,
              {
                backgroundColor: "#091022",
                borderColor: isDark ? theme.primaryLight : theme.border,
                borderWidth: isDark ? 2 : 1,
              },
              pressed && styles.optionPressed,
            ]}
          >
            <View style={styles.previewSwatchRow}>
              <View style={[styles.swatchDot, { backgroundColor: "#15203B" }]} />
              <View style={[styles.swatchDot, { backgroundColor: "#3B82F6" }]} />
              <View style={[styles.swatchDot, { backgroundColor: "#818CF8" }]} />
            </View>
            <Text style={[styles.themeOptionLabel, { color: "#F1F5FF" }]}>
              {t.themeDark}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Language */}
      <Text style={[styles.sectionLabel, { color: theme.muted }]}>
        {t.languageSection}
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.languageRow}>
          {LANGUAGE_OPTIONS.map((option) => {
            const isActive = language === option.code;

            return (
              <Pressable
                key={option.code}
                onPress={() => onChangeLanguage(option.code)}
                style={({ pressed }) => [
                  styles.languageOption,
                  {
                    backgroundColor: isActive
                      ? theme.primarySoft
                      : theme.surfaceSecondary,
                    borderColor: isActive ? theme.primary : theme.border,
                  },
                  pressed && styles.optionPressed,
                ]}
              >
                <View
                  style={[
                    styles.langBadge,
                    {
                      backgroundColor: isActive
                        ? theme.primary
                        : theme.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.langBadgeText,
                      { color: isActive ? theme.white : theme.text },
                    ]}
                  >
                    {option.badge}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.langLabel,
                    {
                      color: isActive ? theme.primary : theme.title,
                      fontWeight: isActive ? "800" : "600",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {option.label}
                </Text>

                {isActive && (
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={theme.primary}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Secret Encrypted Vault */}
      <Text style={[styles.sectionLabel, { color: theme.muted }]}>
        {t.vaultSection}
      </Text>

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.vaultBorder,
          },
        ]}
      >
        <View style={styles.vaultTopRow}>
          <View
            style={[styles.iconTile, { backgroundColor: theme.vaultSoft }]}
          >
            <Ionicons
              name={vaultConfigured ? "shield-checkmark" : "lock-closed"}
              size={20}
              color={theme.vaultPrimary}
            />
          </View>

          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.title }]}>
              {t.vaultCardTitle}
            </Text>
            <Text
              style={[
                styles.rowSubtitle,
                {
                  color: vaultConfigured ? theme.vaultPrimary : theme.muted,
                },
              ]}
            >
              {vaultConfigured ? t.vaultConfigured : t.vaultNotConfigured}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.gestureTipBox,
            { backgroundColor: theme.vaultSoft, borderColor: theme.vaultBorder },
          ]}
        >
          <Ionicons
            name="arrow-down-circle-outline"
            size={18}
            color={theme.vaultPrimary}
          />
          <Text style={[styles.gestureTipText, { color: theme.text }]}>
            {t.vaultGestureTip}
          </Text>
        </View>

        <View style={styles.vaultButtonsRow}>
          <Pressable
            onPress={onOpenVault}
            style={({ pressed }) => [
              styles.vaultPrimaryBtn,
              {
                backgroundColor: theme.vaultPrimary,
                shadowColor: theme.vaultPrimary,
              },
              pressed && styles.optionPressed,
            ]}
          >
            <Ionicons
              name={vaultConfigured ? "key-outline" : "add-circle-outline"}
              size={18}
              color={theme.white}
            />
            <Text style={[styles.vaultPrimaryBtnText, { color: theme.white }]}>
              {vaultConfigured ? t.vaultOpenBtn : t.vaultSetupBtn}
            </Text>
          </Pressable>

          {vaultConfigured && (
            <Pressable
              onPress={onChangeVaultPassword}
              style={({ pressed }) => [
                styles.vaultSecondaryBtn,
                {
                  backgroundColor: theme.surfaceSecondary,
                  borderColor: theme.border,
                },
                pressed && styles.optionPressed,
              ]}
            >
              <Ionicons
                name="refresh-outline"
                size={17}
                color={theme.title}
              />
              <Text
                style={[styles.vaultSecondaryBtnText, { color: theme.title }]}
              >
                {t.vaultChangePassBtn}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Storage & Save */}
      <Text style={[styles.sectionLabel, { color: theme.muted }]}>
        {t.storageSection}
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.storageStatsRow}>
          <View
            style={[
              styles.storageStatTile,
              { backgroundColor: theme.primarySoft },
            ]}
          >
            <Ionicons name="document-text" size={18} color={theme.primary} />
            <Text style={[styles.storageStatValue, { color: theme.title }]}>
              {notesCount}
            </Text>
            <Text style={[styles.storageStatLabel, { color: theme.text }]}>
              {t.storageSummaryNotes}
            </Text>
          </View>

          <View
            style={[
              styles.storageStatTile,
              { backgroundColor: theme.accentSoft },
            ]}
          >
            <Ionicons name="checkbox" size={18} color={theme.accent} />
            <Text style={[styles.storageStatValue, { color: theme.title }]}>
              {tasksCount}
            </Text>
            <Text style={[styles.storageStatLabel, { color: theme.text }]}>
              {t.storageSummaryTasks}
            </Text>
          </View>
        </View>

        <View style={styles.saveNowWrap}>
          <SaveButton
            status={saveStatus}
            onPress={onSaveAll}
            theme={theme}
            variant="pill"
            label={t.storageSaveNow}
            accessibilityLabel={t.saveAllA11y}
          />
        </View>

        <Text style={[styles.autoSaveNote, { color: theme.muted }]}>
          {t.storageAutoSaveNote}
        </Text>
      </View>

      <Text style={[styles.footerText, { color: theme.muted }]}>
        {t.appInfoFooter}
      </Text>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingBottom: 36,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  headerTextBlock: {
    flex: 1,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
    marginBottom: 5,
  },

  heading: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  subtitle: {
    fontSize: 13,
    marginTop: 4,
  },

  headerBadge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  sectionLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.3,
    marginTop: 8,
    marginBottom: 10,
    marginLeft: 4,
  },

  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    marginBottom: 16,
  },

  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  rowPressed: {
    opacity: 0.78,
  },

  iconTile: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  rowText: {
    flex: 1,
  },

  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
  },

  rowSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
    fontWeight: "500",
  },

  toggleTrack: {
    width: 52,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: "center",
  },

  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  divider: {
    height: 1,
    marginVertical: 14,
  },

  themePreviewRow: {
    flexDirection: "row",
    gap: 10,
  },

  themeOption: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 8,
  },

  previewSwatchRow: {
    flexDirection: "row",
    gap: 6,
  },

  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "rgba(128,128,128,0.22)",
  },

  themeOptionLabel: {
    fontSize: 12.5,
    fontWeight: "800",
  },

  optionPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },

  languageRow: {
    gap: 8,
  },

  languageOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },

  langBadge: {
    width: 34,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  langBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },

  langLabel: {
    flex: 1,
    fontSize: 14,
  },

  vaultTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },

  gestureTipBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },

  gestureTipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },

  vaultButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },

  vaultPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },

  vaultPrimaryBtnText: {
    fontSize: 13.5,
    fontWeight: "800",
  },

  vaultSecondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  vaultSecondaryBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },

  storageStatsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },

  storageStatTile: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    gap: 3,
  },

  storageStatValue: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },

  storageStatLabel: {
    fontSize: 11.5,
    fontWeight: "600",
  },

  saveNowWrap: {
    marginBottom: 10,
  },

  autoSaveNote: {
    fontSize: 11.5,
    textAlign: "center",
    fontWeight: "500",
  },

  footerText: {
    fontSize: 11.5,
    textAlign: "center",
    marginTop: 4,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
