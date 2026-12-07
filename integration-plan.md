# Integrationsplan: Urlaubsplaner und Geburtstag im KBL-Django-System

Stand: 04.12.2026  
Status: Kernintegration implementiert und getestet; integrierter Zugang und
PIN-Kiosk verwenden dieselbe produktive Demo-Shell. Erweiterte
Datenschutzfeinsteuerung bleibt iterativ ausbaufähig

## Ziel

Der Urlaubsplaner wird als eigene Django-App `urlaub` in dieselbe Installation und Datenbank wie das bestehende KBL-Tool integriert. Es entstehen zwei Oberflächen mit derselben Fachlogik:

- **Integriert:** `/urlaub/` mit normaler KBL-Anmeldung und der vollständigen
  Demo-Shell; das Hauptsystem bleibt über das Benutzermenü erreichbar
- **Separater Direktzugang:** `/urlaub/kiosk/login/` und `/urlaub/kiosk/` mit
  bestehender PIN sowie derselben Demo-Shell

Es gibt keine zweite Benutzer-, Anlagen-, Einstellungs- oder Urlaubsdatenbank und keine Synchronisation zwischen getrennten Systemen.

## Verbindliche Entscheidungen

- Berechtigte Mitarbeitende sehen im Teamkalender vollständige Namen und Urlaubszeiträume.
- Login-Unterzeile und Login-Beschreibung sind einzeln administrierbar. In der Produktivversion sind beide standardmäßig leer und dadurch ausgeblendet.
- Druck erfolgt produktiv serverseitig als ReportLab-PDF.
- Eine einzige Navigations- und Einstellungsregistry steuert sowohl KBL als auch Urlaub.
- Jede administrierbare Funktion hat genau einen fachlichen Besitzer.
- Einstellungen werden nicht zusätzlich in JavaScript oder `localStorage` gepflegt.
- Resturlaub darf in das Folgejahr übertragen werden und muss bis zu einem administrierbaren Verfallsdatum genommen werden.
- Das neue Planjahr wird am 1. Januar automatisch aktiviert; ein Administrator kann eingreifen.
- Der PDF-Schalter für Urlaub ist vom bestehenden Beleg-PDF-Schalter getrennt; die technische PDF-Infrastruktur bleibt gemeinsam.
- Der Kiosk erlaubt registrierte Terminals sowie ausdrücklich freigegebene mobile Geräte.
- `/urlaub/` startet als Demo-artiger Urlaubs-Login. Mitarbeitende können sich mit Vorname, Nachname und PIN anmelden oder selbst ein Urlaubskonto registrieren.
- Bestehende KBL-Konten werden nur mit der bereits gespeicherten KBL-PIN verknüpft. Neue reine Urlaubskonten erhalten kein nutzbares Django-Passwort und keine Lager-/Stationsrechte.
- Ein Geburtstag am 29. Februar wird nur in Schaltjahren angezeigt.
- Solange die Datenschutzregel für Aufbewahrung und Löschung nicht freigegeben ist, erfolgt keine automatische Löschung.

## Vorarbeiten am bestehenden KBL-System

### 1. Navigation zentralisieren

Die aktuell getrennt gepflegten Bereiche in `lager_nav.py`, `sidebar_views.py`, `base.html` und `_admin_sidebar.html` werden auf eine gemeinsame Registry umgestellt.

Prüfschwerpunkte:

- ein Menüschlüssel und eine gültige Route je Funktion
- eindeutige Rechte-, Wartungs- und Sidebar-Prüfung
- Unterschied zwischen `None` und leerer Freigabeliste
- keine manuell doppelt gepflegten Links
- Adminnavigation aus derselben Struktur

### 2. Gemeinsame PIN-/Kiosk-Infrastruktur

Die Stationslogik aus `lager/views/station.py` wird in einen `PinSessionService` überführt:

- Benutzersuche
- PIN-Prüfung mit bestehendem Hash
- Fehlversuche und Sperrfreigabe
- signierte, HTTP-only Cookies
- Timeout und Keepalive
- Logout
- Kanalprotokollierung

Station und Urlaub verwenden getrennte Cookies und Kanäle, aber dieselbe sichere Implementierung.

### 3. Rechte- und Auditingrundlage härten

- Urlaubsrechte in den zentralen Rollen-/Rechtekatalog aufnehmen
- nicht für jedes neue Modul zusätzliche Boolean-Felder in `BenutzerProfil` anlegen
- Audit um expliziten Akteur und Kanal `WEB`, `STATION`, `URLAUB_KIOSK` erweitern
- unerwartete Rechte- oder Navigationsfehler protokollieren, nicht stillschweigend durchlassen
- Status- und Schreibvorgänge mit Transaktion, `select_for_update()` und Versionsnummer absichern

### 4. PDF-Infrastruktur vorbereiten

Ein gemeinsamer PDF-Dienst bündelt:

- ReportLab-Initialisierung
- Schriftarten
- A4-Vorlage
- Firmenkopf
- Berechtigungsprüfung
- Status- und Seiteninformation
- Audit

Lagerbelege und Urlaubsformulare können dieselbe technische Infrastruktur nutzen, bleiben aber funktional und bei der Aktivierung getrennt steuerbar.

## App `urlaub`

Geplante Modelle:

- `UrlaubMitarbeiterProfil`: Benutzer, Position, Standardvertretung, Aktivstatus
- `UrlaubPosition`: Bezeichnung, maximale Abwesenheit, Farbe und Reihenfolge
- `UrlaubAnlagenKonfiguration`: Bezug auf vorhandene `Anlage`, Farbe, Reihenfolge, Sichtbarkeit
- `UrlaubJahresanspruch`: Benutzer, Jahr, Anspruch, Übertrag und Verfallsdatum
- `UrlaubAntrag`: Mitarbeitender, Urlaubsart, Status, Version, Vertretung und Bemerkung
- `UrlaubZeitraum`: mehrere getrennte Zeiträume pro Antrag
- `UrlaubEntscheidung`: Entscheider, Entscheidung, Begründung und Zeitpunkt
- `UrlaubKalenderRegel`: Betriebsferien oder Urlaubssperre
- `UrlaubEinstellungen`: Erinnerungsfrist, Konfliktmodus, Jahressteuerung und weitere globale Regeln
- `UrlaubDruckKonfiguration`: Vorlagenversion und PDF-spezifische Einstellungen

Bestehende Django-Benutzer, Gruppen, Anlagen und PINs werden referenziert, nicht kopiert.

## Fachservices

### Urlaubsbilanz

- individueller Jahresanspruch
- genehmigte und offene Tage
- Übertrag mit Verfallsdatum
- UB ohne Abzug vom regulären Urlaubskonto
- Resturlaub

### Kalender und Regeln

- NRW-Feiertage automatisch pro Jahr
- Wochenenden
- Betriebsferien
- Urlaubssperren
- Anlagenfilter
- Positionskonflikte
- Vertretungskonflikte

### Workflow

- Antrag einreichen
- eingereichte Anträge ändern
- genehmigte Anträge verschieben
- Änderung immer erneut freigeben
- genehmigen oder mit Pflichtbegründung ablehnen
- Versionskonflikte und parallele Änderungen erkennen

### Kiosk

- separate PIN-Sitzung
- eigener Timeout
- keine KBL-Administrationsnavigation
- persönliche Anträge und vollständiger Teamkalender entsprechend Recht
- registrierte Terminals oder ausdrücklich freigegebene Mobilgeräte

## Administrationsstruktur

Die produktive Oberfläche verwendet fünf kompakte, URL-steuerbare Bereiche.
Dadurch wird immer nur der aktuelle Verwaltungsblock gerendert und gespeichert:

1. Allgemein und Login
2. Mitarbeitende und Ansprüche
3. Positionen
4. Anlagen
5. Kalenderregeln
6. Änderungsprotokoll

Mitarbeitende werden tabellarisch dargestellt. Bestehende Position, Vertretung,
Aktivstatus, Jahresanspruch, Übertrag, Verfall und Geburtstag bleiben in den
Eingabefeldern erhalten. Nach POST-Aktionen bleibt die Auswahl des Bereichs
über den Parameter `?tab=...` bestehen. Berechtigungen werden weiterhin
serverseitig für die gesamte Verwaltung geprüft; die Aufteilung ist keine
separate Rechteebene.

Das Änderungsprotokoll ist die kontrollierte Ausnahme: Benutzer mit
Genehmigungsrecht dürfen den Audit-Bereich lesend öffnen, können aber keinen
Stammdaten-Tab aufrufen und keine Verwaltung POSTen. Es zeigt Akteur,
Zeitstempel, Ziel, Aktion, optional IP sowie Vorher-/Nachher-Werte. Einstellungen,
Profile, Ansprüche, Geburtstage, Positionen, Anlagen, Kalenderregeln, Anträge,
Entscheidungen und PDF-Ausgaben verwenden denselben zentralen Protokollspeicher.

### Bestehende zentrale KBL-Verwaltung

- Benutzername, Aktivstatus, Passwort und PIN
- Rollen und Rechte
- Anlagenstamm
- Benutzer-Anlagenzuordnungen
- Firmenname und Anschrift
- Terminals und Gerätefreigabe
- Wartungsmodus
- globale Sicherheit und Backup

### Urlaub: Mitarbeitende und Ansprüche

- Urlaubsprofil
- Position und Anlagen
- Standardvertretung
- Jahresanspruch
- Übertrag und Verfallsdatum
- Aktivstatus

### Urlaub: Positionen

- Bezeichnung
- maximale gleichzeitige Abwesenheit
- Farbe und Reihenfolge

### Urlaub: Anlagen

- vorhandene Anlage auswählen
- Kalenderfarbe
- Reihenfolge
- Sichtbarkeit

### Urlaub: Kalenderregeln

- NRW-Feiertage und dokumentierte Ausnahmen
- Betriebsferien
- Urlaubssperren

### Urlaub: Workflow

- Urlaubsarten
- Erinnerungsfrist
- Konfliktmodus
- automatische Jahresaktivierung
- Teamkalendersicht

### Urlaub: Freigaben

- offene und bearbeitete Anträge
- Genehmigung und Ablehnung
- Begründung
- Versionsstatus

### Urlaub: Druck und PDFs

- PDF-Aktivierung
- Formularversion
- Einzelantrag
- Jahresübersicht
- Mitarbeitendenkomplettdruck
- Sammeldruck
- Blankoformular

### Urlaub: Prüfung und Protokoll

- Konfigurationsänderungen
- Entscheidungen
- Kiosk-Zugriffe
- PDF-Ausgaben
- Konflikte und Sperrhinweise

## Geburtstagsfunktion

Geburtsdatum wird einmal optional im zentralen Benutzer-/Personenprofil gepflegt.

Gemeinsame Berechnung für:

- Hauptsystem
- integrierter Urlaubsplaner
- freigegebener Urlaubs-Kiosk

Administrierbar:

- Anzeigeorte
- Erinnerungstage
- Name oder Vor- und Nachname
- Alter einblenden
- heutige und kommende Geburtstage
- Kiosk-Sichtbarkeit

Standard: keine Anzeige des vollständigen Datums oder Alters. Ein Geburtstag am 29. Februar wird nur im Schaltjahr angezeigt.

## Rechte

Getrennte Rechte für:

- Urlaub öffnen
- eigene Anträge einreichen oder ändern
- Teamkalender sehen
- Anträge genehmigen oder ablehnen
- Mitarbeiterdaten und Ansprüche verwalten
- Vertretungen und Anlagenzuordnungen ändern
- Kalenderregeln und Workflow verwalten
- Einzeldruck, Jahresdruck, Sammeldruck und Blankodruck
- Urlaubs-Kiosk verwenden
- mobile Kioske erlauben
- Geburtsdatum sehen oder bearbeiten
- Geburtstagsanzeige und Alter sehen
- Urlaubs- und Geburtstagsadministration verwenden

## PDFs

ReportLab erzeugt:

1. Einzelantrag mit bereits genehmigten Jahreszeiträumen
2. Jahresübersicht eines Mitarbeitenden
3. mehrere Jahresseiten je Mitarbeitendem
4. Sammeldruck aller aktiven Mitarbeitenden
5. Blankoformular

Pflichtangaben:

- Firmenname und Anschrift
- Mitarbeitender und Urlaubsjahr
- Anspruch, Abzug und Resturlaub
- Urlaubsart einschließlich UB
- bisher genehmigte und aktuelle Anträge
- Status, Begründung und Vertretung
- Unterschriftsfelder
- feste A4-Seitenbegrenzung

## Administrationsmatrix

Die detaillierte Matrix mit 48 Funktionen steht in [admin-matrix.md](./admin-matrix.md).

Jede Einstellung besitzt:

- genau einen Besitzer
- einen Speicherort
- ein Formular
- eine Berechtigung
- eine Validierung
- einen Standardwert
- einen Service, der sie nutzt
- Audit
- Test
- Dokumentation

## Vollständigkeits- und Konfliktprüfung

Automatisch werden unter anderem erkannt:

- Einstellung ohne Admin-Seite
- Admin-Feld ohne registrierte Einstellung
- doppelter Speicherort oder doppelte Route
- widersprüchliche Rechte
- Sidebar-Recht ohne serverseitiges Routenrecht
- nicht verwendete fachliche Konstante
- Konflikte zwischen Betriebsferien und Sperren
- widersprüchliche Anlagen-, Positions- oder Vertretungszuordnung
- falscher UB-Abzug
- falsche PDF-Summe oder Resturlaubberechnung
- verschobener Antrag ohne erneute Freigabe
- unzulässige Datums-/Statusversion
- unberechtigte Geburtstagsdatenanzeige

## Abnahme jeder Admin-Funktion

1. Einstellung über die Admin-Oberfläche ändern
2. ungültige Eingaben ablehnen
3. Audit und gespeicherten Wert prüfen
4. nach Seitenneuladen erneut prüfen
5. Wirkung in integrierter Ansicht prüfen
6. Wirkung im PIN-Kiosk prüfen
7. Kalender- und Konfliktauswirkung prüfen
8. Wirkung im Einzel-, Jahres- und Sammel-PDF prüfen
9. Anwendung neu starten und Persistenz prüfen
10. Backup und Restore mit der Einstellung prüfen
11. bestehende KBL-Funktion als Regression prüfen

## Testumfang

- Modell- und Service-Tests
- Rechte-, Route- und Navigationsmatrix
- Admin-Registry, Duplikate und Vollständigkeit
- PIN, Timeout, Cookies und Fehlversuche
- Feiertage, Schaltjahr und Jahreswechsel
- Anspruch, Übertrag, Verfall und UB
- Betriebsferien, Sperren und Konflikte
- Workflow und parallele Änderungen
- Geburtstage inklusive 29. Februar
- PDF-Summen, Status, Seitenumbrüche und Sammeldruck
- Regression von Lager, Station, Benutzern, Anlagen, Backup und bestehenden PDFs
- Desktop, Terminal und Smartphone

## Umsetzungsreihenfolge

1. Navigation und Admin-Registry vereinheitlichen
2. PIN-/Kioskdienst extrahieren
3. Rechte-, Audit- und Transaktionsgrundlage härten
4. Einstellungskatalog und Matrix verbindlich integrieren
5. Django-App `urlaub` und Migrationen erstellen
6. Regel-, Bilanz-, Konflikt- und Workflowservices implementieren
7. Geburtstagsprofil und gemeinsamen Service anbinden
8. integrierte Oberfläche und Administration bauen
9. separaten PIN-Kiosk anbinden
10. ReportLab-PDFs implementieren
11. Vollständigkeits-, Duplikat- und E2E-Prüfungen ausführen
12. bestehende KBL-Regression und Browserabnahme ausführen
13. Backup, Migration, Admin-Schulung und Datenschutzprüfung
14. Produktivfreigabe

## Dokumentationsregel

Nach jeder Code-, Konfigurations-, Migrations-, Rechte-, PDF-, UI- oder Planänderung werden die zuständigen Dateien in `docs` aktualisiert. Fehlende Dokumentation blockiert den Abschluss und den Produktivrollout.
