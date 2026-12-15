//import { analyzeImageGen } from "./app.js";
//import { analyzeImageInt } from "./app.js";

//import { config } from "dotenv";

//import { GoogleGenAI, Type } from "https://esm.run/@google/genai";
//import { use } from "react";

//const apiKey = process.env.GEMINI_API_KEY; // Use the environment variable for the API key
let STORAGE_KEY = 'tally_chit_chats';

let chatSession = null;

const date = new Date();
const dayElement = document.getElementById("day-label");

let savedName = localStorage.getItem("userName");
const nameSpan = document.getElementById("name-span");
const nameInput = document.getElementById("name-input");
const saveNameButton = document.getElementById("save-name-button");

const today = new Date();
const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);

const streakNum = document.getElementById("streakNum");
const streak = localStorage.getItem('streak');
const lastVisited = localStorage.getItem('lastVisited');

const photoButton = document.getElementById("photo-button");
const typeButton = document.getElementById("type-button");

const photoPopupOverlay = document.querySelector(".photoPopupOverlay");
const imageInput = document.getElementById("imageInput");
const submitImageButton = document.getElementById("submitImageButton");
const closeImageButton = document.getElementById("closeImageButton");
const primaryTextInput = document.getElementById("primaryTextInput");
const primaryOutput = document.getElementById("primary-output");

const textPopupOverlay = document.querySelector(".textPopupOverlay");
const submitTextButton = document.getElementById("submitTextButton");
const closeTextButton = document.getElementById("closeTextButton");
const secondaryTextInput = document.getElementById("secondaryTextInput");
const secondaryOutput = document.getElementById("secondary-output");

const homeworkSection = document.getElementById("homeworkSection");
const challengesSec = document.getElementById("challenges");
const challengeGrid = document.getElementById('challenge-grid');

const searchInput = document.getElementById("search-input");
const searchResult = document.getElementById("search-result");
const searchIcon = document.getElementById("searchIcon");
const searchName = document.getElementById("searchName");

searchInput.value = '';

const challenges = {
    "addition": {
        "topic": "Addition",
        "icon": "➕",
    },

    "subtraction": {
        "topic": "Subtraction",
        "icon": "➖",
    },

    "multiplication": {
        "topic": "Multiplication",
        "icon": "✖️",
    },

    "division": {
        "topic": "Division",
        "icon": "➗",
    },

    "fractions": {
        "topic": "Fractions",
        "icon": "½",
    },

    "integers": {
        "topic": "Negative Numbers/Integers",
        "icon": "±",
    },

    "algebra": {
        "topic": "Algebra/Unknowns",
        "icon": "𝑥",
    },

    "counting": {
        "topic": "Place Value/Counting",
        "icon": "🔢",
    },

    "measurement": {
        "topic": "Measurement",
        "icon": "📏",
    },

    "time": {
        "topic": "Time",
        "icon": "🕒",
    },

    "money": {
        "topic": "Money",
        "icon": "💰",
    },

    "geometry": {
        "topic": "Shapes/Geometry",
        "icon": "🔺"
    },

    "data": {
        "topic": "Data/Graphs",
        "icon": "📊",
    },

    "patterns": {
        "topic": "Word Problems/Patterns",
        "icon": "🧩",
    },

    "other": {
        "topic" : "Other",
        "icon": "⭐",
    }
}

dayElement.textContent = date.toLocaleDateString("en-US", {weekday: "long"});
imageInput.value = "";
primaryTextInput.value = "";
secondaryTextInput.value = "";

if(savedName){
    nameSpan.textContent = `${savedName}!`;
}

nameInput.value = savedName || "";

nameInput.addEventListener("keydown", function(event){
    if(event.key === 'Enter'){
        event.preventDefault();
        saveNameButton.click();
    }
});

saveNameButton.addEventListener("click", function() {
    const enteredName = nameInput.value.trim();
    if (!enteredName) return;
    localStorage.setItem("userName", enteredName);
    nameSpan.textContent = `${enteredName}!`;
});

function loadStreak(){
    if(streak && lastVisited){
        if(lastVisited == yesterday){
            localStorage.setItem('streak', streak + 1)
            streakNum.innerHTML = streak;
            localStorage.setItem('lastVisited', today);
        }else{
            streakNum.innerHTML = streak;
            localStorage.setItem('lastVisited', today);
        }
    }else{
        localStorage.setItem('streak', 1);
        streakNum.innerHTML = streak;
        localStorage.setItem('lastVisited', date);
    }
}

function loadPreviousChats(){
    const storedData = localStorage.getItem(STORAGE_KEY);
    const dataObj = storedData ? JSON.parse(storedData) : {};

    const topLevelKeys = Object.keys(dataObj);
    const length = topLevelKeys.length;

    if(length == 0){
        console.log("No homework found.");
        homeworkSection.innerHTML = "<p>No homework found.</p>";
        return;
    }

    console.log("ther is homewokr");

    homeworkSection.innerHTML = "<h2>Today's homework</h2>";
    
    for(let i = 0; i < length; i++){
        const homeworkItem = document.createElement('div');
        const divParent = document.createElement('div');
        divParent.className = "homeworkItemDivParent";
        const iconDiv = document.createElement('div');
        iconDiv.className = "iconDiv";
        const infoDiv = document.createElement('div');
        infoDiv.className = "infoDiv";

        divParent.appendChild(iconDiv);
        divParent.appendChild(infoDiv);
        homeworkItem.appendChild(divParent);

        const chatId = topLevelKeys[i];
        const data = dataObj[chatId];

        const title = data.title;
        const solvedProblems = data.solvedProblems;
        const questionsCompleted = data.questionsCompleted;
        const totalQuestions = data.totalQuestions
        const currentProblem = data.currentProblem;

        homeworkItem.className = "homeworkItem";
        homeworkSection.appendChild(homeworkItem);

        infoDiv.innerHTML = chatId;
        infoDiv.innerHTML = `
                <p>${title}</p>
                <div>Worksheet * <span>${questionsCompleted}</span> of <span>${totalQuestions}</span> done</div>
        `;

        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-button';

        closeBtn.innerHTML = '✖️';
        closeBtn.innerHTML = '𝚡';
        closeBtn.innerHTML = '❌';
        
        homeworkItem.appendChild(closeBtn);

        const iconEl = document.createElement('div');
        iconEl.className = 'chat-icon';
        iconEl.innerHTML = data.icon || "⭐";
        iconDiv.appendChild(iconEl);

        const barContainer = document.createElement('div');
        barContainer.className = 'progress-bar-container';
        infoDiv.appendChild(barContainer);

        const barFill = document.createElement('div');
        barFill.className = 'progress-fill';
        barContainer.appendChild(barFill);

        barFill.style = `width: ${questionsCompleted / totalQuestions * 100}%`;

        divParent.addEventListener("click", () => {
            window.location.href = `chat.html?id=${chatId}`;
        });

        closeBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            const confirmDelete = confirm("Are you sure you want to delete this homework?");
            if (confirmDelete) {
                delete dataObj[chatId];
                localStorage.setItem(STORAGE_KEY, JSON.stringify(dataObj));
                homeworkSection.removeChild(homeworkItem);
            }
        });
    }
}

function loadChallengeBtns(){

    let randChallenges = [];

    for(let i = 0; i < 3; i++){
        const items = Object.values(challenges);
        const randTopic = items[Math.floor(Math.random() * items.length)];
        //console.log(`Random topic ${i + 1}: ${Object.values(randTopic)}`);
        randChallenges.push(randTopic);
        //console.log(randChallenges);

        for(let y = 0; y < randChallenges.length - 1; y++){
            if(randChallenges[y] == items[randChallenges.length - 1]){
                randChallenges[y] = items[Math.floor(Math.random() * items.length)];
            }else if(randChallenges[y] == randTopic){
                console.log(`duplicate index: ${y}`);
                randChallenges[y] = items[Math.floor(Math.random() * items.length)];
                console.log("duplicate rand challenge");
            }
        }

        const topicName = randChallenges[i].topic;
        const topicIcon = randTopic.icon;
        
        //console.log(topicName)
        //console.log(topicIcon);
        //console.log(randChallenges);
    }

    for(let i = 0; i < randChallenges.length; i++){
        const challengeCard = challengeGrid.children[i];
        const iconDiv = challengeCard.firstElementChild;
        //iconDiv.style = "align-items: center; justify-content: center; text-align: center;";

        const topicName = randChallenges[i].topic;
        const topicIcon = randChallenges[i].icon;
        
        //console.log(topicName)
        //console.log(topicIcon);
        //console.log(randChallenges);
        
        challengeCard.lastElementChild.innerHTML = topicName;
        iconDiv.firstElementChild.innerHTML = topicIcon;

        switch(i){

            case 0:
                challengeCard.style.background = "#CFF3E8";
                break;
            
            case 1:
                challengeCard.style.background = "#FFD9D2";
                break;

            case 2:
                challengeCard.style.background = "#FFEFC2";
                break;

            default:
                challengeCard.style.background = "#fff";
                break;
        }
    }
}

searchInput.addEventListener('keydown', (event) => {
    if(event.key === 'Enter' && !event.shiftKey){
        const searchTerm = searchInput.value.toLowerCase();
        const items = Object.values(challenges);
        const matchedItem = Object.hasOwn(challenges, searchTerm);
        console.log(`matchedItem: ${matchedItem}`);

        searchResult.style.display = "flex";
        //searchIconDiv.style = "align-items: center; justify-content: center; text-align: center;";
        if(matchedItem){
            const item = challenges[searchTerm];
            const matchedItems = {
                topic: item.topic,
                icon: item.icon
            };
            searchName.innerHTML = matchedItems.topic;
            searchName.parentElement = searchResult;
            searchIcon.innerHTML = matchedItems.icon;
        }else{
            searchName.innerHTML = searchTerm;
            searchIcon.innerHTML = "⭐";
        }
    }
});

searchInput.addEventListener('input', () => {
    const input = searchInput.value.toLowerCase();
    console.log(`search input: ${input}`);
    const key = Object.keys(challenges).find(name => name.startsWith(input));
    const items = Object.values(challenges);
    const value = key === undefined ? undefined : challenges[key];
    console.log(`matched value: ${key === undefined ? undefined : challenges[key].topic}`);
    searchResult.style.display = "flex";
    if(value !== undefined){
        searchName.innerHTML = value.topic;
        searchIcon.innerHTML = value.icon;
    }else{
        searchName.innerHTML = input;
        searchIcon.innerHTML = "⭐";
    }
});

document.addEventListener("DOMContentLoaded", function(){
    loadStreak();
    loadPreviousChats();
    loadChallengeBtns();
});

photoButton.addEventListener("click", () => {
    photoPopupOverlay.classList.add("show");
});

typeButton.addEventListener("click", () => {
    textPopupOverlay.classList.add("show");
});

function fileToGenerativePart(file){
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            // 1. Safety check added
            if (!reader.result) {
                reject("Failed to read file contents.");
                return;
            }

            // 2. Swapped split() for regex replace (Fixes the "Unable to process input image" crash)
            const base64DataString = reader.result.replace(/^data:image\/[a-z]+;base64,/, "");

            // 3. Added a console log so you can confirm it is working
            console.log("Base64 string preview:", base64DataString.substring(0, 30) + "...");

            resolve({
                inlineData: {
                    data: base64DataString,
                    mimeType: file.type
                }
            });
        };

        reader.onerror = () => reject("File Reading Error. Please try again.");
        reader.readAsDataURL(file);
    });
}

async function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            // Remove: data:image/png;base64,
            const base64 = reader.result.split(",")[1];
            resolve(base64);
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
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

function newChatId() { return crypto.randomUUID(); }

submitImageButton.addEventListener("click", async (e) => {
    e.preventDefault();

    const rawFile = imageInput.files[0];
    const userQuestion = primaryTextInput.value.trim() || "Please help me break down this problem step-by-step.";

    if(imageInput.files.length === 0){
        alert("Please select an image file.");
        console.log("No image file selected.");
        primaryOutput.innerHTML = "Please select an image file.";
        return;
    }

    try {
        const imagePayload = await fileToBase64(rawFile);

        console.log(`Making formdata with image and question for fetch...`);

        const formData = new FormData();

        formData.append("file", rawFile);
        formData.append("prompt", userQuestion);

        console.log("Sending image and question to math tutor...");

        const response = await fetch("/api/chat", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const errorText = await response.text();

            console.error("Server Error:");
            console.error(errorText);

            throw new Error(errorText);
        }

        const rawdata = await response.json();
        console.log(`rawdata: ${rawdata}`);
        console.log(`rawdata.text: ${rawdata.text}`);
        const data = JSON.parse(rawdata.text);

        console.log(rawdata.uploadedFile);

        console.log(`Full Tally Response: ${data}`);

        primaryOutput.innerHTML = "Success! Converting response from JSON...";
        console.log("Success! Converting response from JSON...");
        
        sessionStorage.setItem('userQuestion', userQuestion);
        console.log(`Success! Stored question...`);
        primaryOutput.innerHTML = "Success! Stored question...";
        //console.log(`Success! Stored question: ${sessionStorage.getItem('userQuestion')}`);
        sessionStorage.setItem('intialTutorResponse', JSON.stringify(data));
        console.log(`Success! Stored response...`);
        primaryOutput.innerHTML = "Success! Stored response...";
        //console.log(`Success! Stored response: ${sessionStorage.getItem('intialTutorResponse')}`);
        
        console.log("Success! Stored question and response...");
        primaryOutput.innerHTML = "Success! Stored question and response...";
        console.log(`Attempting to store uploaded image and raw image...`);
        primaryOutput.innerHTML = "Attempting to store uploaded image and raw image...";

        try {
            console.log(`Success! Storing image...`);
            primaryOutput.innerHTML = "Success! Storing image...";
            //sessionStorage.setItem('userImage', JSON.stringify(uploadedFile));
            sessionStorage.setItem('rawUserImage', rawFile);
            //console.log(`Success! Stored image: ${sessionStorage.getItem('userImage')}`);
            console.log(`Success! Stored image...`);
            primaryOutput.innerHTML = "Success! Stored image...";
        } catch (error) {
            console.error(`Error storing image: ${error}`);
        }

        primaryOutput.innerHTML = "Success! Redirecting to chat...";
        console.log("Success! Redirecting to chat...");

        const history = [
            {
                role: "user",
                parts: 
            [
                { text: userQuestion },
                {
                    fileData: {
                        fileUri: rawdata.uploadedFile.uri,
                        mimeType: rawdata.uploadedFile.mimeType
                    }
                },
            ],
            },
            {
                role: "model",
                parts: [{ text: JSON.stringify(data) }]
            },
        ];

        const id = newChatId();
        const ICONS = ["➕", "➖", "✖️", "➗", "½", "±", "𝑥", "🔢", "📏", "🕒", "💰", "🔺", "📊", "🧩", "⭐"];
        const chatIcon = ICONS.includes(data.chatIcon) ? data.chatIcon : "⭐";

        saveChat({
            id,
            title: data.chatTitle,
            icon: chatIcon,
            history: history,
            solvedProblems: data.solvedProblems,
            questionsCompleted: data.questionsCompleted,
            totalQuestions: data.totalQuestions,
            currentProblem: data.currentProblem,
        });

        window.location.href = `chat.html?id=${id}`;
    } catch (error) {
        console.error(`Error occurred while communicating with Tally: ${error}`);
        primaryOutput.innerHTML = `Error occurred while communicating with Tally. ${error}`;
    }
});

submitTextButton.addEventListener("click", async (e) => {
    e.preventDefault();

    const userQuestion = secondaryTextInput.value.trim();

    if(!userQuestion){
        alert("Please enter a question.");
        console.log("No question entered.");
        secondaryOutput.innerHTML = "Please enter a question.";
        return;
    }

    if (messageText.length > 500) {
        console.error(
            "Message too long. Limit is 500 characters."
        );
        secondaryOutput.innerHTML = "Message too long. Limit is 500 characters.";
        return;
    }

    if(messageText.length < 2){
        console.error(
            "Message too short. Limit is at least 2 characters."
        );
        secondaryOutput.innerHTML = "Message too short. Limit is at least 2 characters.";
        return;
    }

    try {
        console.log("Sending question to math tutor...");

        const response = await fetch("/api/chattext", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt: userQuestion,
            })
        });

        if (!response.ok) {
            const errorText = await response.text();

            console.error("Server Error:");
            console.error(errorText);

            throw new Error(errorText);
        }

        const rawdata = await response.json();
        const data = JSON.parse(rawdata.text);

        console.log(`Full Tally Response: ${data}`);

        secondaryOutput.innerHTML = "Success! Converting response from JSON...";
        console.log("Success! Converting response from JSON...");

        sessionStorage.setItem('intialTutorResponse', JSON.stringify(data));
        sessionStorage.setItem('userQuestion', userQuestion);

        console.log("Success! Stored question and response...");
        secondaryOutput.innerHTML = "Success! Stored question and response...";

        secondaryOutput.innerHTML = "Success! Redirecting to chat...";

        const history = [
            {
                role: "user",
                parts: [{ text: userQuestion }],
            },
            {
                role: "model",
                parts: [{ text: JSON.stringify(data) }],
            },
        ];

        const id = newChatId();
        const ICONS = ["➕", "➖", "✖️", "➗", "½", "±", "𝑥", "🔢", "📏", "🕒", "💰", "🔺", "📊", "🧩", "⭐"];
        const chatIcon = ICONS.includes(data.chatIcon) ? data.chatIcon : "⭐";

        saveChat({
            id,
            title: data.chatTitle,
            icon: chatIcon,
            history: history,
            solvedProblems: data.solvedProblems,
            questionsCompleted: data.questionsCompleted,
            totalQuestions: data.totalQuestions,
            currentProblem: data.currentProblem,
        });

        window.location.href = `chat.html?id=${id}`;
    } catch (error) {
        console.error(`Error communicating with Tally: ${error}`);
        secondaryOutput.innerHTML = `Error occurred while communicating with Tally. ${error}`;
    }
});

challengesSec.addEventListener("click", async (e) => {
    e.preventDefault();

    const challenge = e.target.closest('.challenge-card');

    if(challenge){
        const topic = challenge.lastElementChild.innerHTML;
        console.log(`topic clicked: ${topic}`);
        try {
            console.log("Sending question to math tutor...");

            const response = await fetch("/api/challenge", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    topic: topic,
                })
            });

            if (!response.ok) {
                const errorText = await response.text();

                console.error("Server Error:");
                console.error(errorText);

                throw new Error(errorText);
            }

            const rawdata = await response.json();
            const data = JSON.parse(rawdata.text);
            const question = `Can you please help me on this topic please: ${topic}. Give me a few questions on ${topic} only a few questions, around 4-6 to practice.`

            console.log(`Full Tally Response: ${data}`);

            secondaryOutput.innerHTML = "Success! Converting response from JSON...";
            console.log("Success! Converting response from JSON...");

            sessionStorage.setItem('intialTutorResponse', JSON.stringify(data));
            //sessionStorage.setItem('userQuestion', userQuestion);

            console.log("Success! Stored question and response...");
            secondaryOutput.innerHTML = "Success! Stored question and response...";

            secondaryOutput.innerHTML = "Success! Redirecting to chat...";

            const history = [
                {
                    role: "user",
                    parts: [{ text: question }],
                },
                {
                    role: "model",
                    parts: [{ text: JSON.stringify(data) }],
                },
            ];

            const id = newChatId();
            const ICONS = ["➕", "➖", "✖️", "➗", "½", "±", "𝑥", "🔢", "📏", "🕒", "💰", "🔺", "📊", "🧩", "⭐"];
            const chatIcon = ICONS.includes(data.chatIcon) ? data.chatIcon : "⭐";
            
            saveChat({
                id,
                title: data.chatTitle,
                icon: chatIcon,
                history: history,
                solvedProblems: data.solvedProblems,
                questionsCompleted: data.questionsCompleted,
                totalQuestions: data.totalQuestions,
                currentProblem: data.currentProblem,
            });

            window.location.href = `chat.html?id=${id}`;
        } catch (error) {
            console.error(`Error communicating with Tally: ${error}`);
            secondaryOutput.innerHTML = `Error occurred while communicating with Tally. ${error}`;
        }
    }
});

closeImageButton.addEventListener("click", () => {
    photoPopupOverlay.classList.remove("show");
});

closeTextButton.addEventListener("click", () => {
    textPopupOverlay.classList.remove("show");
});
