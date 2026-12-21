import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CATEGORIES, CategoryType, NoteItem } from "../types/todo";
import { AppTheme } from "../theme/themes";
import { Translations } from "../i18n/translations";

export interface NoteDraft {
  title: string;
  content: string;
  category: CategoryType;
}

interface Props {
  visible: boolean;
  editingNote: NoteItem | null;
  defaultCategory: CategoryType;
  theme: AppTheme;
  t: Translations;
  isSecret?: boolean;
  onSave: (draft: NoteDraft) => void;
  onClose: () => void;
}

export const NoteEditorModal = React.memo(function NoteEditorModal({
  visible,
  editingNote,
  defaultCategory,
  theme,
  t,
  isSecret = false,
  onSave,
  onClose,
}: Props) {
  const [titleInput, setTitleInput] = useState("");
  const [contentInput, setContentInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<CategoryType>("Umumy");
  const [isRendered, setIsRendered] = useState(visible);

  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(24)).current;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const isRenderedRef = useRef(visible);

  useEffect(() => {
    if (visible) {
      if (editingNote) {
        setTitleInput(editingNote.title);
        setContentInput(editingNote.content);
        setCategoryInput(editingNote.category);
      } else {
        setTitleInput("");
        setContentInput("");
        setCategoryInput(defaultCategory);
      }

      isRenderedRef.current = true;
      setIsRendered(true);
      activeAnimRef.current?.stop();
      sheetOpacity.setValue(0);
      sheetTranslateY.setValue(24);

      const enterAnim = Animated.parallel([
        Animated.timing(sheetOpacity, {
          toValue: 1,
          duration: 175,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: 0,
          duration: 175,
          easing: Easing.out(Easing.cubic),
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
      Animated.timing(sheetOpacity, {
        toValue: 0,
        duration: 135,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: 18,
        duration: 135,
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
  }, [visible, editingNote, defaultCategory, sheetOpacity, sheetTranslateY]);

  useEffect(() => {
    return () => {
      activeAnimRef.current?.stop();
    };
  }, []);

  const handleSave = () => {
    onSave({
      title: titleInput,
      content: contentInput,
      category: categoryInput,
    });
  };

  const accentColor = isSecret ? theme.vaultPrimary : theme.primary;
  const accentSoft = isSecret ? theme.vaultSoft : theme.primarySoft;

  const heading = isSecret
    ? editingNote
      ? t.secretEditNoteTitle
      : t.secretNewNoteTitle
    : editingNote
      ? t.editNoteTitle
      : t.newNoteTitle;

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
          styles.modalOverlay,
          {
            backgroundColor: theme.background,
            opacity: sheetOpacity,
            transform: [{ translateY: sheetTranslateY }],
          },
        ]}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <KeyboardAvoidingView
            style={styles.modalKeyboard}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {/* Slim top header */}
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <View style={styles.headerTitleRow}>
                <View style={[styles.headerBadge, { backgroundColor: accentSoft }]}>
                  <Ionicons
                    name={isSecret ? "lock-closed" : "document-text"}
                    size={16}
                    color={accentColor}
                  />
                </View>
                <Text style={[styles.modalHeading, { color: theme.title }]}>
                  {heading}
                </Text>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.closeIconBtn,
                  { backgroundColor: theme.surfaceSecondary },
                  pressed && styles.pressedSoft,
                ]}
                onPress={onClose}
                hitSlop={10}
              >
                <Ionicons name="close" size={20} color={theme.text} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.inputLabel, { color: theme.muted }]}>
                {t.categoryLabel}
              </Text>

              <View style={styles.modalCategoryList}>
                {CATEGORIES.map((category) => {
                  const isActive = categoryInput === category;

                  return (
                    <Pressable
                      key={category}
                      onPress={() => setCategoryInput(category)}
                      style={({ pressed }) => [
                        styles.modalCategory,
                        {
                          backgroundColor: isActive
                            ? accentSoft
                            : theme.surface,
                          borderColor: isActive ? accentColor : theme.border,
                        },
                        pressed && styles.pressedChip,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalCategoryText,
                          {
                            color: isActive ? accentColor : theme.text,
                            fontWeight: isActive ? "800" : "600",
                          },
                        ]}
                      >
                        {t.categoryLabels[category]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View
                style={[
                  styles.editorCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: isSecret ? theme.vaultBorder : theme.border,
                  },
                ]}
              >
                <Text style={[styles.inputLabelCard, { color: theme.muted }]}>
                  {t.titleLabel}
                </Text>

                <TextInput
                  style={[styles.titleInput, { color: theme.title }]}
                  placeholder={t.titlePlaceholder}
                  placeholderTextColor={theme.muted}
                  value={titleInput}
                  onChangeText={setTitleInput}
                  maxLength={120}
                  returnKeyType="next"
                />

                <View style={[styles.inputDivider, { backgroundColor: theme.border }]} />

                <Text style={[styles.inputLabelCard, styles.contentLabel, { color: theme.muted }]}>
                  {t.contentLabel}
                </Text>

                <TextInput
                  style={[styles.contentInput, { color: theme.title }]}
                  placeholder={t.contentPlaceholder}
                  placeholderTextColor={theme.muted}
                  value={contentInput}
                  onChangeText={setContentInput}
                  multiline
                  textAlignVertical="top"
                  maxLength={10000}
                />
              </View>

              <View style={styles.hintRow}>
                <Ionicons
                  name={isSecret ? "shield-checkmark-outline" : "sparkles-outline"}
                  size={14}
                  color={isSecret ? theme.vaultPrimary : theme.muted}
                />
                <Text style={[styles.modalHint, { color: theme.muted }]}>
                  {isSecret ? t.secretEditorHint : t.editorHint}
                </Text>
              </View>
            </ScrollView>

            {/* Bottom thumb-zone action bar */}
            <View
              style={[
                styles.bottomActionBar,
                {
                  backgroundColor: theme.dockBg,
                  borderTopColor: theme.border,
                },
              ]}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.cancelButton,
                  {
                    backgroundColor: theme.surfaceSecondary,
                    borderColor: theme.border,
                  },
                  pressed && styles.pressedSoft,
                ]}
                onPress={onClose}
              >
                <Ionicons name="close-outline" size={19} color={theme.text} />
                <Text style={[styles.cancelText, { color: theme.text }]}>
                  {t.cancel}
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.saveButton,
                  {
                    backgroundColor: accentColor,
                    shadowColor: accentColor,
                  },
                  pressed && styles.pressedSave,
                ]}
                onPress={handleSave}
              >
                <Ionicons
                  name={isSecret ? "lock-closed" : "checkmark"}
                  size={18}
                  color={theme.white}
                />
                <Text style={[styles.saveText, { color: theme.white }]}>
                  {t.save}
                </Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
  },

  modalContainer: {
    flex: 1,
  },

  modalKeyboard: {
    flex: 1,
  },

  modalHeader: {
    height: 64,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },

  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  headerBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },

  modalHeading: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },

  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  modalScroll: {
    flex: 1,
  },

  modalScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  inputLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 20,
    marginBottom: 10,
  },

  inputLabelCard: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 4,
  },

  modalCategoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },

  modalCategory: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },

  modalCategoryText: {
    fontSize: 12.5,
  },

  editorCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },

  titleInput: {
    fontSize: 21,
    fontWeight: "700",
    paddingVertical: 8,
  },

  inputDivider: {
    height: 1,
    marginVertical: 8,
  },

  contentLabel: {
    marginTop: 8,
  },

  contentInput: {
    fontSize: 15,
    lineHeight: 24,
    minHeight: 210,
    paddingTop: 6,
  },

  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
  },

  modalHint: {
    fontSize: 12,
    fontWeight: "500",
  },

  bottomActionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 10 : 14,
    borderTopWidth: 1,
  },

  cancelButton: {
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  cancelText: {
    fontSize: 14,
    fontWeight: "700",
  },

  saveButton: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },

  saveText: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.1,
  },

  pressedSoft: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },

  pressedChip: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },

  pressedSave: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
});
