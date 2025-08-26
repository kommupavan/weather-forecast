class WeatherApp {
  constructor() {
    this.BASE_URL = "https://api.openweathermap.org/data/2.5";
    this.API_KEY = "e1ea6468189f999c3c74a6f0680cd9f3";
    this.GEOCODING_URL = "https://api.openweathermap.org/geo/1.0/direct";

    // In-memory storage for recently searched cities
    this.recentCities = [];
    this.maxRecentCities = 5;

    this.initializeElements();
    this.bindEvents();
    this.showWelcomeMessage();
  }

  initializeElements() {
    this.cityInput = document.getElementById("cityInput");
    this.searchBtn = document.getElementById("searchBtn");
    this.locationBtn = document.getElementById("locationBtn");
    this.loading = document.getElementById("loading");
    this.errorMessage = document.getElementById("errorMessage");
    this.errorText = document.getElementById("errorText");
    this.inputError = document.getElementById("inputError");
    this.currentWeather = document.getElementById("currentWeather");
    this.forecast = document.getElementById("forecast");
    this.forecastContainer = document.getElementById("forecastContainer");

    // Recent cities dropdown elements
    this.recentCitiesDropdown = document.getElementById("recentCitiesDropdown");
    this.recentCitiesList = document.getElementById("recentCitiesList");
    this.clearHistoryBtn = document.getElementById("clearHistoryBtn");
  }

  bindEvents() {
    this.searchBtn.addEventListener("click", () => this.handleCitySearch());
    this.locationBtn.addEventListener("click", () =>
      this.handleLocationSearch()
    );

    this.cityInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.handleCitySearch();
      }
    });

    this.cityInput.addEventListener("input", () => {
      this.clearInputError();
      this.updateDropdownVisibility();
    });

    this.cityInput.addEventListener("focus", () => {
      this.updateDropdownVisibility();
    });

    this.cityInput.addEventListener("blur", (e) => {
      // Delay hiding to allow clicking on dropdown items
      setTimeout(() => {
        if (
          !e.relatedTarget ||
          !this.recentCitiesDropdown.contains(e.relatedTarget)
        ) {
          this.hideRecentCitiesDropdown();
        }
      }, 150);
    });

    this.clearHistoryBtn.addEventListener("click", () => {
      this.clearRecentCities();
    });

    // Close dropdown when clicking outside
    document.addEventListener("click", (e) => {
      if (
        !this.cityInput.contains(e.target) &&
        !this.recentCitiesDropdown.contains(e.target)
      ) {
        this.hideRecentCitiesDropdown();
      }
    });
  }

  showWelcomeMessage() {
    console.log("Weather App initialized successfully!");
  }

  validateCityInput(city) {
    const trimmedCity = city.trim();

    if (!trimmedCity) {
      this.showInputError("Please enter a city name");
      return false;
    }

    if (trimmedCity.length < 2) {
      this.showInputError("City name must be at least 2 characters long");
      return false;
    }

    if (!/^[a-zA-Z\s,.-]+$/.test(trimmedCity)) {
      this.showInputError("City name contains invalid characters");
      return false;
    }

    return true;
  }

  showInputError(message) {
    this.inputError.textContent = message;
    this.inputError.classList.remove("hidden");
    this.cityInput.classList.add("border-red-500", "error-shake");

    setTimeout(() => {
      this.cityInput.classList.remove("error-shake");
    }, 500);
  }

  clearInputError() {
    this.inputError.classList.add("hidden");
    this.cityInput.classList.remove("border-red-500");
  }

  // Recently searched cities functionality
  addToRecentCities(cityData) {
    const cityInfo = {
      name: cityData.name,
      country: cityData.country || cityData.sys?.country,
      displayName: `${cityData.name}, ${
        cityData.country || cityData.sys?.country
      }`,
      lat: cityData.coord?.lat || cityData.lat,
      lon: cityData.coord?.lon || cityData.lon,
      timestamp: Date.now(),
    };

    // Remove if already exists
    this.recentCities = this.recentCities.filter(
      (city) =>
        city.name.toLowerCase() !== cityInfo.name.toLowerCase() ||
        city.country !== cityInfo.country
    );

    // Add to beginning of array
    this.recentCities.unshift(cityInfo);

    // Keep only the maximum number of recent cities
    if (this.recentCities.length > this.maxRecentCities) {
      this.recentCities = this.recentCities.slice(0, this.maxRecentCities);
    }

    this.renderRecentCities();
  }

  renderRecentCities() {
    if (this.recentCities.length === 0) {
      this.recentCitiesList.innerHTML =
        '<div class="px-4 py-3 text-sm text-gray-500 text-center">No recent searches</div>';
      return;
    }

    this.recentCitiesList.innerHTML = this.recentCities
      .map(
        (city) => `
                    <div class="recent-city-item px-4 py-3 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                         data-lat="${city.lat}" data-lon="${
          city.lon
        }" data-name="${city.displayName}">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <i class="fas fa-map-marker-alt text-gray-400 mr-2"></i>
                                <span class="text-sm font-medium text-gray-700">${
                                  city.displayName
                                }</span>
                            </div>
                            <span class="text-xs text-gray-400">${this.getRelativeTime(
                              city.timestamp
                            )}</span>
                        </div>
                    </div>
                `
      )
      .join("");

    // Add click event listeners to recent city items
    this.recentCitiesList
      .querySelectorAll(".recent-city-item")
      .forEach((item) => {
        item.addEventListener("click", (e) => {
          const lat = parseFloat(e.currentTarget.dataset.lat);
          const lon = parseFloat(e.currentTarget.dataset.lon);
          const name = e.currentTarget.dataset.name;

          this.cityInput.value = name;
          this.hideRecentCitiesDropdown();
          this.fetchWeatherData(lat, lon, name);
        });
      });
  }

  getRelativeTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return "now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  updateDropdownVisibility() {
    if (
      this.recentCities.length > 0 &&
      document.activeElement === this.cityInput
    ) {
      this.showRecentCitiesDropdown();
    } else {
      this.hideRecentCitiesDropdown();
    }
  }

  showRecentCitiesDropdown() {
    if (this.recentCities.length === 0) return;

    this.recentCitiesDropdown.classList.remove("hidden");
    this.recentCitiesDropdown.classList.add("dropdown-slide-down");
  }

  hideRecentCitiesDropdown() {
    this.recentCitiesDropdown.classList.add("hidden");
    this.recentCitiesDropdown.classList.remove("dropdown-slide-down");
  }

  clearRecentCities() {
    this.recentCities = [];
    this.hideRecentCitiesDropdown();
    this.renderRecentCities();
  }

  showLoading() {
    this.loading.classList.remove("hidden");
    this.hideError();
    this.hideWeatherData();
  }

  hideLoading() {
    this.loading.classList.add("hidden");
  }

  showError(message) {
    this.errorText.textContent = message;
    this.errorMessage.classList.remove("hidden");
    this.hideLoading();
    this.hideWeatherData();
  }

  hideError() {
    this.errorMessage.classList.add("hidden");
  }

  hideWeatherData() {
    this.currentWeather.classList.add("hidden");
    this.forecast.classList.add("hidden");
  }

  showWeatherData() {
    this.currentWeather.classList.remove("hidden");
    this.forecast.classList.remove("hidden");
    this.currentWeather.classList.add("fade-in");
    this.forecast.classList.add("fade-in");
    this.hideError();
    this.hideLoading();
  }

  async handleCitySearch() {
    const city = this.cityInput.value;

    if (!this.validateCityInput(city)) {
      return;
    }

    try {
      this.showLoading();
      const coordinates = await this.getCityCoordinates(city.trim());
      await this.fetchWeatherData(coordinates.lat, coordinates.lon, city);

      // Add to recent cities after successful search
      this.addToRecentCities(coordinates);
    } catch (error) {
      this.showError(error.message);
    }
  }

  async handleLocationSearch() {
    if (!navigator.geolocation) {
      this.showError("Geolocation is not supported by this browser");
      return;
    }

    this.showLoading();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          await this.fetchWeatherData(latitude, longitude);
        } catch (error) {
          this.showError(error.message);
        }
      },
      (error) => {
        let errorMessage;
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage =
              "Location access denied. Please enable location services and try again.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information is unavailable.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out.";
            break;
          default:
            errorMessage =
              "An unknown error occurred while retrieving location.";
        }
        this.showError(errorMessage);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }

  async getCityCoordinates(city) {
    const url = `${this.GEOCODING_URL}?q=${encodeURIComponent(
      city
    )}&limit=1&appid=${this.API_KEY}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      throw new Error(
        `City "${city}" not found. Please check the spelling and try again.`
      );
    }

    return {
      lat: data[0].lat,
      lon: data[0].lon,
      name: data[0].name,
      country: data[0].country,
    };
  }

  async fetchWeatherData(lat, lon, cityName = null) {
    try {
      const [currentResponse, forecastResponse] = await Promise.all([
        fetch(
          `${this.BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=metric`
        ),
        fetch(
          `${this.BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=metric`
        ),
      ]);

      if (!currentResponse.ok || !forecastResponse.ok) {
        throw new Error("Failed to fetch weather data. Please try again.");
      }

      const currentData = await currentResponse.json();
      const forecastData = await forecastResponse.json();

      this.displayCurrentWeather(currentData);
      this.displayForecast(forecastData);
      this.showWeatherData();
    } catch (error) {
      if (error.name === "TypeError") {
        this.showError(
          "Network error. Please check your internet connection and try again."
        );
      } else {
        this.showError(error.message);
      }
    }
  }

  displayCurrentWeather(data) {
    const locationName = `${data.name}, ${data.sys.country}`;
    const temperature = Math.round(data.main.temp);
    const description = data.weather[0].description;
    const iconCode = data.weather[0].icon;
    const feelsLike = Math.round(data.main.feels_like);
    const humidity = data.main.humidity;
    const windSpeed = Math.round(data.wind.speed * 3.6); // Convert m/s to km/h
    const pressure = data.main.pressure;

    document.getElementById("locationName").textContent = locationName;
    document.getElementById("currentDate").textContent =
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    document.getElementById("temperature").textContent = `${temperature}°C`;
    document.getElementById("description").textContent = description;
    document.getElementById(
      "weatherIcon"
    ).src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    document.getElementById("feelsLike").textContent = `${feelsLike}°C`;
    document.getElementById("windSpeed").textContent = `${windSpeed} km/h`;
    document.getElementById("humidity").textContent = `${humidity}%`;
    document.getElementById("pressure").textContent = `${pressure} hPa`;

    // Add to recent cities when displaying current weather
    this.addToRecentCities(data);
  }

  displayForecast(data) {
    const forecastList = data.list
      .filter((item, index) => index % 8 === 0)
      .slice(0, 5);

    this.forecastContainer.innerHTML = "";

    forecastList.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const dayName = date.toLocaleDateString("en-US", {
        weekday: "short",
      });
      const dateStr = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const temp = Math.round(item.main.temp);
      const tempMin = Math.round(item.main.temp_min);
      const tempMax = Math.round(item.main.temp_max);
      const iconCode = item.weather[0].icon;
      const description = item.weather[0].description;
      const windSpeed = Math.round(item.wind.speed * 3.6);
      const humidity = item.main.humidity;

      const forecastCard = document.createElement("div");
      forecastCard.className =
        "forecast-card rounded-lg p-4 text-white text-center hover:bg-white hover:bg-opacity-20 transition-all duration-200";

      forecastCard.innerHTML = `
                        <div class="mb-3">
                            <h4 class="font-semibold text-lg">${dayName}</h4>
                            <p class="text-sm opacity-80">${dateStr}</p>
                        </div>
                        <div class="mb-3">
                            <img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" 
                                 alt="${description}" 
                                 class="w-16 h-16 mx-auto mb-2">
                            <p class="text-xs capitalize opacity-80">${description}</p>
                        </div>
                        <div class="mb-3">
                            <p class="text-2xl font-bold">${temp}°C</p>
                            <p class="text-sm opacity-80">${tempMin}° / ${tempMax}°</p>
                        </div>
                        <div class="grid grid-cols-2 gap-2 text-xs">
                            <div class="flex items-center justify-center">
                                <i class="fas fa-wind mr-1"></i>
                                <span>${windSpeed} km/h</span>
                            </div>
                            <div class="flex items-center justify-center">
                                <i class="fas fa-tint mr-1"></i>
                                <span>${humidity}%</span>
                            </div>
                        </div>
                    `;

      this.forecastContainer.appendChild(forecastCard);
    });
  }
}

// Initialize the weather app when the DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new WeatherApp();
});

// Handle API key notice
console.log(
  "Note: This demo uses a sample API key. For production use, please register at https://openweathermap.org/api and replace the API key in the code."
);
