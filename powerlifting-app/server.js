import express from "express";
import bodyParser from "body-parser";
import fs from "fs";
import OpenAI from "openai";

const app = express();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(bodyParser.json());
app.use(express.static("public"));

function roundWeight(weight) {
    return Math.round(weight / 2.5) * 2.5;
}

function calculateWeights(oneRM) {
    const topSet5 = roundWeight(oneRM * 0.75);
    const topSet3 = roundWeight(oneRM * 0.82);

    const backoff5 = roundWeight(topSet5 * 0.95);
    const backoff3 = roundWeight(topSet3 * 0.95);

    return { topSet5, topSet3, backoff5, backoff3 };
}

async function getAccessories(weaknesses) {
    const prompt = `
You are a powerlifting coach.

Suggest 2 accessory exercises per lift.

Return ONLY JSON:
{
  "squat": ["", ""],
  "bench": ["", ""],
  "deadlift": ["", ""]
}

Weaknesses:
Squat: ${weaknesses.squat}
Bench: ${weaknesses.bench}
Deadlift: ${weaknesses.deadlift}
`;

    const response = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }]
    });

    return JSON.parse(response.choices[0].message.content);
}

function buildDay(mainLift, oneRM, accessories) {
    const w = calculateWeights(oneRM);

    return `
${mainLift}

Top Sets:
- 5 reps @ ${w.topSet5} kg
- 3 reps @ ${w.topSet3} kg

Backoff:
- 5 reps @ ${w.backoff5} kg
- 3 reps @ ${w.backoff3} kg

Second Compound:
- Variation of ${mainLift}

Accessories:
- ${accessories[0]}
- ${accessories[1]}
`;
}

app.post("/generate", async (req, res) => {
    try {
        const data = req.body;

        const accessories = await getAccessories({
            squat: data.squatWeak,
            bench: data.benchWeak,
            deadlift: data.deadliftWeak
        });

        const program = `
DAY 1:
${buildDay("Squat", data.squat, accessories.squat)}

DAY 2:
${buildDay("Bench Press", data.bench, accessories.bench)}

DAY 3:
${buildDay("Deadlift", data.deadlift, accessories.deadlift)}

DAY 4:
Full Body
- Secondary Squat + Bench

Accessories:
- ${accessories.squat[0]}
- ${accessories.bench[0]}
`;

        fs.appendFileSync("users.txt", JSON.stringify(data) + "\n");

        res.json({ program });

    } catch (err) {
        console.error(err);
        res.status(500).send("Error");
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server running"));