# Wdrożenie formularza kontaktowego

Formularz działa ze statyczną stroną i wysyła wiadomości przez konto Google, na którym zostanie wdrożony ten projekt Apps Script. Sekret Turnstile i konfiguracja odbiorcy muszą pozostać w Script Properties - nigdy w repozytorium ani kodzie strony.

## 1. Utwórz Turnstile

1. W panelu Cloudflare Turnstile dodaj widget typu **Managed**.
2. Dodaj produkcyjne hosty, np. `kanalstudencki.pl` i `www.kanalstudencki.pl`.
3. Zapisz publiczny **Site Key** i prywatny **Secret Key**.

## 2. Utwórz projekt Apps Script

1. Zaloguj się na konto Google, z którego wolno wysyłać wiadomości do skrzynki kontaktowej.
2. Utwórz projekt na [script.google.com](https://script.google.com/).
3. Zastąp zawartość `Code.gs` kodem z tego katalogu.
4. W ustawieniach projektu włącz wyświetlanie pliku manifestu i zastąp `appsscript.json` wersją z tego katalogu.
5. W **Project Settings > Script Properties** dodaj:

| Właściwość | Wartość |
| --- | --- |
| `CONTACT_RECIPIENT` | `kontakt@kanalstudencki.pl` |
| `TURNSTILE_SECRET` | prywatny Secret Key z Cloudflare |
| `ALLOWED_HOSTNAMES` | `kanalstudencki.pl,www.kanalstudencki.pl` |

Opcjonalne limity można zmienić przez `RATE_WINDOW_SECONDS`, `EMAIL_RATE_LIMIT`, `VISITOR_RATE_LIMIT`, `GLOBAL_RATE_LIMIT` i `DAILY_LIMIT`. Wartości domyślne to odpowiednio 600 s, 3, 5, 50 i 100.

## 3. Wdróż endpoint

1. Wybierz **Deploy > New deployment > Web app**.
2. Ustaw **Execute as: Me** oraz dostęp dla każdego odwiedzającego stronę.
3. Zatwierdź wymagane uprawnienia do wysyłania poczty, przechowywania liczników i połączenia z Turnstile.
4. Skopiuj produkcyjny adres kończący się `/exec`. Nie używaj adresu `/dev`.

## 4. Aktywuj stronę

W `mentorzy.html` uzupełnij dwie wartości w `<head>`:

```html
<meta name="contact-form-endpoint" content="https://script.google.com/macros/s/TWOJE_WDROZENIE/exec" />
<meta name="contact-turnstile-site-key" content="TWÓJ_PUBLICZNY_SITE_KEY" />
```

Site Key jest publiczny i może znaleźć się w HTML. Secret Key pozostaje wyłącznie w Script Properties.

## 5. Test produkcyjny

1. Otwórz stronę na jednym z hostów wpisanych w `ALLOWED_HOSTNAMES`.
2. Wyślij poprawną wiadomość i sprawdź odbiór oraz działanie `Odpowiedz` w Gmailu.
3. Spróbuj ponownie użyć tego samego tokenu lub szybko wysłać kilka wiadomości - endpoint powinien zatrzymać duplikat albo zwrócić limit.
4. Sprawdź wykonania w Apps Script. Logi zawierają wyłącznie skrócony identyfikator zgłoszenia, bez treści i pełnego adresu nadawcy.

## Ważne ograniczenia

- Apps Script nie przekazuje wiarygodnego IP użytkownika. Ochrona łączy Turnstile, limity skrótu e-mail, identyfikatora przeglądarki, ruchu globalnego i limit dzienny.
- Obowiązują limity wysyłki konta Gmail/Google Workspace. Endpoint dodatkowo sprawdza bieżący limit `MailApp`.
- Po zmianie `Code.gs` trzeba utworzyć nową wersję wdrożenia. Zmiana samego HTML nie aktualizuje backendu.

