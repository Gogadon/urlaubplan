# Administrationsmatrix: Urlaubsplaner und Geburtstage

Stand: 04.12.2026  
Status: 48 von 48 Funktionen fachlich zugeordnet. Die Kernfunktionen für Benutzer, Ansprüche, Kalender, Workflow, Kiosk, PDF, Geburtstage, Selbstregistrierung und Audit sind implementiert; automatische Vollständigkeitsprüfung und tiefergehende Datenschutzfeinsteuerung folgen iterativ.

## Matrix

| Nr. | Funktion | Einziger Besitzer | Speicherort beziehungsweise Service |
|---:|---|---|---|
| 1 | Benutzername, Name und Aktivstatus | Bestehende Benutzerverwaltung | Django User |
| 2 | Passwort | Bestehende Benutzerverwaltung | Django Auth |
| 3 | PIN | Bestehende Benutzerverwaltung / Sicherheit | `BenutzerProfil.pin_hash` und PinSessionService |
| 4 | Rolle | Rollen und Rechte | Django Group |
| 5 | Urlaubsrechte und Anzeigenrechte | Rollen und Rechte | Django Permissions / Rechtekatalog |
| 6 | Sidebar und Admin-Navigation | Zentrale Navigation | Navigationsregistry |
| 7 | Anlagenstamm | Bestehende Anlagenverwaltung | `Anlage` |
| 8 | Urlaubs-Anlagenfarbe und Sortierung | Urlaub > Anlagen | `UrlaubAnlagenKonfiguration` |
| 9 | Benutzer-Anlagenzuordnung | Benutzer-/Anlagenverwaltung | bestehende Anlagen-Many-to-Many-Zuordnung |
| 10 | Urlaubsposition | Urlaub > Positionen | `UrlaubPosition` |
| 11 | Mitarbeiter-Urlaubsprofil | Urlaub > Mitarbeitende | `UrlaubMitarbeiterProfil` |
| 12 | Standardvertretung | Urlaub > Mitarbeitende | `UrlaubMitarbeiterProfil` |
| 13 | Individueller Jahresanspruch | Urlaub > Mitarbeitende/Jahre | `UrlaubJahresanspruch` |
| 14 | Erinnerungsfrist | Urlaub > Workflow | `UrlaubEinstellungen` |
| 15 | Urlaubsarten | Urlaub > Workflow | zentraler Urlaubsart-Katalog |
| 16 | Konfliktmodus | Urlaub > Workflow | `UrlaubEinstellungen` |
| 17 | NRW-Feiertage | Urlaub > Kalenderregeln | HolidayService und optionale Overrides |
| 18 | Betriebsferien | Urlaub > Kalenderregeln | `UrlaubKalenderRegel` Typ Betriebsferien |
| 19 | Urlaubssperren | Urlaub > Kalenderregeln | `UrlaubKalenderRegel` Typ Sperre |
| 20 | Antrag, Änderung und Verschiebung | Urlaubsworkflow | Antrag, Zeitraum und Version |
| 21 | Genehmigung und Ablehnung | Urlaub > Freigaben | `UrlaubEntscheidung` |
| 22 | Teamkalender-Sichtbarkeit | Workflow und Rechte | CalendarPolicy und CalendarQueryService |
| 23 | Kiosk-Sichtbarkeit | Sicherheit / Workflow | Urlaubsrechte und Einstellungen |
| 24 | Kiosk-Timeout | Gemeinsame Sicherheit | PinSessionService / Systemkonfiguration |
| 25 | Einzelantrag-PDF | Urlaub > Druck | VacationPdfService |
| 26 | Jahres- und Mitarbeitendenkomplettdruck | Urlaub > Druck | VacationPdfService |
| 27 | Sammeldruck | Urlaub > Druck | VacationPdfService |
| 28 | Blankodruck | Urlaub > Druck | VacationPdfService |
| 29 | Geburtsdatum | Bestehende Benutzerverwaltung | zentrales Benutzer-/Personenprofil |
| 30 | Geburtstagsanzeige | System > Benachrichtigungen > Geburtstage | Geburtstagseinstellungen |
| 31 | Geburtstagsrechte | Rollen und Rechte | Django Permissions / Rechtekatalog |
| 32 | PDF-/Druckaudit | Urlaub > Änderungsprotokoll | gemeinsames `AenderungsProtokoll` |
| 33 | Entscheidungs- und Konfigurationsaudit | Urlaub > Änderungsprotokoll | Vorher-/Nachher-Werte in `AenderungsProtokoll` |
| 34 | Firmenname, Anschrift sowie Login-Unterzeile und Beschreibung | Bestehende Systemeinstellungen > Firma | `SystemEinstellung` und Urlaubslogin-Konfiguration |
| 35 | Planungsjahr und Jahreswechsel | Urlaub > Jahressteuerung | Urlaubseinstellungen / YearService |
| 36 | Standardanspruch als Vorlage | Urlaub > Mitarbeitende und Jahre | `UrlaubEinstellungen` |
| 37 | Übertrag und Resturlaubvortrag | Urlaub > Mitarbeitende und Jahre | `UrlaubJahresanspruch` und BalanceService |
| 38 | Server-PDF-Aktivierung | Systemeinstellungen > Druck | eigener Urlaubs-PDF-Schalter |
| 39 | PDF-Formularvorlage und Layoutversion | Urlaub > Druck | `UrlaubDruckKonfiguration` |
| 40 | Wartungsmodus für Urlaub und Kiosk | Bestehende Systemeinstellungen > Wartung | Systemwartungsregistry |
| 41 | Terminal/IP-Freigabe für Kiosk | Terminals / Sicherheit | Terminal und mobile Freigaberichtlinie |
| 42 | Backup des Urlaubsmoduls | Bestehendes Backup-Center | gemeinsame Django-Datenbank / Backup-Service |
| 43 | Aufbewahrung und Löschung | System > Datenschutz | Retention-/Datenschutzkonfiguration |
| 44 | Geburtstags-Erinnerungszeitraum | Geburtstagsbenachrichtigungen | Geburtstagseinstellungen |
| 45 | Geburtstags-Anzeigeorte | Geburtstagsbenachrichtigungen | Geburtstagseinstellungen |
| 46 | Geburtstags-Anzeigestil | Geburtstagsbenachrichtigungen | Geburtstagseinstellungen |
| 47 | 29. Februar | zentraler Geburtstagsservice | technische Regel, nicht administrierbar |
| 48 | Selbstregistrierung und Kontoverknüpfung | Urlaub > Anmeldung | bestehende PIN-Prüfung beziehungsweise reines Urlaubskonto |

## Getroffene Entscheidungen

| Entscheidung | Festlegung |
|---|---|
| Planjahr | automatisch am 1. Januar; Admin kann eingreifen |
| Resturlaub | Übertrag ist möglich; Verfall erfolgt bis zu einem administrierbaren Datum |
| PDF-Schalter | Urlaub besitzt eigenen Schalter; technischer PDF-Dienst ist gemeinsam |
| Änderungsprotokoll | Gemeinsames AenderungsProtokoll; Leserechte für Admin sowie Urlaubs-Genehmiger/Chef, Schreibzugriff nur über protokollierte Aktionen |
| Kioskgeräte | registrierte Terminals und ausdrücklich freigegebene Mobilgeräte |
| 29. Februar | nur im Schaltjahr anzeigen |
| Aufbewahrung | bis zur fachlichen Entscheidung keine automatische Löschung |
| Teamkalender | vollständige Namen für berechtigte Mitarbeitende |
| Geburtstagsstandard | Name und Ereignis; volles Datum und Alter nur mit separatem Recht |
| Produktiv-Login | Unterzeile und Beschreibung standardmäßig leer; leeres Feld blendet den Text vollständig aus |
| Kontoverknüpfung | vorhandenes KBL-Konto nur mit bestehender PIN; neues Urlaubskonto ohne Lager-, Station- oder Django-Passwort |

## Pflichtfelder jeder Matrixzeile

1. genau ein fachlicher Besitzer
2. genau ein Speicherort beziehungsweise eine benannte Ausnahme als gemeinsamer Dienst
3. genau ein Admin-Formular
4. serverseitige Berechtigungsprüfung
5. Eingabevalidierung
6. dokumentierter Standardwert
7. nutzender Service
8. Auditregel
9. automatisierter Test
10. dokumentierte Wirkung in Web, Kiosk und PDF

## Absichtlich gemeinsame Dienste

Folgende mehrfachen Verwendungen sind keine Doppelpflege:

- `Django User` für Identität, Passwort und Aktivstatus
- Django Permissions für mehrere fachliche Rechte
- vorhandene Anlagen für Station, Produktion und Urlaub
- gemeinsamer PDF-Dienst für mehrere Ausgabearten
- gemeinsames Auditprotokoll für verschiedene Vorgangstypen
- gemeinsame PIN-Infrastruktur mit getrennten Kanälen und Cookies

## Zu prüfende Konflikte

- doppelter Name oder Speicherort
- Formularkontrolle ohne registrierte Einstellung
- registrierte Einstellung ohne Admin-Formular
- widersprüchliche Rechte in Sidebar und View
- fehlerhafter Kioskzugriff trotz fehlendem Recht
- Betriebsferien im selben Bereich wie Urlaubssperre
- Selbstvertretung oder Vertretungskreis
- falscher Antrag in alter oder neuer Urlaubsperiode
- Anspruch und vorhandene Anträge gegen veraltete Version
- UB mit fälschlichem Abzug
- falscher Resturlaub nach Übertrag
- Sammeldruck ohne Druckrecht
- Geburtstagsanzeige mit unerlaubtem Alter oder Datum

## Abnahme

Eine Matrixzeile gilt erst als vollständig, wenn Speichern, Audit, Neuladen, Wirkung, Neustart, Backup/Restore und Regression geprüft wurden. Fehlende Dokumentation oder fehlender Test verhindert die Produktivfreigabe.
