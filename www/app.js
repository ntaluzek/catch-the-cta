document.addEventListener("DOMContentLoaded", (event) => {
    const key = localStorage.getItem("cta_api_key");
    const homeStopId = localStorage.getItem("homeStation");
    const destStopId = localStorage.getItem("destinationStation");

    const homeStation = getStationByStopId(homeStopId);
    const destStation = getStationByStopId(destStopId);

    const homeMapId = homeStation?.map_id;
    const destMapId = destStation?.map_id;
    const container = document.getElementById("stations-container");

    if (homeStation) {
        container.innerHTML += createStationBlock(homeStation.stop_name, "home");
    }

    if (destStation) {
        container.innerHTML += createStationBlock(
            destStation.stop_name,
            "destination"
        );
    }
});

function getStationByStopId(stopId) {
    return stationData.find((s) => s.stop_id === stopId);
}

async function getArrivals(stationKey) {
    const apiKey = localStorage.getItem("cta_api_key");
    if (!apiKey) {
        document.getElementById("global-status").textContent =
            "Please enter and save your API key first.";
        return;
    }

    const stopId = localStorage.getItem(
        stationKey === "home" ? "homeStation" : "destinationStation"
    );
    if (!stopId) {
        console.warn(`No stop_id saved for ${stationKey}`);
        return;
    }

    const station = stationData.find((s) => s.stop_id === stopId);
    if (!station) {
        console.error(`Station not found for stop_id ${stopId}`);
        return;
    }

    const statusEl = document.getElementById(`${stationKey}-status`);
    const resultsEl = document.getElementById(`${stationKey}-results`);
    const walkEl = document.getElementById(`${stationKey}-walktime`);

    statusEl.textContent = "Loading...";
    resultsEl.innerHTML = "";

    // Fetch arrivals and walk time in parallel
    const [data, walkMins] = await Promise.all([
        fetch(
            `https://lapi.transitchicago.com/api/1.0/ttarrivals.aspx?key=${apiKey}&mapid=${station.map_id}&outputType=JSON`
        )
            .then((r) => r.json())
            .catch((err) => {
                statusEl.textContent = "Error: " + err.message;
                return null;
            }),
        getWalkTime(stationKey),
    ]);

    if (!data) return;

    const arrivals = data.ctatt.eta || [];
    const filteredArrivals = arrivals.filter((a) => a.stpId === stopId);

    statusEl.textContent = `Updated: ${new Date().toLocaleTimeString()}`;
    resultsEl.innerHTML = renderArrivals(filteredArrivals);

    if (walkMins !== null) {
        walkEl.textContent = `${walkMins} min walk`;
    }
}

function renderArrivals(arrivals) {
    if (!arrivals || arrivals.length === 0) {
        return '<p class="no-trains">No trains found</p>';
    }

    return arrivals
        .map((train) => {
            const arrTime = new Date(train.arrT);
            const label = minsLabel(train.arrT);
            const delayed = train.isDly === "1" ? " ⚠️" : "";
            const destName = train.destNm || "Unknown";

            return `
        <div class="arrival" onclick="followTrain('${train.rn}', this)">
          <div class="arrival-main">
            <div class="mins">${label}${delayed}, to ${destName}</div>
            <div class="arr-time">${arrTime.toLocaleTimeString()}</div>
          </div>
          <div class="destination-eta"></div>
        </div>`;
        })
        .join("");
}

function createStationBlock(stationName, stationKey) {
    return `
      <div class="station-block">
        <div class="station-header">
          <h2>${stationName}</h2>
          <span id="${stationKey}-walktime" class="walk-time"></span>
          <button class="refresh-btn" onclick="getArrivals('${stationKey}')">Refresh</button>
        </div>
        <div id="${stationKey}-status" class="status"></div>
        <div id="${stationKey}-results"></div>
      </div>
    `;
}

function minsLabel(arrT) {
    const mins = Math.round((new Date(arrT) - new Date()) / 60000);
    return mins <= 1 ? "Due" : `${mins} min`;
}

async function followTrain(runNumber, tileEl) {
    const apiKey = localStorage.getItem("cta_api_key");
    const destStopId = localStorage.getItem("destinationStation");
    const etaEl = tileEl.querySelector(".destination-eta");

    // If tile is already expanded, then collapse
    if (tileEl.classList.contains("expanded")) {
        tileEl.classList.remove("expanded");
        etaEl.innerHTML = "";
        return;
    }

    if (!destStopId) {
        etaEl.innerHTML =
            '<span class="eta-notfound">No destination station saved</span>';
        return;
    }

    const destStation = stationData.find((s) => s.stop_id === destStopId);
    if (!destStation) {
        etaEl.innerHTML =
            '<span class="eta-notfound">Destination station not found</span>';
        return;
    }

    tileEl.classList.add("expanded");
    etaEl.innerHTML = `<span class="eta-loading">Looking up arrival at ${destStation.station_name}...</span>`;

    try {
        const url = `https://lapi.transitchicago.com/api/1.0/ttfollow.aspx?key=${apiKey}&runnumber=${runNumber}&outputType=JSON`;
        const response = await fetch(url);
        const data = await response.json();
        const stops = data.ctatt.eta || [];

        const destStop = stops.find((s) => s.staId === destStation.map_id);

        if (!destStop) {
            etaEl.innerHTML = `<span class="eta-notfound">${destStation.station_name} not on remaining route</span>`;
            return;
        }

        const arrTime = new Date(destStop.arrT);
        const label = minsLabel(destStop.arrT);

        etaEl.innerHTML = `
        <div class="destination-detail">
          <span class="destination-label">Arrives ${destStation.station_name
            }</span>
          <span class="destination-time">${label}</span>
          <span class="destination-clock">${arrTime.toLocaleTimeString()}</span>
        </div>`;
    } catch (err) {
        etaEl.innerHTML = `<span class="eta-notfound">Error: ${err.message}</span>`;
    }
}

async function getWalkTime(stationKey) {
    const stopId = localStorage.getItem(
        stationKey === "home" ? "homeStation" : "destinationStation"
    );
    const station = stationData.find((s) => s.stop_id === stopId);
    if (!station) return null;

    try {
        const { Geolocation } = Capacitor.Plugins;
        const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
        });
        const { latitude: lat1, longitude: lon1 } = position.coords;

        const lat2 = parseFloat(station.location.latitude);
        const lon2 = parseFloat(station.location.longitude);

        // Manhattan distance calculation
        const R = 3958.8;
        const latMiles = Math.abs(lat2 - lat1) * (Math.PI / 180) * R;
        const lonMiles =
            Math.abs(lon2 - lon1) *
            (Math.PI / 180) *
            R *
            Math.cos((lat1 * Math.PI) / 180);
        const miles = latMiles + lonMiles;

        // Average walking speed: 20 min/mile
        const walkingPace = parseInt(localStorage.getItem("walkingPace")) || 20;
        const walkMins = Math.round(miles * walkingPace);
        return walkMins;
    } catch (err) {
        console.warn("Could not get location:", err.message);
        return null;
    }
}
