// =====================================
// PRZYKŁADOWE DANE OSÓB
// =====================================

// Dane demonstracyjne, niepotwierdzone historycznie.

// =====================================
// MENU BOCZNE
// =====================================

const menuButtons = document.querySelectorAll(".menu-item");
// =====================================
// STAŁE UKŁADU DRZEWA
// =====================================

const TREE_CARD_WIDTH = 220;
const TREE_CARD_HEIGHT = 96;

const TREE_COLUMN_GAP = 35;
const TREE_ROW_GAP = 85;

const TREE_START_X = 50;
const TREE_START_Y = 50;

const TREE_GENERATIONS = 20;
let selectedMaterialPersonIds = new Set();
// =====================================
// ZMIENNE ZDJĘĆ DRZEWA I PANELU OSOBY
// =====================================

let treePhotoURLs = [];

let detailPhotoURL = null;
let detailPhotoRequestId = 0;
// =====================================
// ZMIENNE CZATU - INICJALIZACJA
// =====================================

let chatData = null;
let chatFileHandle = null;
// =====================================
// CZAT RODZINNY - LOKALNA BAZA JSON
// =====================================

const chatMessagesElement =
    document.getElementById("chatMessages");
const chatCurrentUserElement =
    document.getElementById("chatCurrentUser");
const chatFormElement =
    document.getElementById("chatForm");
const chatMessageInputElement =
    document.getElementById("chatMessageInput");
const chatStatusElement =
    document.getElementById("chatStatus");
const chatSendButton =
    document.getElementById("chatSendButton");


menuButtons.forEach(button => {
    button.addEventListener("click", function() {
        document.querySelectorAll(".menu-item")
            .forEach(item => item.classList.remove("active"));
        this.classList.add("active");
        const sectionId = this.dataset.section;
		if (sectionId === "places") {
			setTimeout(() => {
				const workshopPanel =
					document.getElementById("mapsWorkshopPanel");
				if (workshopPanel.classList.contains("active")) {
					initializeHistoricalMap();
					if (leafletMap) {
						leafletMap.invalidateSize();
					}
				}
			}, 100);
		}
				document.querySelectorAll(".page-section")
					.forEach(section => section.classList.remove("active"));
				document.getElementById(sectionId)
					.classList.add("active");
			});
		});

// =====================================
// WYBÓR OSOBY Z DRZEWA
// =====================================

const personCards = document.querySelectorAll(".person-card");
personCards.forEach(card => {
    card.addEventListener("click", function() {
        personCards.forEach(item => {
            item.classList.remove("selected");
        });
        this.classList.add("selected");
        const personId = this.dataset.person;
        showPerson(personId);
    });
});


// =====================================
// WYŚWIETLANIE SZCZEGÓŁÓW OSOBY
// =====================================

// =====================================
// ZAKŁADKI SZCZEGÓŁÓW OSOBY
// =====================================

const detailTabs = document.querySelectorAll(".detail-tab");
detailTabs.forEach(tab => {
    tab.addEventListener("click", function() {
        detailTabs.forEach(item => {
            item.classList.remove("active");
        });
        this.classList.add("active");
        document.querySelectorAll(".tab-content")
            .forEach(content => {
                content.classList.remove("active");
            });
        const tabId = this.dataset.tab;
        document.getElementById(tabId)
            .classList.add("active");
    });
});

// =====================================
// POWIĘKSZANIE I NAWIGACJA DRZEWA
// =====================================

let treeScale = 1;
const treeCanvas =
    document.getElementById("treeCanvas");
const treeWorkspace =
    document.querySelector(".tree-workspace");

// =====================================
// FUNKCJA ZMIANY POWIĘKSZENIA
// =====================================

function setTreeZoom(newScale, clientX, clientY) {

    if (!treeWorkspace || !treeCanvas) return;
    const oldScale = treeScale;
    treeScale = Math.max(
        0.3,
        Math.min(2.5, newScale)
    );
    const rect = treeWorkspace.getBoundingClientRect();
    const mouseX =
        clientX - rect.left;
    const mouseY =
        clientY - rect.top;
    const contentX =
        (treeWorkspace.scrollLeft + mouseX) / oldScale;
    const contentY =
        (treeWorkspace.scrollTop + mouseY) / oldScale;
    treeCanvas.style.zoom = treeScale;
    treeWorkspace.scrollLeft =
        contentX * treeScale - mouseX;
    treeWorkspace.scrollTop =
        contentY * treeScale - mouseY;
}

// =====================================
// PRZYCISKI + I -
// =====================================

document.getElementById("zoomIn")
    .addEventListener("click", () => {
        const rect =
            treeWorkspace.getBoundingClientRect();
        setTreeZoom(
            treeScale + 0.1,
            rect.left + rect.width / 2,
            rect.top + rect.height / 2
        );
    });
document.getElementById("zoomOut")
    .addEventListener("click", () => {
        const rect =
            treeWorkspace.getBoundingClientRect();
        setTreeZoom(
            treeScale - 0.1,
            rect.left + rect.width / 2,
            rect.top + rect.height / 2
        );
    });
// =====================================
// AUTOMATYCZNE DOPASOWANIE DRZEWA
// =====================================
function fitTreeToView() {

    if (!treeWorkspace || !treeCanvas) return;
    const cards =
        treePersons.querySelectorAll(".tree-person");
    if (cards.length === 0) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    cards.forEach(card => {
        const x = card.offsetLeft;
        const y = card.offsetTop;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(
            maxX,
            x + card.offsetWidth
        );
        maxY = Math.max(
            maxY,
            y + card.offsetHeight
        );
    });
    const padding = 50;
    const contentWidth =
        maxX - minX + padding * 2;
    const contentHeight =
        maxY - minY + padding * 2;
    const availableWidth =
        treeWorkspace.clientWidth;
    const availableHeight =
        treeWorkspace.clientHeight;
    const scaleX =
        availableWidth / contentWidth;
    const scaleY =
        availableHeight / contentHeight;
    treeScale = Math.max(
        0.3,
        Math.min(1.5, scaleX, scaleY)
    );
    treeCanvas.style.zoom = treeScale;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    treeWorkspace.scrollLeft =
        centerX * treeScale -
        availableWidth / 2;
    treeWorkspace.scrollTop =
        centerY * treeScale -
        availableHeight / 2;
}
// =====================================
// OBSŁUGA KÓŁKA MYSZY
// =====================================

treeWorkspace.addEventListener("wheel", event => {
    // CTRL + KÓŁKO = ZOOM
    if (event.ctrlKey) {
        event.preventDefault();
        const zoomFactor =
            event.deltaY < 0 ? 1.1 : 0.9;
        setTreeZoom(
            treeScale * zoomFactor,
            event.clientX,
            event.clientY
        );
        return;
    }
    // SHIFT + KÓŁKO = LEWO / PRAWO
    if (event.shiftKey) {
        event.preventDefault();
        treeWorkspace.scrollLeft += event.deltaY;
        return;
    }
    // ZWYKŁE KÓŁKO = GÓRA / DÓŁ
    event.preventDefault();
    treeWorkspace.scrollTop += event.deltaY;
}, { passive: false });

// =====================================
// PRZECIĄGANIE DRZEWA ŚRODKOWYM
// PRZYCISKIEM MYSZY
// =====================================

let isTreeDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragScrollLeft = 0;
let dragScrollTop = 0;
treeWorkspace.addEventListener("mousedown", event => {
    // Środkowy przycisk myszy
    if (event.button !== 1) return;
    event.preventDefault();
    isTreeDragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragScrollLeft = treeWorkspace.scrollLeft;
    dragScrollTop = treeWorkspace.scrollTop;
    treeWorkspace.style.cursor = "grabbing";
});
window.addEventListener("mousemove", event => {
    if (!isTreeDragging) return;
    event.preventDefault();
    treeWorkspace.scrollLeft =
        dragScrollLeft - (event.clientX - dragStartX);
    treeWorkspace.scrollTop =
        dragScrollTop - (event.clientY - dragStartY);
});
window.addEventListener("mouseup", () => {
    isTreeDragging = false;
    treeWorkspace.style.cursor = "";
});
// Blokowanie automatycznego przewijania Edge
treeWorkspace.addEventListener("auxclick", event => {
    if (event.button === 1) {
        event.preventDefault();
    }
});
// =====================================
// LICZNIK OSÓB
// =====================================

// =====================================
// PRZYCISK EDYCJI
// =====================================

document.getElementById("editPerson")
    .addEventListener("click", function() {
        if (!selectedPersonId) {
            alert("Najpierw wybierz osobę.");
            return;
        }
        openPersonForm(selectedPersonId);
    });
// =====================================
// RESET WIDOKU DRZEWA
// =====================================

document.getElementById("resetTreeView")
    .addEventListener("click", () => {
        if (!familyData || !initialTreeRootId) {
            return;
        }
        treeRootPersonId = initialTreeRootId;
        selectedPersonId = initialTreeRootId;
        document.getElementById("treeView").value =
            "ancestors";
        expandedParents.clear();
		expandedSiblings.clear();
		expandedDescendants.clear();
		expandedSpouses.clear();
		expandedParents.add(initialTreeRootId);
		expandedDescendants.add(initialTreeRootId);
        treeScale = 1;
        treeCanvas.style.zoom = 1;
        renderFamilyTree();
        showSelectedPerson();
        requestAnimationFrame(() => {
            fitTreeToView();
        });
    });
// Przywróć widok na osobę początkową

// =====================================
// WYBÓR WIDOKU DRZEWA
// =====================================
document.getElementById("treeView")
    .addEventListener("change", function() {
        if (this.value === "descendants") {
            expandedDescendants.clear();
            if (treeRootPersonId) {
                expandedDescendants.add(treeRootPersonId);
            }
        }
        renderFamilyTree();
        requestAnimationFrame(() => {
            fitTreeToView();
        });
    });

// =====================================
// LOKALNA BAZA GENEALOGICZNA
// =====================================

let genealogyFolder = null;
let familyData = null;
const openDatabaseBtn =
    document.getElementById("openDatabaseBtn");
	// =====================================
// WYBÓR ŹRÓDŁA BAZY GENEALOGICZNEJ
// =====================================

let databaseMode = "local";
const databaseSource =
    document.getElementById("databaseSource");
const openDriveBtn =
    document.getElementById("openDriveBtn");
databaseSource.addEventListener("change", () => {
    databaseMode = databaseSource.value;
    const driveMode = databaseMode === "drive";
    openDatabaseBtn.hidden = driveMode;
    openDriveBtn.hidden = !driveMode;
});
const firefoxDatabaseInput =
    document.getElementById("firefoxDatabaseInput");

const firefoxSaveDatabaseBtn =
    document.getElementById("firefoxSaveDatabaseBtn");

const supportsFolderAccess =
    typeof window.showDirectoryPicker === "function";

let firefoxDatabaseMode = false;
const databaseStatus =
    document.getElementById("databaseStatus");
// =====================================
// OTWIERANIE BAZY Z GOOGLE DRIVE
// =====================================

openDriveBtn.addEventListener("click", async () => {
    openDriveBtn.disabled = true;
    try {
        databaseStatus.textContent =
            "Łączenie z Google Drive...";
        await connectGoogleDrive();
        const data = await loadDriveFamilyJSON();
        familyData = data;
        selectedPersonId =
            familyData.persons[0]?.id || null;
        treeRootPersonId = selectedPersonId;
        initialTreeRootId = selectedPersonId;
        expandedParents.clear();
        expandedSiblings.clear();
        expandedDescendants.clear();
        expandedSpouses.clear();
        if (selectedPersonId) {
            expandedParents.add(selectedPersonId);
            expandedDescendants.add(selectedPersonId);
        }
        renderFamilyTree();
        renderPeopleList();
        showSelectedPerson();
        requestAnimationFrame(() => {
            fitTreeToView();
        });
        databaseStatus.textContent =
            "Baza: Google Drive (odczyt)";
    } catch (error) {
        console.error(error);

        databaseStatus.textContent =
            "Błąd Google Drive";
        alert(error.message);
    } finally {
        openDriveBtn.disabled = false;
    }
});
// =====================================
// OTWIERANIE BAZY
// =====================================

openDatabaseBtn.addEventListener("click", async () => {
	if (!supportsFolderAccess) {
		firefoxDatabaseInput.click();
		return;
	}
    try {
        genealogyFolder = await window.showDirectoryPicker({
            mode: "readwrite"
        });
        const fileHandle =
            await genealogyFolder.getFileHandle("Family.json");
        const file = await fileHandle.getFile();
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (
            !parsed ||
            typeof parsed !== "object" ||
            Array.isArray(parsed) ||
            !Array.isArray(parsed.documents)
        ) {
            throw new Error("Nieprawidłowa struktura Family.json");
        }
		familyData = parsed;
		if (!Array.isArray(familyData.mapFolders)) {
    familyData.mapFolders = [];
}

if (!Array.isArray(familyData.mapOverlays)) {
    familyData.mapOverlays = [];
}

if (!Array.isArray(familyData.mapSketches)) {
    familyData.mapSketches = [];
}

currentMapFolderId = null;
			if (!Array.isArray(familyData.folders)) {
			familyData.folders = [];
		}
// =====================================
// ARCHIWUM FOTOGRAFII - DANE
// =====================================

if (!Array.isArray(familyData.photoFolders)) {
    familyData.photoFolders = [];
}
if (!Array.isArray(familyData.photoArchive)) {
    familyData.photoArchive = [];
}
currentPhotoFolderId = null;
		currentArchiveFolderId = null;
		await renderDocuments();
		await renderPlaces();
		await renderPhotoArchive();
		currentNoteFolderId = null;
		renderNotes();
		// Wczytanie lokalnego czatu
try {
    await loadChatDatabase();
} catch (error) {
    chatData = null;
    chatFileHandle = null;

    chatStatusElement.textContent =
        "Nie udało się otworzyć Chat.json.";

    console.error("Błąd czatu:", error);
}
		if (leafletMap) {
			loadMapSketches();
		}
		selectedPersonId = familyData.persons?.[0]?.id || null;
		treeRootPersonId = selectedPersonId;
		initialTreeRootId = treeRootPersonId;

		// Wyczyść wszystkie wcześniej rozwinięte gałęzie
		expandedParents.clear();
		expandedSiblings.clear();
		expandedDescendants.clear();
		expandedSpouses.clear();

		// Rozwiń początkowe gałęzie osoby głównej
		if (treeRootPersonId) {
			expandedParents.add(treeRootPersonId);
			expandedDescendants.add(treeRootPersonId);
		}

		// Wyświetl drzewo i dane osoby
		renderFamilyTree();
		showSelectedPerson();
		renderPeopleList();
		requestAnimationFrame(() => {
			fitTreeToView();
		});
        databaseStatus.textContent =
            "Baza: " + genealogyFolder.name;
        alert("Baza genealogiczna została otwarta.");
    } catch (error) {
        if (error.name === "AbortError") return;
        genealogyFolder = null;
        familyData = null;
        databaseStatus.textContent = "Baza nieotwarta";
        alert("Nie udało się otworzyć bazy: " + error.message);
    }
});
firefoxDatabaseInput.addEventListener(
    "change",
async function(event) {
        const file = event.target.files[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (
                !parsed ||
                typeof parsed !== "object" ||
                Array.isArray(parsed) ||
                !Array.isArray(parsed.documents) ||
                !Array.isArray(parsed.persons)
            ) {
                throw new Error(
                    "Nieprawidłowa struktura Family.json"
                );
            }
            familyData = parsed;
            familyData.folders ??= [];
            familyData.photoFolders ??= [];
            familyData.photoArchive ??= [];
            familyData.mapFolders ??= [];
            familyData.mapOverlays ??= [];
            familyData.mapSketches ??= [];
            familyData.photoSketches ??= [];
            familyData.places ??= [];
            familyData.kronikaArtykuly ??= [];
            firefoxDatabaseMode = true;
            currentArchiveFolderId = null;
            currentPhotoFolderId = null;
            currentMapFolderId = null;
			
            selectedPersonId =
    familyData.persons[0]?.id || null;

		treeRootPersonId = selectedPersonId;
		initialTreeRootId = selectedPersonId;

		// Wyczyść wszystkie rozwinięte gałęzie
		expandedParents.clear();
		expandedSiblings.clear();
		expandedDescendants.clear();
		expandedSpouses.clear();

		// Rozwiń gałęzie początkowe
		if (selectedPersonId) {
			expandedParents.add(selectedPersonId);
			expandedDescendants.add(selectedPersonId);
		}

// Odśwież widok drzewa
renderFamilyTree();
showSelectedPerson();
renderPeopleList();
			
            await renderDocuments();
            await renderPlaces();
            await renderPhotoArchive();
            requestAnimationFrame(() => {
                fitTreeToView();
            });
            databaseStatus.textContent =
                "Baza: " + file.name + " (Firefox)";
            firefoxSaveDatabaseBtn.hidden = false;
            alert(
                "Baza genealogiczna została otwarta."
            );
        } catch (error) {
            alert(
                "Błąd otwierania bazy: " +
                error.message
            );
        }
        event.target.value = "";
    }
);
function downloadFamilyJSON() {
    if (!familyData) {
        alert("Najpierw otwórz bazę.");
        return;
    }
    const json = JSON.stringify(
        familyData,
        null,
        4
    );
    const blob = new Blob(
        [json],
        { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Family.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}
firefoxSaveDatabaseBtn.addEventListener(
    "click",
    downloadFamilyJSON
);
	// =====================================
	// ZAPISYWANIE FAMILY.JSON
	// =====================================
	async function saveFamilyJSON() {
		if (databaseMode === "drive") {
			throw new Error(
				"Baza Google Drive jest dostępna tylko do odczytu."
			);
		}
		if (firefoxDatabaseMode) {
			downloadFamilyJSON();
			return;
		}
		if (!genealogyFolder || !familyData) {
			throw new Error("Najpierw otwórz bazę genealogiczną.");
		}
		const fileHandle =
			await genealogyFolder.getFileHandle("Family.json");
		const writable = await fileHandle.createWritable();
		try {
			await writable.write(
				JSON.stringify(familyData, null, 4)
			);
			await writable.close();
		} catch (error) {
			await writable.abort().catch(() => {});
			throw error;
		}
	}
	// =====================================
// ZAPIS ZDJĘCIA DO FOLDERU PHOTOS
// =====================================
async function saveKronikaPhoto(file) {
    if (!genealogyFolder) {
        throw new Error("Najpierw otwórz bazę.");
    }
    const extensions = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    };
    const extension = extensions[file.type];
    if (!extension) {
        throw new Error("Nieobsługiwany format zdjęcia.");
    }
    if (file.size > 25 * 1024 * 1024) {
        throw new Error("Zdjęcie jest za duże.");
    }
    const folder = await genealogyFolder.getDirectoryHandle(
        "Files",
        { create: true }
    );
    const filename =
        "KR_" + crypto.randomUUID() + extension;

    const handle = await folder.getFileHandle(
        filename,
        { create: true }
    );
    const writable = await handle.createWritable();
    try {
        await writable.write(file);
        await writable.close();
    } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
    }
    return filename;
}
async function savePersonPhoto(file, personId) {
    if (!genealogyFolder) {
        throw new Error("Nie otwarto bazy.");
    }
    const allowedTypes = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    };
    const extension = allowedTypes[file.type];
    if (!extension) {
        throw new Error("Dozwolone formaty: JPG, PNG, WEBP.");
    }
    if (file.size > 25 * 1024 * 1024) {
        throw new Error("Zdjęcie może mieć maksymalnie 25 MB.");
    }
    const folder =
        await genealogyFolder.getDirectoryHandle(
            "photos",
            { create: true }
        );
    const filename =
        personId + "_" + crypto.randomUUID() + extension;
    const handle =
        await folder.getFileHandle(filename, {
            create: true
        });
    const writable = await handle.createWritable();
    try {
        await writable.write(file);
        await writable.close();
    } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
    }
    return filename;
}
async function getPersonPhotoURL(filename) {

    if (!filename || !genealogyFolder) {
        return null;
    }
    const folder =
        await genealogyFolder.getDirectoryHandle("photos");
    const handle = await folder.getFileHandle(filename);
    const file = await handle.getFile();
    return URL.createObjectURL(file);
}
// =====================================
// ARCHIWUM - FOLDERY
// =====================================

let currentArchiveFolderId = null;
function getFolders() {
    if (!familyData) return [];
    if (!Array.isArray(familyData.folders)) {
        familyData.folders = [];
    }
    return familyData.folders;
}
function getArchiveFolder(folderId) {
    return getFolders().find(
        folder => folder.id === folderId
    );
}
function getArchiveFolderPath(folderId) {

    const path = [];
    const visited = new Set();

    let currentId = folderId;

    while (currentId && !visited.has(currentId)) {

        visited.add(currentId);

        const folder = getArchiveFolder(currentId);

        if (!folder) break;

        path.unshift(folder);

        currentId = folder.parentId || null;
    }

    return path;
}
function openArchiveFolder(folderId) {

    if (folderId && !getArchiveFolder(folderId)) {
        return;
    }

    currentArchiveFolderId = folderId;

    document.getElementById(
        "archiveSearchInput"
    ).value = "";

    renderDocuments();
}
const addFolderBtn =
    document.getElementById("addFolderBtn");
const folderFormContainer =
    document.getElementById("folderFormContainer");
const folderForm =
    document.getElementById("folderForm");
addFolderBtn.addEventListener("click", () => {
    if (!familyData) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    folderForm.reset();
    folderFormContainer.hidden = false;
    document.getElementById("folderName").focus();
});
document.getElementById("cancelFolderBtn")
    .addEventListener("click", () => {
        folderFormContainer.hidden = true;
    });
	folderForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!familyData) {
        alert("Najpierw otwórz bazę.");
        return;
    }
    const name =
        document.getElementById("folderName")
            .value.trim();
    if (!name) return;
    const folders = getFolders();
    const duplicate = folders.some(folder =>
        folder.parentId === currentArchiveFolderId &&
        folder.name.toLocaleLowerCase("pl") ===
            name.toLocaleLowerCase("pl")
    );
    if (duplicate) {
        alert("Folder o tej nazwie już istnieje.");
        return;
    }
    const folder = {
        id: "F_" + crypto.randomUUID(),
        name: name,
        parentId: currentArchiveFolderId
    };
    folders.push(folder);
    try {
        await saveFamilyJSON();
        folderFormContainer.hidden = true;
        renderDocuments();
    } catch (error) {
        folders.pop();
        alert(
            "Nie udało się zapisać folderu: " +
            error.message
        );
    }
});
function renderArchiveBreadcrumbs() {
    const container =
        document.getElementById("archiveBreadcrumbs");
    container.replaceChildren();
    const rootButton = document.createElement("button");
    rootButton.type = "button";
    rootButton.textContent = "Archiwum";
    rootButton.addEventListener("click", () => {
        openArchiveFolder(null);
    });
    container.appendChild(rootButton);
    const path =
        getArchiveFolderPath(currentArchiveFolderId);
    path.forEach(folder => {
        const separator =
            document.createElement("span");
        separator.textContent = " / ";
        const button =
            document.createElement("button");
        button.type = "button";
        button.textContent = folder.name;
        button.addEventListener("click", () => {
            openArchiveFolder(folder.id);
        });
        container.append(separator, button);
    });
    document.getElementById(
        "archiveBackBtn"
    ).disabled = currentArchiveFolderId === null;
}
document.getElementById("archiveBackBtn")
    .addEventListener("click", () => {
        if (!currentArchiveFolderId) return;
        const folder =
            getArchiveFolder(currentArchiveFolderId);
        openArchiveFolder(
            folder?.parentId || null
        );
    });
// =====================================
// DODAWANIE DOKUMENTÓW
// =====================================

const addDocumentBtn =
    document.getElementById("addDocumentBtn");

const documentFormContainer =
    document.getElementById("documentFormContainer");

const documentForm =
    document.getElementById("documentForm");


// OTWIERANIE FORMULARZA

addDocumentBtn.addEventListener("click", function() {
    if (!familyData) {
        alert("Najpierw otwórz bazę.");
        return;
    }
    documentForm.reset();
    const folder =
        getArchiveFolder(currentArchiveFolderId);
    document.getElementById(
        "currentDocumentFolder"
    ).textContent =
        folder ? folder.name : "Archiwum główne";
    documentFormContainer.hidden = false;
});

// ANULOWANIE

document.getElementById("cancelDocumentBtn")
    .addEventListener("click", function() {

        documentFormContainer.hidden = true;

    });
	// =====================================
// ZAPISYWANIE DOKUMENTU
// =====================================

documentForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    if (!genealogyFolder || !familyData) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    const file =
        document.getElementById("documentFile").files[0];
    if (!file) return;
    const extension =
        file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".pdf"].includes(extension)) {
        alert("Dozwolone formaty: JPG, PNG, PDF.");
        return;
    }
    if (file.size > 25 * 1024 * 1024) {
        alert("Plik może mieć maksymalnie 25 MB.");
        return;
    }
    let filesFolder;
    let filename;
    let fileSaved = false;
    try {
        filesFolder =
            await genealogyFolder.getDirectoryHandle("Files", {
                create: true
            });
        const id = crypto.randomUUID();
        filename = id + extension;
        const fileHandle =
            await filesFolder.getFileHandle(filename, {
                create: true
            });
        const writable = await fileHandle.createWritable();
        try {
            await writable.write(file);
            await writable.close();
            fileSaved = true;
        } catch (error) {
            await writable.abort().catch(() => {});
            throw error;
        }
        const newDocument = {
			id: id,
			folderId: currentArchiveFolderId,
			name: document.getElementById("documentName").value,
            type: document.getElementById("documentType").value,
            date: document.getElementById("documentDate").value,
            place: document.getElementById("documentPlace").value,
            person: document.getElementById("documentPerson").value,
            source: document.getElementById("documentSource").value,
            description:
                document.getElementById("documentDescription").value,
            file: filename
        };
        familyData.documents.push(newDocument);
        try {
            await saveFamilyJSON();
        } catch (error) {
            familyData.documents.pop();
            throw error;
        }
        alert("Dokument został zapisany.");
        documentForm.reset();
        documentFormContainer.hidden = true;
        await renderDocuments();
    } catch (error) {
        if (fileSaved && filesFolder && filename) {
            try {
                await filesFolder.removeEntry(filename);
            } catch (cleanupError) {
                console.error(cleanupError);
            }
        }
        alert("Błąd zapisu: " + error.message);
    }
});
// =====================================
// LISTA DOKUMENTÓW
// =====================================

// =====================================
// ARCHIWUM - KAFELKI
// =====================================
async function renderDocuments() {
    const list =
        document.getElementById("documentsList");
    list.replaceChildren();
    renderArchiveBreadcrumbs();
    if (!familyData) return;
    const query =
        document.getElementById("archiveSearchInput")
            .value.trim()
            .toLocaleLowerCase("pl");
    // =====================================
    // FOLDERY
    // =====================================
    const folders = getFolders()
        .filter(folder =>
            (folder.parentId || null) ===
                currentArchiveFolderId
        )
        .filter(folder =>
            folder.name
                .toLocaleLowerCase("pl")
                .includes(query)
        )
        .sort((a, b) =>
            a.name.localeCompare(b.name, "pl")
        );
    folders.forEach(folder => {
        const tile = document.createElement("div");
        tile.className = "archive-tile archive-folder";
		// Otwieranie folderu kliknięciem kafelka
		tile.addEventListener("click", (event) => {
			if (event.target.closest("button")) return;
			openArchiveFolder(folder.id);
		});
		// Obsługa klawiatury
		tile.tabIndex = 0;
		tile.setAttribute(
			"aria-label",
			"Otwórz folder " + folder.name
		);
		tile.addEventListener("keydown", (event) => {
			if (event.target !== tile) return;
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				openArchiveFolder(folder.id);
			}
		});
        const icon = document.createElement("div");
        icon.className = "archive-icon";
        icon.textContent = "📁";
        const title = document.createElement("strong");
        title.textContent = folder.name;
       
        const renameButton =
            document.createElement("button");
        renameButton.type = "button";
        renameButton.textContent = "Zmień nazwę";
		renameButton.addEventListener("click", (event) => {
			event.stopPropagation();
			renameArchiveFolder(folder.id);
		});
        const deleteButton =
            document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Usuń";
		deleteButton.addEventListener("click", (event) => {
			event.stopPropagation();
			deleteArchiveFolder(folder.id);
		});
        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";
		actions.append(renameButton, deleteButton);
        tile.append(icon, title, actions);
        list.appendChild(tile);
    });

    // =====================================
    // DOKUMENTY
    // =====================================

    const documents = (familyData.documents || [])
        .filter(doc =>
            (doc.folderId || null) ===
                currentArchiveFolderId
        )
        .filter(doc =>
            (doc.name || "")
                .toLocaleLowerCase("pl")
                .includes(query)
        )
        .sort((a, b) =>
            (a.name || "").localeCompare(
                b.name || "", "pl"
            )
        );
    documents.forEach(doc => {
        const tile = document.createElement("div");
        tile.className = "archive-tile archive-document";
        const icon = document.createElement("div");
        icon.className = "archive-icon";
        const extension =
            (doc.file || "")
                .split(".")
                .pop()
                .toLowerCase();
        icon.textContent =
            extension === "pdf" ? "📕" : "🖼️";
        const title = document.createElement("strong");
        title.textContent = doc.name || "Bez nazwy";
        const details = document.createElement("small");
        details.textContent =
            [doc.type, doc.date]
                .filter(Boolean)
                .join(" | ");
        const openButton =
            document.createElement("button");
        openButton.type = "button";
        openButton.textContent = "Otwórz";
        openButton.addEventListener("click", () => {
            openArchiveDocument(doc);
        });
        const moveButton =
            document.createElement("button");
        moveButton.type = "button";
        moveButton.textContent = "Przenieś";
        moveButton.addEventListener("click", () => {
            moveArchiveDocument(doc.id);
        });
		// =====================================
		// USUWANIE DOKUMENTU - PRZYCISK
		// =====================================

		const deleteDocumentButton =
			document.createElement("button");

		deleteDocumentButton.type = "button";
		deleteDocumentButton.textContent = "🗑 Usuń";
		deleteDocumentButton.className = "delete-document-btn";
		deleteDocumentButton.title = "Usuń dokument";

		deleteDocumentButton.addEventListener("click", () => {
			deleteArchiveDocument(doc.id);
		});
        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";
		const linkButton = document.createElement("button");

		linkButton.type = "button";
		linkButton.textContent = "🔗 Osoby";

		linkButton.addEventListener("click", () => {
			openMaterialLinks("document", doc.id);
		});
        actions.append(
			openButton,
			linkButton,
			moveButton,
			deleteDocumentButton
		);
        tile.append(icon, title, details, actions);
        list.appendChild(tile);
    });
    if (!folders.length && !documents.length) {
        const empty = document.createElement("p");
        empty.textContent = "Ten folder jest pusty.";
        list.appendChild(empty);
    }
}
// =====================================
// USUWANIE DOKUMENTU Z ARCHIWUM
// =====================================

async function deleteArchiveDocument(documentId) {

    if (!familyData || !genealogyFolder) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    const doc = (familyData.documents || []).find(
        item => item.id === documentId
    );
    if (!doc) {
        alert("Nie znaleziono dokumentu.");
        return;
    }
    const confirmed = confirm(
        "Czy na pewno usunąć dokument:\n\n" +
        (doc.name || "Bez nazwy") +
        "\n\nOperacji nie można cofnąć."
    );
    if (!confirmed) return;
    const previousDocuments =
        structuredClone(familyData.documents);
    familyData.documents =
        familyData.documents.filter(
            item => item.id !== documentId
        );
    try {
        await saveFamilyJSON();
    } catch (error) {
        familyData.documents = previousDocuments;
        alert(
            "Nie udało się usunąć dokumentu: " +
            error.message
        );
        return;
    }
    if (doc.file) {
        try {
            const folder =
                await genealogyFolder.getDirectoryHandle("Files");
            await folder.removeEntry(doc.file);
        } catch (error) {
            console.error(
                "Błąd usuwania pliku dokumentu:",
                error
            );
            alert(
                "Dokument usunięto z archiwum, " +
                "ale plik pozostał w folderze Files."
            );
        }
    }
    await renderDocuments();
    alert("Dokument został usunięty.");
}
async function openArchiveDocument(doc) {
    if (!doc.file || !genealogyFolder) {
        alert("Brak pliku dokumentu.");
        return;
    }
    try {
        const folder =
            await genealogyFolder.getDirectoryHandle(
                "Files"
            );
        const handle =
            await folder.getFileHandle(doc.file);
        const file = await handle.getFile();
        const url = URL.createObjectURL(file);
        const opened = window.open(
            url,
            "_blank"
        );
        if (!opened) {
            URL.revokeObjectURL(url);
            alert("Przeglądarka zablokowała otwarcie.");
            return;
        }
        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 60000);
    } catch (error) {
        alert(
            "Nie można otworzyć dokumentu: " +
            error.message
        );
    }
}
async function renameArchiveFolder(folderId) {

    const folder = getArchiveFolder(folderId);
    if (!folder) return;
    const name = prompt(
        "Nowa nazwa folderu:",
        folder.name
    );
    if (name === null) return;
    const trimmed = name.trim();
    if (!trimmed) {
        alert("Nazwa nie może być pusta.");
        return;
    }
    const duplicate = getFolders().some(other =>
        other.id !== folderId &&
        (other.parentId || null) ===
            (folder.parentId || null) &&
        other.name.toLocaleLowerCase("pl") ===
            trimmed.toLocaleLowerCase("pl")
    );
    if (duplicate) {
        alert("Folder o tej nazwie już istnieje.");
        return;
    }
    const previousName = folder.name;
    folder.name = trimmed;
    try {
        await saveFamilyJSON();
        renderDocuments();
    } catch (error) {
        folder.name = previousName;
        alert("Błąd zmiany nazwy: " + error.message);
    }
}
async function deleteArchiveFolder(folderId) {

    const folder = getArchiveFolder(folderId);
    if (!folder) return;
    const hasSubfolders = getFolders().some(
        other => other.parentId === folderId
    );
    const hasDocuments =
        (familyData.documents || []).some(
            doc => doc.folderId === folderId
        );
    if (hasSubfolders || hasDocuments) {
        alert(
            "Folder nie jest pusty. " +
            "Najpierw przenieś jego zawartość."
        );
        return;
    }
    if (!confirm(
        "Usunąć pusty folder: " + folder.name + "?"
    )) {
        return;
    }
    const previousFolders = [...getFolders()];
    familyData.folders =
        getFolders().filter(
            item => item.id !== folderId
        );
    try {
        await saveFamilyJSON();
        renderDocuments();
    } catch (error) {
        familyData.folders = previousFolders;
        alert("Błąd usuwania folderu: " + error.message);
    }
}
async function moveArchiveDocument(documentId) {

    const doc = (familyData.documents || [])
        .find(item => item.id === documentId);
    if (!doc) return;
    const folders = getFolders();
    const choices = [
        {
            id: null,
            label: "Archiwum główne"
        },
        ...folders.map(folder => ({
            id: folder.id,
            label: [
                ...getArchiveFolderPath(folder.parentId)
                    .map(parent => parent.name),
                folder.name
            ].join(" / ")
        }))
    ];
    // Utworzenie okna wyboru folderu
    const overlay = document.createElement("div");
    overlay.className = "archive-move-overlay";
    const dialog = document.createElement("div");
    dialog.className = "archive-move-dialog";
    const title = document.createElement("h3");
    title.textContent = "Przenieś dokument";
    const description = document.createElement("p");
    description.textContent =
        "Wybierz folder docelowy dla: " +
        (doc.name || "Bez nazwy");
    const select = document.createElement("select");
    choices.forEach(choice => {
        const option = document.createElement("option");
        option.value = choice.id || "";
        option.textContent = choice.label;
        select.appendChild(option);
    });
    select.value = doc.folderId || "";
    const actions = document.createElement("div");
    actions.className = "archive-move-actions";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Anuluj";
    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "Przenieś";
    saveButton.className = "primary-button";
    cancelButton.addEventListener("click", () => {
        overlay.remove();
    });
    saveButton.addEventListener("click", async () => {
        const previousFolderId = doc.folderId || null;
        doc.folderId = select.value || null;
        try {
            await saveFamilyJSON();
            overlay.remove();
            renderDocuments();

        } catch (error) {
            doc.folderId = previousFolderId;
            alert(
                "Nie udało się przenieść dokumentu: " +
                error.message
            );
        }
    });
    actions.append(cancelButton, saveButton);
    dialog.append(title, description, select, actions);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
}
document.getElementById("archiveSearchInput")
    .addEventListener("input", () => {
        renderDocuments();
    });
	// =====================================
// ARCHIWUM ZDJĘĆ - FOLDERY
// =====================================

let currentPhotoFolderId = null;

function getPhotoFolders() {
    if (!familyData) return [];
    if (!Array.isArray(familyData.photoFolders)) {
        familyData.photoFolders = [];
    }
    return familyData.photoFolders;
}

function getPhotoFolder(folderId) {
    return getPhotoFolders().find(
        folder => folder.id === folderId
    );
}

function getPhotoFolderPath(folderId) {

    const path = [];
    const visited = new Set();

    let currentId = folderId;
    while (currentId && !visited.has(currentId)) {
        visited.add(currentId);
        const folder = getPhotoFolder(currentId);
        if (!folder) break;
        path.unshift(folder);
        currentId = folder.parentId || null;
    }
    return path;
}

function openPhotoFolder(folderId) {
    if (folderId && !getPhotoFolder(folderId)) {
        return;
    }
    currentPhotoFolderId = folderId;
    document.getElementById(
        "photoSearchInput"
    ).value = "";
    renderPhotoArchive();
}
// =====================================
// TWORZENIE FOLDERÓW ZDJĘĆ
// =====================================

const addPhotoFolderBtn =
    document.getElementById("addPhotoFolderBtn");
const photoFolderFormContainer =
    document.getElementById("photoFolderFormContainer");
const photoFolderForm =
    document.getElementById("photoFolderForm");
addPhotoFolderBtn.addEventListener("click", () => {
    if (!familyData) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    photoFolderForm.reset();
    photoFolderFormContainer.hidden = false;
    document.getElementById(
        "photoFolderName"
    ).focus();
});
document.getElementById("cancelPhotoFolderBtn")
    .addEventListener("click", () => {
        photoFolderFormContainer.hidden = true;
    });
photoFolderForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!familyData) return;
    const name = document.getElementById(
        "photoFolderName"
    ).value.trim();
    if (!name) return;
    const folders = getPhotoFolders();
    const duplicate = folders.some(folder =>
        (folder.parentId || null) === currentPhotoFolderId &&
        folder.name.toLocaleLowerCase("pl") ===
            name.toLocaleLowerCase("pl")
    );
    if (duplicate) {
        alert("Folder o tej nazwie już istnieje.");
        return;
    }
    const folder = {
        id: "PF_" + crypto.randomUUID(),
        name: name,
        parentId: currentPhotoFolderId
    };
    folders.push(folder);
    try {
        await saveFamilyJSON();
        photoFolderFormContainer.hidden = true;
        renderPhotoArchive();
    } catch (error) {
        folders.pop();
        alert("Błąd zapisu folderu: " + error.message);
    }
});
// =====================================
// NAWIGACJA ARCHIWUM ZDJĘĆ
// =====================================

function renderPhotoBreadcrumbs() {
    const container = document.getElementById(
        "photoBreadcrumbs"
    );
    container.replaceChildren();
    const rootButton = document.createElement("button");
    rootButton.type = "button";
    rootButton.textContent = "Zdjęcia";
    rootButton.addEventListener("click", () => {
        openPhotoFolder(null);
    });
    container.appendChild(rootButton);
    const path = getPhotoFolderPath(
        currentPhotoFolderId
    );
    path.forEach(folder => {
        const separator = document.createElement("span");
        separator.textContent = " / ";
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = folder.name;
        button.addEventListener("click", () => {
            openPhotoFolder(folder.id);
        });
        container.append(separator, button);
    });
    document.getElementById(
        "photoBackBtn"
    ).disabled = currentPhotoFolderId === null;
}
document.getElementById("photoBackBtn")
    .addEventListener("click", () => {
        if (!currentPhotoFolderId) return;
        const folder = getPhotoFolder(
            currentPhotoFolderId
        );
        openPhotoFolder(
            folder?.parentId || null
        );
    });
	// =====================================
// ZMIANA NAZWY FOLDERU ZDJĘĆ
// =====================================

async function renamePhotoFolder(folderId) {

    const folder = getPhotoFolder(folderId);
    if (!folder) return;
    const name = prompt(
        "Nowa nazwa folderu:",
        folder.name
    );
    if (name === null) return;
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 100) {
        alert("Nazwa musi mieć od 1 do 100 znaków.");
        return;
    }
    const duplicate = getPhotoFolders().some(other =>
        other.id !== folderId &&
        (other.parentId || null) ===
            (folder.parentId || null) &&
        other.name.toLocaleLowerCase("pl") ===
            trimmed.toLocaleLowerCase("pl")
    );
    if (duplicate) {
        alert("Folder o tej nazwie już istnieje.");
        return;
    }
    const previousName = folder.name;
    folder.name = trimmed;
    try {
        await saveFamilyJSON();
        renderPhotoArchive();
    } catch (error) {
        folder.name = previousName;
        alert("Błąd zmiany nazwy: " + error.message);
    }
}

// =====================================
// USUWANIE FOLDERU ZDJĘĆ
// =====================================

async function deletePhotoFolder(folderId) {
    const folder = getPhotoFolder(folderId);
    if (!folder) return;
    const hasSubfolders = getPhotoFolders().some(
        other => other.parentId === folderId
    );
    const hasPhotos = (
        familyData.photoArchive || []
    ).some(photo =>
        photo.folderId === folderId
    );
    if (hasSubfolders || hasPhotos) {
        alert(
            "Folder nie jest pusty. " +
            "Najpierw przenieś jego zawartość."
        );
        return;
    }
    if (!confirm(
        "Usunąć pusty folder: " + folder.name + "?"
    )) {
        return;
    }
    const previousFolders = [...getPhotoFolders()];
    familyData.photoFolders = getPhotoFolders().filter(
        item => item.id !== folderId
    );
    try {
        await saveFamilyJSON();
        renderPhotoArchive();
    } catch (error) {
        familyData.photoFolders = previousFolders;
        alert("Błąd usuwania folderu: " + error.message);
    }
}
// =====================================
// DODAWANIE ZDJĘĆ DO ARCHIWUM
// =====================================

const addArchivePhotoBtn =
    document.getElementById("addArchivePhotoBtn");
const photoFormContainer =
    document.getElementById("photoFormContainer");
const photoArchiveForm =
    document.getElementById("photoArchiveForm");
addArchivePhotoBtn.addEventListener("click", () => {
    if (!familyData) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    photoArchiveForm.reset();
    const folder = getPhotoFolder(
        currentPhotoFolderId
    );
    document.getElementById(
        "currentPhotoFolder"
    ).textContent = folder
        ? folder.name
        : "Archiwum główne";
    photoFormContainer.hidden = false;
});
document.getElementById("cancelArchivePhotoBtn")
    .addEventListener("click", () => {
        photoFormContainer.hidden = true;
    });
photoArchiveForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!genealogyFolder || !familyData) {
        alert("Najpierw otwórz bazę.");
        return;
    }
    const file = document.getElementById(
        "archivePhotoFile"
    ).files[0];
    if (!file) return;
    const extension = file.name
        .substring(file.name.lastIndexOf("."))
        .toLowerCase();
    const allowed = [".jpg", ".jpeg", ".png", ".webp"];
    if (!allowed.includes(extension)) {
        alert("Dozwolone formaty: JPG, PNG, WEBP.");
        return;
    }
    if (file.size > 25 * 1024 * 1024) {
        alert("Zdjęcie może mieć maksymalnie 25 MB.");
        return;
    }
    let filesFolder;
    let filename;
    let fileSaved = false;
    let metadataSaved = false;

    try {

        // Wszystkie zdjęcia archiwalne zapisujemy
        // w istniejącym folderze Files.

        filesFolder = await genealogyFolder
            .getDirectoryHandle("Files", {
                create: true
            });
        const id = crypto.randomUUID();
        filename = id + extension;
        const handle = await filesFolder.getFileHandle(
            filename,
            { create: true }
        );
        const writable = await handle.createWritable();
        try {
            await writable.write(file);
            await writable.close();
            fileSaved = true;
        } catch (error) {
            await writable.abort().catch(() => {});
            throw error;
        }
        const newPhoto = {
            id: id,
            folderId: currentPhotoFolderId,
            name: document.getElementById(
                "archivePhotoName"
            ).value.trim(),
            date: document.getElementById(
                "archivePhotoDate"
            ).value.trim(),
            place: document.getElementById(
                "archivePhotoPlace"
            ).value.trim(),
            persons: document.getElementById(
                "archivePhotoPersons"
            ).value.trim(),
            source: document.getElementById(
                "archivePhotoSource"
            ).value.trim(),
            description: document.getElementById(
                "archivePhotoDescription"
            ).value.trim(),
            file: filename
        };
        familyData.photoArchive.push(newPhoto);
        try {
            await saveFamilyJSON();
            metadataSaved = true;
        } catch (error) {
            familyData.photoArchive.pop();
            throw error;
        }
        photoArchiveForm.reset();
        photoFormContainer.hidden = true;
        await renderPhotoArchive();
        alert("Zdjęcie zostało zapisane.");
    } catch (error) {
        if (fileSaved && !metadataSaved && filesFolder && filename) {
            try {
                await filesFolder.removeEntry(filename);
            } catch (cleanupError) {
                console.error(cleanupError);
            }
        }
        alert("Błąd zapisu zdjęcia: " + error.message);
    }
});
// =====================================
// WYŚWIETLANIE ARCHIWUM ZDJĘĆ
// =====================================
let photoArchiveURLs = [];
function clearPhotoArchiveURLs() {
    photoArchiveURLs.forEach(url => {
        URL.revokeObjectURL(url);
    });
    photoArchiveURLs = [];
}
async function renderPhotoArchive() {
    const list = document.getElementById(
        "photoArchiveList"
    );
    clearPhotoArchiveURLs();
    list.replaceChildren();
    renderPhotoBreadcrumbs();
    if (!familyData) return;
    const query = document.getElementById(
        "photoSearchInput"
    ).value.trim().toLocaleLowerCase("pl");

    // FOLDERY

    const folders = getPhotoFolders()
        .filter(folder =>
            (folder.parentId || null) ===
                currentPhotoFolderId
        )
        .filter(folder =>
            folder.name
                .toLocaleLowerCase("pl")
                .includes(query)
        )
        .sort((a, b) =>
            a.name.localeCompare(b.name, "pl")
        );
    folders.forEach(folder => {
        const tile = document.createElement("div");
        tile.className = "archive-tile archive-folder";
		// Otwieranie folderu kliknięciem kafelka
		tile.addEventListener("click", (event) => {
			if (event.target.closest("button")) return;
			openPhotoFolder(folder.id);
		});
		tile.tabIndex = 0;
		tile.setAttribute(
			"aria-label",
			"Otwórz folder " + folder.name
		);
		tile.addEventListener("keydown", (event) => {
			if (event.target !== tile) return;
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				openPhotoFolder(folder.id);
			}
		});
        const icon = document.createElement("div");
        icon.className = "archive-icon";
        icon.textContent = "📁";
        const title = document.createElement("strong");
        title.textContent = folder.name;
        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";

        const renameButton = document.createElement("button");
        renameButton.type = "button";
        renameButton.textContent = "Zmień nazwę";
		renameButton.addEventListener("click", (event) => {
			event.stopPropagation();
			renamePhotoFolder(folder.id);
		});
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Usuń";
		deleteButton.addEventListener("click", (event) => {
			event.stopPropagation();
			deletePhotoFolder(folder.id);
		});
		actions.append(renameButton, deleteButton);
        tile.append(icon, title, actions);
        list.appendChild(tile);
    });
    // ZDJĘCIA

    const photos = (familyData.photoArchive || [])
        .filter(photo =>
            (photo.folderId || null) ===
                currentPhotoFolderId
        )
        .filter(photo =>
            (photo.name || "")
                .toLocaleLowerCase("pl")
                .includes(query)
        )
        .sort((a, b) =>
            (a.name || "").localeCompare(
                b.name || "", "pl"
            )
        );
    for (const photo of photos) {
        const tile = document.createElement("div");
        tile.className = "archive-tile photo-archive-tile";
        const image = document.createElement("img");
        image.className = "photo-archive-thumbnail";
		image.style.cursor = "pointer";

		image.addEventListener("click", () => {
			openArchivePhoto(photo);
		});
        image.alt = photo.name || "Fotografia";
        try {
            const folder = await genealogyFolder
                .getDirectoryHandle("Files");
            const handle = await folder.getFileHandle(
                photo.file
            );
            const file = await handle.getFile();
            const url = URL.createObjectURL(file);
            photoArchiveURLs.push(url);
            image.src = url;
        } catch (error) {
            console.error(error);
            image.alt = "Nie można wczytać zdjęcia";
        }
        const title = document.createElement("strong");
        title.textContent = photo.name || "Bez nazwy";
        const details = document.createElement("small");
        details.textContent = [
            photo.date,
            photo.place
        ].filter(Boolean).join(" | ");
		const actions = document.createElement("div");
		actions.className = "archive-tile-actions";

		const openButton = document.createElement("button");
		openButton.type = "button";
		openButton.textContent = "Otwórz";

		openButton.addEventListener("click", () => {
			openArchivePhoto(photo);
		});
        const moveButton = document.createElement("button");
        moveButton.type = "button";
        moveButton.textContent = "Przenieś";
        moveButton.addEventListener("click", () => {
            moveArchivePhoto(photo.id);
        });
		// =====================================
		// PRZYCISK USUWANIA FOTOGRAFII
		// =====================================

		const deleteButton = document.createElement("button");

		deleteButton.type = "button";
		deleteButton.textContent = "🗑 Usuń";
		deleteButton.title = "Usuń fotografię z archiwum";

		deleteButton.addEventListener("click", () => {
			deleteArchivePhoto(photo.id);
		});
		const linkButton = document.createElement("button");
		linkButton.type = "button";
		linkButton.textContent = "🔗 Osoby";
		linkButton.addEventListener("click", () => {
			openMaterialLinks("photo", photo.id);
		});
        actions.append(
			openButton,
			linkButton,
			moveButton,
			deleteButton
		);
        tile.append(
            image,
            title,
            details,
            actions
        );
        list.appendChild(tile);
    }
    if (!folders.length && !photos.length) {
        const empty = document.createElement("p");
        empty.textContent = "Ten folder jest pusty.";
        list.appendChild(empty);
    }
}
// =====================================
// OTWIERANIE ZDJĘCIA
// =====================================

async function openArchivePhoto(photo) {

    if (!genealogyFolder || !photo.file) {
        alert("Nie można otworzyć fotografii.");
        return;
    }
    try {
        const folder =
            await genealogyFolder.getDirectoryHandle("Files");
        const handle =
            await folder.getFileHandle(photo.file);
        const file = await handle.getFile();
        const url = URL.createObjectURL(file);
        openPhotoDiscussion(photo, url);
    } catch (error) {
        alert(
            "Nie udało się otworzyć fotografii: " +
            error.message
        );
    }
}
// =====================================
// USUWANIE FOTOGRAFII Z ARCHIWUM
// =====================================

async function deleteArchivePhoto(photoId) {

    if (!familyData || !genealogyFolder) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    const photo = familyData.photoArchive.find(
        item => item.id === photoId
    );
    if (!photo) {
        alert("Nie znaleziono fotografii.");
        return;
    }
    const confirmed = confirm(
        "Czy na pewno usunąć fotografię:\n\n" +
        (photo.name || "Bez nazwy") +
        "\n\nOperacji nie można cofnąć."
    );
    if (!confirmed) return;
    const previousPhotos =
        structuredClone(familyData.photoArchive);
    const previousSketches =
        structuredClone(familyData.photoSketches || []);
    // Usunięcie wpisu z archiwum
    familyData.photoArchive =
        familyData.photoArchive.filter(
            item => item.id !== photoId
        );
    // Usunięcie szkiców fotografii
    familyData.photoSketches =
        (familyData.photoSketches || []).filter(
            item => item.photoId !== photoId
        );
    try {
        // Najpierw zapisujemy zmiany w bazie
        await saveFamilyJSON();
    } catch (error) {
        // Przywrócenie danych
        familyData.photoArchive = previousPhotos;
        familyData.photoSketches = previousSketches;
        alert(
            "Nie udało się usunąć fotografii: " +
            error.message
        );
        return;
    }
    // Usunięcie pliku fizycznego
    if (photo.file) {
        try {
            const folder =
                await genealogyFolder.getDirectoryHandle("Files");
            await folder.removeEntry(photo.file);
        } catch (error) {
            console.error(
                "Nie udało się usunąć pliku fotografii:",
                error
            );
            alert(
                "Fotografia została usunięta z archiwum, " +
                "ale plik pozostał w folderze Files."
            );
        }
    }

    // Odświeżenie archiwum
    await renderPhotoArchive();

    alert("Fotografia została usunięta.");
}

// =====================================
// PRZENOSZENIE ZDJĘCIA
// =====================================

function moveArchivePhoto(photoId) {
    const photo = (familyData.photoArchive || [])
        .find(item => item.id === photoId);
    if (!photo) return;
    const choices = [
        {
            id: null,
            label: "Archiwum główne"
        },
        ...getPhotoFolders().map(folder => ({
            id: folder.id,
            label: [
                ...getPhotoFolderPath(folder.parentId)
                    .map(parent => parent.name),
                folder.name
            ].join(" / ")
        }))
    ];
    const overlay = document.createElement("div");
    overlay.className = "archive-move-overlay";
    const dialog = document.createElement("div");
    dialog.className = "archive-move-dialog";
    const title = document.createElement("h3");
    title.textContent = "Przenieś zdjęcie";
    const description = document.createElement("p");
    description.textContent =
        "Wybierz folder dla: " +
        (photo.name || "Bez nazwy");
    const select = document.createElement("select");
    choices.forEach(choice => {
        const option = document.createElement("option");
        option.value = choice.id || "";
        option.textContent = choice.label;
        select.appendChild(option);
    });
    select.value = photo.folderId || "";
    const actions = document.createElement("div");
    actions.className = "archive-move-actions";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Anuluj";
    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "Przenieś";
    saveButton.className = "primary-button";
    cancelButton.addEventListener("click", () => {
        overlay.remove();
    });
    saveButton.addEventListener("click", async () => {
        const previousFolderId = photo.folderId || null;
        photo.folderId = select.value || null;
        saveButton.disabled = true;
        try {
            await saveFamilyJSON();
            overlay.remove();
            await renderPhotoArchive();
        } catch (error) {
            photo.folderId = previousFolderId;
            saveButton.disabled = false;
            alert(
                "Błąd przenoszenia zdjęcia: " +
                error.message
            );
        }
    });
    actions.append(cancelButton, saveButton);
    dialog.append(
        title,
        description,
        select,
        actions
    );
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
}

// =====================================
// WYSZUKIWANIE ZDJĘĆ
// =====================================

document.getElementById("photoSearchInput")
    .addEventListener("input", () => {
        renderPhotoArchive();
    });
// =====================================
// MIEJSCA I MAPY HISTORYCZNE
// =====================================
// =====================================
// ZAKŁADKI ARCHIWUM / PRACOWNIA MAP
// =====================================

function switchMapsTab(tabName) {

    const archivePanel =
        document.getElementById("mapsArchivePanel");

    const workshopPanel =
        document.getElementById("mapsWorkshopPanel");

    const archiveTab =
        document.getElementById("mapsArchiveTab");

    const workshopTab =
        document.getElementById("mapsWorkshopTab");

    // Ukryj oba panele
    archivePanel.classList.remove("active");
    workshopPanel.classList.remove("active");

    // Usuń zaznaczenie zakładek
    archiveTab.classList.remove("active");
    workshopTab.classList.remove("active");

    if (tabName === "archive") {

        archivePanel.classList.add("active");
        archiveTab.classList.add("active");

    } else if (tabName === "workshop") {

        workshopPanel.classList.add("active");
        workshopTab.classList.add("active");

        // Dopasowanie Leaflet do szerokości panelu
        setTimeout(() => {

            initializeHistoricalMap();

            if (leafletMap) {
                leafletMap.invalidateSize();
            }

        }, 100);
    }
}

// =====================================
// OBSŁUGA PRZYCISKÓW ZAKŁADEK
// =====================================

document.getElementById("mapsArchiveTab")
    .addEventListener("click", () => {

        switchMapsTab("archive");

    });

document.getElementById("mapsWorkshopTab")
    .addEventListener("click", () => {

        switchMapsTab("workshop");

    });
// =====================================
// ZMIENNE PRACOWNI MAP
// =====================================

let currentMapFolderId = null;

let leafletMap = null;
let baseMapLayer = null;
let historicalOverlay = null;
// =====================================
// EDYCJA MAPY HISTORYCZNEJ
// =====================================

let historicalMapEditMode = false;
let historicalMapEditFrame = null;
let historicalMapResizeHandles = [];
let historicalMapDragState = null;
let historicalMapResizeState = null;
let historicalOverlayURL = null;
let activeHistoricalMapId = null;
let mapDrawingMode = "move";
let mapDrawingPoints = [];
let mapDrawingPreview = null;
let mapSketchLayers = [];
let mapSketchRecords = [];
const addPlaceBtn =
    document.getElementById("addPlaceBtn");
const placeFormContainer =
    document.getElementById("placeFormContainer");
const placeForm =
    document.getElementById("placeForm");

// =====================================
// OTWIERANIE FORMULARZA
// =====================================

addPlaceBtn.addEventListener("click", function() {
    if (!familyData) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    placeForm.reset();
    placeFormContainer.hidden = false;
});

// =====================================
// ANULOWANIE
// =====================================

document.getElementById("cancelPlaceBtn")
    .addEventListener("click", function() {
        placeFormContainer.hidden = true;
    });

// =====================================
// ZAPISYWANIE MIEJSCA
// =====================================

placeForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    if (!genealogyFolder || !familyData) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }
    const file =
        document.getElementById("placeFile").files[0];
    if (!file) return;
    const extension =
        file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    const allowedExtensions = [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".pdf"
    ];
    if (!allowedExtensions.includes(extension)) {
        alert("Dozwolone formaty: JPG, PNG, WEBP, PDF.");
        return;
    }
    if (file.size > 25 * 1024 * 1024) {
        alert("Maksymalny rozmiar mapy to 25 MB.");
        return;
    }
    let filesFolder;
    let filename;
    let fileSaved = false;
    try {

        // OTWIERANIE FOLDERU FILES
        filesFolder =
            await genealogyFolder.getDirectoryHandle("Files", {
                create: true
            });

       // GENEROWANIE NAZWY PLIKU
        const id = crypto.randomUUID();
        filename = id + extension;
       // ZAPISYWANIE MAPY
        const fileHandle =
            await filesFolder.getFileHandle(filename, {
                create: true
            });
        const writable = await fileHandle.createWritable();
        try {
            await writable.write(file);
            await writable.close();
            fileSaved = true;
        } catch (error) {
            await writable.abort().catch(() => {});
            throw error;
        }
       // TWORZENIE WPISU JSON

        const newPlace = {
            id: id,
			folderId: currentMapFolderId,
            name:
                document.getElementById("placeName").value.trim(),
            region:
                document.getElementById("placeRegion").value.trim(),
            year:
                document.getElementById("placeYear").value.trim(),
            source:
                document.getElementById("placeSource").value.trim(),
            description:
                document.getElementById("placeDescription").value.trim(),
            file: filename
        };
       // DODAWANIE DO BAZY
        if (!Array.isArray(familyData.places)) {
            familyData.places = [];
        }
        familyData.places.push(newPlace);
        // ZAPIS FAMILY.JSON
        try {
            await saveFamilyJSON();
        } catch (error) {
            familyData.places.pop();
            throw error;
        }
       // AKTUALIZACJA INTERFEJSU
        placeForm.reset();
        placeFormContainer.hidden = true;
        await renderPlaces();
        alert("Miejsce i mapa zostały zapisane.");
    } catch (error) {
        if (fileSaved && filesFolder && filename) {
            try {
                await filesFolder.removeEntry(filename);
            } catch (cleanupError) {
                console.error(cleanupError);
            }
        }
        alert("Błąd zapisu miejsca: " + error.message);
    }
});

// =====================================
// WYŚWIETLANIE MIEJSC
// =====================================

// =====================================
// WYŚWIETLANIE ARCHIWUM MAP
// =====================================

async function renderPlaces() {

    const list = document.getElementById("placesList");
    list.replaceChildren();
    renderMapBreadcrumbs();
    if (!familyData) return;

    const query = document.getElementById(
        "mapSearchInput"
    ).value.trim().toLocaleLowerCase("pl");

    const folders = getMapFolders()
        .filter(folder =>
            (folder.parentId || null) === currentMapFolderId
        )
        .filter(folder =>
            folder.name.toLocaleLowerCase("pl").includes(query)
        );

    folders.forEach(folder => {

        const tile = document.createElement("div");
        tile.className = "archive-tile archive-folder";
		// Otwieranie folderu map
		tile.addEventListener("click", (event) => {
			if (event.target.closest("button")) return;
			openMapFolder(folder.id);
		});
		tile.tabIndex = 0;
		tile.setAttribute(
			"aria-label",
			"Otwórz folder " + folder.name
		);
		tile.addEventListener("keydown", (event) => {
			if (event.target !== tile) return;
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				openMapFolder(folder.id);
			}
		});
        const icon = document.createElement("div");
        icon.className = "archive-icon";
        icon.textContent = "📁";

        const title = document.createElement("strong");
        title.textContent = folder.name;

        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";

        const rename = document.createElement("button");
        rename.type = "button";
        rename.textContent = "Zmień nazwę";
		rename.addEventListener("click", (event) => {
			event.stopPropagation();
			renameMapFolder(folder.id);
		});
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Usuń";
		remove.addEventListener("click", (event) => {
			event.stopPropagation();
			deleteMapFolder(folder.id);
		});
        actions.append(rename, remove);
        tile.append(icon, title, actions);

        list.appendChild(tile);
    });

    const places = (familyData.places || [])
        .filter(place =>
            (place.folderId || null) === currentMapFolderId
        )
        .filter(place =>
            (place.name || "")
                .toLocaleLowerCase("pl")
                .includes(query)
        );
    places.forEach(place => {
        const tile = document.createElement("div");
        tile.className = "archive-tile";
        const icon = document.createElement("div");
        icon.className = "archive-icon";
        icon.textContent = "🗺️";
        const title = document.createElement("strong");
        title.textContent = place.name || "Bez nazwy";
        const details = document.createElement("small");
        details.textContent = [
            place.region,
            place.year
        ].filter(Boolean).join(" | ");
        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";
        const open = document.createElement("button");
        open.type = "button";
        open.textContent = "Otwórz w pracowni";
        open.addEventListener("click", () => {
            openMapInWorkshop(place);
        });
        const move = document.createElement("button");
        move.type = "button";
        move.textContent = "Przenieś";
        move.addEventListener("click", () => {
            moveMapToFolder(place.id);
        });
		// =====================================
		// PRZYCISK USUWANIA MAPY
		// =====================================

		const deleteMapButton =
			document.createElement("button");
		deleteMapButton.type = "button";
		deleteMapButton.textContent = "🗑 Usuń";
		deleteMapButton.className = "delete-map-btn";
		deleteMapButton.addEventListener("click", async (event) => {
			event.stopPropagation();
			await deleteArchiveMap(map.id);
		});
		const link = document.createElement("button");
		link.type = "button";
		link.textContent = "🔗 Osoby";
		link.addEventListener("click", () => {
			openMaterialLinks("place", place.id);
		});
        actions.append(
			open,
			link,
			move,
			deleteMapButton
		);
        tile.append(icon, title, details, actions);
        list.appendChild(tile);
    });

    if (!folders.length && !places.length) {

        const empty = document.createElement("p");
        empty.textContent = "Ten folder jest pusty.";

        list.appendChild(empty);
    }
}
async function renameMapFolder(folderId) {

    const folder = getMapFolder(folderId);
    if (!folder) return;

    const name = prompt("Nowa nazwa folderu:", folder.name);

    if (name === null) return;

    const trimmed = name.trim();

    if (!trimmed || trimmed.length > 100) {
        alert("Nazwa musi mieć od 1 do 100 znaków.");
        return;
    }

    const duplicate = getMapFolders().some(other =>
        other.id !== folderId &&
        (other.parentId || null) === (folder.parentId || null) &&
        other.name.toLocaleLowerCase("pl") ===
            trimmed.toLocaleLowerCase("pl")
    );

    if (duplicate) {
        alert("Folder o tej nazwie już istnieje.");
        return;
    }

    const previous = folder.name;
    folder.name = trimmed;

    try {

        await saveFamilyJSON();
        renderPlaces();

    } catch (error) {

        folder.name = previous;
        alert(error.message);
    }
}

async function deleteMapFolder(folderId) {

    const folder = getMapFolder(folderId);
    if (!folder) return;

    const hasChildren = getMapFolders().some(
        item => item.parentId === folderId
    );

    const hasMaps = (familyData.places || []).some(
        place => place.folderId === folderId
    );

    if (hasChildren || hasMaps) {
        alert("Folder nie jest pusty.");
        return;
    }

    if (!confirm("Usunąć folder: " + folder.name + "?")) {
        return;
    }

    const previous = [...familyData.mapFolders];

    familyData.mapFolders = familyData.mapFolders.filter(
        item => item.id !== folderId
    );

    try {

        await saveFamilyJSON();
        renderPlaces();

    } catch (error) {

        familyData.mapFolders = previous;
        alert(error.message);
    }
}
async function moveMapToFolder(placeId) {

    const place = (familyData.places || [])
        .find(item => item.id === placeId);

    if (!place) return;

    const choices = [
        { id: null, label: "Archiwum główne" },
        ...getMapFolders().map(folder => ({
            id: folder.id,
            label: [
                ...getMapFolderPath(folder.parentId)
                    .map(parent => parent.name),
                folder.name
            ].join(" / ")
        }))
    ];

    const overlay = document.createElement("div");
    overlay.className = "archive-move-overlay";

    const dialog = document.createElement("div");
    dialog.className = "archive-move-dialog";

    const title = document.createElement("h3");
    title.textContent = "Przenieś mapę";

    const select = document.createElement("select");

    choices.forEach(choice => {

        const option = document.createElement("option");

        option.value = choice.id || "";
        option.textContent = choice.label;

        select.appendChild(option);
    });

    select.value = place.folderId || "";

    const actions = document.createElement("div");
    actions.className = "archive-move-actions";

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Anuluj";

    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Przenieś";

    cancel.addEventListener("click", () => {
        overlay.remove();
    });

    save.addEventListener("click", async () => {

        const previous = place.folderId || null;

        place.folderId = select.value || null;
        save.disabled = true;

        try {

            await saveFamilyJSON();

            overlay.remove();
            renderPlaces();

        } catch (error) {

            place.folderId = previous;
            save.disabled = false;

            alert(error.message);
        }
    });

    actions.append(cancel, save);
    dialog.append(title, select, actions);
    overlay.appendChild(dialog);

    document.body.appendChild(overlay);
}
// =====================================
// MAPA LEAFLET
// =====================================

// =====================================
// MAPA LEAFLET
// =====================================
// =====================================
// PRZEŁĄCZANIE MAP BAZOWYCH
// =====================================

function changeBaseMap(mapType) {

    if (!leafletMap) return;

    // Usunięcie poprzedniej mapy bazowej
    if (baseMapLayer) {
        leafletMap.removeLayer(baseMapLayer);
        baseMapLayer = null;
    }

    // Mapa topograficzna
    if (mapType === "topographic") {

        baseMapLayer = L.tileLayer(
            "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
            {
                maxZoom: 17,
                attribution:
                    '&copy; OpenStreetMap contributors, SRTM | ' +
                    '&copy; OpenTopoMap (CC-BY-SA)'
            }
        );
    }

    // Mapa satelitarna
    else if (mapType === "satellite") {

        baseMapLayer = L.tileLayer(
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            {
                maxZoom: 19,
                attribution:
                    'Tiles &copy; Esri'
            }
        );
    }

    // Bez mapy bazowej
    else if (mapType === "none") {

        return;
    }

    // Wyświetlenie wybranej mapy
    if (baseMapLayer) {
        baseMapLayer.addTo(leafletMap);

        // Mapa bazowa pod nakładkami i szkicami
        baseMapLayer.bringToBack();
    }
}
// =====================================
// INICJALIZACJA MAPY LEAFLET
// =====================================

function initializeHistoricalMap() {

    if (leafletMap) {
        leafletMap.invalidateSize();
        return;
    }

    if (typeof L === "undefined") {
        alert("Nie udało się załadować biblioteki Leaflet.");
        return;
    }

    // Tworzenie mapy
    leafletMap = L.map("historicalMap").setView(
        [49.875, 21.875],
        13
    );

    // Wczytanie wybranej mapy bazowej
    const mapSelector =
        document.getElementById("baseMapSelect");

    const selectedMap = mapSelector
        ? mapSelector.value
        : "topographic";

    changeBaseMap(selectedMap);

    // Obsługa rysowania
    leafletMap.on("click", handleMapDrawingClick);

    // Wczytywanie zapisanych szkiców
    loadMapSketches();
}
// =====================================
// OBSŁUGA WYBORU MAPY BAZOWEJ
// =====================================

const baseMapSelect =
    document.getElementById("baseMapSelect");

if (baseMapSelect) {

    baseMapSelect.addEventListener("change", function() {

        changeBaseMap(this.value);

    });

}
// =====================================
// USUWANIE RAMKI EDYCJI
// =====================================

function removeHistoricalMapEditFrame() {

    if (!leafletMap) return;

    if (historicalMapEditFrame) {
        leafletMap.removeLayer(
            historicalMapEditFrame
        );

        historicalMapEditFrame = null;
    }

    historicalMapResizeHandles.forEach(handle => {
        leafletMap.removeLayer(handle);
    });

    historicalMapResizeHandles = [];
}
// =====================================
// RAMKA ZAZNACZENIA MAPY
// =====================================

function showHistoricalMapEditFrame() {

    removeHistoricalMapEditFrame();

    if (
        !historicalMapEditMode ||
        !historicalOverlay ||
        !leafletMap
    ) {
        return;
    }

    const bounds = historicalOverlay.getBounds();

    historicalMapEditFrame = L.rectangle(
        bounds,
        {
            color: "#1976d2",
            weight: 2,
            fill: false,
            dashArray: "6, 5",
            interactive: false
        }
    ).addTo(leafletMap);

    const corners = [
        bounds.getNorthWest(),
        bounds.getNorthEast(),
        bounds.getSouthEast(),
        bounds.getSouthWest()
    ];

    corners.forEach((corner, index) => {

        const handle = L.marker(
            corner,
            {
                draggable: true,

                icon: L.divIcon({
                    className: "historical-resize-handle",
                    html: '<div class="resize-square"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                })
            }
        ).addTo(leafletMap);

        handle.on("dragstart", () => {
            leafletMap.dragging.disable();
        });

        handle.on("drag", event => {
            resizeHistoricalMap(
                index,
                event.target.getLatLng()
            );
        });

        handle.on("dragend", () => {
            leafletMap.dragging.enable();
            showHistoricalMapEditFrame();
        });

        historicalMapResizeHandles.push(handle);
    });
}
// =====================================
// SKALOWANIE MAPY HISTORYCZNEJ
// =====================================

function resizeHistoricalMap(
    cornerIndex,
    newPosition
) {

    if (!historicalOverlay) return;

    const bounds = historicalOverlay.getBounds();

    const corners = [
        bounds.getNorthWest(),
        bounds.getNorthEast(),
        bounds.getSouthEast(),
        bounds.getSouthWest()
    ];

    // Narożnik znajdujący się po przekątnej
    const oppositeIndex = (cornerIndex + 2) % 4;

    const opposite = corners[oppositeIndex];

    const newBounds = L.latLngBounds(
        newPosition,
        opposite
    );

    historicalOverlay.setBounds(newBounds);

    if (historicalMapEditFrame) {
        historicalMapEditFrame.setBounds(newBounds);
    }
}
// =====================================
// PRZESUWANIE MAPY HISTORYCZNEJ
// =====================================

function enableHistoricalMapDragging() {

    if (!historicalOverlay || !leafletMap) return;

    const image = historicalOverlay.getElement();

    if (!image) return;

    image.style.pointerEvents = "auto";

    image.addEventListener("mousedown", event => {

        if (!historicalMapEditMode) return;

        if (event.button !== 0) return;

        event.preventDefault();
        event.stopPropagation();

        leafletMap.dragging.disable();

        const startPoint = leafletMap.mouseEventToContainerPoint(
            event
        );

        const bounds = historicalOverlay.getBounds();

        const northWest = leafletMap.latLngToContainerPoint(
            bounds.getNorthWest()
        );

        const southEast = leafletMap.latLngToContainerPoint(
            bounds.getSouthEast()
        );

        function onMouseMove(moveEvent) {

            const currentPoint =
                leafletMap.mouseEventToContainerPoint(
                    moveEvent
                );

            const delta = currentPoint.subtract(
                startPoint
            );

            const newNorthWest =
                leafletMap.containerPointToLatLng(
                    northWest.add(delta)
                );

            const newSouthEast =
                leafletMap.containerPointToLatLng(
                    southEast.add(delta)
                );

            const newBounds = L.latLngBounds(
                newNorthWest,
                newSouthEast
            );

            historicalOverlay.setBounds(newBounds);

            if (historicalMapEditFrame) {
                historicalMapEditFrame.setBounds(
                    newBounds
                );
            }

            // Przesuwanie uchwytów razem z obrazem
            const corners = [
                newBounds.getNorthWest(),
                newBounds.getNorthEast(),
                newBounds.getSouthEast(),
                newBounds.getSouthWest()
            ];

            historicalMapResizeHandles.forEach(
                (handle, index) => {
                    handle.setLatLng(corners[index]);
                }
            );
        }

        function onMouseUp() {

            document.removeEventListener(
                "mousemove",
                onMouseMove
            );

            document.removeEventListener(
                "mouseup",
                onMouseUp
            );

            leafletMap.dragging.enable();
        }

        document.addEventListener(
            "mousemove",
            onMouseMove
        );

        document.addEventListener(
            "mouseup",
            onMouseUp
        );
    });
}
function transformHistoricalOverlay(direction) {

    if (!historicalOverlay || !leafletMap) {
        alert("Najpierw otwórz mapę historyczną.");
        return;
    }

    const bounds = historicalOverlay.getBounds();

    const south = bounds.getSouth();
    const north = bounds.getNorth();
    const west = bounds.getWest();
    const east = bounds.getEast();

    const centerLat = (north + south) / 2;
    const centerLng = (east + west) / 2;

    let height = north - south;
    let width = east - west;

    let newCenterLat = centerLat;
    let newCenterLng = centerLng;

    const moveStep = 0.05;

    if (direction === "left") {
        newCenterLng -= width * moveStep;
    }

    if (direction === "right") {
        newCenterLng += width * moveStep;
    }

    if (direction === "up") {
        newCenterLat += height * moveStep;
    }

    if (direction === "down") {
        newCenterLat -= height * moveStep;
    }

    if (direction === "scaleUp") {
        width *= 1.05;
        height *= 1.05;
    }

    if (direction === "scaleDown") {
        width *= 0.95;
        height *= 0.95;
    }

    historicalOverlay.setBounds([
        [
            newCenterLat - height / 2,
            newCenterLng - width / 2
        ],
        [
            newCenterLat + height / 2,
            newCenterLng + width / 2
        ]
    ]);

}
document.getElementById("moveOverlayLeft")
    .addEventListener("click", () => {
        transformHistoricalOverlay("left");
    });

document.getElementById("moveOverlayRight")
    .addEventListener("click", () => {
        transformHistoricalOverlay("right");
    });

document.getElementById("moveOverlayUp")
    .addEventListener("click", () => {
        transformHistoricalOverlay("up");
    });

document.getElementById("moveOverlayDown")
    .addEventListener("click", () => {
        transformHistoricalOverlay("down");
    });

document.getElementById("scaleOverlayUp")
    .addEventListener("click", () => {
        transformHistoricalOverlay("scaleUp");
    });

document.getElementById("scaleOverlayDown")
    .addEventListener("click", () => {
        transformHistoricalOverlay("scaleDown");
    });
async function saveMapOverlaySettings() {

    if (!activeHistoricalMapId || !historicalOverlay) {
        return;
    }
    const bounds = historicalOverlay.getBounds();
    const record = {
        mapId: activeHistoricalMapId,
        bounds: [
            [
                bounds.getSouth(),
                bounds.getWest()
            ],
            [
                bounds.getNorth(),
                bounds.getEast()
            ]
        ],
		opacity: 1 - Number(
			document.getElementById("mapOpacity").value
		) / 100
    };
    const previous = JSON.parse(
        JSON.stringify(familyData.mapOverlays)
    );
    familyData.mapOverlays = familyData.mapOverlays.filter(
        item => item.mapId !== activeHistoricalMapId
    );
    familyData.mapOverlays.push(record);
    try {
        await saveFamilyJSON();
    } catch (error) {
        familyData.mapOverlays = previous;
        throw error;
    }
}
// =====================================
// FOLDERY MAP
// =====================================
// =====================================
// NAKŁADANIE MAPY ARCHIWALNEJ
// =====================================

async function openMapInWorkshop(place) {

    if (!genealogyFolder || !place.file) {
        alert("Brak pliku mapy.");
        return;
    }
	// Automatyczne przełączenie na Pracownię map
	switchMapsTab("workshop");
    initializeHistoricalMap();

    if (!leafletMap) return;

    const extension = place.file
        .split(".")
        .pop()
        .toLowerCase();

    if (extension === "pdf") {
        alert(
            "Mapy PDF należy najpierw przekonwertować " +
            "na JPG lub PNG, aby użyć ich jako nakładki."
        );
        return;
    }

    try {

        const folder = await genealogyFolder
            .getDirectoryHandle("Files");

        const handle = await folder.getFileHandle(
            place.file
        );

        const file = await handle.getFile();

        const url = URL.createObjectURL(file);

        if (historicalOverlay) {
            leafletMap.removeLayer(historicalOverlay);
            historicalOverlay = null;
        }

        if (historicalOverlayURL) {
            URL.revokeObjectURL(historicalOverlayURL);
        }

        historicalOverlayURL = url;

        activeHistoricalMapId = place.id;

        const saved = familyData.mapOverlays.find(
            item => item.mapId === place.id
        );

        const bounds = saved?.bounds || [
            [49.870, 21.865],
            [49.880, 21.885]
        ];
        const opacity = saved?.opacity ?? 0.65;
        historicalOverlay = L.imageOverlay(
            url,
            bounds,
            { opacity: opacity }
        ).addTo(leafletMap);
		// Przygotowanie edycji nowo otwartej mapy
		if (historicalMapEditMode) {
			showHistoricalMapEditFrame();
			enableHistoricalMapDragging();
		}
		leafletMap.invalidateSize();
        leafletMap.fitBounds(bounds);
		document.getElementById(
			"mapOpacity"
		).value = Math.round((1 - opacity) * 100);
		document.getElementById(
			"mapOpacityValue"
		).textContent = Math.round(opacity * 100) + "%";
        document.getElementById(
            "activeMapName"
        ).textContent = "Mapa: " + place.name;
    } catch (error) {
        alert("Błąd otwierania mapy: " + error.message);
    }
}
document.getElementById("mapOpacity")
    .addEventListener("input", event => {
        const transparency = Number(event.target.value);
        const opacity = 1 - transparency / 100;
        document.getElementById("mapOpacityValue")
            .textContent = transparency + "%";
        if (historicalOverlay) {
            historicalOverlay.setOpacity(opacity);
        }
    });
	// =====================================
// WYBÓR NARZĘDZI
// =====================================

function setMapDrawingMode(mode) {

    mapDrawingMode = mode;

    mapDrawingPoints = [];
// Zmiana kursora w zależności od narzędzia
	const mapContainer = leafletMap?.getContainer();

	if (mapContainer) {
		if (mode === "move") {
			mapContainer.classList.remove("drawing-mode");
		} else {
			mapContainer.classList.add("drawing-mode");
		}
	}
    if (mapDrawingPreview && leafletMap) {
        leafletMap.removeLayer(mapDrawingPreview);
    }
    mapDrawingPreview = null;
    document.querySelectorAll(".map-tools button")
        .forEach(button => {
            button.classList.remove("active");
        });
    const buttons = {
        move: "mapToolMove",
        point: "mapToolPoint",
        line: "mapToolLine",
        area: "mapToolArea"
    };
    const id = buttons[mode];
    if (id) {
        document.getElementById(id).classList.add("active");
    }
}
// =====================================
// WŁĄCZANIE EDYCJI MAPY HISTORYCZNEJ
// =====================================

document.getElementById("mapEditHistorical")
    .addEventListener("click", () => {

        if (!historicalOverlay) {
            alert(
                "Najpierw otwórz mapę historyczną."
            );
            return;
        }

        historicalMapEditMode =
            !historicalMapEditMode;

        const button = document.getElementById(
            "mapEditHistorical"
        );

        button.classList.toggle(
            "active",
            historicalMapEditMode
        );

        leafletMap.getContainer().classList.toggle(
            "historical-edit-mode",
            historicalMapEditMode
        );

        if (historicalMapEditMode) {

            setMapDrawingMode("move");

            showHistoricalMapEditFrame();

            enableHistoricalMapDragging();

        } else {

            removeHistoricalMapEditFrame();

        }
    });
document.getElementById("mapToolMove")
    .addEventListener("click", () => {
        setMapDrawingMode("move");
    });
document.getElementById("mapToolPoint")
    .addEventListener("click", () => {
        setMapDrawingMode("point");
    });
document.getElementById("mapToolLine")
    .addEventListener("click", () => {
        setMapDrawingMode("line");
    });
document.getElementById("mapToolArea")
    .addEventListener("click", () => {
        setMapDrawingMode("area");
    });
	// =====================================
// RYSOWANIE NA MAPIE
// =====================================

function handleMapDrawingClick(event) {
    if (mapDrawingMode === "move") return;
    const point = [
        event.latlng.lat,
        event.latlng.lng
    ];
    if (mapDrawingMode === "point") {
        const label = prompt(
            "Opis zaznaczonego miejsca:",
            "Dawne gospodarstwo"
        );
        if (label === null) return;
        const record = {
            id: "MS_" + crypto.randomUUID(),
            mapId: activeHistoricalMapId,
            type: "point",
            coordinates: [point],
            description: label
        };
        addMapSketchLayer(record);
        mapSketchRecords.push(record);
        return;
    }
    mapDrawingPoints.push(point);
    if (mapDrawingPreview) {
        leafletMap.removeLayer(mapDrawingPreview);
    }
    if (mapDrawingMode === "line") {
        mapDrawingPreview = L.polyline(
            mapDrawingPoints,
            { color: "red", weight: 3 }
        ).addTo(leafletMap);
    } else if (mapDrawingMode === "area") {
        mapDrawingPreview = L.polygon(
            mapDrawingPoints,
            {
                color: "red",
                fillOpacity: 0.2
            }
        ).addTo(leafletMap);
    }
}
function addMapSketchLayer(record) {

    if (!leafletMap) return;

    let layer;

    if (record.type === "point") {

        layer = L.marker(
            record.coordinates[0]
        );

    } else if (record.type === "line") {

        layer = L.polyline(
            record.coordinates,
            { color: "red", weight: 3 }
        );

    } else {

        layer = L.polygon(
            record.coordinates,
            {
                color: "red",
                fillOpacity: 0.2
            }
        );
    }

    layer.addTo(leafletMap);

    if (record.description) {
        layer.bindPopup(record.description);
    }

    mapSketchLayers.push(layer);
}
function loadMapSketches() {

    if (!leafletMap || !familyData) return;

    mapSketchLayers.forEach(layer => {
        leafletMap.removeLayer(layer);
    });

    mapSketchLayers = [];

    mapSketchRecords = JSON.parse(
        JSON.stringify(familyData.mapSketches || [])
    );

    mapSketchRecords.forEach(record => {
        addMapSketchLayer(record);
    });
}
document.getElementById("mapFinishDrawing")
    .addEventListener("click", () => {

        const minimum = mapDrawingMode === "line" ? 2 : 3;

        if (
            !["line", "area"].includes(mapDrawingMode) ||
            mapDrawingPoints.length < minimum
        ) {
            alert("Dodaj więcej punktów.");
            return;
        }

        const description = prompt(
            "Opis oznaczenia:",
            ""
        );

        if (description === null) return;

        const record = {
            id: "MS_" + crypto.randomUUID(),
            mapId: activeHistoricalMapId,
            type: mapDrawingMode,
            coordinates: [...mapDrawingPoints],
            description: description
        };

        if (mapDrawingPreview) {
            leafletMap.removeLayer(mapDrawingPreview);
            mapDrawingPreview = null;
        }

        addMapSketchLayer(record);
        mapSketchRecords.push(record);

        mapDrawingPoints = [];

        setMapDrawingMode("move");
    });

document.getElementById("mapUndoDrawing")
    .addEventListener("click", () => {

        if (!mapDrawingPoints.length) return;

        mapDrawingPoints.pop();

        if (mapDrawingPreview) {
            leafletMap.removeLayer(mapDrawingPreview);
            mapDrawingPreview = null;
        }

        if (mapDrawingPoints.length > 0) {

            mapDrawingPreview =
                mapDrawingMode === "line"
                    ? L.polyline(mapDrawingPoints, {
                        color: "red"
                    })
                    : L.polygon(mapDrawingPoints, {
                        color: "red"
                    });

            mapDrawingPreview.addTo(leafletMap);
        }
    });
	document.getElementById("mapClearSketch")
    .addEventListener("click", () => {

        if (!confirm("Wyczyścić wszystkie oznaczenia?")) {
            return;
        }

        mapSketchLayers.forEach(layer => {
            leafletMap.removeLayer(layer);
        });

        mapSketchLayers = [];
        mapSketchRecords = [];

        setMapDrawingMode("move");
    });
document.getElementById("saveMapSketch")
    .addEventListener("click", async () => {
        if (!familyData) {
            alert("Najpierw otwórz bazę.");
            return;
        }
        const previousSketches = JSON.parse(
            JSON.stringify(familyData.mapSketches)
        );
        familyData.mapSketches = JSON.parse(
            JSON.stringify(mapSketchRecords)
        );
        try {
            await saveFamilyJSON();
            await saveMapOverlaySettings();
            alert("Szkic i ustawienia zostały zapisane.");
               } catch (error) {
            familyData.mapSketches = previousSketches;
            alert("Błąd zapisu: " + error.message);
        }
    });

// =====================================
// FOLDERY MAP
// =====================================

function getMapFolders() {
    return familyData?.mapFolders || [];
}

function getMapFolders() {
    return familyData?.mapFolders || [];
}

function getMapFolder(id) {
    return getMapFolders().find(folder => folder.id === id);
}

function getMapFolderPath(id) {

    const result = [];
    const visited = new Set();

    while (id && !visited.has(id)) {

        visited.add(id);

        const folder = getMapFolder(id);

        if (!folder) break;

        result.unshift(folder);

        id = folder.parentId || null;
    }

    return result;
}

function openMapFolder(id) {

    if (id && !getMapFolder(id)) return;

    currentMapFolderId = id;

    document.getElementById("mapSearchInput").value = "";

    renderPlaces();
}

document.getElementById("addMapFolderBtn")
    .addEventListener("click", () => {

        if (!familyData) {
            alert("Najpierw otwórz bazę.");
            return;
        }

        document.getElementById(
            "mapFolderForm"
        ).reset();

        document.getElementById(
            "mapFolderFormContainer"
        ).hidden = false;
    });

document.getElementById("cancelMapFolderBtn")
    .addEventListener("click", () => {

        document.getElementById(
            "mapFolderFormContainer"
        ).hidden = true;
    });

document.getElementById("mapFolderForm")
    .addEventListener("submit", async event => {

        event.preventDefault();

        if (!familyData) return;

        const name = document.getElementById(
            "mapFolderName"
        ).value.trim();

        if (!name) return;

        const duplicate = getMapFolders().some(folder =>
            (folder.parentId || null) === currentMapFolderId &&
            folder.name.toLocaleLowerCase("pl") ===
                name.toLocaleLowerCase("pl")
        );

        if (duplicate) {
            alert("Folder o tej nazwie już istnieje.");
            return;
        }

        const folder = {
            id: "MF_" + crypto.randomUUID(),
            name: name,
            parentId: currentMapFolderId
        };

        familyData.mapFolders.push(folder);

        try {

            await saveFamilyJSON();

            document.getElementById(
                "mapFolderFormContainer"
            ).hidden = true;

            renderPlaces();

        } catch (error) {

            familyData.mapFolders.pop();

            alert(error.message);
        }
    });
function renderMapBreadcrumbs() {

    const container = document.getElementById(
        "mapBreadcrumbs"
    );

    container.replaceChildren();

    const root = document.createElement("button");

    root.type = "button";
    root.textContent = "Mapy";

    root.addEventListener("click", () => {
        openMapFolder(null);
    });

    container.appendChild(root);

    getMapFolderPath(currentMapFolderId)
        .forEach(folder => {

            const separator = document.createElement("span");
            separator.textContent = " / ";

            const button = document.createElement("button");

            button.type = "button";
            button.textContent = folder.name;

            button.addEventListener("click", () => {
                openMapFolder(folder.id);
            });

            container.append(separator, button);
        });

    document.getElementById(
        "mapBackBtn"
    ).disabled = currentMapFolderId === null;
}

document.getElementById("mapBackBtn")
    .addEventListener("click", () => {

        if (!currentMapFolderId) return;

        const folder = getMapFolder(currentMapFolderId);

        openMapFolder(folder?.parentId || null);
    });

document.getElementById("mapSearchInput")
    .addEventListener("input", renderPlaces);
	// =====================================
// NOTATKI GENEALOGICZNE
// =====================================

let currentNoteFolderId = null;

function getNotes() {
    if (!familyData) return [];

    if (!Array.isArray(familyData.notes)) {
        familyData.notes = [];
    }

    return familyData.notes;
}

function getNoteFolders() {
    if (!familyData) return [];

    if (!Array.isArray(familyData.noteFolders)) {
        familyData.noteFolders = [];
    }

    return familyData.noteFolders;
}

function getNoteFolder(id) {
    return getNoteFolders().find(folder => folder.id === id);
}

function getNoteFolderPath(id) {
    const path = [];
    const visited = new Set();

    while (id && !visited.has(id)) {
        visited.add(id);

        const folder = getNoteFolder(id);
        if (!folder) break;

        path.unshift(folder);
        id = folder.parentId || null;
    }

    return path;
}

function openNoteFolder(id) {
    currentNoteFolderId = id;

    document.getElementById("noteSearchInput").value = "";

    renderNotes();
}

function renderNoteBreadcrumbs() {
    const container =
        document.getElementById("noteBreadcrumbs");

    container.replaceChildren();

    const root = document.createElement("button");
    root.type = "button";
    root.textContent = "Notatki";

    root.addEventListener("click", () => {
        openNoteFolder(null);
    });

    container.appendChild(root);

    getNoteFolderPath(currentNoteFolderId).forEach(folder => {
        const separator = document.createElement("span");
        separator.textContent = " / ";

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = folder.name;

        button.addEventListener("click", () => {
            openNoteFolder(folder.id);
        });

        container.append(separator, button);
    });

    document.getElementById("noteBackBtn").disabled =
        currentNoteFolderId === null;
}

// =====================================
// WYŚWIETLANIE FOLDERÓW I NOTATEK
// =====================================

function renderNotes() {
    const list = document.getElementById("notesList");

    list.replaceChildren();
    renderNoteBreadcrumbs();

    if (!familyData) return;

    const query = document.getElementById("noteSearchInput")
        .value.trim().toLocaleLowerCase("pl");

    const folders = getNoteFolders()
        .filter(folder =>
            (folder.parentId || null) === currentNoteFolderId
        )
        .filter(folder =>
            folder.name.toLocaleLowerCase("pl").includes(query)
        );

    folders.forEach(folder => {
        const tile = document.createElement("div");
        tile.className = "archive-tile archive-folder";
		// Otwieranie folderu notatek
		tile.addEventListener("click", (event) => {
			if (event.target.closest("button")) return;
			openNoteFolder(folder.id);
		});
		tile.tabIndex = 0;
		tile.setAttribute(
			"aria-label",
			"Otwórz folder " + folder.name
		);
		tile.addEventListener("keydown", (event) => {
			if (event.target !== tile) return;
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				openNoteFolder(folder.id);
			}
		});
        const icon = document.createElement("div");
        icon.className = "archive-icon";
        icon.textContent = "📁";

        const title = document.createElement("strong");
        title.textContent = folder.name;

        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";

        const rename = document.createElement("button");
        rename.type = "button";
        rename.textContent = "Zmień nazwę";
        rename.onclick = (event) => {
			event.stopPropagation();
			renameNoteFolder(folder.id);
		};
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Usuń";
        remove.onclick = (event) => {
			event.stopPropagation();
			deleteNoteFolder(folder.id);
		};
        actions.append(rename, remove);
        tile.append(icon, title, actions);
        list.appendChild(tile);
    });

    const notes = getNotes()
        .filter(note =>
            (note.folderId || null) === currentNoteFolderId
        )
        .filter(note =>
            (note.title || "").toLocaleLowerCase("pl").includes(query) ||
            (note.content || "").toLocaleLowerCase("pl").includes(query)
        );

    notes.forEach(note => {
        const tile = document.createElement("div");
        tile.className = "archive-tile";

        const icon = document.createElement("div");
        icon.className = "archive-icon";
        icon.textContent = "📝";

        const title = document.createElement("strong");
        title.textContent = note.title;

        const details = document.createElement("small");
        details.textContent =
            [note.date, note.category].filter(Boolean).join(" | ");

        const preview = document.createElement("p");
        preview.textContent =
            (note.content || "").slice(0, 150);

        const actions = document.createElement("div");
        actions.className = "archive-tile-actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Otwórz";
        edit.onclick = () => editNote(note.id);

        const move = document.createElement("button");
        move.type = "button";
        move.textContent = "Przenieś";
        move.onclick = () => moveNote(note.id);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Usuń";
        remove.onclick = () => deleteNote(note.id);
		const link = document.createElement("button");

		link.type = "button";
		link.textContent = "🔗 Osoby";

		link.addEventListener("click", () => {
			openMaterialLinks("note", note.id);
		});
        actions.append(edit, link, move, remove);
        tile.append(icon, title, details, preview, actions);
        list.appendChild(tile);
    });

    if (!folders.length && !notes.length) {
        const empty = document.createElement("p");
        empty.textContent = "Ten folder jest pusty.";
        list.appendChild(empty);
    }
}

// =====================================
// TWORZENIE FOLDERÓW
// =====================================

document.getElementById("addNoteFolderBtn")
    .addEventListener("click", () => {
        if (!familyData) {
            alert("Najpierw otwórz bazę.");
            return;
        }

        document.getElementById("noteFolderForm").reset();
        document.getElementById("noteFolderFormContainer").hidden = false;
    });

document.getElementById("cancelNoteFolderBtn")
    .addEventListener("click", () => {
        document.getElementById("noteFolderFormContainer").hidden = true;
    });

document.getElementById("noteFolderForm")
    .addEventListener("submit", async event => {
        event.preventDefault();

        const name = document.getElementById("noteFolderName")
            .value.trim();

        if (!name || !familyData) return;

        const folder = {
            id: "NF_" + crypto.randomUUID(),
            name,
            parentId: currentNoteFolderId
        };

        getNoteFolders().push(folder);

        try {
            await saveFamilyJSON();

            document.getElementById("noteFolderFormContainer").hidden = true;
            renderNotes();
        } catch (error) {
            familyData.noteFolders.pop();
            alert(error.message);
        }
    });

// =====================================
// EDYCJA FOLDERÓW
// =====================================

async function renameNoteFolder(id) {
    const folder = getNoteFolder(id);
    if (!folder) return;

    const name = prompt("Nowa nazwa folderu:", folder.name);
    if (name === null || !name.trim()) return;

    const previous = folder.name;
    folder.name = name.trim();

    try {
        await saveFamilyJSON();
        renderNotes();
    } catch (error) {
        folder.name = previous;
        alert(error.message);
    }
}

async function deleteNoteFolder(id) {
    const hasSubfolders = getNoteFolders().some(
        folder => folder.parentId === id
    );

    const hasNotes = getNotes().some(
        note => note.folderId === id
    );

    if (hasSubfolders || hasNotes) {
        alert("Folder nie jest pusty.");
        return;
    }

    if (!confirm("Usunąć folder?")) return;

    const previous = [...getNoteFolders()];

    familyData.noteFolders =
        getNoteFolders().filter(folder => folder.id !== id);

    try {
        await saveFamilyJSON();
        renderNotes();
    } catch (error) {
        familyData.noteFolders = previous;
        alert(error.message);
    }
}

// =====================================
// TWORZENIE I EDYCJA NOTATEK
// =====================================

document.getElementById("addNoteBtn")
    .addEventListener("click", () => {
        if (!familyData) {
            alert("Najpierw otwórz bazę.");
            return;
        }

        document.getElementById("noteForm").reset();
        document.getElementById("noteId").value = "";
        document.getElementById("noteFormTitle").textContent =
            "Nowa notatka";

        document.getElementById("noteFormContainer").hidden = false;
    });

function editNote(id) {
    const note = getNotes().find(item => item.id === id);
    if (!note) return;

    document.getElementById("noteId").value = note.id;
    document.getElementById("noteTitle").value = note.title || "";
    document.getElementById("noteDate").value = note.date || "";
    document.getElementById("noteCategory").value =
        note.category || "Inne";
    document.getElementById("noteContent").value = note.content || "";

    document.getElementById("noteFormTitle").textContent =
        "Edytuj notatkę";

    document.getElementById("noteFormContainer").hidden = false;
}

document.getElementById("cancelNoteBtn")
    .addEventListener("click", () => {
        document.getElementById("noteFormContainer").hidden = true;
    });

document.getElementById("noteForm")
    .addEventListener("submit", async event => {
        event.preventDefault();

        if (!familyData) return;

        const id = document.getElementById("noteId").value;

        const previous = structuredClone(getNotes());

        const note = {
            id: id || "N_" + crypto.randomUUID(),
            folderId: currentNoteFolderId,
            title: document.getElementById("noteTitle").value.trim(),
            date: document.getElementById("noteDate").value,
            category: document.getElementById("noteCategory").value,
            content: document.getElementById("noteContent").value
        };

        const index = getNotes().findIndex(item => item.id === id);

        if (index >= 0) {
            familyData.notes[index] = note;
        } else {
            getNotes().push(note);
        }

        try {
            await saveFamilyJSON();

            document.getElementById("noteFormContainer").hidden = true;
            renderNotes();
        } catch (error) {
            familyData.notes = previous;
            alert(error.message);
        }
    });

// =====================================
// USUWANIE I PRZENOSZENIE
// =====================================

async function deleteNote(id) {
    if (!confirm("Usunąć notatkę?")) return;
    const previous = [...getNotes()];
    familyData.notes = getNotes().filter(note => note.id !== id);
    try {
        await saveFamilyJSON();
        renderNotes();
    } catch (error) {
        familyData.notes = previous;
        alert(error.message);
    }
}
async function moveNote(id) {
    const note = getNotes().find(item => item.id === id);
    if (!note) return;
    const folders = getNoteFolders();
    const choices = [
        { id: null, label: "Notatki główne" },
        ...folders.map(folder => ({
            id: folder.id,
            label: [
                ...getNoteFolderPath(folder.parentId).map(f => f.name),
                folder.name
            ].join(" / ")
        }))
    ];
    const answer = prompt(
        "Wybierz numer folderu:\n" +
        choices.map((c, i) => `${i}: ${c.label}`).join("\n")
    );
    if (answer === null) return;
    const index = Number(answer);
    if (!Number.isInteger(index) || !choices[index]) {
        alert("Nieprawidłowy numer.");
        return;
    }
    const previous = note.folderId;
    note.folderId = choices[index].id;
    try {
        await saveFamilyJSON();
        renderNotes();
    } catch (error) {
        note.folderId = previous;
        alert(error.message);
    }
}

// =====================================
// NAWIGACJA
// =====================================

document.getElementById("noteBackBtn")
    .addEventListener("click", () => {
        if (!currentNoteFolderId) return;

        const folder = getNoteFolder(currentNoteFolderId);

        openNoteFolder(folder?.parentId || null);
    });

document.getElementById("noteSearchInput")
    .addEventListener("input", renderNotes);
	// =====================================
// POWIĄZANIA MATERIAŁÓW Z OSOBAMI
// =====================================

let activeMaterialType = null;
let activeMaterialId = null;

const materialCollections = {
    note: "notes",
    document: "documents",
    photo: "photoArchive",
    place: "places"
};

function getMaterialCollection(type) {

    if (!familyData) return [];

    const key = materialCollections[type];

    if (!key) return [];

    if (!Array.isArray(familyData[key])) {
        familyData[key] = [];
    }

    return familyData[key];
}

function getMaterial(type, id) {

    return getMaterialCollection(type)
        .find(item => item.id === id);
}

function getMaterialTitle(type, item) {

    if (type === "note") {
        return item.title || "Notatka";
    }

    return item.name || "Bez nazwy";
}

// =====================================
// OTWIERANIE OKNA
// =====================================

function openMaterialLinks(type, id) {

    if (!familyData) {
        alert("Najpierw otwórz bazę.");
        return;
    }
    const material = getMaterial(type, id);
    if (!material) return;
    activeMaterialType = type;
    activeMaterialId = id;
    document.getElementById(
        "materialLinksTitle"
    ).textContent = getMaterialTitle(type, material);
    document.getElementById(
        "materialPersonSearch"
    ).value = "";
    renderMaterialPersons();
    document.getElementById(
        "materialLinksModal"
    ).hidden = false;
}

// =====================================
// LISTA OSÓB
// =====================================

function renderMaterialPersons() {

    const list = document.getElementById(
        "materialPersonsList"
    );
    list.replaceChildren();
    const material = getMaterial(
        activeMaterialType,
        activeMaterialId
    );
    if (!material) return;
const selectedIds = selectedMaterialPersonIds;
    const query = document.getElementById(
        "materialPersonSearch"
    ).value.trim().toLocaleLowerCase("pl");
    const persons = [...getPersons()]
        .sort((a, b) =>
            getFullName(a).localeCompare(
                getFullName(b), "pl"
            )
        );
    persons.forEach(person => {
        const name = getFullName(person);
        if (
            !name.toLocaleLowerCase("pl").includes(query)
        ) {
            return;
        }
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = person.id;
        checkbox.checked = selectedIds.has(person.id);
		checkbox.addEventListener("change", () => {
			if (checkbox.checked) {
				selectedMaterialPersonIds.add(person.id);
			} else {
				selectedMaterialPersonIds.delete(person.id);
			}
		});
        const text = document.createElement("span");
        text.textContent = name;
        label.append(checkbox, text);
        list.appendChild(label);
    });
}

// =====================================
// ZAMYKANIE OKNA
// =====================================

function closeMaterialLinks() {

    document.getElementById(
        "materialLinksModal"
    ).hidden = true;
    activeMaterialType = null;
    activeMaterialId = null;
}
document.getElementById("closeMaterialLinks")
    .addEventListener("click", closeMaterialLinks);
document.getElementById("cancelMaterialLinks")
    .addEventListener("click", closeMaterialLinks);
document.getElementById("materialPersonSearch")
    .addEventListener("input", renderMaterialPersons);

// =====================================
// ZAPIS POWIĄZAŃ
// =====================================

document.getElementById("saveMaterialLinks")
    .addEventListener("click", async () => {
        const material = getMaterial(
            activeMaterialType,
            activeMaterialId
        );
        if (!material) return;
        const previous = [
            ...(material.personIds || [])
        ];
		const selected = [...selectedMaterialPersonIds];
        material.personIds = selected;
        try {
            await saveFamilyJSON();
            closeMaterialLinks();
            showSelectedPerson();
            alert("Powiązania zostały zapisane.");
        } catch (error) {
            material.personIds = previous;
            alert(
                "Błąd zapisu powiązań: " +
                error.message
            );
        }
    });
// =====================================
// GENEALOGIA - OSOBY I RELACJE
// =====================================

let selectedPersonId = null;
let relationshipSourcePersonId = null;
let pendingNewRelationship = null;
let treeRootPersonId = null;
let initialTreeRootId = null;
// =====================================
// ROZWIJANIE GAŁĘZI DRZEWA
// =====================================

const expandedParents = new Set();
const expandedSiblings = new Set();
// Rozwinięte gałęzie potomków
const expandedDescendants = new Set();
const expandedSpouses = new Set();
const treePersons =
    document.getElementById("treePersons");
const treeConnections =
    document.getElementById("treeConnections");
const personModal =
    document.getElementById("personModal");
const personForm =
    document.getElementById("personForm");

// =====================================
// POBIERANIE OSÓB
// =====================================

function getPersons() {

    if (!familyData) return [];

    if (!Array.isArray(familyData.persons)) {
        familyData.persons = [];
    }

    return familyData.persons;

}


// =====================================
// WYSZUKIWANIE OSOBY
// =====================================

function getPerson(id) {
    return getPersons().find(person => person.id === id);
}
// =====================================
// WYSZUKIWANIE DZIECI
// =====================================
function getChildren(personId) {
    return getPersons().filter(person =>
        person.fatherId === personId ||
        person.motherId === personId
    );
}

// =====================================
// WYSZUKIWANIE RODZEŃSTWA
// =====================================
function getSiblings(personId) {
    const person = getPerson(personId);
    if (!person) return [];
    return getPersons().filter(other => {
        if (other.id === personId) return false;
        const sameFather =
            person.fatherId &&
            other.fatherId === person.fatherId;
        const sameMother =
            person.motherId &&
            other.motherId === person.motherId;
        return sameFather || sameMother;
    });
}
// =====================================
// ROZWIJANIE I ZWIJANIE GAŁĘZI
// =====================================

function toggleTreeBranch(personId, type) {

    const card = Array.from(
        treePersons.querySelectorAll(".tree-person")
    ).find(element =>
        element.dataset.personId === personId
    );
    let oldX = null;
    let oldY = null;
    if (card) {
        const workspaceRect =
            treeWorkspace.getBoundingClientRect();
        const cardRect =
            card.getBoundingClientRect();
        oldX = cardRect.left - workspaceRect.left;
        oldY = cardRect.top - workspaceRect.top;
    }
const expanded =
    type === "parents"
        ? expandedParents
        : type === "descendants"
            ? expandedDescendants
            : type === "spouses"
                ? expandedSpouses
                : expandedSiblings;
    if (expanded.has(personId)) {
        expanded.delete(personId);
    } else {
        expanded.add(personId);
    }
    renderFamilyTree();
    // Zachowaj pozycję rozwijanej osoby
    requestAnimationFrame(() => {
        const newCard = Array.from(
            treePersons.querySelectorAll(".tree-person")
        ).find(element =>
            element.dataset.personId === personId
        );
        if (!newCard || oldX === null) {
            return;
        }
        const workspaceRect =
            treeWorkspace.getBoundingClientRect();
        const cardRect =
            newCard.getBoundingClientRect();
        const newX =
            cardRect.left - workspaceRect.left;
        const newY =
            cardRect.top - workspaceRect.top;
        treeWorkspace.scrollLeft +=
            newX - oldX;
        treeWorkspace.scrollTop +=
            newY - oldY;
    });
}
// =====================================
// WYSZUKIWANIE MAŁŻONKA
// =====================================
function getSpouse(personId) {
    const person = getPerson(personId);
    if (!person) return null;
    const spouseId = person.spouseIds?.[0];
    return spouseId ? getPerson(spouseId) : null;
}
// =====================================
// POBIERANIE WSZYSTKICH MAŁŻONKÓW
// =====================================
function getSpouses(personId) {

    const person = getPerson(personId);
    if (!person) return [];
    const spouseIds = new Set(person.spouseIds || []);
    // Uwzględnij również powiązania zapisane
    // tylko po stronie drugiej osoby.
    getPersons().forEach(other => {
        if (
            other.id !== personId &&
            other.spouseIds?.includes(personId)
        ) {
            spouseIds.add(other.id);
        }
    });
    spouseIds.delete(personId);
    return [...spouseIds]
        .map(id => getPerson(id))
        .filter(Boolean);
}
// =====================================
// PEŁNE NAZWISKO
// =====================================

function getFullName(person) {

    if (!person) return "";
    return [
        person.firstName,
        person.lastName
    ].filter(Boolean).join(" ");
}
// =====================================
// LISTA OSÓB
// =====================================
function renderPeopleList() {

    const list = document.getElementById("peopleList");
    const search = document.getElementById("peopleSearch");
    if (!list || !search) return;
    list.replaceChildren();
    const query = search.value
        .trim()
        .toLocaleLowerCase("pl");
    const persons = [...getPersons()]
        .sort((a, b) =>
            getFullName(a).localeCompare(
                getFullName(b), "pl"
            )
        );
    persons.forEach(person => {
        const fullName = getFullName(person);
        if (!fullName.toLocaleLowerCase("pl").includes(query)) {
            return;
        }
        const row = document.createElement("div");
        row.className = "people-row";
        const info = document.createElement("div");
        info.className = "people-row-info";
        const name = document.createElement("strong");
        name.textContent = fullName;
        const dates = document.createElement("small");
        dates.textContent =
            `${person.birth || "?"} - ${person.death || "?"}`;
        info.append(name, dates);
        const actions = document.createElement("div");
        actions.className = "people-row-actions";
		// =====================================
		// OTWIERANIE KRONIKI OSOBY
		// =====================================
		const kronikaButton = document.createElement("button");

		kronikaButton.type = "button";
		kronikaButton.textContent = "📰 Otwórz kronikę";

		kronikaButton.addEventListener("click", () => {
			otworzKronike(person.id);
		});
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edytuj";
        editButton.addEventListener("click", () => {
            openPersonForm(person.id);
        });
        const treeButton = document.createElement("button");
        treeButton.type = "button";
        treeButton.textContent = "Pokaż w drzewie";
        treeButton.addEventListener("click", () => {
            treeRootPersonId = person.id;
            selectedPersonId = person.id;
			
            expandedParents.clear();
            expandedSiblings.clear();
			expandedSpouses.clear();
			expandedDescendants.clear();
            expandedParents.add(person.id);
            document.getElementById("treeView").value =
                "ancestors";
            document.querySelector(
                '.menu-item[data-section="tree"]'
            ).click();
            renderFamilyTree();
            showSelectedPerson();
            requestAnimationFrame(() => {
                fitTreeToView();
            });
        });
        actions.append(
			kronikaButton,
			editButton,
			treeButton
		);
        row.append(info, actions);
        list.appendChild(row);
    });
}
document.getElementById("peopleSearch")
    .addEventListener("input", renderPeopleList);
document.getElementById("addPersonFromList")
    .addEventListener("click", () => {
        if (!familyData) {
            alert("Najpierw otwórz Family.json.");
            return;
        }
        openPersonForm();
    });
	// =====================================
// REDAKCJA KRONIKI - EDYTOR BLOKOWY
// =====================================
let aktualnaOsobaKroniki = null;
let edytowanyArtykulKroniki = null;
let kronikaBloki = [];
let kronikaObjectURLs = [];
let kronikaEditorURLs = [];
let aktywnyBlok = null;
let kronikaPreview = false;
function getKronikaArtykuly() {
    if (!familyData) return [];
    if (!Array.isArray(familyData.kronikaArtykuly)) familyData.kronikaArtykuly = [];
    return familyData.kronikaArtykuly;
}
function clearKronikaObjectURLs() {
    kronikaObjectURLs.forEach(url => URL.revokeObjectURL(url));
    kronikaObjectURLs = [];
}
function clearKronikaEditorURLs() {
    kronikaEditorURLs.forEach(url => URL.revokeObjectURL(url));
    kronikaEditorURLs = [];
}
function kronikaEl(id) { return document.getElementById(id); }
function kronikaTextBlock(type = 'text', html = '') {
    return {id: crypto.randomUUID(), type, html};
}
function kronikaLegacyBlocks(article) {
    if (Array.isArray(article.blocks)) return structuredClone(article.blocks);
    const blocks = [kronikaTextBlock('text', '')];
    blocks[0].html = (article.text || '').split('\n').map(line =>
        '<p>' + line.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</p>').join('');
    (article.photos || []).forEach(photo => blocks.push({
        id: photo.id || crypto.randomUUID(), type:'image', file:photo.file,
        caption:photo.caption || '', position:photo.position || 'center',
        width:photo.width || 40
    }));
    return blocks;
}
// Zachowujemy tylko bezpieczne znaczniki formatowania.
function kronikaCleanHTML(html) {
    const doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
    const allowed = new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','UL','OL','LI','BLOCKQUOTE','SPAN']);
    function clean(node) {
        if (node.nodeType === 3) return document.createTextNode(node.textContent);
        if (node.nodeType !== 1) return document.createDocumentFragment();
        const tag = allowed.has(node.tagName) ? node.tagName.toLowerCase() : 'span';
        const el = document.createElement(tag);
        if (['left','center','right','justify'].includes(node.style?.textAlign))
            el.style.textAlign = node.style.textAlign;
        [...node.childNodes].forEach(child => el.appendChild(clean(child)));
        return el;
    }
    const out = document.createElement('div');
    [...doc.body.firstElementChild.childNodes].forEach(n => out.appendChild(clean(n)));
    return out.innerHTML;
}
function kronikaSyncBlocks() {
    kronikaEl('kronikaBloki').querySelectorAll('[data-block-id]').forEach(row => {
        const block = kronikaBloki.find(b => b.id === row.dataset.blockId);
        if (!block) return;
        const editable = row.querySelector('[contenteditable]');
        if (editable) block.html = kronikaCleanHTML(editable.innerHTML);
        const caption = row.querySelector('.block-caption');
        if (caption) block.caption = caption.value;
        const width = row.querySelector('.block-width');
        if (width) block.width = Number(width.value);
        const position = row.querySelector('.block-position');
        if (position) block.position = position.value;
    });
}
async function kronikaImageURL(block, urls) {
    if (block.fileObject) {
        const url = URL.createObjectURL(block.fileObject); urls.push(url); return url;
    }
    if (!block.file || !genealogyFolder) return null;
    const folder = await genealogyFolder.getDirectoryHandle('Files');
    const handle = await folder.getFileHandle(block.file);
    const url = URL.createObjectURL(await handle.getFile()); urls.push(url); return url;
}
function kronikaButton(label, callback, title = '') {
    const b = document.createElement('button'); b.type = 'button';
    b.textContent = label; b.title = title || label;
    b.addEventListener('click', callback); return b;
}
async function kronikaRenderEditor() {
    clearKronikaEditorURLs();
    const container = kronikaEl('kronikaBloki'); container.replaceChildren();
    for (const block of kronikaBloki) {
        const row = document.createElement('div'); row.className = 'editor-block';
        row.dataset.blockId = block.id;
        const controls = document.createElement('div'); controls.className = 'block-controls';
        controls.append(
            kronikaButton('↑', () => kronikaMove(block.id,-1),'Przenieś wyżej'),
            kronikaButton('↓', () => kronikaMove(block.id,1),'Przenieś niżej'),
            kronikaButton('✕', () => kronikaRemove(block.id),'Usuń blok'));
        row.append(controls);
        if (block.type === 'image') {
            const figure = document.createElement('figure'); figure.className = 'kronika-zdjecie';
            figure.style.width = (block.width || 40) + '%';
            figure.style.marginLeft = block.position === 'right' || block.position === 'center' ? 'auto':'0';
            figure.style.marginRight = block.position === 'left' || block.position === 'center' ? 'auto':'0';
            const image = document.createElement('img'); image.alt = block.caption || 'Ilustracja';
            try { image.src = await kronikaImageURL(block,kronikaEditorURLs); }
            catch(e) { image.alt = 'Nie można wczytać zdjęcia'; }
            figure.append(image); row.append(figure);
            const options = document.createElement('div'); options.className = 'block-image-options';
            const caption = document.createElement('input'); caption.className = 'block-caption';
            caption.placeholder = 'Podpis fotografii'; caption.value = block.caption || '';
            const width = document.createElement('select'); width.className = 'block-width';
            [25,40,60,80,100].forEach(v => {const o = new Option(v+'%',v); width.add(o);});
            width.value = String(block.width || 40);
            const position = document.createElement('select'); position.className = 'block-position';
            [['left','Lewo'],['center','Środek'],['right','Prawo']].forEach(([v,t]) => position.add(new Option(t,v)));
            position.value = block.position || 'center';
            [width,position].forEach(el => el.addEventListener('change',() => {
                kronikaSyncBlocks();
                figure.style.width = block.width+'%';
                figure.style.marginLeft = block.position === 'left' ? '0':'auto';
                figure.style.marginRight = block.position === 'right' ? '0':'auto';
            }));
            options.append(caption,width,position); row.append(options);
        } else {
            const edit = document.createElement('div');
            edit.className = 'block-edit block-'+block.type;
            edit.contentEditable = 'true'; edit.setAttribute('role','textbox');
            edit.setAttribute('aria-label',block.type === 'heading' ? 'Nagłówek' : 'Treść bloku');
            edit.dataset.placeholder = block.type === 'heading' ? 'Wpisz nagłówek...' :
                block.type === 'quote' ? 'Wpisz cytat...' : 'Napisz akapit...';
            edit.innerHTML = kronikaCleanHTML(block.html || '');
            edit.style.fontSize = kronikaEl('kronikaRozmiar').value+'px';
            edit.addEventListener('focus',() => aktywnyBlok = edit);
            edit.addEventListener('input',() => block.html = kronikaCleanHTML(edit.innerHTML));
            edit.addEventListener('paste',event => {
                event.preventDefault();
                document.execCommand('insertText',false,event.clipboardData.getData('text/plain'));
            });
            row.append(edit);
        }
        container.append(row);
    }
}
function kronikaMove(id,delta) {
    kronikaSyncBlocks(); const i = kronikaBloki.findIndex(b=>b.id===id), j=i+delta;
    if (j<0 || j>=kronikaBloki.length) return;
    [kronikaBloki[i],kronikaBloki[j]] = [kronikaBloki[j],kronikaBloki[i]];
    kronikaRenderEditor();
}
function kronikaRemove(id) {
    if (!confirm('Usunąć ten blok z artykułu?')) return;
    kronikaSyncBlocks(); kronikaBloki = kronikaBloki.filter(b=>b.id!==id);
    kronikaRenderEditor();
}
function kronikaAdd(type) {
    kronikaSyncBlocks(); kronikaBloki.push(kronikaTextBlock(type));
    kronikaRenderEditor();
}
function otworzKronike(personId) {
    const person = getPerson(personId);
    if (!person) return alert('Nie znaleziono osoby.');
    aktualnaOsobaKroniki = personId;
    kronikaEl('kronikaOsoba').textContent = getFullName(person);
    kronikaEl('kronikaOverlay').style.display = 'block';
    anulujArtykul(); wyswietlKronike();
}
function zamknijKronike() {
    if (kronikaEl('kronikaEdytor').style.display !== 'none' &&
        !confirm('Zamknąć bez zapisywania zmian?')) return;
    anulujArtykul(); clearKronikaObjectURLs();
    kronikaEl('kronikaOverlay').style.display = 'none'; aktualnaOsobaKroniki = null;
}
function nowyArtykul() {
    edytowanyArtykulKroniki = null;
    kronikaEl('kronikaTytul').value = '';
    kronikaEl('kronikaRozmiar').value = '18';
    kronikaBloki = [kronikaTextBlock()];
    kronikaPreview = false;
    kronikaEl('kronikaEdytor').classList.remove('preview-mode');
    kronikaEl('kronikaEdytor').style.display = 'block';
    kronikaRenderEditor();
	kronikaEl('kronikaPodglad').textContent = '👁 Podgląd';
}
function anulujArtykul() {
    kronikaEl('kronikaEdytor').style.display = 'none';
    edytowanyArtykulKroniki = null; kronikaBloki = [];
    clearKronikaEditorURLs();
}
document.querySelectorAll('#kronikaEdytor [data-add]').forEach(b =>
    b.addEventListener('click',()=>kronikaAdd(b.dataset.add)));
document.querySelectorAll('#kronikaEdytor [data-format]').forEach(b => {
    b.addEventListener('mousedown',e=>e.preventDefault());
    b.addEventListener('click',()=>{
        if (!aktywnyBlok || !aktywnyBlok.isConnected) return;
        aktywnyBlok.focus(); document.execCommand(b.dataset.format,false,null);
    });
});
kronikaEl('kronikaRozmiar').addEventListener('change',()=>{
    kronikaEl('kronikaBloki').querySelectorAll('.block-edit').forEach(el=>
        el.style.fontSize=kronikaEl('kronikaRozmiar').value+'px');
});
kronikaEl('kronikaPodglad')?.addEventListener('click',()=>{
    kronikaSyncBlocks(); kronikaPreview = !kronikaPreview;
    kronikaEl('kronikaEdytor').classList.toggle('preview-mode',kronikaPreview);
    kronikaEl('kronikaPodglad').textContent = kronikaPreview ? 'Wróć do edycji' : 'Podgląd';
});
kronikaEl('kronikaDodajZdjecie').addEventListener('click',()=>kronikaEl('kronikaZdjecie').click());
kronikaEl('kronikaZdjecie').addEventListener('change',event=>{
    const file=event.target.files[0]; if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>25*1024*1024)
        return alert('Wybierz JPG, PNG lub WEBP do 25 MB.');
    kronikaSyncBlocks();
    kronikaBloki.push({id:crypto.randomUUID(),type:'image',fileObject:file,
        caption:'',position:'center',width:40});
    event.target.value=''; kronikaRenderEditor();
});
kronikaEl('kronikaZapisz').addEventListener('click',zapiszArtykul);
async function zapiszArtykul() {
    if (!familyData || !genealogyFolder || !aktualnaOsobaKroniki) return;
    kronikaSyncBlocks();
    const title=kronikaEl('kronikaTytul').value.trim();
    if (!title || !kronikaBloki.length) return alert('Wpisz tytuł i dodaj treść.');
    const button=kronikaEl('kronikaZapisz'); button.disabled=true;
    const uploaded=[];
    try {
        const blocks=[];
        for (const block of kronikaBloki) {
            const item={...block};
            if (item.fileObject) {
                item.file=await saveKronikaPhoto(item.fileObject);
                uploaded.push(item.file); delete item.fileObject;
            }
            blocks.push(item);
        }
        const articles=getKronikaArtykuly();
        const id=edytowanyArtykulKroniki || 'KA_'+crypto.randomUUID();
        const index=articles.findIndex(a=>a.id===id && a.personId===aktualnaOsobaKroniki);
        const previous=index>=0 ? articles[index] : null;
        const article={id,personId:aktualnaOsobaKroniki,title,
            fontSize:Number(kronikaEl('kronikaRozmiar').value),blocks,
            text:blocks.filter(b=>b.type!=='image').map(b=>
                new DOMParser().parseFromString(b.html,'text/html').body.textContent).join('\n'),
            photos:blocks.filter(b=>b.type==='image').map(b=>({id:b.id,file:b.file,
                caption:b.caption,position:b.position,width:b.width}))};
        if (index>=0) articles[index]=article; else articles.push(article);
        try {await saveFamilyJSON();}
        catch(error) {if(index>=0) articles[index]=previous; else articles.pop(); throw error;}
        anulujArtykul(); await wyswietlKronike(); alert('Artykuł zapisany.');
    } catch(error) {
        // Sprzątamy tylko nowe pliki, które nie zostały powiązane z zapisanym JSON.
        for (const name of uploaded) {
            try {const folder=await genealogyFolder.getDirectoryHandle('Files');
                await folder.removeEntry(name);} catch(e) {console.error(e);}
        }
        alert('Błąd zapisu: '+error.message);
    } finally {button.disabled=false;}
}
async function wyswietlKronike() {
    clearKronikaObjectURLs();
    const container=kronikaEl('kronikaArtykuly'); container.replaceChildren();
    if (!aktualnaOsobaKroniki) return;
    const articles=getKronikaArtykuly().filter(a=>a.personId===aktualnaOsobaKroniki);
    if (!articles.length) {container.textContent='Ta kronika nie zawiera jeszcze artykułów.';return;}
    for (const article of articles) {
        const section=document.createElement('section'); section.className='kronika-artykul';
        const heading=document.createElement('h3'); heading.textContent=article.title; section.append(heading);
        for (const block of kronikaLegacyBlocks(article)) {
            if (block.type==='image') {
                const figure=document.createElement('figure'); figure.className='kronika-zdjecie '+
                    (['left','center','right'].includes(block.position)?block.position:'center');
                figure.style.width=Math.max(10,Math.min(100,Number(block.width)||40))+'%';
                const img=document.createElement('img'); img.alt=block.caption||'Ilustracja';
                try {img.src=await kronikaImageURL(block,kronikaObjectURLs);}
                catch(e) {img.alt='Nie można wczytać fotografii';}
                const cap=document.createElement('figcaption'); cap.textContent=block.caption||'';
                figure.append(img,cap); section.append(figure);
            } else {
                const div=document.createElement('div'); div.className='kronika-tresc block-'+block.type;
                div.style.fontSize=Math.max(14,Math.min(28,Number(article.fontSize)||18))+'px';
                div.innerHTML=kronikaCleanHTML(block.html||''); section.append(div);
            }
        }
        const actions=document.createElement('div'); actions.className='kronika-artykul-akcje';
        actions.append(kronikaButton('Edytuj artykuł',()=>edytujArtykulKroniki(article.id)),
            kronikaButton('Usuń artykuł',()=>usunArtykulKroniki(article.id)));
        section.append(actions); container.append(section);
    }
}
function edytujArtykulKroniki(id) {
    const article=getKronikaArtykuly().find(a=>a.id===id && a.personId===aktualnaOsobaKroniki);
    if (!article) return;
    edytowanyArtykulKroniki=id; kronikaBloki=kronikaLegacyBlocks(article);
    kronikaEl('kronikaTytul').value=article.title;
    kronikaEl('kronikaRozmiar').value=String(article.fontSize||18);
    kronikaPreview=false; kronikaEl('kronikaEdytor').classList.remove('preview-mode');
    kronikaEl('kronikaEdytor').style.display='block'; kronikaRenderEditor();
	kronikaEl('kronikaPodglad').textContent = '👁 Podgląd';
    kronikaEl('kronikaEdytor').scrollIntoView({block:'start',behavior:'smooth'});
}
async function usunArtykulKroniki(id) {
    const articles=getKronikaArtykuly();
    const index=articles.findIndex(a=>a.id===id && a.personId===aktualnaOsobaKroniki);
    if(index<0 || !confirm('Usunąć artykuł?')) return;
    const removed=articles.splice(index,1)[0];
    try {await saveFamilyJSON(); await wyswietlKronike();}
    catch(e) {articles.splice(index,0,removed);alert('Błąd usuwania: '+e.message);}
}
// =====================================
// GENEROWANIE IDENTYFIKATORA
// =====================================

function generatePersonId() {
    return "P_" + crypto.randomUUID();
}

// =====================================
// WYPEŁNIANIE LIST RODZICÓW
// =====================================

function fillPersonSelect(selectId, currentId, selectedId = "") {

    const select = document.getElementById(selectId);
    select.replaceChildren();
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "-- Brak --";
    select.appendChild(empty);
    const persons = [...getPersons()].sort((a, b) =>
        getFullName(a).localeCompare(getFullName(b), "pl")
    );
    persons.forEach(person => {
        if (person.id === currentId) return;
        const option = document.createElement("option");
        option.value = person.id;
        option.textContent = getFullName(person);
        select.appendChild(option);
    });
    select.value = selectedId || "";
}
// =====================================
// OTWIERANIE FORMULARZA
// =====================================
let profilePhotoToRemove = false;
let additionalPhotosToRemove = new Set();

let personPhotoPreviewURL = null;

function clearPersonPhotoPreview() {
    if (personPhotoPreviewURL) {
        URL.revokeObjectURL(personPhotoPreviewURL);
        personPhotoPreviewURL = null;
    }
}
async function showProfilePhotoPreview(filename) {
    const preview =
        document.getElementById("profilePhotoPreview");
    const placeholder =
        document.getElementById("profilePhotoPlaceholder");
    clearPersonPhotoPreview();
    preview.hidden = true;
    preview.removeAttribute("src");
    placeholder.hidden = false;
    if (!filename) return;
    try {
        personPhotoPreviewURL =
            await getPersonPhotoURL(filename);
        if (personPhotoPreviewURL) {
            preview.src = personPhotoPreviewURL;
            preview.hidden = false;
            placeholder.hidden = true;
        }
    } catch (error) {
        console.error("Błąd zdjęcia:", error);
    }
}
document.getElementById("personProfilePhoto")
    .addEventListener("change", event => {

        const file = event.target.files[0];

        if (!file) return;

        clearPersonPhotoPreview();

        personPhotoPreviewURL = URL.createObjectURL(file);

        const preview =
            document.getElementById("profilePhotoPreview");

        preview.src = personPhotoPreviewURL;
        preview.hidden = false;

        document.getElementById(
            "profilePhotoPlaceholder"
        ).hidden = true;

        profilePhotoToRemove = false;
    });
	document.getElementById("removeProfilePhotoBtn")
    .addEventListener("click", () => {

        profilePhotoToRemove = true;

        document.getElementById(
            "personProfilePhoto"
        ).value = "";

        showProfilePhotoPreview(null);
    });
	let galleryObjectURLs = [];

function clearGalleryURLs() {

    galleryObjectURLs.forEach(url => {
        URL.revokeObjectURL(url);
    });

    galleryObjectURLs = [];
}

async function renderPersonPhotosGallery(person) {

    const gallery =
        document.getElementById("personPhotosGallery");

    gallery.replaceChildren();
    clearGalleryURLs();

    if (!person) return;

    const photos = person.photos || [];

    for (const filename of photos) {

        if (additionalPhotosToRemove.has(filename)) {
            continue;
        }

        const item = document.createElement("div");
        item.className = "person-gallery-item";

        const image = document.createElement("img");

        try {
            const url = await getPersonPhotoURL(filename);

            if (url) {
                galleryObjectURLs.push(url);
                image.src = url;
            }
        } catch (error) {
            console.error(error);
        }

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Usuń";

        removeButton.addEventListener("click", () => {

            additionalPhotosToRemove.add(filename);

            item.remove();
        });

        item.append(image, removeButton);
        gallery.appendChild(item);
    }
}
function openPersonForm(personId = null) {

    personForm.reset();
	profilePhotoToRemove = false;
	additionalPhotosToRemove.clear();

	clearPersonPhotoPreview();
	clearGalleryURLs();

	document.getElementById(
		"profilePhotoPreview"
	).hidden = true;

	document.getElementById(
		"profilePhotoPlaceholder"
	).hidden = false;
    const person = personId ? getPerson(personId) : null;
    document.getElementById("personId").value =
        person ? person.id : "";
    document.getElementById("personModalTitle").textContent =
        person ? "Edytuj osobę" : "Dodaj osobę";
    document.getElementById("deletePersonBtn").hidden = !person;
    if (person) {
        document.getElementById("personFirstName").value =
            person.firstName || "";
        document.getElementById("personLastName").value =
            person.lastName || "";
        document.getElementById("personMaidenName").value =
            person.maidenName || "";
        document.getElementById("personGender").value =
            person.gender || "U";
        document.getElementById("personBirth").value =
            person.birth || "";
        document.getElementById("personBirthPlace").value =
            person.birthPlace || "";
        document.getElementById("personDeath").value =
            person.death || "";
        document.getElementById("personDeathPlace").value =
            person.deathPlace || "";
        document.getElementById("personNotes").value =
            person.notes || "";
    }
    fillPersonSelect(
        "personFather",
        personId,
        person?.fatherId
    );
    fillPersonSelect(
        "personMother",
        personId,
        person?.motherId
    );
    fillPersonSelect(
        "personSpouse",
        personId,
        person?.spouseIds?.[0]
    );
	showProfilePhotoPreview(person?.profilePhoto || null);
	renderPersonPhotosGallery(person);
    personModal.hidden = false;
}

// =====================================
// ZAMYKANIE FORMULARZA
// =====================================

function closePersonForm() {
    personModal.hidden = true;
    pendingNewRelationship = null;
}

document.getElementById("closePersonModal")
    .addEventListener("click", closePersonForm);

document.getElementById("cancelPersonBtn")
    .addEventListener("click", closePersonForm);
	// =====================================
// SPRAWDZANIE RELACJI
// =====================================

function isAncestor(ancestorId, personId, visited = new Set()) {

    if (!personId || visited.has(personId)) {
        return false;
    }

    if (ancestorId === personId) {
        return true;
    }

    visited.add(personId);

    const person = getPerson(personId);

    if (!person) return false;

    return (
        isAncestor(
            ancestorId,
            person.fatherId,
            new Set(visited)
        ) ||
        isAncestor(
            ancestorId,
            person.motherId,
            new Set(visited)
        )
    );

}
// =====================================
// WALIDACJA RODZICÓW
// =====================================

function validateParents(personId, fatherId, motherId) {

    if (fatherId && fatherId === motherId) {

        alert("Ojciec i matka nie mogą być tą samą osobą.");

        return false;
    }

    for (const parentId of [fatherId, motherId]) {

        if (!parentId) continue;

        if (!getPerson(parentId)) {
            alert("Wybrany rodzic nie istnieje w bazie.");
            return false;
        }

        if (parentId === personId) {

            alert("Osoba nie może być własnym rodzicem.");

            return false;
        }

        if (isAncestor(personId, parentId)) {

            alert(
                "Nie można utworzyć relacji powodującej cykl genealogiczny."
            );

            return false;
        }

    }

    return true;

}
// =====================================
// ZAPISYWANIE OSOBY
// =====================================

personForm.addEventListener("submit", async event => {

    event.preventDefault();
    if (!familyData || !genealogyFolder) {
        alert("Najpierw otwórz bazę genealogiczną.");
        return;
    }

    const persons = getPersons();

    const existingId =
        document.getElementById("personId").value;

    const id = existingId || generatePersonId();

    const fatherId =
        document.getElementById("personFather").value;

    const motherId =
        document.getElementById("personMother").value;

    const spouseId =
        document.getElementById("personSpouse").value;

    if (!validateParents(id, fatherId, motherId)) {
        return;
    }

    if (spouseId && (spouseId === id || !getPerson(spouseId))) {
        alert("Nieprawidłowy małżonek.");
        return;
    }

    const previousPersons =
        JSON.parse(JSON.stringify(persons));

    const existing = getPerson(id);

    const person = {
        id: id,
        firstName:
            document.getElementById("personFirstName").value.trim(),
        lastName:
            document.getElementById("personLastName").value.trim(),
        maidenName:
            document.getElementById("personMaidenName").value.trim(),
        gender:
            document.getElementById("personGender").value,
        birth:
            document.getElementById("personBirth").value.trim(),
        birthPlace:
            document.getElementById("personBirthPlace").value.trim(),
        death:
            document.getElementById("personDeath").value.trim(),
        deathPlace:
            document.getElementById("personDeathPlace").value.trim(),
        fatherId: fatherId || null,
        motherId: motherId || null,
        spouseIds: spouseId ? [spouseId] : [],
		profilePhoto: existing?.profilePhoto || null,
		photos: Array.isArray(existing?.photos)
			? [...existing.photos]
			: [],
        notes:
            document.getElementById("personNotes").value.trim()
    };
	// =====================================
// AUTOMATYCZNE POWIĄZANIE NOWEJ OSOBY
// =====================================

if (!existing && pendingNewRelationship) {

    const relation = pendingNewRelationship;

    const source = getPerson(relation.sourceId);

    if (!source) {
        alert("Nie znaleziono osoby źródłowej.");
        return;
    }

    if (relation.type === "father") {

        if (!validateParents(
            source.id,
            id,
            source.motherId
        )) {
            return;
        }

    } else if (relation.type === "mother") {

        if (!validateParents(
            source.id,
            source.fatherId,
            id
        )) {
            return;
        }

    } else if (
        relation.type === "son" ||
        relation.type === "daughter"
    ) {

        if (source.gender === "M") {
            person.fatherId = source.id;
        }

        if (source.gender === "F") {
            person.motherId = source.id;
        }

    } else if (relation.type === "spouse") {

        person.spouseIds = [source.id];
    }
}
    if (existing) {

    Object.assign(existing, person);

} else {

    persons.push(person);

    if (pendingNewRelationship) {

        const relation = pendingNewRelationship;

        const source = getPerson(relation.sourceId);

        if (source) {

            if (relation.type === "father") {
                source.fatherId = id;
            }

            if (relation.type === "mother") {
                source.motherId = id;
            }

            if (relation.type === "spouse") {

                if (!Array.isArray(source.spouseIds)) {
                    source.spouseIds = [];
                }

                if (!source.spouseIds.includes(id)) {
                    source.spouseIds.push(id);
                }
            }
        }
    }
}


    // Aktualizacja relacji małżeńskich po obu stronach.
    // Formularz obsługuje na razie jednego małżonka.

    for (const other of persons) {
        if (other.id === id) continue;
        if (!Array.isArray(other.spouseIds)) {
            other.spouseIds = [];
        }
        other.spouseIds = other.spouseIds.filter(
            spouse => spouse !== id
        );
        if (other.id === spouseId) {
            other.spouseIds.push(id);
        }
    }
	try {
		const profileFile =
			document.getElementById(
				"personProfilePhoto"
			).files[0];
		const additionalFiles =
			document.getElementById(
				"personAdditionalPhotos"
			).files;
		if (profilePhotoToRemove) {
			person.profilePhoto = null;
		}
		if (profileFile) {
			person.profilePhoto =
				await savePersonPhoto(profileFile, id);
		}
		person.photos = person.photos.filter(
			filename =>
				!additionalPhotosToRemove.has(filename)
		);
		for (const file of additionalFiles) {
			const filename =
				await savePersonPhoto(file, id);
			person.photos.push(filename);
		}
		// Przeniesienie zmian zdjęć do istniejącej osoby
		if (existing) {
			Object.assign(existing, person);
		}
		await saveFamilyJSON();
		const relation = pendingNewRelationship;
		pendingNewRelationship = null;
		selectedPersonId = relation
			? relation.sourceId
			: id;
		treeRootPersonId = selectedPersonId;
		if (relation) {
    if (
        relation.type === "father" ||
        relation.type === "mother"
    ) {
        expandedParents.add(relation.sourceId);
    }

    if (
        relation.type === "son" ||
        relation.type === "daughter"
    ) {
        expandedDescendants.add(relation.sourceId);
    }
}

closePersonForm();

refreshPersonViews();

requestAnimationFrame(() => {
    fitTreeToView();
});
	} catch (error) {
		familyData.persons = previousPersons;
		alert("Błąd zapisu osoby: " + error.message);
}
});
// =====================================
// OBLICZANIE UKŁADU DRZEWA
// =====================================

// =====================================
// WIDOCZNE OSOBY W DRZEWIE
// =====================================
function getVisibleTreePersons(rootId) {
    const visible = new Set();
    const visited = new Set();

    function visit(personId, generation) {
        if (!personId || generation >= TREE_GENERATIONS) {
            return;
        }
        const person = getPerson(personId);
        if (!person) return;
        visible.add(personId);
        if (visited.has(personId)) return;
        visited.add(personId);
        if (expandedSiblings.has(personId)) {
            getSiblings(personId).forEach(sibling => {
                visit(sibling.id, generation);
            });
        }
        if (expandedSpouses.has(personId)) {
            getSpouses(personId).forEach(spouse => {
                visit(spouse.id, generation);
            });
        }
        if (expandedParents.has(personId)) {
            visit(person.fatherId, generation + 1);
            visit(person.motherId, generation + 1);
        }
    }
    visit(rootId, 0);
    return visible;
}

// =====================================
// WYZNACZANIE POZYCJI
// =====================================
function refreshPersonViews() {
    renderPeopleList();
    renderFamilyTree();
    showSelectedPerson();
}
// =====================================
// DYNAMICZNY UKŁAD DRZEWA RODZINNEGO
// =====================================
function calculateTreeLayout(rootId) {
    const positions = new Map();
    const edges = [];
    const CARD_W = TREE_CARD_WIDTH;
    const CARD_H = TREE_CARD_HEIGHT;
    const GAP_X = 75;
    const GAP_Y = 110;
    const STEP_Y = CARD_H + GAP_Y;
    const START_X = 80;
    const START_Y = 80;
    const visible = new Set();
    const queue = [{ id: rootId, level: 0 }];
    const levels = new Map();
    function addPerson(id, level) {
        if (!id || !getPerson(id)) return;
        if (visible.has(id)) return;
        if (Math.abs(level) >= TREE_GENERATIONS) return;
        visible.add(id);
        levels.set(id, level);
        queue.push({ id, level });
    }
    visible.add(rootId);
    levels.set(rootId, 0);
    // Ustalenie wszystkich widocznych osób
    for (let i = 0; i < queue.length; i++) {
        const { id, level } = queue[i];
        const person = getPerson(id);
        if (!person) continue;
        if (expandedParents.has(id)) {
            addPerson(person.fatherId, level - 1);
            addPerson(person.motherId, level - 1);
        }
        if (expandedSiblings.has(id)) {
            getSiblings(id).forEach(sibling => {
                addPerson(sibling.id, level);
            });
        }
        if (expandedSpouses.has(id)) {
            getSpouses(id).forEach(spouse => {
                addPerson(spouse.id, level);
            });
        }
        if (expandedDescendants.has(id)) {
            getChildren(id).forEach(child => {
                addPerson(child.id, level + 1);
            });
        }
    }
    // Grupowanie według pokoleń
    const generations = new Map();
    visible.forEach(id => {
        const level = levels.get(id);
        if (!generations.has(level)) {
            generations.set(level, []);
        }
        generations.get(level).push(id);
    });
    // Utrzymanie małżonków obok siebie
    generations.forEach(ids => {
        ids.sort((a, b) => {
            const pa = getPerson(a);
            const pb = getPerson(b);
            const aSpouse = getSpouses(a)
                .some(p => visible.has(p.id));
            const bSpouse = getSpouses(b)
                .some(p => visible.has(p.id));
            if (aSpouse !== bSpouse) {
                return aSpouse ? -1 : 1;
            }
            return getFullName(pa).localeCompare(
                getFullName(pb),
                "pl"
            );
        });
    });
    const sortedLevels = [...generations.keys()]
        .sort((a, b) => a - b);
    const minLevel = Math.min(...sortedLevels);
    // Rozmieszczanie kart
    sortedLevels.forEach(level => {
        const ids = generations.get(level);
        const totalWidth =
            ids.length * CARD_W +
            Math.max(0, ids.length - 1) * GAP_X;
        let x = START_X;
        ids.forEach(id => {
            positions.set(id, {
                x,
                y: START_Y +
                   (level - minLevel) * STEP_Y,
                generation: level - minLevel
            });
            x += CARD_W + GAP_X;
        });
    });
    // Połączenia rodziców i dzieci
    visible.forEach(id => {
        const person = getPerson(id);
        if (!person) return;
        if (
            person.fatherId &&
            visible.has(person.fatherId)
        ) {
            edges.push({
                childId: id,
                parentId: person.fatherId,
                role: "father"
            });
        }
        if (
            person.motherId &&
            visible.has(person.motherId)
        ) {
            edges.push({
                childId: id,
                parentId: person.motherId,
                role: "mother"
            });
        }
    });
    // Połączenia małżonków
    const spouseEdges = new Set();
    visible.forEach(id => {
        getSpouses(id).forEach(spouse => {
            if (!visible.has(spouse.id)) return;
            const key = [id, spouse.id]
                .sort()
                .join("|");
            if (spouseEdges.has(key)) return;
            spouseEdges.add(key);
            edges.push({
                childId: id,
                parentId: spouse.id,
                role: "spouse"
            });
        });
    });
    return { positions, edges };
}
// =====================================
// UKŁAD POTOMKÓW
// =====================================

function calculateDescendantsLayout(rootId) {

    const positions = new Map();
    const edges = [];

    const CARD_W = TREE_CARD_WIDTH;
    const CARD_H = TREE_CARD_HEIGHT;

    const GAP_X = 45;
    const GAP_Y = 110;

    const START_X = 80;
    const START_Y = 80;

    const MAX_GENERATIONS = 12;

    const childrenMap = new Map();

    const visited = new Set();

    // Pobieranie dzieci konkretnej osoby
    function childrenOf(id) {

        if (!childrenMap.has(id)) {

            const children = getChildren(id)
                .filter(child => child.id !== id)
                .sort((a, b) =>
                    (a.birth || "").localeCompare(b.birth || "")
                );

            childrenMap.set(id, children);
        }

        return childrenMap.get(id);
    }

    // Budowanie struktury drzewa
    function buildNode(id, generation, ancestors = new Set()) {

        if (
            !getPerson(id) ||
            generation >= MAX_GENERATIONS ||
            ancestors.has(id) ||
            visited.has(id)
        ) {
            return null;
        }

        visited.add(id);

        const node = {
            id,
            generation,
            children: [],
            width: CARD_W
        };

        if (expandedDescendants.has(id)) {

            const nextAncestors = new Set(ancestors);
            nextAncestors.add(id);

            childrenOf(id).forEach(child => {

                const childNode = buildNode(
                    child.id,
                    generation + 1,
                    nextAncestors
                );

                if (childNode) {
                    node.children.push(childNode);
                }
            });
        }

        return node;
    }

    const root = buildNode(rootId, 0);

    if (!root) {
        return { positions, edges };
    }

    // Obliczanie szerokości gałęzi
    function calculateWidth(node) {

        if (!node.children.length) {
            node.width = CARD_W;
            return node.width;
        }

        let totalWidth = 0;

        node.children.forEach((child, index) => {

            totalWidth += calculateWidth(child);

            if (index > 0) {
                totalWidth += GAP_X;
            }
        });

        node.width = Math.max(CARD_W, totalWidth);

        return node.width;
    }

    calculateWidth(root);

    // Rozmieszczanie kart
    function placeNode(node, left) {

        const centerX = left + node.width / 2;

        const x = centerX - CARD_W / 2;

        const y = START_Y +
            node.generation * (CARD_H + GAP_Y);

        positions.set(node.id, {
            x,
            y,
            generation: node.generation
        });

        let childLeft = left;

        node.children.forEach(child => {

            placeNode(child, childLeft);

            edges.push({
                childId: child.id,
                parentId: node.id,
                role: "child"
            });

            childLeft += child.width + GAP_X;
        });
    }

    placeNode(root, START_X);

    return {
        positions,
        edges
    };
}
// =====================================
// ROZBUDOWANY WIDOK RODZINNY
// =====================================

function calculateFamilyLayout(rootId) {

    const positions = new Map();
    const edges = [];
    const root = getPerson(rootId);
    if (!root) {
        return { positions, edges };
    }
    const STEP_X = TREE_CARD_WIDTH + 65;
    const STEP_Y = TREE_CARD_HEIGHT + 115;
    const CENTER_X = 850;
    const CENTER_Y = 550;
    function addPerson(id, x, y, generation = 0) {
        if (!id || !getPerson(id)) return;
        if (!positions.has(id)) {
            positions.set(id, {
                x,
                y,
                generation
            });
        }
    }
    function addEdge(childId, parentId, role) {
        if (!childId || !parentId) return;
        if (!getPerson(childId) || !getPerson(parentId)) {
            return;
        }
        edges.push({
            childId,
            parentId,
            role
        });
    }
    // OSOBA CENTRALNA
    addPerson(
        rootId,
        CENTER_X,
        CENTER_Y,
        0
    );
    // MAŁŻONEK
    const spouse = getSpouse(rootId);
    if (spouse) {
        addPerson(
            spouse.id,
            CENTER_X + STEP_X,
            CENTER_Y,
            0
        );
    }
    // RODZEŃSTWO
    const siblings = getSiblings(rootId);
    siblings.forEach((person, index) => {
        addPerson(
            person.id,
            CENTER_X - STEP_X * (index + 1),
            CENTER_Y,
            0
        );
    });
    // RODZICE
    const parents = [
        root.fatherId,
        root.motherId
    ].filter(Boolean);
    parents.forEach((parentId, index) => {
        const x =
            CENTER_X +
            (index === 0 ? -STEP_X / 2 : STEP_X / 2);
        const y = CENTER_Y - STEP_Y;
        addPerson(parentId, x, y, 1);
        addEdge(
            rootId,
            parentId,
            index === 0 ? "father" : "mother"
        );
    });
    // DZIADKOWIE
    parents.forEach((parentId, parentIndex) => {
        const parent = getPerson(parentId);
        if (!parent) return;
        const grandparents = [
            parent.fatherId,
            parent.motherId
        ];
        grandparents.forEach((grandparentId, index) => {
            if (!grandparentId) return;
            const baseX =
                CENTER_X +
                (parentIndex === 0 ? -STEP_X : STEP_X);
            const x =
                baseX +
                (index === 0 ? -STEP_X / 2 : STEP_X / 2);
            const y =
                CENTER_Y - STEP_Y * 2;
            addPerson(
                grandparentId,
                x,
                y,
                2
            );
            addEdge(
                parentId,
                grandparentId,
                index === 0 ? "father" : "mother"
            );
        });
    });
    // DZIECI
    const children = getChildren(rootId);
    const childrenWidth =
        (children.length - 1) * STEP_X;
    children.forEach((child, index) => {
        const x =
            CENTER_X -
            childrenWidth / 2 +
            index * STEP_X;
        const y =
            CENTER_Y + STEP_Y;
        addPerson(
            child.id,
            x,
            y,
            1
        );
        addEdge(
            child.id,
            rootId,
            "child"
        );
        // WNUKI
        const grandchildren = getChildren(child.id);
        const grandchildrenWidth =
            (grandchildren.length - 1) * STEP_X;
        grandchildren.forEach((grandchild, childIndex) => {
            const grandchildX =
                x -
                grandchildrenWidth / 2 +
                childIndex * STEP_X;
            const grandchildY =
                CENTER_Y + STEP_Y * 2;
            addPerson(
                grandchild.id,
                grandchildX,
                grandchildY,
                2
            );
            addEdge(
                grandchild.id,
                child.id,
                "child"
            );
        });
    });
    return {
        positions,
        edges
    };
}
// =====================================
// RYSOWANIE DRZEWA
// =====================================

function renderFamilyTree() {
	treePhotoURLs.forEach(url => {
		URL.revokeObjectURL(url);
	});
	treePhotoURLs = [];
	treePersons.replaceChildren();
	treeConnections.replaceChildren();
    const persons = getPersons();
    if (persons.length === 0) {
        treePersons.textContent =
            "Brak osób. Kliknij + Dodaj osobę.";
        document.getElementById("personCount").textContent = 0;
        document.getElementById("generationCount").textContent = 0;
        return;
    }
	if (!getPerson(treeRootPersonId)) {
		treeRootPersonId = persons[0].id;
	}
	if (!getPerson(selectedPersonId)) {
		selectedPersonId = treeRootPersonId;
	}
	const view =
		document.getElementById("treeView").value;
	let layout;
	if (view === "family") {
		layout = calculateFamilyLayout(treeRootPersonId);
	} else if (view === "descendants") {
		layout = calculateDescendantsLayout(treeRootPersonId);
	} else {
		layout = calculateTreeLayout(treeRootPersonId);
	}
	const { positions, edges } = layout;
    const canvas = document.getElementById("treeCanvas");
    const positionValues = Array.from(positions.values());
	const maxX = Math.max(
		0,
		...positionValues.map(p => p.x)
	);
	const maxY = Math.max(
		0,
		...positionValues.map(p => p.y)
	);
	const width = Math.max(
		400,
		maxX + TREE_CARD_WIDTH + 150
	);
	const height = Math.max(
		400,
		maxY + TREE_CARD_HEIGHT + 150
	);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    treeConnections.setAttribute("width", width);
    treeConnections.setAttribute("height", height);
    treeConnections.setAttribute(
        "viewBox",
        `0 0 ${width} ${height}`
    );

    // =====================================
    // KARTY OSÓB
    // =====================================

    positions.forEach((position, personId) => {
        const person = getPerson(personId);
        if (!person) return;
        const card = document.createElement("div");
        card.className = "tree-person";
		card.dataset.personId = personId;
		const relationshipButton =
			document.createElement("button");
		relationshipButton.type = "button";
		relationshipButton.className = "tree-relationship-btn";
		relationshipButton.textContent = "⋯";
		relationshipButton.title = "Dodaj powiązanie rodzinne";
		relationshipButton.addEventListener("click", event => {
			event.stopPropagation();
			openRelationshipModal(personId);
		});
		card.appendChild(relationshipButton);
// =====================================
// PRZYCISK POKAZYWANIA MAŁŻONKA
// =====================================
if (
    view === "ancestors" &&
    getSpouses(personId).length > 0
) {
    const spouseButton =
        document.createElement("button");
    spouseButton.type = "button";
    spouseButton.className = "tree-spouse-btn";
    spouseButton.textContent = "♥";
    spouseButton.title =
        "Pokaż / ukryj małżonka";
    spouseButton.classList.toggle(
        "active",
        expandedSpouses.has(personId)
    );
    spouseButton.addEventListener(
        "click",
        event => {
            event.stopPropagation();

            toggleTreeBranch(
                personId,
                "spouses"
            );
        }
    );
    card.appendChild(spouseButton);
}
		// Wyróżnienie rodzeństwa rozwiniętego w drzewie
		const isSiblingCard =
			personId !== treeRootPersonId &&
			[...expandedSiblings].some(id =>
				getSiblings(id).some(sibling =>
					sibling.id === personId
				)
			);
		if (isSiblingCard && view === "ancestors") {
			card.classList.add("tree-person-sibling");
		}
        if (person.gender === "F") {
            card.classList.add("female");
        }
        if (personId === selectedPersonId) {
            card.classList.add("selected");
        }
		let cardX = position.x;
		let cardY = position.y;
		if (isSiblingCard && view === "ancestors") {
			// Wyśrodkowanie mniejszego kafelka
			// względem standardowego miejsca
			cardX += (TREE_CARD_WIDTH - 180) / 2;
			cardY += (TREE_CARD_HEIGHT - 76) / 2;
		}
		card.style.left = cardX + "px";
		card.style.top = cardY + "px";
        const avatar = document.createElement("div");
        avatar.className = "person-avatar";
        avatar.textContent =
            (person.firstName?.[0] || "") +
            (person.lastName?.[0] || "");
        const content = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = getFullName(person);
        const dates = document.createElement("p");
        dates.textContent =
            (person.birth || "?") +
            " - " +
            (person.death || "?");
        const place = document.createElement("small");
        place.textContent = person.birthPlace || "";
        content.append(name, dates, place);
        card.append(avatar, content);
		if (person.profilePhoto) {
			getPersonPhotoURL(person.profilePhoto)
				.then(url => {
					if (!url || !card.isConnected) {
						if (url) URL.revokeObjectURL(url);
						return;
					}
					treePhotoURLs.push(url);
					const image = document.createElement("img");
					image.src = url;
					image.alt = "";
					avatar.replaceChildren(image);
					image.addEventListener("load", () => {
						// URL zostaje aktywny podczas wyświetlania.
					});
				})
				.catch(error => {
					console.error(error);
				});
		}
		// =====================================
		// DZIECI W WIDOKU PRZODKÓW
		// =====================================
		if (view === "ancestors") {
			const children = getChildren(personId);
			if (children.length > 0) {
				const childrenButton =
					document.createElement("button");
				childrenButton.type = "button";
				childrenButton.className =
					"tree-expand-btn tree-expand-descendants";
				childrenButton.textContent =
					expandedDescendants.has(personId)
						? "−"
						: "+";
				childrenButton.title =
					"Pokaż / ukryj dzieci";
				childrenButton.addEventListener(
					"click",
					event => {
						event.stopPropagation();
						toggleTreeBranch(
							personId,
							"descendants"
						);
					}
				);
				card.appendChild(childrenButton);
			}
		}
// =====================================
// STRZAŁKI ROZWIJANIA DRZEWA
// =====================================
		if (view === "ancestors") {
			const hasParents =
				Boolean(person.fatherId || person.motherId);
			const hasSiblings =
				getSiblings(personId).length > 0;
			// STRZAŁKA RODZICÓW
			if (hasParents) {
				const parentsButton =
					document.createElement("button");
				parentsButton.type = "button";
				parentsButton.className =
					"tree-expand-btn tree-expand-parents";
				parentsButton.textContent =
					expandedParents.has(personId) ? "⌃" : "⌄";
				parentsButton.title =
					"Pokaż / ukryj rodziców";
				parentsButton.addEventListener("click", event => {
					event.stopPropagation();
					toggleTreeBranch(personId, "parents");
				});
				card.appendChild(parentsButton);
			}
			// STRZAŁKA RODZEŃSTWA
			if (hasSiblings) {
				const siblingsButton =
					document.createElement("button");
				siblingsButton.type = "button";
				siblingsButton.className =
					"tree-expand-btn tree-expand-siblings";
				siblingsButton.textContent =
					expandedSiblings.has(personId) ? "−" : "+";
				siblingsButton.title =
					"Pokaż / ukryj rodzeństwo";
				siblingsButton.addEventListener("click", event => {
					event.stopPropagation();
					toggleTreeBranch(personId, "siblings");
				});
				card.appendChild(siblingsButton);
			}
		}
// =====================================
// PRZYCISK ROZWIJANIA POTOMKÓW
// =====================================

if (view === "descendants") {
    const children = getChildren(personId);
    if (children.length > 0) {
        const descendantsButton =
            document.createElement("button");
        descendantsButton.type = "button";
        descendantsButton.className =
            "tree-expand-btn tree-expand-descendants";
        descendantsButton.textContent =
            expandedDescendants.has(personId)
                ? "−"
                : "+";
        descendantsButton.title =
            "Pokaż / ukryj potomków";
        descendantsButton.addEventListener(
            "click",
            event => {
                event.stopPropagation();
                toggleTreeBranch(
                    personId,
                    "descendants"
                );
            }
        );
        card.appendChild(descendantsButton);
    }
}
		// =====================================
		// WYBÓR OSOBY BEZ PRZEBUDOWY DRZEWA
		// =====================================
		card.addEventListener("click", () => {
			// Zapamiętaj wybraną osobę
			selectedPersonId = personId;
			// Usuń poprzednie zaznaczenie
			document.querySelectorAll(".tree-person")
				.forEach(item => {
					item.classList.remove("selected");
				});
			// Zaznacz klikniętą kartę
			card.classList.add("selected");
			// Zaktualizuj wyłącznie panel po prawej
			showSelectedPerson();
		});
        // Dwuklik otwiera edycję.
	card.addEventListener("dblclick", event => {
    if (event.target.closest("button")) return;
		treeRootPersonId = personId;
		selectedPersonId = personId;
		
		expandedParents.clear();
		expandedSiblings.clear();
		expandedDescendants.clear();
		expandedSpouses.clear();
		expandedParents.add(personId);
		expandedDescendants.add(personId);
		renderFamilyTree();
		showSelectedPerson();
		requestAnimationFrame(() => {
			fitTreeToView();
    });
});
        treePersons.appendChild(card);
    });
	
    // =====================================
    // LINIE RODZIC - DZIECKO
    // =====================================
const SVG_NS = "http://www.w3.org/2000/svg";
edges.forEach(edge => {
    const child = positions.get(edge.childId);
    const parent = positions.get(edge.parentId);
    if (!child || !parent) return;
	if (edge.role === "spouse") {
    const path = document.createElementNS(
        SVG_NS,
        "path"
    );
    const childIsLeft = child.x <= parent.x;
	const x1 = childIsLeft
		? child.x + TREE_CARD_WIDTH
		: child.x;
	const x2 = childIsLeft
		? parent.x
		: parent.x + TREE_CARD_WIDTH;
	const y1 = child.y + TREE_CARD_HEIGHT / 2;
	const y2 = parent.y + TREE_CARD_HEIGHT / 2;
		path.setAttribute(
			"d",
			`M ${x1} ${y1} L ${x2} ${y2}`
		);
		path.setAttribute(
			"class",
			"tree-line spouse"
		);
		treeConnections.appendChild(path);
		return;
	}
    let d;
    if (view === "family" || view === "descendants") {
        // Połączenia pionowe
        const childIsBelow = child.y > parent.y;
        const startX =
            child.x + TREE_CARD_WIDTH / 2;
        const startY = childIsBelow
            ? child.y
            : child.y + TREE_CARD_HEIGHT;
        const endX =
            parent.x + TREE_CARD_WIDTH / 2;
        const endY = childIsBelow
            ? parent.y + TREE_CARD_HEIGHT
            : parent.y;
        const middleY = (startY + endY) / 2;
        d = [
            `M ${startX} ${startY}`,
            `L ${startX} ${middleY}`,
            `L ${endX} ${middleY}`,
            `L ${endX} ${endY}`
        ].join(" ");
		} else {
		// Połączenia rodziców i dzieci
		const childIsBelow = child.y > parent.y;
		const startX =
			child.x + TREE_CARD_WIDTH / 2;
		const startY = childIsBelow
			? child.y
			: child.y + TREE_CARD_HEIGHT;
		const endX =
			parent.x + TREE_CARD_WIDTH / 2;
		const endY = childIsBelow
			? parent.y + TREE_CARD_HEIGHT
			: parent.y;
			const middleY =
				(startY + endY) / 2;
			d = [
				`M ${startX} ${startY}`,
				`L ${startX} ${middleY}`,
				`L ${endX} ${middleY}`,
				`L ${endX} ${endY}`
			].join(" ");
		}
    const path = document.createElementNS(
        SVG_NS,
        "path"
    );
    path.setAttribute("d", d);
    path.setAttribute(
        "class",
        "tree-line " + edge.role
    );
    treeConnections.appendChild(path);
});
    // =====================================
    // LICZNIKI
    // =====================================
    document.getElementById("personCount").textContent =
        persons.length;
    document.getElementById("generationCount").textContent =
        Math.max(
            0,
            ...Array.from(positions.values()).map(
                position => position.generation + 1
            )
        );
		updateDatabasePermissions();
}
// =====================================
// SZCZEGÓŁY WYBRANEJ OSOBY
// =====================================

// =====================================
// MATERIAŁY POWIĄZANE Z OSOBĄ
// =====================================

function renderLinkedMaterials(personId) {

    const groups = [
        {
            type: "note",
            container: "linkedPersonNotes"
        },
        {
            type: "photo",
            container: "linkedPersonPhotos"
        },
        {
            type: "document",
            container: "linkedPersonDocuments"
        },
        {
            type: "place",
            container: "linkedPersonPlaces"
        }
    ];

    groups.forEach(group => {

        const container = document.getElementById(
            group.container
        );

        if (!container) return;

        container.replaceChildren();

        const materials = getMaterialCollection(group.type)
            .filter(item =>
                (item.personIds || []).includes(personId)
            );

        if (!materials.length) {
            container.textContent =
                "Brak powiązanych materiałów.";
            return;
        }

        materials.forEach(item => {

            const row = document.createElement("div");
            row.className = "linked-material-item";

            const title = document.createElement("strong");
            title.textContent =
                getMaterialTitle(group.type, item);

            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "Otwórz";

            button.addEventListener("click", () => {

                if (group.type === "note") {
                    document.querySelector(
                        '.menu-item[data-section="notes"]'
                    ).click();

                    openNoteFolder(item.folderId || null);
                    editNote(item.id);
                }

                if (group.type === "photo") {
                    openArchivePhoto(item);
                }

                if (group.type === "document") {
                    openArchiveDocument(item);
                }

                if (group.type === "place") {
                    document.querySelector(
                        '.menu-item[data-section="places"]'
                    ).click();

                    openMapInWorkshop(item);
                }
            });

            row.append(title, button);
            container.appendChild(row);
        });
    });
}
function showSelectedPerson() {

    const person = getPerson(selectedPersonId);
    if (!person) return;
	renderLinkedMaterials(person.id);
    const name = getFullName(person);
    const dates =
        (person.birth || "?") +
        " - " +
        (person.death || "?");
    document.getElementById("detailName").textContent =
        name;
    document.getElementById("detailDates").textContent =
        dates;
    document.getElementById("detailPlace").textContent =
        person.birthPlace || "";
    document.getElementById("detailAvatar").textContent =
        (person.firstName?.[0] || "") +
        (person.lastName?.[0] || "");
    document.getElementById("infoName").textContent =
        name;
    document.getElementById("infoBirth").textContent =
        person.birth || "";
    document.getElementById("infoDeath").textContent =
        person.death || "";
    document.getElementById("infoPlace").textContent =
        person.birthPlace || "";
		const detailAvatar =
    document.getElementById("detailAvatar");

	const requestId = ++detailPhotoRequestId;
	if (detailPhotoURL) {
		URL.revokeObjectURL(detailPhotoURL);
		detailPhotoURL = null;
	}
	if (person.profilePhoto) {
		getPersonPhotoURL(person.profilePhoto)
			.then(url => {
				if (!url) return;
				if (requestId !== detailPhotoRequestId) {
					URL.revokeObjectURL(url);
					return;
				}
				detailPhotoURL = url;
				const image = document.createElement("img");
				image.src = url;
				image.alt = "";
				detailAvatar.replaceChildren(image);
			})
			.catch(error => {
				console.error("Błąd zdjęcia:", error);
			});
	}
}
// =====================================
// USUWANIE OSOBY
// =====================================

document.getElementById("deletePersonBtn")
    .addEventListener("click", async () => {
        const id =
            document.getElementById("personId").value;
        const person = getPerson(id);
        if (!person) return;
        const confirmed = confirm(
            "Czy na pewno usunąć osobę: " +
            getFullName(person) +
            "?\n\nPowiązania rodzinne zostaną usunięte."
        );
        if (!confirmed) return;
        const previousPersons =
            JSON.parse(JSON.stringify(getPersons()));
        familyData.persons =
            familyData.persons.filter(p => p.id !== id);
        for (const other of familyData.persons) {
            if (other.fatherId === id) {
                other.fatherId = null;
            }
            if (other.motherId === id) {
                other.motherId = null;
            }
            other.spouseIds =
                (other.spouseIds || []).filter(
                    spouseId => spouseId !== id
                );
        }
        try {
            await saveFamilyJSON();
            selectedPersonId =
                familyData.persons[0]?.id || null;
            closePersonForm();
			renderFamilyTree();
			showSelectedPerson();
			renderPeopleList();
			requestAnimationFrame(() => {
    const position = calculateTreeLayout(
        treeRootPersonId
    ).positions.get(treeRootPersonId);
    if (!position) return;
    treeWorkspace.scrollLeft =
        position.x +
        TREE_CARD_WIDTH / 2 -
        treeWorkspace.clientWidth / 2;
    treeWorkspace.scrollTop =
        position.y +
        TREE_CARD_HEIGHT / 2 -
        treeWorkspace.clientHeight / 2;
});
        } catch (error) {
            familyData.persons = previousPersons;
            alert("Błąd usuwania: " + error.message);
        }
    });
	// =====================================
// AUTOMATYCZNE DOPASOWANIE MAPY
// =====================================

const mapResizeObserver = new ResizeObserver(() => {
    if (leafletMap) {
        leafletMap.invalidateSize();
    }
});
const historicalMapElement =
    document.getElementById("historicalMap");
if (historicalMapElement) {
    mapResizeObserver.observe(historicalMapElement);
}

// =====================================
// WCZYTYWANIE CZATU
// =====================================

async function loadChatDatabase() {

    if (!genealogyFolder) {
        throw new Error("Najpierw otwórz bazę.");
    }
    chatFileHandle =
        await genealogyFolder.getFileHandle("Chat.json");
    const file = await chatFileHandle.getFile();
    const text = await file.text();
    const data = JSON.parse(text);
    if (
        !Array.isArray(data.users) ||
        !Array.isArray(data.messages) ||
        !Array.isArray(data.conversations)
    ) {
        throw new Error("Nieprawidłowy format Chat.json");
    }
    chatData = data;
    renderChatUsers();
    renderChatMessages();
    chatStatusElement.textContent =
        "Czat gotowy. Wiadomości zapisują się w Chat.json.";
}

// =====================================
// LISTA UŻYTKOWNIKÓW
// =====================================

function renderChatUsers() {
    chatCurrentUserElement.replaceChildren();
    if (!chatData) return;
    chatData.users.forEach(user => {
        const option = document.createElement("option");
        option.value = user.id;
        option.textContent = user.name;
        chatCurrentUserElement.appendChild(option);
    });
}

// =====================================
// WYŚWIETLANIE WIADOMOŚCI
// =====================================

function renderChatMessages() {

    chatMessagesElement.replaceChildren();
    if (!chatData) return;
    const currentUserId = chatCurrentUserElement.value;
    const messages = chatData.messages
        .filter(message =>
            message.conversationId === "GENERAL"
        )
        .sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );
    messages.forEach(message => {
        const user = chatData.users.find(
            item => item.id === message.senderId
        );
        const wrapper = document.createElement("div");
        wrapper.className = "chat-message";
        if (message.senderId === currentUserId) {
            wrapper.classList.add("own");
        }
        const author = document.createElement("div");
        author.className = "chat-message-author";
        author.textContent = user?.name || "Nieznany użytkownik";
        const bubble = document.createElement("div");
        bubble.className = "chat-message-bubble";
        // textContent zabezpiecza przed wykonaniem HTML
        bubble.textContent = message.text;
        const time = document.createElement("div");
        time.className = "chat-message-time";
        time.textContent = new Date(
            message.createdAt
        ).toLocaleString("pl-PL");
        wrapper.append(author, bubble, time);
        chatMessagesElement.appendChild(wrapper);
    });
    chatMessagesElement.scrollTop =
        chatMessagesElement.scrollHeight;
}

// =====================================
// ZAPIS CHAT.JSON
// =====================================

async function saveChatDatabase() {
    if (!chatFileHandle || !chatData) {
        throw new Error("Baza czatu nie jest otwarta.");
    }
    const writable =
        await chatFileHandle.createWritable();
    try {
        await writable.write(
            JSON.stringify(chatData, null, 2)
        );
        await writable.close();
    } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
    }
}

// =====================================
// AUTOMATYCZNE DOPASOWANIE DRZEWA
// =====================================

let treeResizeTimer;
window.addEventListener("resize", () => {
    clearTimeout(treeResizeTimer);
    treeResizeTimer = setTimeout(() => {
        const treeSection =
            document.getElementById("tree");
        if (
            treeSection &&
            treeSection.classList.contains("active")
        ) {
            fitTreeToView();
        }
    }, 150);
});
// =====================================
// DYSKUSJE O FOTOGRAFIACH
// =====================================

let activePhotoDiscussionId = null;
let activePhotoDiscussionURL = null;
// =====================================
// SZKICOWNIK FOTOGRAFII - ZMIENNE
// =====================================

const photoSketchLayer =
    document.getElementById("photoSketchLayer");
const photoSketchVisible =
    document.getElementById("photoSketchVisible");
const photoSketchColor =
    document.getElementById("photoSketchColor");
let photoSketchMode = "move";
let photoSketchObjects = [];
let photoSketchStart = null;
let photoSketchPreview = null;
let photoSketchDrawing = false;
let photoSketchDirty = false;
const PHOTO_SVG_NS =
    "http://www.w3.org/2000/svg";

const PHOTO_SKETCH_SIZE = 1000;
const photoDiscussionOverlay =
    document.getElementById("photoDiscussionOverlay");
const photoDiscussionImage =
    document.getElementById("photoDiscussionImage");
const photoDiscussionUser =
    document.getElementById("photoDiscussionUser");
const photoDiscussionMessages =
    document.getElementById("photoDiscussionMessages");
const photoDiscussionForm =
    document.getElementById("photoDiscussionForm");
const photoDiscussionInput =
    document.getElementById("photoDiscussionInput");
const photoDiscussionStatus =
    document.getElementById("photoDiscussionStatus");
const photoDiscussionSend =
    document.getElementById("photoDiscussionSend");
// =====================================
// WYBÓR NARZĘDZIA
// =====================================

function setPhotoSketchMode(mode) {

    photoSketchMode = mode;
    photoSketchDrawing = false;
    photoSketchStart = null;
    if (photoSketchPreview) {
        photoSketchPreview.remove();
        photoSketchPreview = null;
    }
    const tools = {
        move: "photoToolMove",
        pen: "photoToolPen",
        circle: "photoToolCircle",
        arrow: "photoToolArrow",
        number: "photoToolNumber",
        text: "photoToolText"
    };
    Object.values(tools).forEach(id => {
        document.getElementById(id)
            .classList.remove("active");
    });
    document.getElementById(tools[mode])
        .classList.add("active");
    photoSketchLayer.classList.toggle(
        "drawing",
        mode !== "move" && photoSketchVisible.checked
    );
}

// OBSŁUGA PRZYCISKÓW

document.getElementById("photoToolMove")
    .addEventListener("click", () => {
        setPhotoSketchMode("move");
    });
document.getElementById("photoToolPen")
    .addEventListener("click", () => {
        setPhotoSketchMode("pen");
    });
document.getElementById("photoToolCircle")
    .addEventListener("click", () => {
        setPhotoSketchMode("circle");
    });
document.getElementById("photoToolArrow")
    .addEventListener("click", () => {
        setPhotoSketchMode("arrow");
    });
document.getElementById("photoToolNumber")
    .addEventListener("click", () => {
        setPhotoSketchMode("number");
    });
document.getElementById("photoToolText")
    .addEventListener("click", () => {
        setPhotoSketchMode("text");
    });
	
	// =====================================
// WSPÓŁRZĘDNE NA FOTOGRAFII
// =====================================

function getPhotoSketchPoint(event) {
    const rect =
        photoSketchLayer.getBoundingClientRect();
    const x =
        (event.clientX - rect.left) /
        rect.width * PHOTO_SKETCH_SIZE;
    const y =
        (event.clientY - rect.top) /
        rect.height * PHOTO_SKETCH_SIZE;
    return {
        x: Math.max(0, Math.min(1000, x)),
        y: Math.max(0, Math.min(1000, y))
    };
}
// =====================================
// OTWIERANIE FOTOGRAFII
// =====================================

function openPhotoDiscussion(photo, url) {
    if (activePhotoDiscussionURL) {
        URL.revokeObjectURL(activePhotoDiscussionURL);
    }
    activePhotoDiscussionURL = url;
    activePhotoDiscussionId = photo.id;
    photoDiscussionImage.src = url;
		// Wczytanie szkicu przypisanego do fotografii
	loadPhotoSketch(photo.id);
    document.getElementById(
        "photoDiscussionTitle"
    ).textContent = photo.name || "Fotografia";
    document.getElementById(
        "photoDiscussionDescription"
    ).textContent = photo.description || "";
    photoDiscussionOverlay.hidden = false;
	document.body.style.overflow = "hidden";
    renderPhotoDiscussionUsers();
    renderPhotoDiscussionMessages();
}
// =====================================
// TWORZENIE ELEMENTÓW SVG
// =====================================

function createPhotoSVGElement(tag, attributes = {}) {
    const element =
        document.createElementNS(PHOTO_SVG_NS, tag);
    Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, value);
    });
    return element;
}
function photoSketchMarkDirty() {
    photoSketchDirty = true;
    document.getElementById("photoSketchSave")
        .textContent = "💾 Zapisz *";
}
// =====================================
// RYSOWANIE POJEDYNCZEGO OZNACZENIA
// =====================================

function drawPhotoSketchObject(object) {
    let element;
    const color = object.color || "#ff3030";
    if (object.type === "circle") {
        const radius = Math.hypot(
            object.x2 - object.x,
            object.y2 - object.y
        );
        element = createPhotoSVGElement("circle", {
            cx: object.x,
            cy: object.y,
            r: radius,
            fill: "none",
            stroke: color,
            "stroke-width": 3
        });
    } else if (object.type === "arrow") {
        const angle = Math.atan2(
            object.y2 - object.y,
            object.x2 - object.x
        );
        const headLength = 22;
        const ax = object.x2 -
            headLength * Math.cos(angle - Math.PI / 6);
        const ay = object.y2 -
            headLength * Math.sin(angle - Math.PI / 6);
        const bx = object.x2 -
            headLength * Math.cos(angle + Math.PI / 6);
        const by = object.y2 -
            headLength * Math.sin(angle + Math.PI / 6);
        element = createPhotoSVGElement("path", {
            d: `
                M ${object.x} ${object.y}
                L ${object.x2} ${object.y2}
                M ${ax} ${ay}
                L ${object.x2} ${object.y2}
                L ${bx} ${by}
            `,
            fill: "none",
            stroke: color,
            "stroke-width": 3,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
        });
    } else if (object.type === "pen") {
        const points = object.points || [];
        element = createPhotoSVGElement("polyline", {
            points: points.map(p =>
                `${p.x},${p.y}`
            ).join(" "),
            fill: "none",
            stroke: color,
            "stroke-width": 3,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
        });
    } else if (
        object.type === "number" ||
        object.type === "text"
    ) {
        element = createPhotoSVGElement("text", {
            x: object.x,
            y: object.y,
            fill: color,
            "font-size": object.type === "number" ? 42 : 30
        });
        element.textContent = object.text || "";
    }
    return element || null;
}
// =====================================
// ROZPOCZĘCIE RYSOWANIA
// =====================================

photoSketchLayer.addEventListener(
    "pointerdown",
    event => {
        if (photoSketchMode === "move") return;
        if (!photoSketchVisible.checked) return;
        if (event.button !== 0) return;
        event.preventDefault();
        const point = getPhotoSketchPoint(event);

        // NUMER LUB TEKST

        if (
            photoSketchMode === "number" ||
            photoSketchMode === "text"
        ) {
            const defaultText =
                photoSketchMode === "number"
                    ? String(
                        photoSketchObjects.filter(
                            o => o.type === "number"
                        ).length + 1
                    )
                    : "";
            const text = prompt(
                "Wpisz oznaczenie:",
                defaultText
            );
            if (text === null || !text.trim()) return;
            photoSketchObjects.push({
                id: crypto.randomUUID(),
                type: photoSketchMode,
                x: point.x,
                y: point.y,
                text: text.trim().slice(0, 100),
                color: photoSketchColor.value
            });
            photoSketchMarkDirty();
            renderPhotoSketch();
            return;
        }
        photoSketchDrawing = true;
        photoSketchStart = point;
        photoSketchLayer.setPointerCapture(
            event.pointerId
        );
        photoSketchPreview = {
            id: crypto.randomUUID(),
            type: photoSketchMode,
            x: point.x,
            y: point.y,
            x2: point.x,
            y2: point.y,
            points: [point],
            color: photoSketchColor.value
        };
    }
);

// =====================================
// RYSOWANIE PODCZAS RUCHU MYSZY
// =====================================

photoSketchLayer.addEventListener(
    "pointermove",
    event => {
        if (!photoSketchDrawing) return;
        if (!photoSketchPreview) return;
        const point = getPhotoSketchPoint(event);
        if (photoSketchMode === "pen") {
            photoSketchPreview.points.push(point);
        } else {
            photoSketchPreview.x2 = point.x;
            photoSketchPreview.y2 = point.y;
        }
        renderPhotoSketch();
        const preview =
            drawPhotoSketchObject(photoSketchPreview);
        if (preview) {
            photoSketchLayer.appendChild(preview);
        }
    }
);

// =====================================
// ZAKOŃCZENIE RYSOWANIA
// =====================================

photoSketchLayer.addEventListener(
    "pointerup",
    event => {
        if (!photoSketchDrawing) return;
        photoSketchDrawing = false;
        if (photoSketchPreview) {
            const object = photoSketchPreview;
            const distance = Math.hypot(
                object.x2 - object.x,
                object.y2 - object.y
            );
            if (
                object.type === "pen" ||
                distance > 3
            ) {
                photoSketchObjects.push(object);
                photoSketchMarkDirty();
            }
        }
        photoSketchPreview = null;
        photoSketchStart = null;
        if (photoSketchLayer.hasPointerCapture(event.pointerId)) {
            photoSketchLayer.releasePointerCapture(event.pointerId);
        }
        renderPhotoSketch();
    }
);
// =====================================
// COFNIJ OSTATNIE OZNACZENIE
// =====================================

document.getElementById("photoSketchUndo")
    .addEventListener("click", () => {
        if (!photoSketchObjects.length) return;
        photoSketchObjects.pop();
        photoSketchMarkDirty();
        renderPhotoSketch();
    });
// ANULOWANIE RYSOWANIA

photoSketchLayer.addEventListener(
    "pointercancel",
    () => {
        photoSketchDrawing = false;
        photoSketchPreview = null;
        photoSketchStart = null;
        renderPhotoSketch();
    }
);
// =====================================
// WYCZYŚĆ SZKIC
// =====================================

document.getElementById("photoSketchClear")
    .addEventListener("click", () => {
        if (!photoSketchObjects.length) return;
        if (!confirm(
            "Usunąć wszystkie oznaczenia z fotografii?"
        )) {
            return;
        }
        photoSketchObjects = [];
        photoSketchMarkDirty();
        renderPhotoSketch();
    });
	// =====================================
// ZAPIS SZKICU FOTOGRAFII
// =====================================

async function savePhotoSketch() {

    if (!familyData || !activePhotoDiscussionId) {
        alert("Najpierw otwórz fotografię.");
        return;
    }
    const sketches = getPhotoSketches();
    const previous = structuredClone(sketches);
    const index = sketches.findIndex(
        item => item.photoId === activePhotoDiscussionId
    );
    const record = {
        photoId: activePhotoDiscussionId,
        objects: structuredClone(photoSketchObjects)
    };
    if (index >= 0) {
        sketches[index] = record;
    } else {
        sketches.push(record);
    }
    const button =
        document.getElementById("photoSketchSave");
    button.disabled = true;
    try {
        await saveFamilyJSON();
        photoSketchDirty = false;
        button.textContent = "💾 Zapisz";
        alert("Szkic fotografii został zapisany.");
    } catch (error) {
        familyData.photoSketches = previous;
        alert(
            "Błąd zapisu szkicu: " + error.message
        );
    } finally {
        button.disabled = false;
    }
}

document.getElementById("photoSketchSave")
    .addEventListener("click", savePhotoSketch);
	
	// =====================================
// WCZYTYWANIE SZKICU FOTOGRAFII
// =====================================

function loadPhotoSketch(photoId) {
    const record = getPhotoSketches().find(
        item => item.photoId === photoId
    );
    photoSketchObjects = record
        ? structuredClone(record.objects || [])
        : [];
    photoSketchDirty = false;
    document.getElementById("photoSketchSave")
        .textContent = "💾 Zapisz";
    photoSketchVisible.checked = true;
    photoSketchLayer.classList.remove(
        "sketch-hidden"
    );
    setPhotoSketchMode("move");
    renderPhotoSketch();
}
// =====================================
// BAZA SZKICÓW FOTOGRAFII
// =====================================

function getPhotoSketches() {
    if (!familyData) return [];
    if (!Array.isArray(familyData.photoSketches)) {
        familyData.photoSketches = [];
    }
    return familyData.photoSketches;
}
// =====================================
// POKAŻ / UKRYJ SZKIC
// =====================================

photoSketchVisible.addEventListener(
    "change",
    () => {
        const visible = photoSketchVisible.checked;
        photoSketchLayer.classList.toggle(
            "sketch-hidden",
            !visible
        );
        photoSketchLayer.classList.toggle(
            "drawing",
            visible && photoSketchMode !== "move"
        );
    }
);
// =====================================
// ODTWARZANIE CAŁEGO SZKICU
// =====================================

function renderPhotoSketch() {
    photoSketchLayer.replaceChildren();
    photoSketchObjects.forEach(object => {
        const element =
            drawPhotoSketchObject(object);
        if (element) {
            photoSketchLayer.appendChild(element);
        }
    });
}
// =====================================
// LISTA UŻYTKOWNIKÓW
// =====================================

function renderPhotoDiscussionUsers() {
    photoDiscussionUser.replaceChildren();
    if (!chatData) {
        photoDiscussionStatus.textContent =
            "Najpierw otwórz Chat.json.";
        return;
    }
    chatData.users.forEach(user => {
        const option = document.createElement("option");
        option.value = user.id;
        option.textContent = user.name;
        photoDiscussionUser.appendChild(option);
    });
    photoDiscussionUser.value =
        chatCurrentUserElement.value;
    photoDiscussionStatus.textContent =
        "Dyskusja o fotografii.";
}

// =====================================
// WYŚWIETLANIE WIADOMOŚCI
// =====================================

function renderPhotoDiscussionMessages() {
    photoDiscussionMessages.replaceChildren();
    if (!chatData || !activePhotoDiscussionId) return;
    const conversationId =
        "PHOTO_" + activePhotoDiscussionId;
    const messages = chatData.messages
        .filter(message =>
            message.conversationId === conversationId
        )
        .sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );
    messages.forEach(message => {
        const user = chatData.users.find(
            item => item.id === message.senderId
        );
        const wrapper = document.createElement("div");
        wrapper.className = "photo-discussion-message";
        if (message.senderId === photoDiscussionUser.value) {
            wrapper.classList.add("own");
        }
        const author = document.createElement("div");
        author.className = "photo-discussion-author";
        author.textContent =
            user?.name || "Nieznany użytkownik";
			// AWATAR UŻYTKOWNIKA

		const avatar = document.createElement("div");
		avatar.className = "photo-chat-avatar";
		const userName = user?.name || "?";
		avatar.textContent = userName
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map(part => part.charAt(0))
			.join("")
			.toUpperCase();
        const bubble = document.createElement("div");
        bubble.className = "photo-discussion-bubble";
        bubble.textContent = message.text;
        const time = document.createElement("div");
        time.className = "chat-message-time";
        time.textContent = new Date(
            message.createdAt
        ).toLocaleString("pl-PL");
        const messageContent = document.createElement("div");
		messageContent.className = "photo-chat-content";
		messageContent.append(author, bubble, time);
		wrapper.append(avatar, messageContent);
        photoDiscussionMessages.appendChild(wrapper);
    });
    photoDiscussionMessages.scrollTop =
        photoDiscussionMessages.scrollHeight;
}

// =====================================
// WYSYŁANIE WIADOMOŚCI
// =====================================

photoDiscussionForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!chatData || !activePhotoDiscussionId) {
        alert("Najpierw otwórz bazę czatu.");
        return;
    }
    const text = photoDiscussionInput.value.trim();
    if (!text) return;
    const senderId = photoDiscussionUser.value;
    if (!chatData.users.some(user => user.id === senderId)) {
        alert("Wybierz użytkownika.");
        return;
    }
    const message = {
        id: "MSG_" + crypto.randomUUID(),
        conversationId: "PHOTO_" + activePhotoDiscussionId,
        senderId: senderId,
        text: text,
        createdAt: new Date().toISOString()
    };
    photoDiscussionSend.disabled = true;
    chatData.messages.push(message);
    try {
        await saveChatDatabase();
        photoDiscussionInput.value = "";
        renderPhotoDiscussionMessages();
        photoDiscussionStatus.textContent =
            "Wiadomość została zapisana.";
    } catch (error) {
        chatData.messages.pop();
        alert("Błąd zapisu: " + error.message);
    } finally {
        photoDiscussionSend.disabled = false;
    }
});


// =====================================
// ZMIANA UŻYTKOWNIKA
// =====================================

photoDiscussionUser.addEventListener("change", () => {
    renderPhotoDiscussionMessages();
});

// =====================================
// ZAMYKANIE OKNA
// =====================================

function closePhotoDiscussion() {
		if (photoSketchDirty) {
		const close = confirm(
			"Szkic zawiera niezapisane zmiany. " +
			"Zamknąć bez zapisywania?"
		);
		if (!close) return;
	}
    photoDiscussionOverlay.hidden = true;
	document.body.style.overflow = "";
    photoDiscussionImage.removeAttribute("src");
    if (activePhotoDiscussionURL) {
        URL.revokeObjectURL(activePhotoDiscussionURL);
        activePhotoDiscussionURL = null;
    }
    activePhotoDiscussionId = null;
	photoSketchObjects = [];
	photoSketchDirty = false;
	photoSketchLayer.replaceChildren();
	setPhotoSketchMode("move");
}
// =====================================
// NOWA OSOBA Z OKNA POKREWIEŃSTWA
// =====================================

function startNewRelationshipPerson(sourceId, type) {

    const source = getPerson(sourceId);

    if (!source) {
        alert("Nie znaleziono osoby.");
        return;
    }

    const supportedTypes = [
        "father",
        "mother",
        "son",
        "daughter",
        "spouse"
    ];

    if (!supportedTypes.includes(type)) {
        alert(
            "Tworzenie nowej osoby dla tej relacji " +
            "nie jest jeszcze obsługiwane."
        );
        return;
    }

    pendingNewRelationship = {
        sourceId,
        type
    };

    closeRelationshipModal();

    openPersonForm();

    const genderField =
        document.getElementById("personGender");

    if (type === "father" || type === "son") {
        genderField.value = "M";
    }

    if (type === "mother" || type === "daughter") {
        genderField.value = "F";
    }

    if (type === "son" || type === "daughter") {

        if (source.gender === "M") {
            document.getElementById("personFather").value =
                sourceId;
        }

        if (source.gender === "F") {
            document.getElementById("personMother").value =
                sourceId;
        }
    }

    if (type === "spouse") {
        document.getElementById("personSpouse").value =
            sourceId;
    }
}
function openRelationshipModal(personId) {

    const person = getPerson(personId);

    if (!person) return;

    relationshipSourcePersonId = personId;

    const modal =
        document.getElementById("relationshipModal");

    const name =
        document.getElementById("relationshipPersonName");

	name.textContent =
		"Dodajesz powiązanie dla: " +
		(getFullName(person) || "Nieznana osoba");

    document.getElementById("relationshipType").value =
        "father";

    document.getElementById("relationshipMode").value =
        "new";

    document.getElementById("relationshipExistingBox").hidden =
        true;

    modal.hidden = false;
}
function closeRelationshipModal() {

		document.getElementById("relationshipModal").hidden = true;

		relationshipSourcePersonId = null;
	}

	document.getElementById("relationshipClose")
		.addEventListener("click", closeRelationshipModal);

	document.getElementById("relationshipCancel")
		.addEventListener("click", closeRelationshipModal);

	document.getElementById("relationshipMode")
		.addEventListener("change", function() {

			const existingBox =
				document.getElementById("relationshipExistingBox");

			existingBox.hidden = this.value !== "existing";

			if (this.value === "existing") {
				populateRelationshipPersons();
			}
    });
function populateRelationshipPersons() {

    const select =
        document.getElementById("relationshipExistingPerson");
    select.replaceChildren();
    const persons = [...getPersons()]
        .sort((a, b) =>
            getFullName(a).localeCompare(
                getFullName(b),
                "pl"
            )
        );
    persons.forEach(person => {
        if (person.id === relationshipSourcePersonId) {
            return;
        }
        const option = document.createElement("option");
        option.value = person.id;
        option.textContent =
            getFullName(person) || person.id;
        select.appendChild(option);
    });
}
// =====================================
// ŁĄCZENIE MAŁŻONKÓW
// =====================================

async function linkExistingSpouse(sourceId, targetId) {

    const source = getPerson(sourceId);
    const target = getPerson(targetId);
    if (!source || !target) {
        alert("Nie znaleziono osoby.");
        return;
    }
    if (sourceId === targetId) {
        alert("Nie można połączyć osoby z samą sobą.");
        return;
    }
    const oldSource = [...(source.spouseIds || [])];
    const oldTarget = [...(target.spouseIds || [])];
    if (!Array.isArray(source.spouseIds)) {
        source.spouseIds = [];
    }
    if (!Array.isArray(target.spouseIds)) {
        target.spouseIds = [];
    }
    if (!source.spouseIds.includes(targetId)) {
        source.spouseIds.push(targetId);
    }
    if (!target.spouseIds.includes(sourceId)) {
        target.spouseIds.push(sourceId);
    }
    try {
        await saveFamilyJSON();
        refreshPersonViews();
        closeRelationshipModal();
        alert("Małżonkowie zostali połączeni.");
    } catch (error) {
        source.spouseIds = oldSource;
        target.spouseIds = oldTarget;
        alert("Błąd zapisu: " + error.message);
    }
}
// =====================================
// ŁĄCZENIE RODZEŃSTWA
// =====================================

async function linkExistingSibling(sourceId, siblingId) {

    const source = getPerson(sourceId);
    const sibling = getPerson(siblingId);

    if (!source || !sibling || sourceId === siblingId) {
        alert("Nieprawidłowe osoby.");
        return;
    }

    const answer = prompt(
        "Wspólni rodzice:\n" +
        "1 - Ojciec i matka\n" +
        "2 - Tylko ojciec\n" +
        "3 - Tylko matka"
    );

    if (answer === null) return;

    if (!["1", "2", "3"].includes(answer.trim())) {
        alert("Wybierz 1, 2 lub 3.");
        return;
    }

    const fields =
        answer.trim() === "1"
            ? ["fatherId", "motherId"]
            : answer.trim() === "2"
                ? ["fatherId"]
                : ["motherId"];

    const previous = {
        fatherId: sibling.fatherId,
        motherId: sibling.motherId
    };

    for (const field of fields) {

        if (!source[field]) {
            alert(
                "Wybrana osoba nie ma przypisanego " +
                (field === "fatherId" ? "ojca." : "matki.")
            );
            return;
        }

        if (
            sibling[field] &&
            sibling[field] !== source[field]
        ) {

            if (!confirm(
                "Druga osoba ma już innego rodzica. " +
                "Czy zastąpić to powiązanie?"
            )) {
                return;
            }
        }
    }

    const fatherId = fields.includes("fatherId")
        ? source.fatherId
        : sibling.fatherId;

    const motherId = fields.includes("motherId")
        ? source.motherId
        : sibling.motherId;

    if (!validateParents(siblingId, fatherId, motherId)) {
        return;
    }

    sibling.fatherId = fatherId;
    sibling.motherId = motherId;

    try {

        await saveFamilyJSON();

        selectedPersonId = sourceId;
        treeRootPersonId = sourceId;

        expandedSiblings.add(sourceId);

        refreshPersonViews();
        closeRelationshipModal();

        requestAnimationFrame(fitTreeToView);

        alert("Rodzeństwo zostało połączone.");

    } catch (error) {

        sibling.fatherId = previous.fatherId;
        sibling.motherId = previous.motherId;

        alert("Błąd zapisu: " + error.message);
    }
}
// =====================================
// ŁĄCZENIE DZIECKA Z RODZICEM
// =====================================

async function linkExistingChild(sourceId, childId) {

    const parent = getPerson(sourceId);
    const child = getPerson(childId);

    if (!parent || !child) {
        alert("Nie znaleziono osoby.");
        return;
    }

    if (sourceId === childId) {
        alert("Osoba nie może być własnym dzieckiem.");
        return;
    }

    let field;

    if (parent.gender === "M") {
        field = "fatherId";
    } else if (parent.gender === "F") {
        field = "motherId";
    } else {

        const answer = prompt(
            "Wpisz rodzaj rodzica: ojciec lub matka"
        );

        if (answer === null) return;

        const normalized = answer.trim().toLowerCase();

        if (normalized === "ojciec") {
            field = "fatherId";
        } else if (normalized === "matka") {
            field = "motherId";
        } else {
            alert("Nieprawidłowy rodzaj rodzica.");
            return;
        }
    }

    const previousValue = child[field];

    const fatherId =
        field === "fatherId"
            ? sourceId
            : child.fatherId;

    const motherId =
        field === "motherId"
            ? sourceId
            : child.motherId;
    if (!validateParents(childId, fatherId, motherId)) {
        return;
    }
    if (previousValue && previousValue !== sourceId) {
        if (!confirm(
            "Dziecko ma już przypisanego rodzica. Zastąpić?"
        )) {
            return;
        }
    }
    child[field] = sourceId;
    try {
        await saveFamilyJSON();
        selectedPersonId = sourceId;
        treeRootPersonId = sourceId;
        expandedDescendants.add(sourceId);
        refreshPersonViews();
        closeRelationshipModal();
        requestAnimationFrame(fitTreeToView);
        alert("Dziecko zostało połączone z rodzicem.");
    } catch (error) {
        child[field] = previousValue;
        alert("Błąd zapisu: " + error.message);
    }
}
// =====================================
// ŁĄCZENIE ISTNIEJĄCEGO RODZICA
// =====================================

async function linkExistingParent(sourceId, parentId, type) {

    const source = getPerson(sourceId);
    const parent = getPerson(parentId);
    if (!source || !parent) {
        alert("Nie znaleziono wybranej osoby.");
        return;
    }
    if (sourceId === parentId) {
        alert("Osoba nie może być własnym rodzicem.");
        return;
    }
    const fatherId =
        type === "father"
            ? parentId
            : source.fatherId;
    const motherId =
        type === "mother"
            ? parentId
            : source.motherId;
    // Sprawdzenie poprawności genealogicznej
    if (!validateParents(sourceId, fatherId, motherId)) {
        return;
    }
    const field =
        type === "father"
            ? "fatherId"
            : "motherId";
    const previousValue = source[field];
    if (previousValue && previousValue !== parentId) {
        const confirmed = confirm(
            "Ta osoba ma już przypisanego rodzica. " +
            "Czy chcesz zastąpić istniejące powiązanie?"
        );
        if (!confirmed) return;
    }
    source[field] = parentId;
    try {
        await saveFamilyJSON();
        selectedPersonId = sourceId;
        treeRootPersonId = sourceId;
        expandedParents.add(sourceId);
        refreshPersonViews();
        closeRelationshipModal();
        requestAnimationFrame(() => {
            fitTreeToView();
        });
        alert("Powiązanie rodzinne zostało zapisane.");
    } catch (error) {
        source[field] = previousValue;
        alert(
            "Nie udało się zapisać powiązania: " +
            error.message
        );
    }
}
// =====================================
// ZATWIERDZANIE WYBORU POKREWIEŃSTWA
// =====================================

// =====================================
// OBSŁUGA PRZYCISKU DALEJ
// =====================================

document.getElementById("relationshipConfirm")
    .addEventListener("click", async function() {

        if (!familyData || !relationshipSourcePersonId) {
            alert("Najpierw wybierz osobę.");
            return;
        }

        const type =
            document.getElementById("relationshipType").value;

        const mode =
            document.getElementById("relationshipMode").value;

        if (mode === "new") {

			startNewRelationshipPerson(
				relationshipSourcePersonId,
				type
			);

			return;
		}

        const targetId =
            document.getElementById(
                "relationshipExistingPerson"
            ).value;

        if (!targetId) {
            alert("Wybierz osobę.");
            return;
        }

        this.disabled = true;

        try {

            if (type === "father" || type === "mother") {

                await linkExistingParent(
                    relationshipSourcePersonId,
                    targetId,
                    type
                );

            } else if (type === "son" || type === "daughter") {

                const child = getPerson(targetId);
                const expectedGender =
                    type === "son" ? "M" : "F";

                if (
                    child.gender !== "U" &&
                    child.gender !== expectedGender
                ) {
                    alert(
                        "Płeć wybranej osoby nie odpowiada " +
                        "wybranej relacji."
                    );
                    return;
                }

                await linkExistingChild(
                    relationshipSourcePersonId,
                    targetId
                );

            } else if (
                type === "brother" ||
                type === "sister"
            ) {

                const sibling = getPerson(targetId);
                const expectedGender =
                    type === "brother" ? "M" : "F";

                if (
                    sibling.gender !== "U" &&
                    sibling.gender !== expectedGender
                ) {
                    alert(
                        "Płeć wybranej osoby nie odpowiada " +
                        "wybranej relacji."
                    );
                    return;
                }

                await linkExistingSibling(
                    relationshipSourcePersonId,
                    targetId
                );

            } else if (type === "spouse") {

                await linkExistingSpouse(
                    relationshipSourcePersonId,
                    targetId
                );

            } else {

                alert(
                    "Ta relacja wymaga wskazania " +
                    "dodatkowych powiązań rodzinnych."
                );

            }

        } catch (error) {

            console.error(error);

            alert("Błąd: " + error.message);

        } finally {

            this.disabled = false;
        }
    });
	// =====================================
// PRACOWNIA MAP - PEŁNY EKRAN
// =====================================

const mapFullscreenBtn =
    document.getElementById("mapFullscreenBtn");
mapFullscreenBtn.addEventListener("click", async () => {
    const placesSection =
        document.getElementById("places");
    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
        } else {
            await placesSection.requestFullscreen();
        }
    } catch (error) {
        console.error(
            "Nie udało się włączyć pełnego ekranu:",
            error
        );
    }
});

document.addEventListener("fullscreenchange", () => {

    const fullscreen =
        document.fullscreenElement !== null;

    mapFullscreenBtn.textContent =
        fullscreen ? "⤢" : "⛶";

    mapFullscreenBtn.title =
        fullscreen
            ? "Wyłącz pełny ekran"
            : "Pełny ekran";

	setTimeout(() => {
		if (leafletMap) {
			leafletMap.invalidateSize();
		}
	}, 100);

	});

// =====================================
// USTAWIENIA APLIKACJI
// =====================================

const siteSettingsBtn =
    document.getElementById("siteSettingsBtn");

const siteSettingsModal =
    document.getElementById("siteSettingsModal");

const siteSettingsForm =
    document.getElementById("siteSettingsForm");

const siteTitle =
    document.getElementById("siteTitle");

const siteSubtitle =
    document.getElementById("siteSubtitle");

const settingsSiteTitle =
    document.getElementById("settingsSiteTitle");

const settingsSiteSubtitle =
    document.getElementById("settingsSiteSubtitle");

const SITE_SETTINGS_KEY = "genealogySiteSettings";

// =====================================
// WCZYTYWANIE USTAWIEŃ
// =====================================

function loadSiteSettings() {

    let settings = {};

    try {
        settings = JSON.parse(
            localStorage.getItem(SITE_SETTINGS_KEY) || "{}"
        ) || {};
    } catch (error) {
        console.warn("Nie można odczytać ustawień:", error);
    }

    siteTitle.textContent =
        settings.title || "Rodzina Turoń";

    siteSubtitle.textContent =
        settings.subtitle ?? "Historia naszej rodziny";
}

// =====================================
// OTWIERANIE OKNA
// =====================================

siteSettingsBtn.addEventListener("click", () => {

    settingsSiteTitle.value =
        siteTitle.textContent.trim();

    settingsSiteSubtitle.value =
        siteSubtitle.textContent.trim();

    siteSettingsModal.hidden = false;

    settingsSiteTitle.focus();

});

// =====================================
// ZAMYKANIE OKNA
// =====================================

function closeSiteSettingsModal() {
    siteSettingsModal.hidden = true;
}

document.getElementById("closeSiteSettings")
    .addEventListener("click", closeSiteSettingsModal);

document.getElementById("cancelSiteSettings")
    .addEventListener("click", closeSiteSettingsModal);

// =====================================
// ZAPISYWANIE USTAWIEŃ
// =====================================

siteSettingsForm.addEventListener("submit", event => {

    event.preventDefault();

    const title = settingsSiteTitle.value.trim();
    const subtitle = settingsSiteSubtitle.value.trim();

    if (!title) {
        alert("Nazwa strony nie może być pusta.");
        return;
    }

    const settings = {
        title: title,
        subtitle: subtitle
    };

    try {
        localStorage.setItem(
            SITE_SETTINGS_KEY,
            JSON.stringify(settings)
        );
    } catch (error) {
        alert("Nie udało się zapisać ustawień.");
        return;
    }

    siteTitle.textContent = title;
    siteSubtitle.textContent = subtitle;

    closeSiteSettingsModal();

});

// =====================================
// ZAMYKANIE KLAWISZEM ESC
// =====================================

document.addEventListener("keydown", event => {

    if (
        event.key === "Escape" &&
        !siteSettingsModal.hidden
    ) {
        closeSiteSettingsModal();
    }

});
function updateDatabasePermissions() {
    const readOnly = databaseMode === "drive";
    const selectors = [
        "#editPerson",
        "#addPersonFromList",
        "#addDocumentBtn",
        "#addArchivePhotoBtn",
        "#addPlaceBtn",
        "#addNoteBtn",
        ".tree-relationship-btn"
    ];
    selectors.forEach(selector => {
        document.querySelectorAll(selector)
            .forEach(element => {
                element.hidden = readOnly;
            });
    });
}
// =====================================
// INICJALIZACJA
// =====================================

loadSiteSettings();

document.getElementById("photoDiscussionClose")
    .addEventListener("click", closePhotoDiscussion);