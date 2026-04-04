// GigShield AI — In-Memory Database
// Pre-seeded with Bengaluru city grid zones and sample data

const db = {
    users: [],
    claims: [],
    fraudLogs: [],
    learningFeedback: {
        baseSeverity: 0.5,
        successRates: { "BLR-N1": 0.88, "BLR-N2": 0.76, "BLR-N3": 0.91, "BLR-S1": 0.72, "BLR-S2": 0.85, "BLR-S3": 0.69, "BLR-E1": 0.93, "BLR-E2": 0.80, "BLR-W1": 0.78, "BLR-W2": 0.88, "BLR-W3": 0.65, "BLR-C1": 0.90, "BLR-C2": 0.83, "BLR-C3": 0.71, "BLR-NE": 0.86, "BLR-SW": 0.74 }
    },
    digitalTwinNodes: [],

    // Bengaluru and Chennai zones with real coordinates
    zones: [
        { id: "BLR-N1", city: "Bengaluru", name: "Hebbal", area: "North", lat: 13.035, lng: 77.597, riskScore: 28, demand: 8, gigShieldScore: 72, workerCount: 12, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-N2", city: "Bengaluru", name: "Yelahanka", area: "North", lat: 13.101, lng: 77.596, riskScore: 35, demand: 6, gigShieldScore: 65, workerCount: 8, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-N3", city: "Bengaluru", name: "Jakkur", area: "North", lat: 13.073, lng: 77.622, riskScore: 22, demand: 7, gigShieldScore: 78, workerCount: 10, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-S1", city: "Bengaluru", name: "Bannerghatta Road", area: "South", lat: 12.878, lng: 77.597, riskScore: 65, demand: 9, gigShieldScore: 45, workerCount: 18, claimsToday: 2, weatherStatus: "RISK" },
        { id: "BLR-S2", city: "Bengaluru", name: "Electronic City", area: "South", lat: 12.840, lng: 77.676, riskScore: 42, demand: 10, gigShieldScore: 58, workerCount: 22, claimsToday: 1, weatherStatus: "MODERATE" },
        { id: "BLR-S3", city: "Bengaluru", name: "Begur", area: "South", lat: 12.877, lng: 77.634, riskScore: 78, demand: 5, gigShieldScore: 30, workerCount: 7, claimsToday: 3, weatherStatus: "CRITICAL" },
        { id: "BLR-E1", city: "Bengaluru", name: "Whitefield", area: "East", lat: 12.969, lng: 77.750, riskScore: 20, demand: 9, gigShieldScore: 85, workerCount: 25, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-E2", city: "Bengaluru", name: "Marathahalli", area: "East", lat: 12.959, lng: 77.699, riskScore: 45, demand: 8, gigShieldScore: 60, workerCount: 19, claimsToday: 1, weatherStatus: "MODERATE" },
        { id: "BLR-W1", city: "Bengaluru", name: "Rajajinagar", area: "West", lat: 12.994, lng: 77.552, riskScore: 55, demand: 7, gigShieldScore: 50, workerCount: 14, claimsToday: 1, weatherStatus: "RISK" },
        { id: "BLR-W2", city: "Bengaluru", name: "Vijayanagar", area: "West", lat: 12.965, lng: 77.519, riskScore: 38, demand: 8, gigShieldScore: 68, workerCount: 16, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-W3", city: "Bengaluru", name: "Kengeri", area: "West", lat: 12.912, lng: 77.482, riskScore: 72, demand: 4, gigShieldScore: 35, workerCount: 6, claimsToday: 2, weatherStatus: "CRITICAL" },
        { id: "BLR-C1", city: "Bengaluru", name: "MG Road", area: "Central", lat: 12.975, lng: 77.607, riskScore: 18, demand: 10, gigShieldScore: 88, workerCount: 30, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-C2", city: "Bengaluru", name: "Indiranagar", area: "Central", lat: 12.979, lng: 77.639, riskScore: 30, demand: 9, gigShieldScore: 76, workerCount: 24, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-C3", city: "Bengaluru", name: "Koramangala", area: "Central", lat: 12.934, lng: 77.614, riskScore: 52, demand: 9, gigShieldScore: 55, workerCount: 21, claimsToday: 1, weatherStatus: "MODERATE" },
        { id: "BLR-NE", city: "Bengaluru", name: "Banaswadi", area: "NorthEast", lat: 13.012, lng: 77.658, riskScore: 32, demand: 7, gigShieldScore: 70, workerCount: 13, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "BLR-SW", city: "Bengaluru", name: "Jayanagar", area: "SouthWest", lat: 12.926, lng: 77.583, riskScore: 40, demand: 8, gigShieldScore: 63, workerCount: 17, claimsToday: 1, weatherStatus: "MODERATE" },
        
        { id: "MAA-C1", city: "Chennai", name: "T. Nagar", area: "Central", lat: 13.040, lng: 80.233, riskScore: 25, demand: 10, gigShieldScore: 75, workerCount: 25, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "MAA-S1", city: "Chennai", name: "Velachery", area: "South", lat: 12.980, lng: 80.222, riskScore: 60, demand: 9, gigShieldScore: 40, workerCount: 18, claimsToday: 2, weatherStatus: "RISK" },
        { id: "MAA-S2", city: "Chennai", name: "Adyar", area: "South", lat: 13.003, lng: 80.256, riskScore: 32, demand: 8, gigShieldScore: 68, workerCount: 15, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "MAA-S3", city: "Chennai", name: "OMR", area: "South", lat: 12.890, lng: 80.228, riskScore: 75, demand: 7, gigShieldScore: 25, workerCount: 10, claimsToday: 3, weatherStatus: "CRITICAL" },
        { id: "MAA-N1", city: "Chennai", name: "Anna Nagar", area: "North", lat: 13.085, lng: 80.210, riskScore: 28, demand: 8, gigShieldScore: 72, workerCount: 22, claimsToday: 0, weatherStatus: "SAFE" },
        { id: "MAA-N2", city: "Chennai", name: "Perambur", area: "North", lat: 13.107, lng: 80.246, riskScore: 45, demand: 6, gigShieldScore: 55, workerCount: 12, claimsToday: 1, weatherStatus: "MODERATE" },
        { id: "MAA-W1", city: "Chennai", name: "Porur", area: "West", lat: 13.033, lng: 80.160, riskScore: 50, demand: 7, gigShieldScore: 50, workerCount: 14, claimsToday: 1, weatherStatus: "MODERATE" },
        { id: "MAA-C2", city: "Chennai", name: "Nungambakkam", area: "Central", lat: 13.060, lng: 80.240, riskScore: 20, demand: 9, gigShieldScore: 80, workerCount: 20, claimsToday: 0, weatherStatus: "SAFE" }
    ],

    // Weekly heatmap history (last 7 days per zone, auto-populated)
    heatmapHistory: (() => {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const zoneIds = ["BLR-N1","BLR-N2","BLR-N3","BLR-S1","BLR-S2","BLR-S3","BLR-E1","BLR-E2","BLR-W1","BLR-W2","BLR-W3","BLR-C1","BLR-C2","BLR-C3","BLR-NE","BLR-SW",
                         "MAA-C1","MAA-S1","MAA-S2","MAA-S3","MAA-N1","MAA-N2","MAA-W1","MAA-C2"];
        const history = {};
        zoneIds.forEach(id => {
            history[id] = days.map(day => ({
                day,
                riskScore: Math.floor(20 + Math.random() * 70),
                claims: Math.floor(Math.random() * 4)
            }));
        });
        return history;
    })(),

    // Wallet store (userId → { balance, savings, transactions })
    wallets: {}
};

module.exports = db;
