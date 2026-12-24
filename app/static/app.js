const imageForm = document.getElementById("imageForm");

imageForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const files = document.getElementById("images").files;

    const times = document.getElementById("captureTimes")
        .value
        .split("\n")
        .map(value => value.trim())
        .filter(Boolean);

    if (files.length !== times.length) {

        alert("Enter one capture time for every image.");

        return;
    }

    const data = new FormData();

    data.append(
        "patient_code",
        document.getElementById("patientCode").value
    );

    data.append(
        "embryo_code",
        document.getElementById("embryoCode").value
    );

    times.forEach(time => {

        data.append("captured_times", time);

    });

    Array.from(files).forEach(file => {

        data.append("files", file);

    });

    const response = await fetch(
        "/api/sessions/images",
        {
            method: "POST",
            body: data
        }
    );

    const result = await response.json();

    alert(JSON.stringify(result));

    loadSessions();

});


const videoForm = document.getElementById("videoForm");

videoForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const data = new FormData();

    data.append(
        "patient_code",
        document.getElementById("videoPatient").value
    );

    data.append(
        "embryo_code",
        document.getElementById("videoEmbryo").value
    );

    data.append(
        "file",
        document.getElementById("video").files[0]
    );

    data.append(
        "interval",
        document.getElementById("interval").value
    );

    const response = await fetch(
        "/api/sessions/video",
        {
            method: "POST",
            body: data
        }
    );

    const result = await response.json();

    alert(JSON.stringify(result));

    loadSessions();

});


async function loadSessions() {

    const response = await fetch("/api/sessions");

    const sessions = await response.json();

    const container = document.getElementById("sessions");

    container.innerHTML = "";

    sessions.forEach(session => {

        const div = document.createElement("div");

        div.className = "session";

        div.innerHTML = `
            <h3>Session ${session.id}</h3>
            <p>Patient: ${session.patient_code}</p>
            <p>Embryo: ${session.embryo_code}</p>
            <p>Source: ${session.source_type}</p>
            <p>Frames: ${session.frames}</p>
            <p>Observations: ${session.events}</p>

            <a href="/api/sessions/${session.id}/report">
                Download PDF Report
            </a>
        `;

        container.appendChild(div);

    });

}


const eventForm = document.getElementById("eventForm");

eventForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const id = document.getElementById("sessionId").value;

    const data = new FormData();

    data.append(
        "event_name",
        document.getElementById("eventName").value
    );

    data.append(
        "notes",
        document.getElementById("notes").value
    );

    const selectedTime = document.getElementById("eventTime").value;

    data.append(
        "event_time",
        new Date(selectedTime).toISOString()
    );

    const response = await fetch(
        `/api/sessions/${id}/events`,
        {
            method: "POST",
            body: data
        }
    );

    const result = await response.json();

    alert(JSON.stringify(result));

    loadSessions();

});


loadSessions();
