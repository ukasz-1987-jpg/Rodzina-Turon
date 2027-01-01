// =====================================
// FIREBASE - CZAT RODZINNY
// =====================================

import { initializeApp }
from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
}
from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    getFirestore,
    collection,
    doc,
    getDoc,
    addDoc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp
}
from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// =====================================
// TWOJA KONFIGURACJA
// =====================================

const firebaseConfig = {
    apiKey: "AIzaSyAZfOv16MfRsjEI3i7Z_g-EXq8Bj1PHpoI",
    authDomain: "rodzina-turon-2a56e.firebaseapp.com",
    projectId: "rodzina-turon-2a56e",
    appId: "1:31947137831:web:6c5150337e07fcab6cff02",
};

// =====================================
// INICJALIZACJA
// =====================================

const firebaseApp = initializeApp(firebaseConfig);

const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const provider = new GoogleAuthProvider();

const loginBtn =
    document.getElementById("firebaseLoginBtn");

const logoutBtn =
    document.getElementById("firebaseLogoutBtn");

const userStatus =
    document.getElementById("firebaseUserStatus");

const messagesContainer =
    document.getElementById("chatMessages");

const chatForm =
    document.getElementById("chatForm");

const chatInput =
    document.getElementById("chatMessageInput");

const chatSendButton =
    document.getElementById("chatSendButton");

const chatStatus =
    document.getElementById("chatStatus");

let currentUser = null;
let unsubscribeMessages = null;
let canChat = false;

// =====================================
// LOGOWANIE
// =====================================

loginBtn.addEventListener("click", async () => {
    try {
        await signInWithPopup(auth, provider);
    } catch (error) {
        console.error(error);
        alert("Błąd logowania: " + error.message);
    }
});

// =====================================
// WYLOGOWANIE
// =====================================

logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
});

// =====================================
// ZMIANA UŻYTKOWNIKA
// =====================================

onAuthStateChanged(auth, async user => {

    if (unsubscribeMessages) {
        unsubscribeMessages();
        unsubscribeMessages = null;
    }

    currentUser = null;
    canChat = false;

    messagesContainer.replaceChildren();

    loginBtn.hidden = Boolean(user);
    logoutBtn.hidden = !user;

    chatSendButton.disabled = true;
    chatInput.disabled = true;

    if (!user) {
        userStatus.textContent = "Niezalogowany";
        chatStatus.textContent =
            "Zaloguj się, aby korzystać z czatu.";
        return;
    }

    userStatus.textContent =
        user.displayName || user.email;

    try {
        const memberRef = doc(
            db,
            "familyMembers",
            user.uid
        );

        const memberSnap = await getDoc(memberRef);

        if (
            !memberSnap.exists() ||
            memberSnap.data().active !== true
        ) {
            chatStatus.textContent =
                "Twoje konto oczekuje na zatwierdzenie.";
            return;
        }

        currentUser = user;
        canChat = true;

        chatSendButton.disabled = false;
        chatInput.disabled = false;

        chatStatus.textContent =
            "Czat rodzinny jest aktywny.";

        startChatListener();

    } catch (error) {
        console.error(error);
        chatStatus.textContent =
            "Nie udało się sprawdzić uprawnień.";
    }
});

// =====================================
// ODCZYT WIADOMOŚCI NA ŻYWO
// =====================================

function startChatListener() {

    const messagesQuery = query(
        collection(db, "familyChat"),
        orderBy("createdAt", "desc"),
        limit(100)
    );

    unsubscribeMessages = onSnapshot(
        messagesQuery,
        snapshot => {

            messagesContainer.replaceChildren();

            const messages = snapshot.docs
                .map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }))
                .reverse();

            messages.forEach(message => {

                const wrapper =
                    document.createElement("div");

                wrapper.className = "chat-message";

                if (message.uid === currentUser?.uid) {
                    wrapper.classList.add("own");
                }

                const author =
                    document.createElement("div");

                author.className =
                    "chat-message-author";

                author.textContent =
                    message.name || "Użytkownik";

                const bubble =
                    document.createElement("div");

                bubble.className =
                    "chat-message-bubble";

                bubble.textContent =
                    message.text || "";

                const time =
                    document.createElement("div");

                time.className =
                    "chat-message-time";

                const date =
                    message.createdAt?.toDate?.();

                time.textContent = date
                    ? date.toLocaleString("pl-PL")
                    : "Wysyłanie...";

                wrapper.append(
                    author,
                    bubble,
                    time
                );

                messagesContainer.appendChild(wrapper);
            });

            messagesContainer.scrollTop =
                messagesContainer.scrollHeight;
        },
        error => {
            console.error(error);
            chatStatus.textContent =
                "Błąd odczytu wiadomości: " +
                error.message;
        }
    );
}

// =====================================
// WYSYŁANIE WIADOMOŚCI
// =====================================

chatForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!canChat || !currentUser) {
        return;
    }
    const text = chatInput.value.trim();

    if (!text || text.length > 2000) {
        return;
    }
    chatSendButton.disabled = true;

    try {

        await addDoc(
            collection(db, "familyChat"),
            {
                uid: currentUser.uid,
                name:
                    currentUser.displayName ||
                    currentUser.email ||
                    "Użytkownik",
                text,
                createdAt: serverTimestamp()
            }
        );

        chatInput.value = "";

    } catch (error) {

        console.error(error);

        chatStatus.textContent =
            "Nie udało się wysłać wiadomości.";

    } finally {

        chatSendButton.disabled = !canChat;
    }
});