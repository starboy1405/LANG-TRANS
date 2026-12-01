
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "100kb" }));

const frontendCandidates = [
    path.join(__dirname, "../Frontend"),
    path.join(__dirname, "../frontend"),
    path.join(__dirname, "Frontend"),
    path.join(__dirname, "frontend"),
    path.join(__dirname, "public")
];

const frontendPath =
    frontendCandidates.find(dir => fs.existsSync(path.join(dir, "index.html"))) ||
    frontendCandidates[0];

function getLanguageCode(language) {
    const languages = {
        english: "en",
        tamil: "ta",
        hindi: "hi",
        telugu: "te",
        malayalam: "ml",
        kannada: "kn",
        french: "fr",
        german: "de",
        spanish: "es",
        japanese: "ja",
        chinese: "zh-CN",
        arabic: "ar",
        auto: "auto"
    };

    const value = String(language || "").trim().toLowerCase();
    return languages[value] || value;
}

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "LinguaAI backend is running!"
    });
});

async function parseJsonSafely(response) {
    const raw = await response.text();
    if (!raw) return null;

    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

async function translateWithGoogle(text, sourceCode, targetCode) {
    try {
        const params = new URLSearchParams({
            client: "gtx",
            sl: sourceCode,
            tl: targetCode,
            dt: "t",
            q: text
        });

        const apiUrl = `https://translate.googleapis.com/translate_a/single?${params}`;
        const response = await fetch(apiUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0"
            },
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
            return null;
        }

        const data = await parseJsonSafely(response);
        if (!Array.isArray(data) || !Array.isArray(data[0])) {
            return null;
        }

        return data[0].map(item => item[0] || "").join("").trim() || null;
    } catch {
        return null;
    }
}

async function translateWithMyMemory(text, sourceCode, targetCode) {
    if (sourceCode === "auto") {
        return null;
    }

    try {
        const params = new URLSearchParams({
            q: text,
            langpair: `${sourceCode}|${targetCode}`
        });

        const apiUrl = `https://api.mymemory.translated.net/get?${params}`;
        const response = await fetch(apiUrl, {
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
            return null;
        }

        const data = await parseJsonSafely(response);
        if (!data || data.responseStatus !== 200) {
            return null;
        }

        const translated = data.responseData && data.responseData.translatedText;
        return typeof translated === "string" && translated.trim() ? translated.trim() : null;
    } catch {
        return null;
    }
}

app.post("/api/translate", async (req, res) => {
    try {
        const { text, source, target } = req.body || {};

        if (
            typeof text !== "string" ||
            !text.trim() ||
            !source ||
            !target
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter text and select both languages."
            });
        }

        const trimmedText = text.trim();

        if (Buffer.byteLength(trimmedText, "utf8") > 500) {
            return res.status(400).json({
                success: false,
                message: "Please enter shorter text (maximum 500 bytes)."
            });
        }

        const sourceCode = getLanguageCode(source);
        const targetCode = getLanguageCode(target);

        if (sourceCode === targetCode) {
            return res.status(400).json({
                success: false,
                message: "Please select different languages."
            });
        }

        let translatedText = await translateWithGoogle(
            trimmedText,
            sourceCode,
            targetCode
        );

        if (!translatedText) {
            translatedText = await translateWithMyMemory(
                trimmedText,
                sourceCode,
                targetCode
            );
        }

        if (!translatedText) {
            return res.status(502).json({
                success: false,
                message: "Translation service is temporarily unavailable."
            });
        }

        return res.json({
            success: true,
            translatedText,
            source: sourceCode,
            target: targetCode
        });

    } catch (error) {
        console.error("Translation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to translate right now. Please try again."
        });
    }
});

app.use(express.static(frontendPath));

app.listen(PORT, () => {
    console.log("LinguaAI backend started!");
    console.log(`Application: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/api/health`);
});
