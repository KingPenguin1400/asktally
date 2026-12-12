import { GoogleGenAI, Type } from 'https://esm.run/@google/genai';
import { marked } from 'https://esm.run/marked';
import DOMPurify from 'https://esm.run/dompurify';

//import { use } from 'react';

let STORAGE_KEY = 'tally_chit_chats';
let title;

const triggerMathJax = () => {
    if (window.MathJax && window.MathJax.typesetPromise) {
        // Force MathJax to scan the chatbox DOM element element specifically
        window.MathJax.typesetPromise([chatbox]).then(() => {
            console.log("MathJax typesetting ran successfully!");
        }).catch((err) => {
            console.error("MathJax typesetting failed:", err);
        });
    } else {
        // Keep checking until the network download finishes
        setTimeout(triggerMathJax, 50);
    }
};

const mathExtension = {
    name: 'math',
    level: 'inline',
    start(src) { return src.indexOf('$'); },
    tokenizer(src) {
        const match = /^(?:\$\$(.*?)\$\$|\$(.*?)\$)/.exec(src);
        if (match) {
            return {
                type: 'math',
                raw: match[0],
                text: match[1] || match[2],
                isBlock: match[0].startsWith('$$')
            };
        }
    },
    renderer(token) { return token.raw; }
};

marked.use({ extensions: [mathExtension] });

const renderMarkdown = (text) => DOMPurify.sanitize(marked.parse(String(text ?? '')));

function newChatId() { return crypto.randomUUID(); }

function addItemToStorage(key, newItem){
    const existingData = localStorage.getItem(key);
    const itemsArray = existingData ? JSON.parse(existingData) : [];

    itemsArray.push(newItem);

    localStorage.setItem(key, itemsArray);
}

function loadChats(key){
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
}

function saveChat(chat){
    const chats = loadChats(STORAGE_KEY);
    chats[chat.id] = { ...chats[chat.id], ...chat, updatedAt: Date.now()};
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    } catch (e) {
        console.error(`Could not save chats (storage full?): ${e}`);
    }
}

function deleteChat(id){
    const chats = loadChats(STORAGE_KEY);
    delete chats[id];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

let chatSession = null;
//let cleanHistory = null;
const chatbox = document.getElementById("tutorChatBox");

const chatTitleEl = document.getElementById("chatTitle");

const savedResponse = sessionStorage.getItem('intialTutorResponse');
const originalQuestion = sessionStorage.getItem('userQuestion');
const originalImage = sessionStorage.getItem('userImage') ? sessionStorage.getItem('userImage') : null;
const rawOriginalImage = sessionStorage.getItem('rawUserImage') ? sessionStorage.getItem('rawUserImage') : null;

let savedResponseData = null;
try { savedResponseData = JSON.parse(savedResponse); } catch (e) { console.warn(e); }

/*let originalImageData = null;
try { originalImageData = JSON.parse(originalImage); } catch (e) { console.warn(e); }*/

const originalImageData = originalImage ? JSON.parse(originalImage) : null;

const originalQuestionBox = document.getElementById('originalQuestionBox');
const chatInput = document.getElementById('chatInput');
const userQuestionSubmit = document.getElementById('userQuestionSubmit');

const returnButton = document.getElementById('return-button');
const completedEl = document.getElementById('completed-count');
const totalEl = document.getElementById('total-count');
const progressBarContainer = document.getElementById('progress-bar-container');
const fillEl = document.getElementById('progress-fill');

const suggestedArea = document.getElementById('suggested-area');

chatInput.value = "";

function updateProgressUI(data) {
    if(!completedEl) return;
    if(!totalEl) return;
    if(!fillEl) return;
    
    if(data.questionsCompleted !== data.totalQuestions){
        completedEl.textContent = data.questionsCompleted + 1;
    }else{
        completedEl.textContent = data.questionsCompleted;
    }
    totalEl.textContent = data.totalQuestions;

    progressBarContainer.innerHTML = "";
    for(let i = 0; i < data.totalQuestions; i++){
        const segment = document.createElement('div');
        const num = i + 1;
        const solved = data.solvedProblems || [];

        segment.className = 'progress-segment';
        segment.style.width = `${100 / data.totalQuestions}%`;
        //segment.style.backgroundColor = '#DCE4F7';
        progressBarContainer.appendChild(segment);

        /*
        // OLD WAY TO CHECK FOR SOLVED QUESTIONS
        if(i < data.questionsCompleted){
            segment.style.backgroundColor = '#4B5BFF';
        }*/

        if(solved.includes(num)){
            segment.style.backgroundColor = '#4B5BFF';
        }else if(num === data.currentProblem){
            segment.style.backgroundColor = '#FFC83D';
        }else{
            segment.style.backgroundColor = '#DCE4F7';
        }
    }

    /*
    ANOTHER OLD WAY
    if(fillEl) {
        const pct = (data.questionsCompleted / data.totalQuestions) * 100;
        fillEl.style.width = `${28}%`;
    }*/
}

function showSuggestedQuestions(data) {
    suggestedArea.innerHTML = "";

    const suggestedQuestions = data.suggestedQuestions ? data.suggestedQuestions : ["Give me a hint ng", "Can you explain that again? ng", "What should I do next? ng"];
    //console.log(suggestedQuestions);
    const length = suggestedQuestions.length;
    for(let i = 0; i < length; i++){
        const suggestedQuestionEl = document.createElement('button');
        suggestedArea.appendChild(suggestedQuestionEl);
        suggestedQuestionEl.className = "suggested-question";
        suggestedQuestionEl.innerHTML = suggestedQuestions[i];
    }
}

function appendMessageToUI(sender, data){
    let messageBubble = document.createElement('div');
    
    let cleantext = renderMarkdown(data.reply);
    
    if(sender === 'tutor'){
        messageBubble.innerHTML = `<strong>📐 Tutor:</strong> <br> ${cleantext}`;
        messageBubble.style = "width: fit-content";

        chatbox.appendChild(messageBubble);
    }else{
        let userMessageParent = document.createElement('div');
        userMessageParent.style.display = "flex";
        userMessageParent.style.flexDirection = "column";
        userMessageParent.style.alignItems = "flex-end";
        userMessageParent.style.margin = "20px";
        userMessageParent.style.gap = "12px";``
        userMessageParent.style.backgroundColor = "transparent";

        messageBubble.innerHTML = `<strong>👤 You:</strong> <br> ${cleantext}`;
        messageBubble.style.display = "flex";
        messageBubble.style.flexDirection = "column";
        messageBubble.style.margin = "20px";
        messageBubble.style.borderRadius = "20px 20px 6px 20px";
        //messageBubble.style.backgroundColor = "#2d96fb";
        messageBubble.style.backgroundColor = "#4B5BFF";
        messageBubble.style.color = "white";
        userMessageParent.appendChild(messageBubble);
        chatbox.appendChild(userMessageParent);
    }

    messageBubble.scrollIntoView({ behavior: "smooth" });
    messageBubble.style.width = "fit-content";
    messageBubble.style.boxSizing = "border-box";
    messageBubble.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.2)";

    chatbox.scrollTop = chatbox.scrollHeight;

    updateProgressUI(data);

    showSuggestedQuestions(data);

    triggerMathJax();
}

/*function displayOriginalImage(){
    const originalImage = document.createElement('img');
    originalQuestionBox.appendChild(originalImage);
    originalImage.alt = "Original image";
    originalImage.src = URL.createObjectURL(rawOriginalImage);

    originalImage.onload = () => {}

    originalImage.style.maxWidth = "100%";
    originalImage.style.height = "auto";
    console.log("Original image displayed.");
}*/

function restoreChat(chat){
    chatbox.innerHTML = '';
    
    /*const topLevelKeys = Object.keys(chat.history);
    const length = topLevelKeys.length;
    const lastObj = topLevelKeys[length - 1];
    const parts = lastObj[0];
    const data = parts[0];

    console.log(topLevelKeys);
    console.log(length);
    console.log(lastObj);
    console.log(parts);
    console.log(data);
    console.log(data.text);*/

    chat.history.forEach((entry) => {
        //const text = entry.parts[0].text;/*\]
        const text = entry.parts?.find((p) => typeof p.text === 'string')?.text;
        if(!text) return;
        if(entry.role === 'user'){
            const clean = text.replace(/^\[Worksheet state:.*?\]\s*/s, '');
            appendMessageToUI('user', { reply: clean });
        }else{
            let data;
            try { data = JSON.parse(text); } catch { data = { reply: text }; }
            if(typeof data.reply !== 'string') data = { ...data, reply: text };
            appendMessageToUI('tutor', data);
            updateProgressUI(data);
        }
    });

    /*chat.history.forEach(entry => {

        console.log(
            "RESTORE ENTRY:",
            entry
        );

        entry.parts.forEach(part => {
            console.log(
                "TEXT TYPE:",
                typeof part.text
            );
        });

    });*/

}

suggestedArea.addEventListener("click", (event) => {
    const suggested = event.target.closest('.suggested-question');

    if(suggested){
        const question = suggested.innerHTML;
        console.log(`Suggested question clicked: ${question}`);
        chatInput.value = question;
        userQuestionSubmit.click();

        //handleStudentReply(question);
    }
});

returnButton.addEventListener("click", () => {
    window.location.href = `index.html`;
})

document.addEventListener("DOMContentLoaded", () => {
    originalQuestionBox.innerHTML = '';

    const id = new URLSearchParams(window.location.search).get('id');
    const chat = loadChats(STORAGE_KEY)[id];

    //console.log(typeof chat.history[1].parts[0].text)
    const cleanHistory = chat.history.map((entry) => ({
        role: entry.role,
        parts: entry.parts.map((p) =>
            typeof p.text === 'object' ? { text: JSON.stringify(p.text) } : p
        ),
    }));

    chatbox.innerHTML = '';
    //originalQuestionBox.innerHTML = originalQuestionBox.innerHTML + marked.parse(originalQuestion);
    //appendMessageToUI('tutor', savedResponseData);

    if(!chat){
        console.log("Couldn't find that homework. Please go back and upload it again.");
        chatbox.textContent = "Couldn't find that homework. Please go back and upload it again.";
    }else{
        chatTitleEl.textContent = `📐 ${chat.title}`;

        restoreChat(chat);
    }

    if(chatSession){
        //STORAGE_KEY = chatSession[2][1][0].chatTitle; just didnt work ig
        //STORAGE_KEY = chatSession.history[1].parts[0].chatTitle; lol why did I make this so complicated
        //STORAGE_KEY = savedResponseData.chatTitle; it did work just wrong variable oops
        //title = savedResponseData.chatTitle; // initally i set the variable to output an integer by accident lmao i was wondering why it outputted '1'
        title = chat.title; //the other one was also wrong var again lol
        //chatTitleEl.textContent = title;
        //console.log(STORAGE_KEY); nope wrong var again
        //console.log(title);
    }
});

async function handleStudentReply(message){
    const messageText = message.trim();

    if (!messageText) {
        console.error(
            "Empty message blocked."
        );
        const loader = document.getElementById('tutor-loading-indicator');
        if (loader) loader.innerHTML = '<span style="color:red;">Empty message blocked. Please try again.</span>';
        return;
    }

    if (messageText.length > 500) {
        console.error(
            "Message too long. Limit is 500 characters."
        );
        const loader = document.getElementById('tutor-loading-indicator');
        if (loader) loader.innerHTML = '<span style="color:red;">Message too long. Limit is 500 characters. Please try again.</span>';
        return;
    }

    if(messageText.length < 2){
        console.error(
            "Message too short. Limit is at least 2 characters."
        );
        const loader = document.getElementById('tutor-loading-indicator');
        if (loader) loader.innerHTML = '<span style="color:red;">Message too short. Limit is at least 2 characters. Please try again.</span>';
        return;
    }

    const inputData = {"reply": messageText}; // Turn raw message input text into an object so it can be passed to appendMessageToUI
    //if(!messageText || !chatSession) return;

    appendMessageToUI('user', inputData);
    chatInput.value = '';

    const id = new URLSearchParams(window.location.search).get('id');
    const chat = loadChats(STORAGE_KEY)[id];

    const cleanHistory = chat.history.map((entry) => ({
        role: entry.role,
        parts: entry.parts.map((p) =>
            typeof p.text === 'object' ? { text: JSON.stringify(p.text) } : p
        ),
    }));

    const loadingBubble = document.createElement('div');
    loadingBubble.id = 'tutor-loading-indicator';
    loadingBubble.innerHTML = '<em>Tutor is thinking... 📝</em>';
    chatbox.appendChild(loadingBubble);
    chatbox.scrollTop = chatbox.scrollHeight;

    try{

        const response = await fetch("/api/send-message", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                history: cleanHistory,
                message: messageText
            })
        });

        if (!response.ok) {

            const errorText =
                await response.text();

            console.log(
                "Server Error Response:",
                errorText
            );

            throw new Error(errorText);
        }

        const rawdata = await response.json();
        const data = JSON.parse(rawdata.text);

        loadingBubble.remove();

        cleanHistory.push({
            role: 'user',
            parts: [{ text: messageText }]
        });

        cleanHistory.push({
            role: 'model',
            parts: [{ text: JSON.stringify(data) }],
        });

        appendMessageToUI('tutor', data);

        saveChat({
            id,
            history: cleanHistory,
            solvedProblems: data.solvedProblems,
            questionsCompleted: data.questionsCompleted,
            totalQuestions: data.totalQuestions,
            currentProblem: data.currentProblem,
        });
    } catch (error) {
        console.error("Error sending chat reply message:", error);
        const loader = document.getElementById('tutor-loading-indicator');
        if (loader) loader.innerHTML = '<span style="color:red;">Error getting tutor response. Please try again.</span>';
    }
}

chatInput.addEventListener('keydown', (event) => {
    if(event.key === 'Enter' && !event.shiftKey){
        event.preventDefault();
        userQuestionSubmit.click();
        console.log("Enter key clicked!");
    }
});

userQuestionSubmit.addEventListener('click', (e) => {
    e.preventDefault();
    handleStudentReply(chatInput.value);
    console.log("Button Pressed!");
});
