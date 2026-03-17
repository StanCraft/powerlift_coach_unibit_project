document.getElementById("form").addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
        age: document.getElementById("age").value,
        weight: document.getElementById("weight").value,
        squat: Number(document.getElementById("squat").value),
        bench: Number(document.getElementById("bench").value),
        deadlift: Number(document.getElementById("deadlift").value),
        squatWeak: document.getElementById("squatWeak").value,
        benchWeak: document.getElementById("benchWeak").value,
        deadliftWeak: document.getElementById("deadliftWeak").value
    };

    const res = await fetch("/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });

    const result = await res.json();
    document.getElementById("output").textContent = result.program;
});