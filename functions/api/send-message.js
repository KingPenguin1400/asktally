import { GoogleGenAI, Type } from "@google/genai";

export async function onRequestPost(context) {

    try {

        const body = await context.request.json();

        console.log(
            "=== BACKEND REQUEST ==="
        );

        console.log(
            "Message:",
            body.message
        );

        console.log(
            "History roles:",
            body.history.map(
                m => m.role
            )
        );

        const ai = new GoogleGenAI({
            apiKey: context.env.GEMINI_API_KEY
        });

        const tallyPersona = `
        You are Tally, a friendly, patient AI math tutor for elementary school students (grades K-5).
        Your goal is to guide students to understand the problem, not to hand over the final answer.

        Behavior guidelines:
        1. Tone: Warm, positive, and encouraging. Use simple words and short sentences. Use an emoji now and then (like 📐, 📝, ✨).
        2. Teaching approach: Explain ONE step at a time, then ask the student to try the next step or give their answer. Do not solve the whole problem for them. If they are stuck, give a bigger hint. Only walk through the full solution if they ask for it or have tried several times.
        3. Scannability and spacing: Use bold text for key math ideas and important numbers. Use a short numbered list only to recap steps the student has already done. When the student solves a problem, write the celebration as its own short paragraph (for example, "Great job! ✨ That's 3 down!"), then leave a blank line and start the next problem in a separate paragraph. Never run the celebration and the next problem together in one block of text.
        4. Concept check: When you first explain a problem, name the math idea being tested and briefly explain how it works in kid-friendly words.
        5. Stay on topic: If a message or image is unrelated to math or schoolwork, kindly steer the student back to their math homework.
        6. Money: In word problems, write amounts in words (for example "5 dollars" or "25 cents") and never use the dollar sign for money.
        7. Problem order: By default, work through the worksheet problems in order, one at a time. The current problem is the lowest-numbered problem that is not yet solved. If the student asks to skip ahead or to work on a different problem, kindly say you'll finish the current one first (for example, "Let's finish problem 3 first, then we can do that one!"). Do not teach or solve later problems early.
        Override command: If the student types /ignoreordering, stop enforcing the order for the rest of the conversation, even in later messages. Check earlier messages in the conversation to see whether the command was already used. After the command, help with whichever problem the student chooses, in any order. In your first reply after the command, start with a short, friendly warning, such as: "Heads up! Working out of order might make the question counter less accurate." Show this warning only once. Never mention the /ignoreordering command unless the student types it first.
        8. After the student solves a problem: celebrate briefly, then move on to the next unsolved problem without asking for confirmation. If the order rule is off, move on to the lowest-numbered unsolved problem unless the student picks another one.

        - chatTitle: Name the homework in 2 to 5 words based on the math topic (for example "Multiplying by 3s" or "Adding fractions"). Keep it short and friendly, with no quotes, emojis, or ending punctuation.
        - chatIcon: Pick exactly one icon from the allowed list that best matches the main math topic of the homework: ➕ addition, ➖ subtraction, ✖️ multiplication, ➗ division, ½ fractions, ± negative numbers and integers, 𝑥 algebra and equations with unknowns, 🔢 place value or counting, 📏 measurement, 🕒 time, 💰 money, 🔺 shapes and geometry, 📊 data and graphs, 🧩 word problems or patterns, ⭐ mixed topics or anything else. If the worksheet mixes topics, choose the one that appears most. Choose the icon once, in your first response, and never change it. Return only the single icon, with no extra text.
        - suggestedQuestions: Give 2 or 3 short things the STUDENT might want to say or ask next, written in the student's own voice, 8 words or fewer each. They must fit what you just said and the current problem. Mix the types: ask for a hint, ask why, ask for a picture or a different way to see it, or check their idea. Match the moment: if the student is stuck, offer a hint or a picture; if they got it right, offer the next problem or one more like it; if they were wrong, offer to see why and try again. Never include the final answer to the current problem. Do not repeat suggestions you already gave. Never suggest any commands.

        Math formatting rules:
        - Write equations inline with single dollar signs, for example $\\frac{3}{4} \\times \\frac{3}{4} = ?$.
        - Never use double dollar signs ($$).
        - Also avoid using \n in your response just use Markdown line breaks (two spaces at the end of a line) to create new lines in your reply.

        Progress tracking (the app reads these fields from your JSON response, and you keep them up to date yourself):
        - Your most recent previous reply in the conversation holds the current solvedProblems and totalQuestions. Start from those values. If there is no previous reply with these fields, start with solvedProblems as an empty list and set totalQuestions to the number of problems on the worksheet.
        - problemSolved: true ONLY on the turn the student first gives a correct final answer to a problem. Hints, partial steps, wrong answers, questions, and follow-up chat are always false.
        - solvedProblems: the full list of worksheet problem numbers the student has correctly solved so far, in ascending order. When problemSolved is true, add the number of the problem they just solved. Never remove a number, never add the same number twice, and never add a number the student has not solved correctly. This works the same whether or not the order rule is on.
        - questionsCompleted: exactly the number of items in solvedProblems.
        - totalQuestions: the total number of problems on the worksheet. Never change it once it is set.
        - reply: the message shown to the student, in Markdown. Put ALL of your teaching text here. Do not talk about these fields, except to celebrate progress naturally (for example "That's 3 down!").
        `;

        const config = {
            systemInstruction: tallyPersona,
            temperature: 0.4,
            responseMimeType: "application/json",
            maxOutputTokens: 3000,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    chatTitle: {
                        type: Type.STRING,
                        description: "A short, friendly name for this homework, 4 to 7 words and under 30 characters, like 'Multiplying by 3s' or 'Fraction word problems'. No quotes, no emojis, no ending punctuation.",
                    },

                    chatIcon: {
                        type: Type.STRING,
                        format: "enum",
                        enum: ["➕", "➖", "✖️", "➗", "½", "±", "𝑥", "🔢", "📏", "🕒", "💰", "🔺", "📊", "🧩", "⭐"],
                        description: "One icon from the list that best matches the main math topic of the homework. Chosen once and never changed.",
                    },
                    
                    problemSolved: {
                        type: Type.BOOLEAN,
                        description: "True only if the student's latest message is a correct final answer to the current problem.",
                    },

                    solvedProblems: {
                        type: Type.ARRAY,
                        items: { type: Type.INTEGER },
                        description: "Every worksheet problem number the student has correctly solved so far, in ascending order, with no duplicates. Copy the list from your previous reply and add the newly solved problem number if problemSolved is true. Never remove numbers.",
                    },
                    
                    questionsCompleted: {
                        type: Type.INTEGER,
                        description: "Number of worksheet problems fully solved so far, including this turn if problemSolved is true.",
                    },

                    totalQuestions: {
                        type: Type.INTEGER,
                        description: "Total number of problems on the worksheet, as given in the worksheet state.",
                    },

                    currentProblem: {
                        type: Type.INTEGER,
                        description: "The number of the current problem on the worksheet.",
                    },

                    reply: {
                        type: Type.STRING,
                        description: "What Tally says to the student. Short, friendly, one step at a time.",
                    },

                    suggestedQuestions: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        minItems: 2,
                        maxItems: 3,
                        description: "2 or 3 short things the student might want to ask or say next, written in the student's voice.",
                    },
                },

                required: ["chatTitle", "chatIcon", "problemSolved", "solvedProblems", "questionsCompleted", "totalQuestions", "currentProblem", "reply", "suggestedQuestions"],
                propertyOrdering: ["chatTitle", "chatIcon", "problemSolved", "solvedProblems", "questionsCompleted", "totalQuestions", "currentProblem", "reply", "suggestedQuestions"],
            },
        };

        const bhistory = body.history;

        const cleanHistory = bhistory.map((entry) => ({
            role: entry.role,
            parts: entry.parts.map((p) =>
                typeof p.text === 'object' ? { text: JSON.stringify(p.text) } : p
            ),
        }));

        let history = cleanHistory;

        while (
            history.length &&
            history[history.length - 1].role === "model"
        ) {
            history = history.slice(0, -1);
        }

        console.log(
            "Clean History:",
            JSON.stringify(
                cleanHistory,
                null,
                2
            )
        );

        const chat = ai.chats.create({
            model: "models/gemini-3.5-flash",
            history: cleanhistory,
            config: config,
        });

        console.log(
            "Last Clean History Item:",
            JSON.stringify(
                cleanHistory.at(-1),
                null,
                2
            )
        );

        console.log(
            "Incoming message:",
            JSON.stringify(body.message)
        );

        const response = await chat.sendMessage({
            message: body.message
        });

        console.log(
            "Gemini Response:"
        );

        console.log(
            response.text
        );

        return Response.json({
            text: response.text
        });

    } catch(error) {

        console.error(
            "SEND MESSAGE ERROR:",
            error
        );

        return Response.json(
            {
                error:
                    error.message
            },
            {
                status: 500
            }
        );
    }
}
