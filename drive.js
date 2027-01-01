
"use strict";

// =====================================
// KONFIGURACJA GOOGLE DRIVE
// =====================================

const DRIVE_CONFIG = {
    clientId: "63259524459-bok8nu9h8ph4su7udeq2sieqpfr7oej3.apps.googleusercontent.com",

    folderId: "1QcvbycXhMgmXkcMeTVUn5I5UctB7C5p5",

    scope: "https://www.googleapis.com/auth/drive.readonly"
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

    driveTokenClient = google.accounts.oauth2.initTokenClient({

        client_id: DRIVE_CONFIG.clientId,

        scope: DRIVE_CONFIG.scope,

        callback: () => {}

    });

}


// =====================================
// LOGOWANIE DO GOOGLE DRIVE
// =====================================

function connectGoogleDrive() {

    return new Promise((resolve, reject) => {

        try {

            if (!driveTokenClient) {
                initializeGoogleDrive();
            }

            driveTokenClient.callback = response => {

                if (response.error) {

                    reject(
                        new Error(response.error)
                    );

                    return;
                }

                driveAccessToken = response.access_token;

                resolve(driveAccessToken);

            };

            driveTokenClient.requestAccessToken({
                prompt: "consent"
            });

        } catch (error) {

            reject(error);

        }

    });

}


// =====================================
// SPRAWDZENIE POŁĄCZENIA
// =====================================

function isGoogleDriveConnected() {

    return driveAccessToken !== null;

}


// =====================================
// ROZŁĄCZENIE
// =====================================

function disconnectGoogleDrive() {

    if (driveAccessToken && window.google?.accounts?.oauth2) {

        google.accounts.oauth2.revoke(
            driveAccessToken,
            () => {}
        );

    }

    driveAccessToken = null;

}


// =====================================
// POBIERANIE LISTY PLIKÓW Z FOLDERU
// =====================================

async function getGoogleDriveFiles() {

    if (!driveAccessToken) {
        throw new Error(
            "Najpierw połącz się z Google Drive."
        );
    }

    const url = new URL(
        "https://www.googleapis.com/drive/v3/files"
    );

    url.searchParams.set(
        "q",
        `'${DRIVE_CONFIG.folderId}' in parents and trashed = false`
    );

    url.searchParams.set(
        "fields",
        "files(id,name,mimeType,parents)"
    );

    url.searchParams.set(
        "pageSize",
        "1000"
    );

    const response = await fetch(url, {

        headers: {
            Authorization: `Bearer ${driveAccessToken}`
        }

    });
if (!response.ok) {

    const errorText = await response.text();

    console.error(
        "Google Drive API:",
        response.status,
        errorText
    );

    throw new Error(
        "Nie udało się pobrać listy plików: " +
        response.status
    );

}


    const data = await response.json();

    return data.files || [];

}


// =====================================
// POBIERANIE ZAWARTOŚCI PLIKU
// =====================================

async function downloadGoogleDriveFile(fileId) {

    if (!driveAccessToken) {
        throw new Error(
            "Najpierw połącz się z Google Drive."
        );
    }

    const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
        {

            headers: {
                Authorization: `Bearer ${driveAccessToken}`
            }

        }
    );

    if (!response.ok) {

        throw new Error(
            "Nie udało się pobrać pliku: " +
            response.status
        );

    }

    return await response.blob();

}


// =====================================
// POBIERANIE PLIKU JSON
// =====================================

async function downloadGoogleDriveJSON(fileId) {

    const blob = await downloadGoogleDriveFile(fileId);

    const text = await blob.text();

    return JSON.parse(text);

}


// =====================================
// WYSZUKIWANIE PLIKU PO NAZWIE
// =====================================

async function findGoogleDriveFile(fileName) {

    const files = await getGoogleDriveFiles();

    return files.find(
        file => file.name === fileName
    ) || null;

}


// =====================================
// POBIERANIE BAZY RODZINNEJ
// =====================================

async function downloadFamilyDatabase() {

    const file = await findGoogleDriveFile("Family.json");

    if (!file) {
        throw new Error(
            "Nie znaleziono pliku Family.json."
        );
    }

    return await downloadGoogleDriveJSON(file.id);

}
// =====================================
// WCZYTYWANIE FAMILY.JSON Z GOOGLE DRIVE
// =====================================

async function loadDriveFamilyJSON() {

    try {

        console.log("Pobieranie Family.json z Google Drive...");

        if (!isGoogleDriveConnected()) {
            await connectGoogleDrive();
        }

        const data = await downloadFamilyDatabase();

        console.log("Family.json pobrany poprawnie:", data);

        return data;

    } catch (error) {

        console.error(
            "Błąd wczytywania Family.json z Google Drive:",
            error
        );

        throw error;

    }

}

// =====================================
// POBIERANIE CZATU
// =====================================

async function downloadFamilyChat() {

    const file = await findGoogleDriveFile("Chat.json");

    if (!file) {
        throw new Error(
            "Nie znaleziono pliku Chat.json."
        );
    }

    return await downloadGoogleDriveJSON(file.id);

}
