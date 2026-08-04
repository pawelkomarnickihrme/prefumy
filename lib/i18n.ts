// Locale lives in a cookie, not in the URL: proxy.ts seeds it from
// Accept-Language on the first request and the sidebar switcher overwrites it.
// Chat prose is NOT covered by this — the model replies in whatever language
// the user wrote in, which is a per-message signal, not a per-browser one.
export const LOCALES = ["pl", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "locale";

// Accepts a raw Accept-Language header or a bare cookie value.
export function parseLocale(value: string | null | undefined): Locale {
  const first = value?.split(",")[0]?.trim().slice(0, 2).toLowerCase();
  return LOCALES.find((l) => l === first) ?? DEFAULT_LOCALE;
}

const pl = {
  "nav.newChat": "Nowa rozmowa",
  "nav.deleteAll": "Usuń wszystkie",
  "nav.openSidebar": "Otwórz panel boczny",
  "dialog.deleteAllTitle": "Usunąć wszystkie rozmowy?",
  "dialog.deleteAllBody":
    "Tej operacji nie da się cofnąć. Wszystkie Twoje rozmowy zostaną trwale usunięte z naszych serwerów.",
  "dialog.deleteChatTitle": "Na pewno?",
  "dialog.deleteChatBody":
    "Tej operacji nie da się cofnąć. Ta rozmowa zostanie trwale usunięta z naszych serwerów.",
  "dialog.cancel": "Anuluj",
  "dialog.continue": "Usuń",
  "history.loading": "Wczytuję…",
  "item.more": "Więcej",
  "item.share": "Udostępnianie",
  "item.private": "Prywatna",
  "item.public": "Publiczna",
  "item.delete": "Usuń",
  "user.guest": "Gość",
  "user.toggleDark": "Włącz tryb ciemny",
  "user.toggleLight": "Włącz tryb jasny",
  "user.palette": "Paleta",
  "user.language": "Język",
  "user.signOut": "Wyloguj się",
  "user.login": "Zaloguj się",
  "user.authChecking": "Sprawdzam status logowania, spróbuj ponownie!",
  "input.placeholder": "Zapytaj o cokolwiek…",
  "input.editPlaceholder": "Edytuj wiadomość…",
  "input.editing": "Edycja wiadomości",
  "input.cancel": "Anuluj",
  "models.search": "Szukaj modeli…",
  "toast.renameFromSidebar":
    "Zmiana nazwy jest dostępna w menu rozmowy na pasku bocznym.",
  "toast.deleteChat": "Usunąć tę rozmowę?",
  "toast.deleteAllChats": "Usunąć wszystkie rozmowy?",
  "toast.chatDeleted": "Rozmowa usunięta",
  "toast.allChatsDeleted": "Wszystkie rozmowy usunięte",
  "toast.invalidCredentials": "Nieprawidłowe dane logowania!",
  "toast.validationFailed": "Nie udało się zweryfikować formularza!",
  "toast.accountExists": "Konto już istnieje!",
  "toast.accountFailed": "Nie udało się założyć konta!",
  "toast.accountCreated": "Konto założone!",
  "auth.welcomeBack": "Witaj ponownie",
  "auth.signInSubtitle": "Zaloguj się, aby kontynuować",
  "auth.signIn": "Zaloguj się",
  "auth.noAccount": "Nie masz konta? ",
  "auth.signUp": "Załóż konto",
  "auth.createAccount": "Załóż konto",
  "auth.getStarted": "Zacznij za darmo",
  "auth.haveAccount": "Masz już konto? ",
  "auth.email": "E-mail",
  "auth.password": "Hasło",
  "auth.loading": "Wczytuję",
  "auth.submitForm": "Wyślij formularz",
  "preview.title": "W czym mogę pomóc?",
  "preview.subtitle": "Zadaj pytanie, opisz nastrój albo odkryj nowe zapachy.",
  "greeting.title": "Znajdź swój kolejny zapach",
  "greeting.subtitle":
    "Opisz zapach, nastrój albo okazję — lub perfumy, które już lubisz.",
  "results.loadingReviews": "Ładuję recenzje…",
  "results.viewDetails": "Zobacz szczegóły",
  "results.match": "{n}% dopasowanie",
  "results.searchFailed": "Wyszukiwanie perfum nie powiodło się:",
  "results.empty": "Nie znaleziono pasujących perfum.",
  "results.hint":
    "Kliknij kartę aby zobaczyć recenzje, piramidę nut i głosy społeczności.",
  // Sent as the user's own message when a card is clicked, so it has to be in
  // the interface language — the model replies in the language it was asked in.
  "results.tellMeMore":
    "Opowiedz mi więcej o {label} — co mówią recenzje i komentarze? Podaj zalety, wady i najlepszy sezon. (slug: {slug})",
  "detail.back": "Wróć do listy",
  "detail.save": "Zapisz",
  "detail.wishlist": "Lista życzeń",
  "detail.share": "Udostępnij",
  "detail.ratingCount": "z {n} opinii",
  "detail.longevity": "Trwałość",
  "detail.sillage": "Sillage",
  "detail.timeOfDay": "Pora",
  "detail.season": "Sezon",
  "detail.value": "Wartość",
  "detail.pros": "Zalety",
  "detail.cons": "Wady",
  "detail.notesPyramid": "Piramida nut",
  "detail.notesTop": "Top",
  "detail.notesHeart": "Serce",
  "detail.notesBase": "Baza",
  "detail.peopleSay": "Co mówią ludzie",
  "detail.bestSeason": "Najlepszy sezon",
  "detail.communityReviews": "Recenzje społeczności",
  "detail.anonymousReview": "Anonimowa recenzja",
  "detail.verifiedPurchase": "· zweryfikowany zakup",
  "detail.helpful": "pomocne",
} as const;

export type TranslationKey = keyof typeof pl;

const en: Record<TranslationKey, string> = {
  "nav.newChat": "New chat",
  "nav.deleteAll": "Delete all",
  "nav.openSidebar": "Open sidebar",
  "dialog.deleteAllTitle": "Delete all chats?",
  "dialog.deleteAllBody":
    "This action cannot be undone. This will permanently delete all your chats and remove them from our servers.",
  "dialog.deleteChatTitle": "Are you absolutely sure?",
  "dialog.deleteChatBody":
    "This action cannot be undone. This will permanently delete your chat and remove it from our servers.",
  "dialog.cancel": "Cancel",
  "dialog.continue": "Continue",
  "history.loading": "Loading...",
  "item.more": "More",
  "item.share": "Share",
  "item.private": "Private",
  "item.public": "Public",
  "item.delete": "Delete",
  "user.guest": "Guest",
  "user.toggleDark": "Toggle dark mode",
  "user.toggleLight": "Toggle light mode",
  "user.palette": "Palette",
  "user.language": "Language",
  "user.signOut": "Sign out",
  "user.login": "Login to your account",
  "user.authChecking": "Checking authentication status, please try again!",
  "input.placeholder": "Ask anything...",
  "input.editPlaceholder": "Edit your message...",
  "input.editing": "Editing message",
  "input.cancel": "Cancel",
  "models.search": "Search models...",
  "toast.renameFromSidebar": "Rename is available from the sidebar chat menu.",
  "toast.deleteChat": "Delete this chat?",
  "toast.deleteAllChats": "Delete all chats?",
  "toast.chatDeleted": "Chat deleted",
  "toast.allChatsDeleted": "All chats deleted",
  "toast.invalidCredentials": "Invalid credentials!",
  "toast.validationFailed": "Failed validating your submission!",
  "toast.accountExists": "Account already exists!",
  "toast.accountFailed": "Failed to create account!",
  "toast.accountCreated": "Account created!",
  "auth.welcomeBack": "Welcome back",
  "auth.signInSubtitle": "Sign in to your account to continue",
  "auth.signIn": "Sign in",
  "auth.noAccount": "No account? ",
  "auth.signUp": "Sign up",
  "auth.createAccount": "Create account",
  "auth.getStarted": "Get started for free",
  "auth.haveAccount": "Have an account? ",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.loading": "Loading",
  "auth.submitForm": "Submit form",
  "preview.title": "What can I help with?",
  "preview.subtitle": "Ask a question, describe a mood, or explore new scents.",
  "greeting.title": "Find your next fragrance",
  "greeting.subtitle":
    "Describe a scent, mood or occasion — or a perfume you already love.",
  "results.loadingReviews": "Loading reviews…",
  "results.viewDetails": "View details",
  "results.match": "{n}% match",
  "results.searchFailed": "Perfume search failed:",
  "results.empty": "No matching perfumes found.",
  "results.hint":
    "Click a card to see reviews, the notes pyramid and community votes.",
  "results.tellMeMore":
    "Tell me more about {label} — what do the reviews and comments say about it? Share the pros, cons and best season. (slug: {slug})",
  "detail.back": "Back to list",
  "detail.save": "Save",
  "detail.wishlist": "Wishlist",
  "detail.share": "Share",
  "detail.ratingCount": "from {n} ratings",
  "detail.longevity": "Longevity",
  "detail.sillage": "Sillage",
  "detail.timeOfDay": "Time of day",
  "detail.season": "Season",
  "detail.value": "Value",
  "detail.pros": "Pros",
  "detail.cons": "Cons",
  "detail.notesPyramid": "Notes pyramid",
  "detail.notesTop": "Top",
  "detail.notesHeart": "Heart",
  "detail.notesBase": "Base",
  "detail.peopleSay": "What people say",
  "detail.bestSeason": "Best season",
  "detail.communityReviews": "Community reviews",
  "detail.anonymousReview": "Anonymous review",
  "detail.verifiedPurchase": "· verified purchase",
  "detail.helpful": "helpful",
};

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { pl, en };

// Pure lookup — the React-facing wrapper lives in lib/i18n-context.tsx.
export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const text = dictionaries[locale][key];
  return vars
    ? text.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match))
    : text;
}

// Vote keys as they come out of the catalog (see lib/db/perfume-queries.ts).
// The database and the tool payload stay language-neutral — only this table
// knows how to say them out loud.
export const VOTE_LABELS: Record<
  Locale,
  Record<string, Record<string, string>>
> = {
  pl: {
    longevity: {
      veryWeak: "Bardzo słaba",
      weak: "Słaba",
      moderate: "Umiarkowana",
      longLasting: "Długotrwała",
      eternal: "Wieczna",
    },
    sillage: {
      intimate: "Intymny",
      moderate: "Umiarkowany",
      strong: "Silny",
      enormous: "Ogromny",
    },
    season: {
      winter: "Zima",
      spring: "Wiosna",
      summer: "Lato",
      fall: "Jesień",
    },
    timeOfDay: { day: "Dzień", night: "Noc" },
    valueForMoney: {
      priceTooHigh: "Za drogie",
      overpriced: "Przepłacone",
      fair: "Uczciwa cena",
      goodQuality: "Dobra jakość",
      excellentQuality: "Świetna jakość",
    },
  },
  en: {
    longevity: {
      veryWeak: "Very weak",
      weak: "Weak",
      moderate: "Moderate",
      longLasting: "Long lasting",
      eternal: "Eternal",
    },
    sillage: {
      intimate: "Intimate",
      moderate: "Moderate",
      strong: "Strong",
      enormous: "Enormous",
    },
    season: {
      winter: "Winter",
      spring: "Spring",
      summer: "Summer",
      fall: "Fall",
    },
    timeOfDay: { day: "Day", night: "Night" },
    valueForMoney: {
      priceTooHigh: "Price too high",
      overpriced: "Overpriced",
      fair: "Fair",
      goodQuality: "Good quality",
      excellentQuality: "Excellent quality",
    },
  },
};

// Sent verbatim as the user's first message, so they are phrased the way a
// person would type them rather than translated word for word.
export const SUGGESTIONS: Record<Locale, string[]> = {
  pl: [
    "Poleć ciepłe, drzewne perfumy na zimowe wieczory",
    "Uwielbiam Bleu de Chanel — zaproponuj coś podobnego",
    "Świeży, cytrusowy zapach do biura, który nie jest duszący",
    "Słodkie waniliowe perfumy damskie z niszowej marki",
  ],
  en: [
    "Recommend a warm, woody fragrance for cold winter evenings",
    "I love Bleu de Chanel — suggest something similar",
    "A fresh, citrusy scent for the office that isn't overpowering",
    "Sweet vanilla perfumes for women under a niche brand",
  ],
};

export const LOCALE_NAMES: Record<Locale, string> = {
  pl: "Polski",
  en: "English",
};
