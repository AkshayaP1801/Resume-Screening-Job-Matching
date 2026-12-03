
// ==========================================
// RESUME SCREENING & JOB MATCHING
// Frontend JavaScript
// ==========================================


// ==========================================
// HTML ELEMENTS
// ==========================================

const resumeInput = document.getElementById("resume-input");
const browseBtn = document.getElementById("browse-btn");
const uploadArea = document.getElementById("upload-area");
const fileList = document.getElementById("file-list");
const analyzeBtn = document.getElementById("analyze-btn");

const jobTitle = document.getElementById("job-title");
const jobDescription = document.getElementById("job-description");
const saveJobBtn = document.getElementById("save-job");

const resultsBody = document.getElementById("results-body");
const resultsInfo = document.getElementById("results-info");

const totalResumes = document.getElementById("total-resumes");
const totalScreened = document.getElementById("total-screened");
const jobStatus = document.getElementById("job-status");
const resultsSection = document.getElementById("results-section");

const API_URL = "http://127.0.0.1:5000/api/analyze";

let resumes = [];
let jobSaved = false;


// ==========================================
// 1. BROWSE PDF FILES
// ==========================================

browseBtn.addEventListener("click", () => {
    resumeInput.click();
});


// ==========================================
// 2. SELECT PDF FILES
// ==========================================

resumeInput.addEventListener("change", () => {

    addFiles(resumeInput.files);

    resumeInput.value = "";

});


// ==========================================
// 3. ADD RESUMES
// ==========================================

function addFiles(files) {

    for (const file of files) {

        if (
            !file.name.toLowerCase().endsWith(".pdf") ||
            file.type !== "application/pdf"
        ) {
            alert("Please upload valid PDF files only.");
            continue;
        }

        const exists = resumes.some(
            item =>
                item.name === file.name &&
                item.size === file.size
        );

        if (!exists) {
            resumes.push(file);
        }
    }

    displayFiles();
}


// ==========================================
// 4. DISPLAY UPLOADED RESUMES
// ==========================================

function displayFiles() {

    fileList.innerHTML = "";

    resumes.forEach((file, index) => {

        const item = document.createElement("div");
        item.className = "file-item";

        const filename = document.createElement("span");
        filename.textContent = "📄 " + file.name;

        const removeBtn = document.createElement("button");

        removeBtn.textContent = "✕";
        removeBtn.style.color = "red";
        removeBtn.style.border = "none";
        removeBtn.style.background = "transparent";
        removeBtn.style.cursor = "pointer";

        removeBtn.addEventListener("click", () => {

            resumes.splice(index, 1);

            displayFiles();

        });

        item.appendChild(filename);
        item.appendChild(removeBtn);

        fileList.appendChild(item);

    });

    totalResumes.textContent = resumes.length;
}


// ==========================================
// 5. DRAG AND DROP
// ==========================================

uploadArea.addEventListener("dragover", (event) => {

    event.preventDefault();

    uploadArea.classList.add("dragover");

});


uploadArea.addEventListener("dragleave", () => {

    uploadArea.classList.remove("dragover");

});


uploadArea.addEventListener("drop", (event) => {

    event.preventDefault();

    uploadArea.classList.remove("dragover");

    addFiles(event.dataTransfer.files);

});


// ==========================================
// 6. SAVE JOB DESCRIPTION
// ==========================================

saveJobBtn.addEventListener("click", () => {

    const title = jobTitle.value.trim();

    const description = jobDescription.value.trim();

    if (!title || !description) {

        alert("Please enter the job title and description.");

        return;
    }

    jobSaved = true;

    jobStatus.textContent = "Saved";

    alert("Job description saved successfully!");

});


// ==========================================
// 7. ANALYZE RESUMES USING PYTHON ML
// ==========================================

analyzeBtn.addEventListener("click", async () => {

    const title = jobTitle.value.trim();

    const description = jobDescription.value.trim();

    // Validate job description

    if (!title || !description || !jobSaved) {

        alert("Please enter and save the job description first.");

        return;
    }

    // Validate resumes

    if (resumes.length === 0) {

        alert("Please upload at least one PDF resume.");

        return;
    }

    // Show loading status

    analyzeBtn.disabled = true;

    analyzeBtn.textContent = "Analyzing Resumes...";

    resultsInfo.textContent =
        "Python ML backend is analyzing your resumes...";

    resultsBody.innerHTML = `
        <tr>
            <td colspan="4" class="empty">
                Please wait. Calculating matching scores...
            </td>
        </tr>
    `;

    // Prepare FormData

    const formData = new FormData();

    formData.append("job_description", description);

    resumes.forEach(file => {

        formData.append("resumes", file);

    });

    // Set 60-second timeout

    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, 60000);


    try {

        console.log("Connecting to Python backend...");

        console.log("Uploaded resumes:", resumes.length);

        // Send request to Flask

        const response = await fetch(API_URL, {

            method: "POST",

            body: formData,

            signal: controller.signal

        });

        console.log("Backend status:", response.status);

        const data = await response.json();

        // Check response

        if (!response.ok) {

            throw new Error(
                data.error || "Resume analysis failed."
            );

        }

        // Validate results

        if (!Array.isArray(data.results)) {

            throw new Error("Invalid backend response.");

        }

        // Clear old results

        resultsBody.innerHTML = "";

        // Display candidate results

        data.results.forEach(candidate => {

            const row = document.createElement("tr");

            const rankCell = document.createElement("td");

            rankCell.textContent = candidate.rank;

            const nameCell = document.createElement("td");

            nameCell.textContent = candidate.name;

            const scoreCell = document.createElement("td");

            scoreCell.className = "score";

            scoreCell.textContent = candidate.score + "%";

            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");

            statusBadge.className = "status";

            statusBadge.textContent = "Analyzed";

            statusCell.appendChild(statusBadge);

            row.appendChild(rankCell);

            row.appendChild(nameCell);

            row.appendChild(scoreCell);

            row.appendChild(statusCell);

            resultsBody.appendChild(row);

        });


        // Update dashboard

        totalScreened.textContent = data.total_candidates;

        totalResumes.textContent = resumes.length;


        // Show success message

        resultsInfo.textContent =
            "Analysis completed successfully! " +
            data.total_candidates +
            " resumes analyzed using Python Machine Learning.";


        // Scroll to results

        resultsSection.scrollIntoView({

            behavior: "smooth"

        });

        console.log("Analysis completed successfully!");

        console.log(data.results);


    }

    catch (error) {

        console.error("Analysis Error:", error);

        if (error.name === "AbortError") {

            resultsInfo.textContent =
                "Request timed out. Please check your Python backend.";

        } else {

            resultsInfo.textContent =
                "Analysis failed: " + error.message;

        }

        resultsBody.innerHTML = "";

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 4;

        cell.className = "empty";

        cell.textContent =
            error.name === "AbortError"
                ? "Request timed out after 60 seconds."
                : error.message;

        row.appendChild(cell);

        resultsBody.appendChild(row);

        alert("Analysis Error: " + error.message);

    }

    finally {

        clearTimeout(timeout);

        analyzeBtn.disabled = false;

        analyzeBtn.textContent = "Analyze Resumes →";

    }

});


// ==========================================
// 8. INITIAL DASHBOARD VALUES
// ==========================================

totalResumes.textContent = "0";

totalScreened.textContent = "0";

jobStatus.textContent = "Pending";
