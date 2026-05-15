import type { Locale } from "./config";

export type Dictionary = {
  metadata: {
    title: string;
    titleTemplate: string;
    description: string;
    ogDescription: string;
    keywords: string[];
  };
  greeting: {
    title: string;
    subtitle: string;
  };
  sidebar: {
    newChat: string;
    deleteAll: string;
    openSidebar: string;
    deleteAllTitle: string;
    deleteAllDescription: string;
    cancel: string;
    deleteAllConfirm: string;
    deletedToast: string;
  };
  auth: {
    welcomeBack: string;
    signInSubtitle: string;
    signIn: string;
    noAccount: string;
    signUp: string;
    createAccount: string;
    getStartedFree: string;
    haveAccount: string;
    back: string;
    poweredBy: string;
    email: string;
    password: string;
    invalidCredentials: string;
    validationFailed: string;
    accountExists: string;
    createFailed: string;
    accountCreated: string;
  };
  suggestedActions: string[];
};

const pl: Dictionary = {
  metadata: {
    title: "Prefumy — AI doradca perfum",
    titleTemplate: "%s · Prefumy",
    description:
      "Prefumy to inteligentny doradca perfum. Opisz nastrój, okazję lub ulubione nuty, a AI dobierze zapachy idealne dla Ciebie.",
    ogDescription:
      "Inteligentny doradca perfum. Opisz nastrój lub okazję, a AI dobierze zapachy idealne dla Ciebie.",
    keywords: [
      "perfumy",
      "doradca perfum",
      "AI perfumy",
      "rekomendacje perfum",
      "nisza",
      "zapachy",
    ],
  },
  greeting: {
    title: "Znajdź swój następny zapach",
    subtitle:
      "Opisz nutę, nastrój lub okazję — albo perfumy, które już kochasz.",
  },
  sidebar: {
    newChat: "Nowy czat",
    deleteAll: "Usuń wszystkie",
    openSidebar: "Otwórz panel boczny",
    deleteAllTitle: "Usunąć wszystkie rozmowy?",
    deleteAllDescription:
      "Tej operacji nie da się cofnąć. Wszystkie Twoje rozmowy zostaną trwale usunięte z naszych serwerów.",
    cancel: "Anuluj",
    deleteAllConfirm: "Usuń wszystko",
    deletedToast: "Wszystkie rozmowy usunięte",
  },
  auth: {
    welcomeBack: "Witaj ponownie",
    signInSubtitle: "Zaloguj się, aby kontynuować",
    signIn: "Zaloguj się",
    noAccount: "Nie masz konta? ",
    signUp: "Zarejestruj się",
    createAccount: "Załóż konto",
    getStartedFree: "Zacznij za darmo",
    haveAccount: "Masz już konto? ",
    back: "Wróć",
    poweredBy: "Napędzane przez",
    email: "Email",
    password: "Hasło",
    invalidCredentials: "Nieprawidłowe dane logowania!",
    validationFailed: "Nie udało się zweryfikować danych!",
    accountExists: "Konto już istnieje!",
    createFailed: "Nie udało się utworzyć konta!",
    accountCreated: "Konto utworzone!",
  },
  suggestedActions: [
    "Poleć ciepłe, drzewne perfumy na zimowe wieczory",
    "Uwielbiam Bleu de Chanel — zaproponuj coś podobnego",
    "Świeży, cytrusowy zapach do biura, który nie jest intensywny",
    "Słodkie waniliowe perfumy damskie marki niszowej",
  ],
};

const en: Dictionary = {
  metadata: {
    title: "Prefumy — AI perfume advisor",
    titleTemplate: "%s · Prefumy",
    description:
      "Prefumy is your intelligent perfume advisor. Describe a mood, occasion or favourite notes — the AI finds fragrances made for you.",
    ogDescription:
      "Intelligent perfume advisor. Describe a mood or occasion and the AI will pick fragrances made for you.",
    keywords: [
      "perfume",
      "fragrance advisor",
      "AI perfume",
      "fragrance recommendations",
      "niche",
      "scents",
    ],
  },
  greeting: {
    title: "Find your next fragrance",
    subtitle:
      "Describe a scent, mood or occasion — or a perfume you already love.",
  },
  sidebar: {
    newChat: "New chat",
    deleteAll: "Delete all",
    openSidebar: "Open sidebar",
    deleteAllTitle: "Delete all chats?",
    deleteAllDescription:
      "This action cannot be undone. This will permanently delete all your chats and remove them from our servers.",
    cancel: "Cancel",
    deleteAllConfirm: "Delete all",
    deletedToast: "All chats deleted",
  },
  auth: {
    welcomeBack: "Welcome back",
    signInSubtitle: "Sign in to your account to continue",
    signIn: "Sign in",
    noAccount: "No account? ",
    signUp: "Sign up",
    createAccount: "Create account",
    getStartedFree: "Get started for free",
    haveAccount: "Have an account? ",
    back: "Back",
    poweredBy: "Powered by",
    email: "Email",
    password: "Password",
    invalidCredentials: "Invalid credentials!",
    validationFailed: "Failed validating your submission!",
    accountExists: "Account already exists!",
    createFailed: "Failed to create account!",
    accountCreated: "Account created!",
  },
  suggestedActions: [
    "Recommend a warm, woody fragrance for cold winter evenings",
    "I love Bleu de Chanel — suggest something similar",
    "A fresh, citrusy scent for the office that isn't overpowering",
    "Sweet vanilla perfumes for women under a niche brand",
  ],
};

const de: Dictionary = {
  metadata: {
    title: "Prefumy — KI-Parfümberater",
    titleTemplate: "%s · Prefumy",
    description:
      "Prefumy ist dein intelligenter Parfümberater. Beschreibe Stimmung, Anlass oder Lieblingsnoten — die KI findet Düfte, die zu dir passen.",
    ogDescription:
      "Intelligenter Parfümberater. Beschreibe eine Stimmung oder einen Anlass — die KI wählt passende Düfte aus.",
    keywords: [
      "Parfüm",
      "Parfümberater",
      "KI Parfüm",
      "Duftempfehlungen",
      "Nische",
      "Düfte",
    ],
  },
  greeting: {
    title: "Finde deinen nächsten Duft",
    subtitle:
      "Beschreibe eine Note, Stimmung oder einen Anlass — oder ein Parfüm, das du bereits liebst.",
  },
  sidebar: {
    newChat: "Neuer Chat",
    deleteAll: "Alle löschen",
    openSidebar: "Seitenleiste öffnen",
    deleteAllTitle: "Alle Chats löschen?",
    deleteAllDescription:
      "Diese Aktion kann nicht rückgängig gemacht werden. Alle deine Chats werden dauerhaft von unseren Servern entfernt.",
    cancel: "Abbrechen",
    deleteAllConfirm: "Alle löschen",
    deletedToast: "Alle Chats gelöscht",
  },
  auth: {
    welcomeBack: "Willkommen zurück",
    signInSubtitle: "Melde dich an, um fortzufahren",
    signIn: "Anmelden",
    noAccount: "Noch kein Konto? ",
    signUp: "Registrieren",
    createAccount: "Konto erstellen",
    getStartedFree: "Kostenlos loslegen",
    haveAccount: "Hast du schon ein Konto? ",
    back: "Zurück",
    poweredBy: "Bereitgestellt von",
    email: "E-Mail",
    password: "Passwort",
    invalidCredentials: "Ungültige Zugangsdaten!",
    validationFailed: "Validierung deiner Eingabe fehlgeschlagen!",
    accountExists: "Konto existiert bereits!",
    createFailed: "Konto konnte nicht erstellt werden!",
    accountCreated: "Konto erstellt!",
  },
  suggestedActions: [
    "Empfiehl einen warmen, holzigen Duft für kalte Winterabende",
    "Ich liebe Bleu de Chanel — schlage etwas Ähnliches vor",
    "Ein frischer, zitrischer Duft fürs Büro, der nicht aufdringlich ist",
    "Süße Vanille-Parfüms für Damen einer Nischenmarke",
  ],
};

export const dictionaries: Record<Locale, Dictionary> = { pl, en, de };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
