"use strict";

// =====================================
// KONFIGURACJA GOOGLE DRIVE
// =====================================

const DRIVE_CONFIG = {
    clientId: "TU_WSTAW_OAUTH_CLIENT_ID",
    folderId: "TU_WSTAW_ID_FOLDERU",
    scope:
        "https://www.googleapis.com/auth/drive.readonly"
};
let driveAccessToken = null;
let driveTokenClient = null;
// =====================================
// INICJALIZACJA GOOGLE OAUTH
// =====================================
function initializeGoogleDrive() {
    if (!window.google?.accounts?.oauth2) {
        throw new Error(
            "Biblioteka logowania Google nie została załadowana."
        );
    }
    driveTokenClient =
        google.accounts.oauth2.initTokenClient({
            client_id: DRIVE_CONFIG.clientId,
            scope: DRIVE_CONFIG.scope,
            callback: () => {}
        });
}
// =====================================
// LOGOWANIE
// =====================================
function connectGoogleDrive() {
    return new Promise((resolve, reject) => {
        if (!driveTokenClient) {
            initializeGoogleDrive();
        }
        driveTokenClient.callback = response => {
            if (response.error) {
          