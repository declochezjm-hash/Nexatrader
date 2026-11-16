# Installer NexaTrader en local (client)

## Fichier à distribuer

Après construction sur Windows, l’installateur se trouve ici :

`release/NexaTrader-Setup-0.1.0.exe`

Transmettez **ce fichier .exe** au client (clé USB, lien de partage, etc.).

## Côté client (Windows 64 bits)

1. Double-cliquer sur **NexaTrader-Setup-0.1.0.exe**.
2. Si Windows SmartScreen affiche un avertissement : « Plus d’infos » → **Exécuter quand même**  
   (normal tant que l’app n’est pas signée par un certificat éditeur).
3. Choisir le dossier d’installation (optionnel).
4. Lancer **NexaTrader** depuis le menu Démarrer ou le raccourci bureau.
5. Au premier lancement : suivre l’assistant (**Standard** = import CSV, sans flux live).

## Données locales

- Base SQLite et réglages : dossier utilisateur Windows  
  `%APPDATA%\\NexaTrader\\` (ou équivalent `userData` Electron).
- Aucun compte WGF réel n’est créé : tout est **simulation locale**.

## Clés API (optionnel)

Pour l’IA ou le marché live, le client peut créer un fichier `.env` **à côté** de l’exécutable installé  
(ou demander à l’éditeur une version préconfigurée). Sinon : tout se configure dans **Paramètres** après installation.

## Désinstallation

Paramètres Windows → Applications → NexaTrader → Désinstaller.  
Les données utilisateur ne sont pas effacées automatiquement (journal / challenge conservés).

## Reconstruire l’installateur (développeur)

```bash
npm ci
npm run package:win
```

Version portable (dossier décompressé, sans installateur) :

```bash
npm run package:dir
```

Sortie : `release/win-unpacked/NexaTrader.exe`