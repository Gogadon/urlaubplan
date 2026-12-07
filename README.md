# KBL Urlaubsplaner – interaktive HTML-Demo

Diese Demo zeigt den vorgesehenen Aufbau des KBL-Urlaubsplaners. Sie funktioniert vollständig lokal im Browser und benötigt weder Server, Internet noch zusätzliche Abhängigkeiten.

## Start

[index.html](./index.html) direkt im Browser öffnen.

Alle Änderungen werden im lokalen Browser-Speicher (`localStorage`) abgelegt. Mit **Konto-Menü → Demodaten zurücksetzen** wird der ursprüngliche Demo-Stand wiederhergestellt.

## Demo-Zugänge

| Vorname | Nachname | PIN | Rolle |
|---|---|---|---|
| Lara | Neumann | 1234 | Mitarbeiterin |
| Felix | Winter | 2345 | Mitarbeiter / Anlagenführer |
| Maren | Keller | 3456 | Administrator und Geschäftsleitung |
| David | Wolff | 8901 | Genehmiger |

Auf der Login-Seite können die wichtigsten Zugänge auch direkt ausgewählt werden.

## Enthaltene Funktionen

- Responsive KBL-Design für PC, Terminal und Smartphone
- Dynamisches Kalenderbild auf der Login-Seite mit aktuellem Monat und Datum
- Login-Unterzeile und Beschreibung administrierbar; ein leeres Feld blendet den jeweiligen Text vollständig aus
- Light-/Dark-Mode mit Speicherung im Browser
- Anmeldung über Vorname, Nachname und vierstellige PIN
- Persönliches Urlaubskonto mit Anspruch, offenem und genehmigtem Urlaub
- Vollständige eigene Urlaubshistorie über alle Jahre
- Neue Urlaubsanträge anlegen und bestehende Anträge ändern
- Genehmigte Urlaubsanträge können nachträglich verschoben werden; Verschiebungen bleiben sichtbar und sind erneut freigabepflichtig
- Berechnung von Arbeitstagen ohne Wochenenden und konfigurierte Feiertage
- Erinnerung beim Login, wenn genehmigter Urlaub innerhalb der eingestellten Frist beginnt
- Für alle angemeldeten Nutzer sichtbarer Jahreskalender mit Monatsblöcken, Mitarbeitenden, Positionen, Anlagen und Status
- Anlagenfilter über dem Kalender für A1, A5, A8, A9, Versand und Entfettung
- Farbliche Kennzeichnung und vollständige Namens-/Farbkonfiguration der Anlagen
- Konfliktwarnung bei zu vielen gleichzeitig abwesenden Mitarbeitenden derselben Position
- Konfliktwarnung, wenn die gewählte Vertretung im selben Zeitraum Urlaub hat
- Mitarbeitende sehen bei eigenen Anträgen namentliche Hinweise, welche Person oder Vertretung vorab geklärt werden muss
- Normale Mitarbeitende können ihre fest zugeordnete Vertretung nicht selbst ändern
- Urlaubsanträge können nur von Genehmigern oder Administratoren gedruckt werden
- Freigabe und Ablehnung mit Begründung
- Verwaltung von Mitarbeitenden, PINs, Urlaubstagen, Rollen, Positionen und Vertretungen
- Mehrfachzuordnung von Mitarbeitenden zu Anlagen durch Administratoren
- Individuell einstellbare Jahresansprüche, auch für erhöhte Ansprüche
- Unbezahlter Urlaub (UB), der nicht vom regulären Urlaubskonto abgezogen wird
- NRW-Feiertage werden automatisch und jahresbezogen im Kalender berechnet
- Konfigurierbare Betriebsferien und Urlaubssperren; Urlaubssperren verhindern die Einreichung
- Konfigurierbare Mindest-/Maximalbelegung und Urlaubsregeln
- A4-Druckansicht eines einzelnen Urlaubsantrags auf Basis von `KBL_Urlaubsantrag_2027-v4.xlsx`
- Eindeutige Druckmarkierung von Urlaubsart sowie Status „Genehmigt“, „Abgelehnt“ oder „Offen“
- Fortlaufender Jahresausdruck: bereits genehmigte Urlaubszeiträume werden beim neuen Antrag übernommen und der aktuelle Vorgang ergänzt
- Anklickbare Mitarbeitendenübersicht mit sämtlichen Urlaubseinträgen über alle Jahre
- Komplettausdruck eines Mitarbeitenden als getrennte A4-Seite je betroffenem Jahr
- Sammeldruck aller aktiven Mitarbeitenden mit jeweils einem Jahresblatt
- Blanko-Urlaubsantrag ohne vorausgefüllte Mitarbeiter- oder Entscheiderdaten

## Druckansicht

Bei berechtigten Genehmigern und Administratoren ist eine Schaltfläche **Drucken** vorhanden. Normale Mitarbeitende erhalten diese Aktion bewusst nicht. Die Druckdatei enthält:

1. Mitarbeiterdaten und Jahresanspruch
2. Alle genehmigten Urlaubszeiträume des Jahres sowie der aktuell gedruckte neue Vorgang
3. Arbeits- und Resturlaubstage
4. Bemerkung und Vertretung
5. Genehmigung, Ablehnung, Begründung und Unterschriftenfelder
6. Firmenname und Anschrift

Im Druckdialog sollte **A4 Hochformat** verwendet werden.

## Absichtliche Demo-Grenzen

Die HTML-Datei ist kein Ersatz für die spätere Produktivversion:

- Demo-PINs und Daten liegen nur lokal im Browser und sind nicht verschlüsselt.
- Die Anmeldung bildet keine echte Benutzerprüfung am Server ab.
- In der Produktivversion müssen PINs gehasht und Zugänge serverseitig abgesichert werden.
- Die Erinnerung ist eine In-App-Anzeige beim Login, kein Push-Dienst.
- Feiertage sind als Demo-Konfiguration für 2026 und 2027 hinterlegt.
- Dateiversionierung, Audithistorie und serverseitige Berechtigungen folgen in der späteren Django-Integration.

## Datenschutzhinweis für den Produktivbetrieb

Die gemeinsame Kalenderansicht zeigt wie der bisherige Papierplan Namen, Positionen und Urlaubszeiträume. Ein ausgehängter Papierplan allein ist jedoch keine Rechtsprüfung für eine digitale, rollenbasierte Ansicht. Vor dem Produktivbetrieb sollten Datenschutzbeauftragte bzw. rechtliche Stellen insbesondere Zweckbindung, Rechtsgrundlage, beteiligte Personengruppen, erforderlichen Umfang, Zugriffsberechtigung, Aufbewahrungsfrist, Löschung, Protokollierung und Information der Mitarbeitenden festlegen. In der Demo liegt ausschließlich fiktiver Beispieldatensatz vor; technische Berechtigungen und dokumentierte Datenschutzmaßnahmen sind noch erforderlich.

## Dateien

- `index.html` – Seitenstruktur und Dialoge
- `style.css` – KBL-Design, Light-/Dark-Mode und responsive Ansichten
- `app.js` – Demo-Daten, Login, Urlaubsworkflow, Kalender, Konfliktprüfung und Verwaltung
- `print.css` – A4-Urlaubsantrag

## Hinweise zur späteren Integration

Die Produktivversion soll das vorhandene Django-Benutzermodell, den bereits implementierten gehashten PIN-Mechanismus und die vorhandene Benutzerverwaltung des KBL-Tools wiederverwenden. Eigene Modelle sind insbesondere für Mitarbeiter-Positionen, Anlagenzuordnungen, Vertretungen, Jahresansprüche, Urlaubsanträge, Zeiträume und Entscheidungen erforderlich.

Der bestätigte Gesamtplan steht in [integration-plan.md](./integration-plan.md). Die 48 administrierbaren Funktionen mit eindeutigem Owner und Speicherort stehen in [admin-matrix.md](./admin-matrix.md).

Geplanter Produktivumfang ergänzend zur Demo:

- gemeinsame Django-Datenbank
- integrierter Zugang `/urlaub/`
- separater PIN-Kiosk `/urlaub/kiosk/`
- serverseitige ReportLab-PDFs
- produktive Rechte, Versionen, Audit und Datenschutzregeln
- zentrale Einstellungsregistry und Vollständigkeitsprüfung
- Geburtstagsbenachrichtigungen im Hauptsystem, Urlaubsplaner und optional im Kiosk
- vollständige Abnahme aller 47 Administrationsfunktionen

Die Demo bleibt bis dahin Referenz und keine Produktivdatenquelle.

## Produktivstatus

Die Django-Integration ist umgesetzt:

- integrierter Zugang: `/urlaub/`
- separater PIN-Kiosk: `/urlaub/kiosk/login/`
- gemeinsame Benutzer-, PIN-, Anlagen- und Rechtedaten
- produktive Anträge, Freigaben, Konflikte, Kalenderregeln, Ansprüche und PDFs
- Geburtstagsanzeige und zentrale Verwaltung
- Demo-artige Startseite mit Vorname, Nachname und PIN
- Selbstregistrierung direkt auf der Login-Seite
- Bestehende KBL-Konten werden nur mit ihrer bestehenden PIN verknüpft
- Reine Urlaubskonten erhalten kein KBL-/Station-Passwort und keine Lagerrechte
- Selbstregistrierung für reine Urlaubskonten ohne KBL-, Station- oder Lagerzugang
- automatische Verknüpfung vorhandener KBL-Konten nur mit deren bestehender PIN
- administrierbare Login-Unterzeile und Beschreibung; leere Werte werden ausgeblendet

Die HTML-Demo bleibt eine visuelle Referenz und speichert weiterhin nur lokale Demodaten. Produktivurlaub wird ausschließlich über Django/SQLite gespeichert.

