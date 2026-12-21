import { CategoryType, LanguageCode } from "../types/todo";

export interface Translations {
  locale: string;
  loading: string;

  // Navigation
  tabNotes: string;
  tabTasks: string;
  tabSettings: string;

  // Categories
  allCategories: string;
  categoryLabels: Record<CategoryType, string>;

  // Notes screen
  notesEyebrow: string;
  notesHeading: string;
  notesSubtitle: string;
  searchPlaceholder: string;
  allNotesTitle: string;
  countSuffix: string;
  emptyNotesTitle: string;
  emptyNotesDesc: string;
  emptySearchTitle: string;
  emptySearchDesc: string;
  newNoteBtn: string;
  untitledNote: string;
  completeBtn: string;
  completedBtn: string;
  editLabel: string;
  deleteLabel: string;

  // Note editor modal
  cancel: string;
  save: string;
  editNoteTitle: string;
  newNoteTitle: string;
  secretEditNoteTitle: string;
  secretNewNoteTitle: string;
  categoryLabel: string;
  titleLabel: string;
  titlePlaceholder: string;
  contentLabel: string;
  contentPlaceholder: string;
  editorHint: string;
  secretEditorHint: string;

  // Tasks screen
  tasksEyebrow: string;
  tasksHeading: string;
  tasksSubtitle: string;
  statTotal: string;
  statPending: string;
  statDone: string;
  taskInputPlaceholder: string;
  addTaskLabel: string;
  taskListTitle: string;
  filterAll: string;
  filterActive: string;
  filterCompleted: string;
  emptyTasksAllTitle: string;
  emptyTasksAllDesc: string;
  emptyTasksActiveTitle: string;
  emptyTasksActiveDesc: string;
  emptyTasksDoneTitle: string;
  emptyTasksDoneDesc: string;
  deleteTaskLabel: string;

  // Save actions & toast
  saveAllBtn: string;
  saveAllA11y: string;
  savedToast: string;
  saveErrorToast: string;

  // Pull down hint
  pullVaultHint: string;
  releaseVaultHint: string;

  // Settings screen
  settingsEyebrow: string;
  settingsHeading: string;
  settingsSubtitle: string;
  appearanceSection: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  languageSection: string;
  vaultSection: string;
  vaultCardTitle: string;
  vaultConfigured: string;
  vaultNotConfigured: string;
  vaultOpenBtn: string;
  vaultSetupBtn: string;
  vaultChangePassBtn: string;
  vaultGestureTip: string;
  storageSection: string;
  storageSummaryNotes: string;
  storageSummaryTasks: string;
  storageSaveNow: string;
  storageAutoSaveNote: string;
  appInfoFooter: string;

  // Secret Vault Auth Modal
  vaultAuthSetupTitle: string;
  vaultAuthSetupDesc: string;
  vaultAuthUnlockTitle: string;
  vaultAuthUnlockDesc: string;
  vaultAuthChangeTitle: string;
  vaultAuthChangeDesc: string;
  currentPasswordPlaceholder: string;
  newPasswordPlaceholder: string;
  confirmPasswordPlaceholder: string;
  passwordPlaceholder: string;
  vaultUnlockBtn: string;
  vaultCreateBtn: string;
  vaultUpdateBtn: string;
  vaultErrShort: string;
  vaultErrMismatch: string;
  vaultErrWrong: string;
  vaultErrCurrentWrong: string;
  vaultPassUpdated: string;

  // Secret Vault Screen
  vaultBadge: string;
  vaultHeading: string;
  vaultSubtitle: string;
  vaultLockBtn: string;
  vaultNotesTab: string;
  vaultTasksTab: string;
  vaultSavedToast: string;
  vaultEmptyNotesTitle: string;
  vaultEmptyNotesDesc: string;
  vaultEmptyTasksTitle: string;
  vaultEmptyTasksDesc: string;
}

const TK: Translations = {
  locale: "tk-TM",
  loading: "Maglumatlar ýüklenýär...",

  tabNotes: "Bellikler",
  tabTasks: "Ýumuşlar",
  tabSettings: "Sazlamalar",

  allCategories: "Ählisi",
  categoryLabels: {
    Umumy: "Umumy",
    Iş: "Iş",
    Şahsy: "Şahsy",
    Okuw: "Okuw",
  },

  notesEyebrow: "ŞAHSY GIŇIŞLIK",
  notesHeading: "Bellikler",
  notesSubtitle: "Pikirleriňi ýeke ýerde jemle.",
  searchPlaceholder: "Belliklerden gözle...",
  allNotesTitle: "Ähli bellikler",
  countSuffix: "sany",
  emptyNotesTitle: "Entek bellik ýok",
  emptyNotesDesc:
    "Ilkinji belligiňizi aşakdaky + Täze düwmesinden dörediň.",
  emptySearchTitle: "Netije tapylmady",
  emptySearchDesc: "Başga söz bilen gözläp görüň.",
  newNoteBtn: "Täze bellik",
  untitledNote: "Atsyz bellik",
  completeBtn: "Tamamla",
  completedBtn: "Tamamlandy",
  editLabel: "Belligi üýtget",
  deleteLabel: "Belligi poz",

  cancel: "Ýatyr",
  save: "Ýatda sakla",
  editNoteTitle: "Belligi üýtget",
  newNoteTitle: "Täze bellik",
  secretEditNoteTitle: "Gizlin belligi üýtget",
  secretNewNoteTitle: "Täze gizlin bellik",
  categoryLabel: "KATEGORIÝA",
  titleLabel: "BAŞLYK",
  titlePlaceholder: "Belligiň ady...",
  contentLabel: "MAZMUNY",
  contentPlaceholder: "Pikirleriňizi şu ýere ýazyň...",
  editorHint: "Üýtgeşmeler ýatda awtomatik saklanar.",
  secretEditorHint: "Şifrlenen ýagdaýda gizlin ýerde saklanar.",

  tasksEyebrow: "GÜNDELIK MEÝILNAMA",
  tasksHeading: "Ýumuşlar",
  tasksSubtitle: "Maksatlaryňy bir-birden ýerine ýetir.",
  statTotal: "Ähli",
  statPending: "Garaşýan",
  statDone: "Tamam",
  taskInputPlaceholder: "Täze ýumuş ýazyň...",
  addTaskLabel: "Ýumuş goş",
  taskListTitle: "Ýumuş sanawy",
  filterAll: "Ählisi",
  filterActive: "Açyk",
  filterCompleted: "Tamam",
  emptyTasksAllTitle: "Entek ýumuş ýok",
  emptyTasksAllDesc: "Aşakdaky meýdançadan täze ýumuş goşuň.",
  emptyTasksActiveTitle: "Ähli işler tamam!",
  emptyTasksActiveDesc: "Häzirlikçe ýerine ýetirilmeli ýumuş ýok.",
  emptyTasksDoneTitle: "Entek tamamlanan ýok",
  emptyTasksDoneDesc: "Tamamlan ýumuşlar şu ýerde peýda bolar.",
  deleteTaskLabel: "Ýumuşy poz",

  saveAllBtn: "Sakla",
  saveAllA11y: "Bellikleri we ýumuşlary ýatda sakla",
  savedToast: "Bellikler we ýumuşlar saklandy",
  saveErrorToast: "Ýatda saklamakda ýalňyşlyk",

  pullVaultHint: "Gizlin ýer üçin aşak gaýdyryň",
  releaseVaultHint: "Açmak üçin goýberiň",

  settingsEyebrow: "DOLANDYRYŞ",
  settingsHeading: "Sazlamalar",
  settingsSubtitle: "Tema, dil we gizlin howpsuzlyk.",
  appearanceSection: "GÖRNÜŞ WE TEMA",
  themeLabel: "Tema režimi",
  themeLight: "Ak-Gök",
  themeDark: "Gara-Mawy",
  languageSection: "DIL",
  vaultSection: "GIZLIN ŞIFRLENEN ÝER",
  vaultCardTitle: "Gizlin ýer",
  vaultConfigured: "Parol bilen goralan",
  vaultNotConfigured: "Entek parol goýulmandyr",
  vaultOpenBtn: "Aç",
  vaultSetupBtn: "Parol goý",
  vaultChangePassBtn: "Paroly üýtget",
  vaultGestureTip: "Ekranyň ýokarsyndan aşak gaýdyryp gizlin ýere girip bilersiňiz.",
  storageSection: "ÝAT WE SAKLAMAK",
  storageSummaryNotes: "Bellikler",
  storageSummaryTasks: "Ýumuşlar",
  storageSaveNow: "Ählisini häzir ýatda sakla",
  storageAutoSaveNote: "Maglumatlar enjamda awtomatik hem saklanýar.",
  appInfoFooter: "Şifrlenen • Çalt • Ýerli ýatda saklanýar",

  vaultAuthSetupTitle: "Gizlin parol döret",
  vaultAuthSetupDesc:
    "Gizlin bellikler we ýumuşlar şifrlenip saklanar. Parolyňyzy goýuň we tassyklaň.",
  vaultAuthUnlockTitle: "Gizlin ýer",
  vaultAuthUnlockDesc: "Şifrlenen maglumatlary açmak üçin parolyňyzy giriziň.",
  vaultAuthChangeTitle: "Paroly üýtget",
  vaultAuthChangeDesc:
    "Häzirki paroly tassyklap, täze parol goýuň. Maglumatlar täzeden şifrlener.",
  currentPasswordPlaceholder: "Häzirki parol",
  newPasswordPlaceholder: "Täze parol (iň az 4 nyşan)",
  confirmPasswordPlaceholder: "Paroly tassykla",
  passwordPlaceholder: "Parol...",
  vaultUnlockBtn: "Aç",
  vaultCreateBtn: "Paroly goý we aç",
  vaultUpdateBtn: "Paroly täzele",
  vaultErrShort: "Parol iň az 4 nyşan bolmaly.",
  vaultErrMismatch: "Parollar gabat gelenok.",
  vaultErrWrong: "Nädogry parol. Täzeden synanyşyň.",
  vaultErrCurrentWrong: "Häzirki parol nädogry.",
  vaultPassUpdated: "Parol üstünlikli täzelendi",

  vaultBadge: "ŞIFRLENEN",
  vaultHeading: "Gizlin ýer",
  vaultSubtitle: "Diňe size elýeterli şifrlenen giňişlik.",
  vaultLockBtn: "Gulpla",
  vaultNotesTab: "Bellikler",
  vaultTasksTab: "Ýumuşlar",
  vaultSavedToast: "Gizlin maglumatlar şifrlenip saklandy",
  vaultEmptyNotesTitle: "Gizlin bellik ýok",
  vaultEmptyNotesDesc: "Şifrlenen ilkinji belligiňizi dörediň.",
  vaultEmptyTasksTitle: "Gizlin ýumuş ýok",
  vaultEmptyTasksDesc: "Şifrlenen ýumuşy aşakdan goşuň.",
};

const EN: Translations = {
  locale: "en-US",
  loading: "Loading your workspace...",

  tabNotes: "Notes",
  tabTasks: "Tasks",
  tabSettings: "Settings",

  allCategories: "All",
  categoryLabels: {
    Umumy: "General",
    Iş: "Work",
    Şahsy: "Personal",
    Okuw: "Study",
  },

  notesEyebrow: "PERSONAL SPACE",
  notesHeading: "Notes",
  notesSubtitle: "Keep every bright idea together.",
  searchPlaceholder: "Search notes...",
  allNotesTitle: "All notes",
  countSuffix: "items",
  emptyNotesTitle: "No notes yet",
  emptyNotesDesc: "Tap + New note below to capture your first thought.",
  emptySearchTitle: "No results found",
  emptySearchDesc: "Try searching with a different keyword.",
  newNoteBtn: "New note",
  untitledNote: "Untitled note",
  completeBtn: "Complete",
  completedBtn: "Done",
  editLabel: "Edit note",
  deleteLabel: "Delete note",

  cancel: "Cancel",
  save: "Save",
  editNoteTitle: "Edit note",
  newNoteTitle: "New note",
  secretEditNoteTitle: "Edit secret note",
  secretNewNoteTitle: "New secret note",
  categoryLabel: "CATEGORY",
  titleLabel: "TITLE",
  titlePlaceholder: "Note title...",
  contentLabel: "CONTENT",
  contentPlaceholder: "Write your thoughts here...",
  editorHint: "Changes save automatically on device.",
  secretEditorHint: "Stored encrypted inside your vault.",

  tasksEyebrow: "DAILY PLAN",
  tasksHeading: "Tasks",
  tasksSubtitle: "Move through goals one by one.",
  statTotal: "Total",
  statPending: "Pending",
  statDone: "Done",
  taskInputPlaceholder: "Add a new task...",
  addTaskLabel: "Add task",
  taskListTitle: "Task list",
  filterAll: "All",
  filterActive: "Active",
  filterCompleted: "Done",
  emptyTasksAllTitle: "No tasks yet",
  emptyTasksAllDesc: "Add a task using the bar below.",
  emptyTasksActiveTitle: "All caught up!",
  emptyTasksActiveDesc: "No pending tasks left right now.",
  emptyTasksDoneTitle: "Nothing completed yet",
  emptyTasksDoneDesc: "Finished tasks will appear here.",
  deleteTaskLabel: "Delete task",

  saveAllBtn: "Save",
  saveAllA11y: "Save all notes and tasks",
  savedToast: "Notes and tasks saved",
  saveErrorToast: "Could not save data",

  pullVaultHint: "Pull down for Secret Vault",
  releaseVaultHint: "Release to unlock",

  settingsEyebrow: "PREFERENCES",
  settingsHeading: "Settings",
  settingsSubtitle: "Theme, language, and vault security.",
  appearanceSection: "APPEARANCE",
  themeLabel: "Theme mode",
  themeLight: "White-Blue",
  themeDark: "Dark-Blue",
  languageSection: "LANGUAGE",
  vaultSection: "ENCRYPTED VAULT",
  vaultCardTitle: "Secret Vault",
  vaultConfigured: "Password protected",
  vaultNotConfigured: "Password not set yet",
  vaultOpenBtn: "Open",
  vaultSetupBtn: "Set up",
  vaultChangePassBtn: "Change password",
  vaultGestureTip: "Pull down from the top of the screen to enter the vault.",
  storageSection: "STORAGE",
  storageSummaryNotes: "Notes",
  storageSummaryTasks: "Tasks",
  storageSaveNow: "Save everything now",
  storageAutoSaveNote: "Data is also auto-saved locally on device.",
  appInfoFooter: "Encrypted • Fast • Local-first storage",

  vaultAuthSetupTitle: "Create Vault Password",
  vaultAuthSetupDesc:
    "Secret notes and tasks are encrypted. Create and confirm your password.",
  vaultAuthUnlockTitle: "Secret Vault",
  vaultAuthUnlockDesc: "Enter your password to decrypt and open your vault.",
  vaultAuthChangeTitle: "Change Password",
  vaultAuthChangeDesc:
    "Confirm your current password and set a new one. Your vault will be re-encrypted.",
  currentPasswordPlaceholder: "Current password",
  newPasswordPlaceholder: "New password (min 4 chars)",
  confirmPasswordPlaceholder: "Confirm password",
  passwordPlaceholder: "Password...",
  vaultUnlockBtn: "Unlock",
  vaultCreateBtn: "Set password & open",
  vaultUpdateBtn: "Update password",
  vaultErrShort: "Password must be at least 4 characters.",
  vaultErrMismatch: "Passwords do not match.",
  vaultErrWrong: "Incorrect password. Please try again.",
  vaultErrCurrentWrong: "Current password is incorrect.",
  vaultPassUpdated: "Vault password updated",

  vaultBadge: "ENCRYPTED",
  vaultHeading: "Secret Vault",
  vaultSubtitle: "Private encrypted space for sensitive items.",
  vaultLockBtn: "Lock",
  vaultNotesTab: "Notes",
  vaultTasksTab: "Tasks",
  vaultSavedToast: "Secret vault encrypted & saved",
  vaultEmptyNotesTitle: "No secret notes",
  vaultEmptyNotesDesc: "Create your first encrypted note below.",
  vaultEmptyTasksTitle: "No secret tasks",
  vaultEmptyTasksDesc: "Add an encrypted task using the bar below.",
};

const RU: Translations = {
  locale: "ru-RU",
  loading: "Загрузка данных...",

  tabNotes: "Заметки",
  tabTasks: "Задачи",
  tabSettings: "Настройки",

  allCategories: "Все",
  categoryLabels: {
    Umumy: "Общие",
    Iş: "Работа",
    Şahsy: "Личные",
    Okuw: "Учёба",
  },

  notesEyebrow: "ЛИЧНОЕ ПРОСТРАНСТВО",
  notesHeading: "Заметки",
  notesSubtitle: "Все важные мысли в одном месте.",
  searchPlaceholder: "Поиск заметок...",
  allNotesTitle: "Все заметки",
  countSuffix: "шт.",
  emptyNotesTitle: "Заметок пока нет",
  emptyNotesDesc: "Нажмите + Новая заметка внизу, чтобы создать первую.",
  emptySearchTitle: "Ничего не найдено",
  emptySearchDesc: "Попробуйте другой запрос.",
  newNoteBtn: "Новая заметка",
  untitledNote: "Без названия",
  completeBtn: "Готово",
  completedBtn: "Выполнено",
  editLabel: "Изменить заметку",
  deleteLabel: "Удалить заметку",

  cancel: "Отмена",
  save: "Сохранить",
  editNoteTitle: "Изменить заметку",
  newNoteTitle: "Новая заметка",
  secretEditNoteTitle: "Изменить секрет",
  secretNewNoteTitle: "Новая секретная",
  categoryLabel: "КАТЕГОРИЯ",
  titleLabel: "ЗАГОЛОВОК",
  titlePlaceholder: "Название заметки...",
  contentLabel: "СОДЕРЖИМОЕ",
  contentPlaceholder: "Запишите свои мысли здесь...",
  editorHint: "Изменения сохраняются автоматически.",
  secretEditorHint: "Хранится в зашифрованном хранилище.",

  tasksEyebrow: "ПЛАН НА ДЕНЬ",
  tasksHeading: "Задачи",
  tasksSubtitle: "Выполняйте цели шаг за шагом.",
  statTotal: "Всего",
  statPending: "В работе",
  statDone: "Готово",
  taskInputPlaceholder: "Новая задача...",
  addTaskLabel: "Добавить задачу",
  taskListTitle: "Список задач",
  filterAll: "Все",
  filterActive: "Активные",
  filterCompleted: "Готово",
  emptyTasksAllTitle: "Задач пока нет",
  emptyTasksAllDesc: "Добавьте задачу через поле внизу.",
  emptyTasksActiveTitle: "Всё выполнено!",
  emptyTasksActiveDesc: "Сейчас нет активных задач.",
  emptyTasksDoneTitle: "Пока пусто",
  emptyTasksDoneDesc: "Завершённые задачи появятся здесь.",
  deleteTaskLabel: "Удалить задачу",

  saveAllBtn: "Сохранить",
  saveAllA11y: "Сохранить заметки и задачи",
  savedToast: "Заметки и задачи сохранены",
  saveErrorToast: "Ошибка сохранения",

  pullVaultHint: "Потяните вниз для Сейфа",
  releaseVaultHint: "Отпустите для входа",

  settingsEyebrow: "УПРАВЛЕНИЕ",
  settingsHeading: "Настройки",
  settingsSubtitle: "Тема, язык и защита сейфа.",
  appearanceSection: "ОФОРМЛЕНИЕ",
  themeLabel: "Тема оформления",
  themeLight: "Бело-синяя",
  themeDark: "Тёмно-синяя",
  languageSection: "ЯЗЫК",
  vaultSection: "ШИФРОВАННЫЙ СЕЙФ",
  vaultCardTitle: "Секретный сейф",
  vaultConfigured: "Защищён паролем",
  vaultNotConfigured: "Пароль не задан",
  vaultOpenBtn: "Открыть",
  vaultSetupBtn: "Задать",
  vaultChangePassBtn: "Сменить пароль",
  vaultGestureTip: "Потяните сверху вниз по экрану, чтобы открыть сейф.",
  storageSection: "ХРАНИЛИЩЕ",
  storageSummaryNotes: "Заметки",
  storageSummaryTasks: "Задачи",
  storageSaveNow: "Сохранить всё сейчас",
  storageAutoSaveNote: "Данные также сохраняются автоматически.",
  appInfoFooter: "Шифрование • Быстро • Локально на устройстве",

  vaultAuthSetupTitle: "Создать пароль сейфа",
  vaultAuthSetupDesc:
    "Секретные заметки и задачи шифруются. Введите и подтвердите пароль.",
  vaultAuthUnlockTitle: "Секретный сейф",
  vaultAuthUnlockDesc: "Введите пароль, чтобы расшифровать хранилище.",
  vaultAuthChangeTitle: "Сменить пароль",
  vaultAuthChangeDesc:
    "Подтвердите текущий пароль и задайте новый. Данные будут перешифрованы.",
  currentPasswordPlaceholder: "Текущий пароль",
  newPasswordPlaceholder: "Новый пароль (мин. 4 симв.)",
  confirmPasswordPlaceholder: "Подтвердите пароль",
  passwordPlaceholder: "Пароль...",
  vaultUnlockBtn: "Открыть",
  vaultCreateBtn: "Задать и открыть",
  vaultUpdateBtn: "Обновить пароль",
  vaultErrShort: "Пароль должен содержать минимум 4 символа.",
  vaultErrMismatch: "Пароли не совпадают.",
  vaultErrWrong: "Неверный пароль. Попробуйте снова.",
  vaultErrCurrentWrong: "Неверный текущий пароль.",
  vaultPassUpdated: "Пароль успешно обновлён",

  vaultBadge: "ЗАШИФРОВАНО",
  vaultHeading: "Секретный сейф",
  vaultSubtitle: "Личное зашифрованное пространство.",
  vaultLockBtn: "Закрыть",
  vaultNotesTab: "Заметки",
  vaultTasksTab: "Задачи",
  vaultSavedToast: "Сейф зашифрован и сохранён",
  vaultEmptyNotesTitle: "Секретных заметок нет",
  vaultEmptyNotesDesc: "Создайте первую зашифрованную заметку.",
  vaultEmptyTasksTitle: "Секретных задач нет",
  vaultEmptyTasksDesc: "Добавьте задачу через поле внизу.",
};

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  tk: TK,
  en: EN,
  ru: RU,
};

export const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  label: string;
  short: string;
  badge: string;
}[] = [
  { code: "tk", label: "Türkmençe", short: "TK", badge: "TM" },
  { code: "en", label: "English", short: "EN", badge: "EN" },
  { code: "ru", label: "Русский", short: "RU", badge: "RU" },
];
