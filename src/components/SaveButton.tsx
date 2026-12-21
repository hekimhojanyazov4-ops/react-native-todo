import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppTheme } from "../theme/themes";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface Props {
  status: SaveStatus;
  onPress: () => void;
  theme: AppTheme;
  label?: string;
  accessibilityLabel: string;
  variant?: "icon" | "pill";
  accent?: "primary" | "vault";
}

export const SaveButton = React.memo(function SaveButton({
  status,
  onPress,
  theme,
  label,
  accessibilityLabel,
  variant = "icon",
  accent = "primary",
}: Props) {
  const iconScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status === "saved" || status === "error") {
      iconScale.setValue(0.74);
      Animated.spring(iconScale, {
        toValue: 1,
        stiffness: 420,
        damping: 22,
        mass: 0.7,
        useNativeDriver: true,
      }).start();
    }
  }, [status, iconScale]);

  const isSaving = status === "saving";
  const isSaved = status === "saved";
  const isError = status === "error";

  const mainColor = accent === "vault" ? theme.vaultPrimary : theme.primary;
  const softColor = accent === "vault" ? theme.vaultSoft : theme.primarySoft;

  const iconColor = isError
    ? theme.danger
    : isSaved
      ? theme.success
      : mainColor;

  return (
    <Pressable
      onPress={onPress}
      disabled={isSaving}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: isSaving, disabled: isSaving }}
      style={({ pressed }) => [
        variant === "pill" ? styles.pillButton : styles.iconButton,
        {
          backgroundColor: isSaved
            ? theme.successSoft
            : isError
              ? theme.dangerSoft
              : variant === "pill"
                ? theme.surfaceElevated
                : softColor,
          borderColor: isSaved
            ? theme.success
            : isError
              ? theme.danger
              : accent === "vault"
                ? theme.vaultBorder
                : theme.border,
          shadowColor: theme.shadowColor,
        },
        pressed && !isSaving && styles.pressed,
      ]}
    >
      {isSaving ? (
        <ActivityIndicator size="small" color={mainColor} />
      ) : (
        <Animated.View style={{ transform: [{ scale: iconScale }] }}>
          <Ionicons
            name={
              isSaved
                ? "checkmark-circle"
                : isError
                  ? "alert-circle-outline"
                  : "cloud-done-outline"
            }
            size={variant === "pill" ? 19 : 20}
            color={iconColor}
          />
        </Animated.View>
      )}

      {variant === "pill" && !!label && (
        <Text style={[styles.pillLabel, { color: iconColor }]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  pillButton: {
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },

  pillLabel: {
    fontSize: 13.5,
    fontWeight: "700",
    letterSpacing: -0.1,
  },

  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.95 }],
  },
});
