import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppTheme } from "../theme/themes";
import { Translations } from "../i18n/translations";

export type VaultAuthMode = "setup" | "unlock" | "change";

interface Props {
  visible: boolean;
  mode: VaultAuthMode;
  theme: AppTheme;
  t: Translations;
  onSetup: (password: string) => Promise<boolean>;
  onUnlock: (password: string) => Promise<boolean>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<boolean>;
  onClose: () => void;
}

export const VaultAuthModal = React.memo(function VaultAuthModal({
  visible,
  mode,
  theme,
  t,
  onSetup,
  onUnlock,
  onChangePassword,
  onClose,
}: Props) {
  const [isRendered, setIsRendered] = useState(visible);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.92)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const isRenderedRef = useRef(visible);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const triggerShake = useCallback(() => {
    shakeX.setValue(0);
    Animated.sequence([
      Animated.timing(shakeX, {
        toValue: -10,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: -7,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: 7,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: 0,
        duration: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [shakeX]);

  useEffect(() => {
    if (visible) {
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setError(null);
      setIsSubmitting(false);

      isRenderedRef.current = true;
      setIsRendered(true);
      activeAnimRef.current?.stop();
      backdropOpacity.setValue(0);
      cardScale.setValue(0.91);

      const enterAnim = Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 185,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          stiffness: 340,
          damping: 26,
          mass: 0.85,
          useNativeDriver: true,
        }),
      ]);

      activeAnimRef.current = enterAnim;
      enterAnim.start(() => {
        if (activeAnimRef.current === enterAnim) {
          activeAnimRef.current = null;
        }
      });
      return;
    }

    if (!isRenderedRef.current) return;

    activeAnimRef.current?.stop();

    const exitAnim = Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 145,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 0.94,
        duration: 145,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    activeAnimRef.current = exitAnim;
    exitAnim.start(({ finished }) => {
      if (activeAnimRef.current === exitAnim) {
        activeAnimRef.current = null;
      }
      if (finished) {
        isRenderedRef.current = false;
        setIsRendered(false);
      }
    });
  }, [visible, backdropOpacity, cardScale]);

  useEffect(() => {
    return () => {
      activeAnimRef.current?.stop();
    };
  }, []);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setError(null);

    if (mode === "setup") {
      if (password.trim().length < 4) {
        setError(t.vaultErrShort);
        triggerShake();
        return;
      }

      if (password !== confirmPassword) {
        setError(t.vaultErrMismatch);
        triggerShake();
        return;
      }

      setIsSubmitting(true);
      const ok = await onSetup(password);
      setIsSubmitting(false);

      if (!ok) {
        setError(t.saveErrorToast);
        triggerShake();
      }
      return;
    }

    if (mode === "change") {
      if (!currentPassword) {
        setError(t.vaultErrCurrentWrong);
        triggerShake();
        return;
      }

      if (password.trim().length < 4) {
        setError(t.vaultErrShort);
        triggerShake();
        return;
      }

      if (password !== confirmPassword) {
        setError(t.vaultErrMismatch);
        triggerShake();
        return;
      }

      setIsSubmitting(true);
      const ok = await onChangePassword(currentPassword, password);
      setIsSubmitting(false);

      if (!ok) {
        setError(t.vaultErrCurrentWrong);
        triggerShake();
      }
      return;
    }

    // Unlock mode
    if (!password) {
      setError(t.vaultErrWrong);
      triggerShake();
      return;
    }

    setIsSubmitting(true);
    const ok = await onUnlock(password);
    setIsSubmitting(false);

    if (!ok) {
      setError(t.vaultErrWrong);
      setPassword("");
      triggerShake();
    }
  }, [
    isSubmitting,
    mode,
    currentPassword,
    password,
    confirmPassword,
    t,
    onSetup,
    onUnlock,
    onChangePassword,
    triggerShake,
  ]);

  const title =
    mode === "setup"
      ? t.vaultAuthSetupTitle
      : mode === "change"
        ? t.vaultAuthChangeTitle
        : t.vaultAuthUnlockTitle;

  const description =
    mode === "setup"
      ? t.vaultAuthSetupDesc
      : mode === "change"
        ? t.vaultAuthChangeDesc
        : t.vaultAuthUnlockDesc;

  const buttonLabel =
    mode === "setup"
      ? t.vaultCreateBtn
      : mode === "change"
        ? t.vaultUpdateBtn
        : t.vaultUnlockBtn;

  return (
    <Modal
      visible={isRendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        style={[
          styles.backdrop,
          {
            backgroundColor: theme.blurBackdrop,
            opacity: backdropOpacity,
          },
        ]}
      >
        {/* Atmospheric translucent frost orbs (pseudo-blur depth layer) */}
        <View
          pointerEvents="none"
          style={[styles.orbTop, { backgroundColor: theme.blurOrbA }]}
        />
        <View
          pointerEvents="none"
          style={[styles.orbBottom, { backgroundColor: theme.blurOrbB }]}
        />

        {/* Tap outside to dismiss */}
        <Pressable style={styles.dismissLayer} onPress={onClose} />

        <KeyboardAvoidingView
          style={styles.centerWrap}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.glassCard,
              {
                backgroundColor: theme.glass,
                borderColor: theme.vaultBorder,
                shadowColor: theme.shadowColor,
                transform: [{ scale: cardScale }, { translateX: shakeX }],
              },
            ]}
          >
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [
                styles.closeBtn,
                { backgroundColor: theme.surfaceSecondary },
                pressed && styles.pressedSoft,
              ]}
            >
              <Ionicons name="close" size={18} color={theme.text} />
            </Pressable>

            <View
              style={[
                styles.shieldRing,
                {
                  backgroundColor: theme.vaultSoft,
                  borderColor: theme.vaultBorder,
                },
              ]}
            >
              <Ionicons
                name={
                  mode === "setup"
                    ? "shield-checkmark"
                    : mode === "change"
                      ? "key"
                      : "lock-closed"
                }
                size={28}
                color={theme.vaultPrimary}
              />
            </View>

            <Text style={[styles.title, { color: theme.title }]}>{title}</Text>
            <Text style={[styles.description, { color: theme.text }]}>
              {description}
            </Text>

            <View style={styles.inputsStack}>
              {mode === "change" && (
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="key-outline"
                    size={18}
                    color={theme.muted}
                  />
                  <TextInput
                    style={[styles.input, { color: theme.title }]}
                    placeholder={t.currentPasswordPlaceholder}
                    placeholderTextColor={theme.muted}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              )}

              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: theme.surface,
                    borderColor: error ? theme.danger : theme.vaultBorder,
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={error ? theme.danger : theme.vaultPrimary}
                />
                <TextInput
                  style={[styles.input, { color: theme.title }]}
                  placeholder={
                    mode === "unlock"
                      ? t.passwordPlaceholder
                      : t.newPasswordPlaceholder
                  }
                  placeholderTextColor={theme.muted}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    if (error) setError(null);
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus={visible}
                  onSubmitEditing={
                    mode === "unlock" ? handleSubmit : undefined
                  }
                  returnKeyType={mode === "unlock" ? "done" : "next"}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={19}
                    color={theme.muted}
                  />
                </Pressable>
              </View>

              {(mode === "setup" || mode === "change") && (
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: theme.surface,
                      borderColor: error ? theme.danger : theme.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="shield-outline"
                    size={18}
                    color={theme.muted}
                  />
                  <TextInput
                    style={[styles.input, { color: theme.title }]}
                    placeholder={t.confirmPasswordPlaceholder}
                    placeholderTextColor={theme.muted}
                    value={confirmPassword}
                    onChangeText={(value) => {
                      setConfirmPassword(value);
                      if (error) setError(null);
                    }}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onSubmitEditing={handleSubmit}
                    returnKeyType="done"
                  />
                </View>
              )}
            </View>

            {!!error && (
              <View
                style={[
                  styles.errorPill,
                  { backgroundColor: theme.dangerSoft },
                ]}
              >
                <Ionicons
                  name="alert-circle"
                  size={15}
                  color={theme.danger}
                />
                <Text style={[styles.errorText, { color: theme.danger }]}>
                  {error}
                </Text>
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: theme.vaultPrimary,
                  shadowColor: theme.vaultPrimary,
                },
                pressed && !isSubmitting && styles.pressedBtn,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={theme.white} />
              ) : (
                <>
                  <Ionicons
                    name={
                      mode === "unlock"
                        ? "lock-open-outline"
                        : "shield-checkmark-outline"
                    }
                    size={19}
                    color={theme.white}
                  />
                  <Text style={[styles.submitText, { color: theme.white }]}>
                    {buttonLabel}
                  </Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  orbTop: {
    position: "absolute",
    top: -60,
    right: -50,
    width: 260,
    height: 260,
    borderRadius: 130,
  },

  orbBottom: {
    position: "absolute",
    bottom: -70,
    left: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
  },

  dismissLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  centerWrap: {
    width: "100%",
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  glassCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1.2,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: "center",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.28,
    shadowRadius: 32,
    elevation: 14,
  },

  closeBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  shieldRing: {
    width: 66,
    height: 66,
    borderRadius: 22,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  title: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
    textAlign: "center",
  },

  description: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 7,
    marginBottom: 20,
    maxWidth: 290,
  },

  inputsStack: {
    width: "100%",
    gap: 10,
    marginBottom: 14,
  },

  inputBox: {
    height: 52,
    borderRadius: 15,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
  },

  errorPill: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    marginBottom: 12,
  },

  errorText: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  submitBtn: {
    width: "100%",
    height: 52,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 16,
    elevation: 6,
  },

  submitText: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.1,
  },

  pressedSoft: {
    opacity: 0.72,
    transform: [{ scale: 0.92 }],
  },

  pressedBtn: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
});
