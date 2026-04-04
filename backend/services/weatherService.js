const axios = require('axios');
const API_KEY = process.env.WEATHER_API_KEY || '02b59378470573c54b2f3ed6ec37a45d';

// Get current weather for a city
exports.getWeather = async (city) => {
    try {
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`,
            { timeout: 5000 }
        );
        const data = response.data;
        const main = data.weather[0].main;
        const description = data.weather[0].description;
        const temp = data.main.temp;
        const humidity = data.main.humidity;
        const windSpeed = data.wind ? data.wind.speed : 0;
        const rain = data.rain ? (data.rain['1h'] || data.rain['3h'] || 0) : 0;
        const clouds = data.clouds ? data.clouds.all : 0;
        const visibility = data.visibility || 10000;
        return { main, description, temp, humidity, windSpeed, rain, clouds, visibility, city };
    } catch (error) {
        console.warn(`Weather API failed for "${city}", using simulated data:`, error.message);
        // Fallback simulated weather so the app never breaks
        return {
            main: 'Clear', description: 'clear sky',
            temp: 28, humidity: 60, windSpeed: 3, rain: 0, clouds: 20, visibility: 10000,
            city, simulated: true
        };
    }
};

// Get 3-hour forecast timeline (next 9 hours = 3 time points)
exports.getWeatherForecast = async (city) => {
    try {
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&cnt=3`,
            { timeout: 5000 }
        );
        return response.data.list.map((item, i) => ({
            hourOffset: (i + 1) * 3,
            main: item.weather[0].main,
            temp: item.main.temp,
            rain: item.rain ? (item.rain['3h'] || 0) : 0,
            probability: item.pop * 100 // Probability of precipitation
        }));
    } catch (error) {
        console.warn('Forecast API failed, generating simulated forecast');
        return [1, 2, 3].map(i => ({
            hourOffset: i * 3,
            main: 'Clouds',
            temp: 27 + Math.random() * 5,
            rain: Math.random() * 2,
            probability: Math.random() * 40
        }));
    }
};

// Calculate comprehensive Disruption Risk Score (0–100)
exports.calculateRisk = (weather) => {
    let riskScore = 0;
    let factors = [];

    // Rain intensity factor (0–40 pts)
    if (weather.rain > 15) {
        riskScore += 40; factors.push('Extreme rain');
    } else if (weather.rain > 7) {
        riskScore += 30; factors.push('Heavy rain');
    } else if (weather.rain > 2) {
        riskScore += 18; factors.push('Moderate rain');
    } else if (weather.rain > 0.5) {
        riskScore += 8; factors.push('Light rain');
    }

    // Temperature extreme factor (0–30 pts)
    if (weather.temp > 42) {
        riskScore += 30; factors.push('Extreme heat');
    } else if (weather.temp > 38) {
        riskScore += 22; factors.push('Very hot');
    } else if (weather.temp > 35) {
        riskScore += 15; factors.push('Hot');
    } else if (weather.temp < 8) {
        riskScore += 20; factors.push('Cold conditions');
    }

    // Weather condition factor (0–20 pts)
    const conditionMap = {
        'Thunderstorm': 20, 'Drizzle': 10, 'Rain': 15,
        'Snow': 18, 'Fog': 12, 'Mist': 8, 'Haze': 6,
        'Smoke': 14, 'Dust': 12
    };
    if (conditionMap[weather.main]) {
        riskScore += conditionMap[weather.main];
        factors.push(weather.main);
    }

    // Visibility factor (0–10 pts)
    if (weather.visibility < 1000) {
        riskScore += 10; factors.push('Very low visibility');
    } else if (weather.visibility < 3000) {
        riskScore += 5; factors.push('Low visibility');
    }

    // Wind speed factor (0–10 pts)
    if (weather.windSpeed > 15) {
        riskScore += 10; factors.push('High winds');
    } else if (weather.windSpeed > 9) {
        riskScore += 5; factors.push('Strong winds');
    }

    riskScore = Math.min(100, Math.round(riskScore));

    let riskTier = 'Low';
    if (riskScore >= 70) riskTier = 'High';
    else if (riskScore >= 40) riskTier = 'Medium';

    return { riskScore, riskTier, factors };
};
