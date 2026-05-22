
document.addEventListener("DOMContentLoaded", (event) => {
    loadKey();

    // Home Station
    populateStationSelect("home-station-select", filterByLineColor(stationData, "blue"));
    restoreHomeStation();
    const homeSelect = document.getElementById("home-station-select");
    homeSelect.addEventListener("change", () => {
        const selectedValue = homeSelect.value;
        localStorage.setItem("homeStation", selectedValue);
    });

    // Destination Station
    populateStationSelect("destination-station-select", filterByLineColor(stationData, "blue"));
    restoreStationSelect("destinationStation", "destination-station-select");
    const destinationSelect = document.getElementById("destination-station-select");
    destinationSelect.addEventListener("change", () => {
        const selectedValue = destinationSelect.value;
        localStorage.setItem("destinationStation", selectedValue);
    });

    // Walking Pace
    loadWalkingPace();
    const walkingPaceInput = document.getElementById("walking-pace-input");
    walkingPaceInput.addEventListener("change", () => {
        const paceValue = walkingPaceInput.value.trim();
        if (paceValue && !isNaN(paceValue) && paceValue > 0) {
            localStorage.setItem("walkingPace", paceValue);
        } else {
            document.getElementById("global-status").textContent = "Please enter a valid walking pace (positive number).";
        }
    });
})

function loadKey() {
    const key = localStorage.getItem('cta_api_key');
    if (key) {
        document.getElementById('api-key-input').value = key;
        document.getElementById('global-status').textContent = '✓ API key loaded';
    }
}

function saveKey() {
    const key = document.getElementById('api-key-input').value.trim();
    if (!key) {
        document.getElementById('global-status').textContent = 'Please enter a valid API key.';
        return;
    }
    localStorage.setItem('cta_api_key', key);
    document.getElementById('global-status').textContent = '✓ API key saved';
}

function populateStationSelect(selectId, stations) {
    const select = document.getElementById(selectId);

    // Clear any existing options
    select.innerHTML = "";

    // Add a placeholder option
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a station";
    select.appendChild(placeholder);

    // Add each station as an option
    stations.forEach(station => {
        const option = document.createElement("option");
        option.value = station.stop_id;          // or station.stop_id if you prefer
        option.textContent = station.stop_name;
        select.appendChild(option);
    });
}

const lineColorMap = {
    red: "red",
    blue: "blue",
    green: "g",
    brown: "brn",
    purple: "p",
    yellow: "y",
    pink: "pnk",
    orange: "o"
};

function filterByLineColor(stationData, colorName) {
    const key = lineColorMap[colorName.toLowerCase()];
    if (!key) {
        throw new Error(`Unknown line color: ${colorName}`);
    }

    return stationData.filter(station => station[key] === true);
}

function restoreHomeStation() {
    const saved = localStorage.getItem("homeStation");
    if (!saved) return;

    const select = document.getElementById("home-station-select");
    select.value = saved;
}

function restoreStationSelect(targetStation, targetStationSelectClass) {
    const saved = localStorage.getItem(targetStation);
    if (!saved) return;

    const select = document.getElementById(targetStationSelectClass);
    select.value = saved;
}

function loadWalkingPace() {
    const savedPace = localStorage.getItem("walkingPace");
    if (!savedPace) return;

    document.getElementById("walking-pace-input").value = savedPace;
};