const celsius = document.querySelector(".celsius");
const fahrenheit = document.querySelector(".fahrenheit");
const cityInput = document.getElementById("cityInput"); 
const search = document.getElementById("search");
const recents = document.getElementById("recents");
const cityName = document.getElementById("city");
const date = document.getElementById("date");
const cityDegree = document.getElementById(".city-degree");
const skies = document.getElementById("skies");
const day = document.querySelectorAll(".day");
const dayDegree = document.querySelectorAll("city-degree");

 //recent cities
const RECENTS_KEY = "weatherRecents";
const MAX_RECENTS = 4;

function getRecents() {
  return JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
}

function saveRecent(city) {
  const updated = [
    city,
    ...getRecents().filter(
      (recent) => recent.toLowerCase() !== city.toLowerCase()
    ),
  ].slice(0, MAX_RECENTS);

  localStorage.setItem(RECENTS_KEY, JSON.stringify(updated));
  displayRecents();
}

function displayRecents() {
  recents.replaceChildren();

  getRecents().forEach((city) => {
    const item = document.createElement("li");
    const button = document.createElement("button");

    button.textContent = city;
    button.addEventListener("click", () => getWeather(city));

    item.appendChild(button);
    recents.appendChild(item);
  });
}


let useFahrenheit = false;
let latestWeatherData = null;

async function getWeather(city) {
  try{
    const geoParams = new URLSearchParams ({
      name: city,
      count: 1,
      language: "en",
      format:"json",
    });

    const geoUrl = 
    `https://geocoding-api.open-meteo.com/v1/search?${geoParams}`;

    const geoResponse = await fetch(geoUrl);

    if(!geoResponse.ok){
      throw new Error ("Location search failed");
    }

    const geoData = await geoResponse.json();

    //if the city is real 
    if (!geoData.results || geoData.results.length === 0){
      alert("City not found. Please check the spelling and try again.");
      return;
    }

    const location = geoData.results[0];
    const latitude = location .latitude;
    const longitude = location.longitude;

    cityName.innerText = location.name;

    //getting weather with the coordinates
    const weatherParams = new URLSearchParams ({
      latitude: latitude,
      longitude: longitude,
      current: "temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,apparent_temperature,weather_code",
      daily: "temperature_2m_max,weather_code",
      forecast_days:6,
      timezone:"auto",
    });

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?${weatherParams}`;

      const weatherResponse = await fetch(weatherUrl);

      if (!weatherResponse.ok){
        throw new Error("Weather request failed");
      }

      const weatherData = await weatherResponse.json();

      saveRecent(location.name);
      skies.textContent = getWeatherDescription(weatherData.current.weather_code);
      //for the C and F change
      latestWeatherData = weatherData;
      displayMeasurements(weatherData);


      //results

      console.log("city: ", location.name);

      //display measurements handles them
      /*      console.log("Temperature:", weatherData.current.temperature_2m);

      cityDegree.innerText = weatherData.current.temperature_2m;

      console.log ("feels: ", weatherData.current.apparent_temperature);

      document.querySelector(".feels-like").innerText = weatherData.current.apparent_temperature;

      console.log("Wind:", weatherData.current.wind_speed_10m);

      document.querySelector(".wind").innerText = weatherData.current.wind_speed_10m; */

      console.log("Humidity:", weatherData.current.relative_humidity_2m);

      document.querySelector(".humidity").innerText = weatherData.current.relative_humidity_2m;

      console.log("Pressure:", weatherData.current.surface_pressure, "hPa");

      document.querySelector(".pressure").innerText = weatherData.current.surface_pressure;

      //the next 5 days forecast
      const forecast = document.querySelectorAll(".next-5 > div");

      forecast.forEach((card, index) => {
        const forecastIndex = index + 1; // Skiping today

        const date = new Date(weatherData.daily.time[forecastIndex] + "T00:00:00");
        const dayName = date.toLocaleDateString("en-US", {
          weekday: "short",
        });

        card.querySelector(".day").textContent = dayName;
        const highTemperature = weatherData.daily.temperature_2m_max[forecastIndex];
        card.querySelector(".city-degree").textContent = Math.round(highTemperature);
        card.querySelector(".next-day").style.backgroundColor =
          getTemperatureColor(highTemperature);

      });

  } catch (error){
    console.error("Could not load weather:",error.message);
  }
}

function getTemperatureColor(celsius) {
  if (celsius < 10) return "#60A5FA"; 
  if (celsius < 25) return "#FACC15"; 
  return "#F97316"; 
}



displayRecents();

//for the C and F change
function displayMeasurements(data) {
  const toTemperature = (celsius) =>
    useFahrenheit ? (celsius * 9) / 5 + 32 : celsius;

  document.querySelector("#city-degree").textContent =
    Math.round(toTemperature(data.current.temperature_2m));

  document.querySelector(".feels-like").textContent =
    Math.round(toTemperature(data.current.apparent_temperature));

  document.querySelector(".wind").textContent = Math.round(
    useFahrenheit
      ? data.current.wind_speed_10m * 0.621371
      : data.current.wind_speed_10m
  );

  document.querySelectorAll(".next-5 .city-degree").forEach((element, index) => {
    const forecastIndex = index + 1; // Skip today
    element.textContent = Math.round(
      toTemperature(data.daily.temperature_2m_max[forecastIndex])
    );
  });

  document.querySelectorAll(".temperature-unit").forEach((element) => {
    element.textContent = useFahrenheit ? "°F" : "°C";
  });

  document.querySelector(".wind-unit").textContent = useFahrenheit
    ? "mph"
    : "km/h";
}

function updateUnitButtons() {
  celsius.classList.toggle("active", !useFahrenheit);
  fahrenheit.classList.toggle("active", useFahrenheit);
  celsius.setAttribute("aria-pressed", String(!useFahrenheit));
  fahrenheit.setAttribute("aria-pressed", String(useFahrenheit));
}

celsius.addEventListener("click", () => {
  useFahrenheit = false;
  updateUnitButtons();
  if (latestWeatherData) displayMeasurements(latestWeatherData);
});

fahrenheit.addEventListener("click", () => {
  useFahrenheit = true;
  updateUnitButtons();
  if (latestWeatherData) displayMeasurements(latestWeatherData);
});

updateUnitButtons();


//helper
function getWeatherDescription(code) {
  if (code === 0) return "Clear sky";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Unknown conditions";
}

  //search button initialization
  search.addEventListener ("click", () => {
    const city = cityInput.value.trim();

    if (city === "") {
      alert("Please enter a city name");
      return;
    }

    cityInput.value = "";
    getWeather(city);
  
  });

  //date
let now = new Date();
const dateNow = now.toLocaleDateString("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

date.innerText = dateNow;

