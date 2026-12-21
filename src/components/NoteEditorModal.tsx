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
import { CATEGORIES, CategoryType, NoteItem } from "../types/todo";

export interface NoteDraft {
  title: string;
  content: string;
  category: CategoryType;
}

interface Props {
  visible: boolean;
  editingNote: NoteItem | null;
  defaultCategory: CategoryType;
  onSave: (draft: NoteDraft) => void;
  onClose: () => void;
}

const COLORS = {
  surface: "#FFFFFF",
  surfaceSecondary: "#EFF2ED",
  primary: "#39765A",
  primarySoft: "#EAF2EC",
  title: "#202923",
  text: "#667168",
  muted: "#98A199",
  border: "#E6EAE4",
};

export const NoteEditorModal = React.memo(function NoteEditorModal({
  visible,
  editingNote,
  defaultCategory,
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
            opacity: sheetOpacity,
            transform: [{ translateY: sheetTranslateY }],
          },
        ]}
      >
        <SafeAreaView style={styles.modalContainer}>
          <KeyboardAvoidingView
            style={styles.modalKeyboard}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {/* Modal header */}

            <View style={styles.modalHeader}>
              <Pressable
                style={({ pressed }) => pressed && styles.pressedSoft}
                onPress={onClose}
                hitSlop={10}
              >
                <Text style={styles.modalCancel}>Ýatyr</Text>
              </Pressable>

              <Text style={styles.modalHeading}>
                {editingNote ? "Belligi üýtget" : "Täze bellik"}
              </Text>

              <Pressable
                style={({ pressed }) => pressed && styles.pressedSoft}
                onPress={handleSave}
                hitSlop={10}
              >
                <Text style={styles.modalSave}>Ýatda sakla</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.inputLabel}>KATEGORIÝA</Text>

              <View style={styles.modalCategoryList}>
                {CATEGORIES.map((category) => {
                  const isActive = categoryInput === category;

                  return (
                    <Pressable
                      key={category}
                      onPress={() => setCategoryInput(category)}
                      style={({ pressed }) => [
                        styles.modalCategory,
                        isActive && styles.modalCategoryActive,
                        pressed && styles.pressedChip,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalCategoryText,
                          isActive && styles.modalCategoryTextActive,
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>BAŞLYK</Text>

              <TextInput
                style={styles.titleInput}
                placeholder="Belligiň ady..."
                placeholderTextColor={COLORS.muted}
                value={titleInput}
                onChangeText={setTitleInput}
                maxLength={120}
                returnKeyType="next"
              />

              <View style={styles.inputDivider} />

              <Text style={[styles.inputLabel, styles.contentLabel]}>
                MAZMUNY
              </Text>

              <TextInput
                style={styles.contentInput}
                placeholder="Pikirleriňizi şu ýere ýazyň..."
                placeholderTextColor={COLORS.muted}
                value={contentInput}
                onChangeText={setContentInput}
                multiline
                textAlignVertical="top"
                maxLength={10000}
              />
            </ScrollView>

            <View style={styles.modalBottom}>
              <Text style={styles.modalHint}>
                Üýtgeşmeler ýatda awtomatik saklanar.
              </Text>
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
    backgroundColor: COLORS.surface,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },

  pressedSoft: {
    opacity: 0.65,
    transform: [{ scale: 0.95 }],
  },

  pressedChip: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },

  modalKeyboard: {
    flex: 1,
    paddingHorizontal: 20,
  },

  modalHeader: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  modalCancel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "600",
  },

  modalHeading: {
    color: COLORS.title,
    fontSize: 15,
    fontWeight: "800",
  },

  modalSave: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "800",
  },

  modalScroll: {
    flex: 1,
  },

  inputLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 25,
    marginBottom: 12,
  },

  modalCategoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  modalCategory: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  modalCategoryActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },

  modalCategoryText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
  },

  modalCategoryTextActive: {
    color: COLORS.primary,
    fontWeight: "800",
  },

  titleInput: {
    color: COLORS.title,
    fontSize: 22,
    fontWeight: "700",
    paddingVertical: 10,
  },

  inputDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  contentLabel: {
    marginTop: 22,
  },

  contentInput: {
    color: COLORS.title,
    fontSize: 15,
    lineHeight: 25,
    minHeight: 220,
    paddingTop: 5,
  },

  modalBottom: {
    minHeight: 45,
    justifyContent: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  modalHint: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: "center",
  },
});
