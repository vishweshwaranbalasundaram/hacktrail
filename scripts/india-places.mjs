// Rough coordinates for Indian cities and state centroids, used to place
// live listings on the map for state filtering and distance sorting.
// Straight-line accuracy only — good enough for "how far is this".

export const STATES = {
  "Andhra Pradesh": [15.9129, 79.74], "Arunachal Pradesh": [28.218, 94.7278],
  "Assam": [26.2006, 92.9376], "Bihar": [25.0961, 85.3131],
  "Chhattisgarh": [21.2787, 81.8661], "Goa": [15.2993, 74.124],
  "Gujarat": [22.2587, 71.1924], "Haryana": [29.0588, 76.0856],
  "Himachal Pradesh": [31.1048, 77.1734], "Jharkhand": [23.6102, 85.2799],
  "Karnataka": [15.3173, 75.7139], "Kerala": [10.8505, 76.2711],
  "Madhya Pradesh": [22.9734, 78.6569], "Maharashtra": [19.7515, 75.7139],
  "Manipur": [24.6637, 93.9063], "Meghalaya": [25.467, 91.3662],
  "Mizoram": [23.1645, 92.9376], "Nagaland": [26.1584, 94.5624],
  "Odisha": [20.9517, 85.0985], "Punjab": [31.1471, 75.3412],
  "Rajasthan": [27.0238, 74.2179], "Sikkim": [27.533, 88.5122],
  "Tamil Nadu": [11.1271, 78.6569], "Telangana": [18.1124, 79.0193],
  "Tripura": [23.9408, 91.9882], "Uttar Pradesh": [26.8467, 80.9462],
  "Uttarakhand": [30.0668, 79.0193], "West Bengal": [22.9868, 87.855],
  "Delhi": [28.7041, 77.1025], "Jammu & Kashmir": [33.7782, 76.5762],
  "Ladakh": [34.1526, 77.577], "Chandigarh": [30.7333, 76.7794],
  "Puducherry": [11.9416, 79.8083]
};

// Alternate spellings that show up in listings.
export const STATE_ALIASES = {
  "orissa": "Odisha", "keralam": "Kerala", "new delhi": "Delhi", "nct of delhi": "Delhi", "delhi ncr": "Delhi",
  "jammu and kashmir": "Jammu & Kashmir", "j&k": "Jammu & Kashmir", "pondicherry": "Puducherry",
  "tamilnadu": "Tamil Nadu", "t.n.": "Tamil Nadu", "uttaranchal": "Uttarakhand",
  "telengana": "Telangana", "karnatka": "Karnataka", "maharastra": "Maharashtra"
};

// city: [state, lat, lng]
export const CITIES = {
  "chennai": ["Tamil Nadu", 13.0827, 80.2707], "coimbatore": ["Tamil Nadu", 11.0168, 76.9558],
  "madurai": ["Tamil Nadu", 9.9252, 78.1198], "tiruchirappalli": ["Tamil Nadu", 10.7905, 78.7047],
  "trichy": ["Tamil Nadu", 10.7905, 78.7047], "salem": ["Tamil Nadu", 11.6643, 78.146],
  "vellore": ["Tamil Nadu", 12.9165, 79.1325], "tirunelveli": ["Tamil Nadu", 8.7139, 77.7567],
  "erode": ["Tamil Nadu", 11.341, 77.7172], "thanjavur": ["Tamil Nadu", 10.787, 79.1378],
  "kanchipuram": ["Tamil Nadu", 12.8342, 79.7036], "chengalpattu": ["Tamil Nadu", 12.6819, 79.9888],
  "kattankulathur": ["Tamil Nadu", 12.8231, 80.0442], "thandalam": ["Tamil Nadu", 13.0083, 80.0036],
  "sriperumbudur": ["Tamil Nadu", 12.9675, 79.9419], "tiruppur": ["Tamil Nadu", 11.1085, 77.3411],
  "hosur": ["Tamil Nadu", 12.7409, 77.8253], "kumbakonam": ["Tamil Nadu", 10.9617, 79.3881],
  "nagercoil": ["Tamil Nadu", 8.1833, 77.4119], "karur": ["Tamil Nadu", 10.9601, 78.0766],
  "dindigul": ["Tamil Nadu", 10.3624, 77.9695], "namakkal": ["Tamil Nadu", 11.2189, 78.1674],
  "sivakasi": ["Tamil Nadu", 9.4533, 77.8024], "thoothukudi": ["Tamil Nadu", 8.7642, 78.1348],
  "bengaluru": ["Karnataka", 12.9716, 77.5946], "bangalore": ["Karnataka", 12.9716, 77.5946],
  "mysuru": ["Karnataka", 12.2958, 76.6394], "mysore": ["Karnataka", 12.2958, 76.6394],
  "mangaluru": ["Karnataka", 12.9141, 74.856], "mangalore": ["Karnataka", 12.9141, 74.856],
  "manipal": ["Karnataka", 13.3525, 74.7928], "udupi": ["Karnataka", 13.3409, 74.7421],
  "hubli": ["Karnataka", 15.3647, 75.124], "hubballi": ["Karnataka", 15.3647, 75.124],
  "belagavi": ["Karnataka", 15.8497, 74.4977], "belgaum": ["Karnataka", 15.8497, 74.4977],
  "davangere": ["Karnataka", 14.4644, 75.9218], "tumakuru": ["Karnataka", 13.3379, 77.1173],
  "surathkal": ["Karnataka", 13.0108, 74.7943], "kalaburagi": ["Karnataka", 17.3297, 76.8343],
  "hyderabad": ["Telangana", 17.385, 78.4867], "secunderabad": ["Telangana", 17.4399, 78.4983],
  "warangal": ["Telangana", 17.9689, 79.5941], "karimnagar": ["Telangana", 18.4386, 79.1288],
  "visakhapatnam": ["Andhra Pradesh", 17.6868, 83.2185], "vizag": ["Andhra Pradesh", 17.6868, 83.2185],
  "vijayawada": ["Andhra Pradesh", 16.5062, 80.648], "guntur": ["Andhra Pradesh", 16.3067, 80.4365],
  "tirupati": ["Andhra Pradesh", 13.6288, 79.4192], "amaravati": ["Andhra Pradesh", 16.5131, 80.5165],
  "kakinada": ["Andhra Pradesh", 16.9891, 82.2475], "nellore": ["Andhra Pradesh", 14.4426, 79.9865],
  "kochi": ["Kerala", 9.9312, 76.2673], "cochin": ["Kerala", 9.9312, 76.2673],
  "ernakulam": ["Kerala", 9.9816, 76.2999], "thiruvananthapuram": ["Kerala", 8.5241, 76.9366],
  "trivandrum": ["Kerala", 8.5241, 76.9366], "kozhikode": ["Kerala", 11.2588, 75.7804],
  "calicut": ["Kerala", 11.2588, 75.7804], "thrissur": ["Kerala", 10.5276, 76.2144],
  "kollam": ["Kerala", 8.8932, 76.6141], "kottayam": ["Kerala", 9.5916, 76.5222],
  "palakkad": ["Kerala", 10.7867, 76.6548], "kannur": ["Kerala", 11.8745, 75.3704], "amritapuri": ["Kerala", 9.0935, 76.4908],
  "mumbai": ["Maharashtra", 19.076, 72.8777], "navi mumbai": ["Maharashtra", 19.033, 73.0297],
  "thane": ["Maharashtra", 19.2183, 72.9781], "pune": ["Maharashtra", 18.5204, 73.8567],
  "nagpur": ["Maharashtra", 21.1458, 79.0882], "nashik": ["Maharashtra", 19.9975, 73.7898],
  "aurangabad": ["Maharashtra", 19.8762, 75.3433], "chhatrapati sambhajinagar": ["Maharashtra", 19.8762, 75.3433],
  "kolhapur": ["Maharashtra", 16.705, 74.2433], "solapur": ["Maharashtra", 17.6599, 75.9064],
  "amravati": ["Maharashtra", 20.9374, 77.7796], "lonavala": ["Maharashtra", 18.7546, 73.4062],
  "delhi": ["Delhi", 28.6139, 77.209], "new delhi": ["Delhi", 28.6139, 77.209],
  "noida": ["Uttar Pradesh", 28.5355, 77.391], "greater noida": ["Uttar Pradesh", 28.4744, 77.504],
  "ghaziabad": ["Uttar Pradesh", 28.6692, 77.4538], "lucknow": ["Uttar Pradesh", 26.8467, 80.9462],
  "kanpur": ["Uttar Pradesh", 26.4499, 80.3319], "varanasi": ["Uttar Pradesh", 25.3176, 82.9739],
  "prayagraj": ["Uttar Pradesh", 25.4358, 81.8463], "allahabad": ["Uttar Pradesh", 25.4358, 81.8463],
  "agra": ["Uttar Pradesh", 27.1767, 78.0081], "meerut": ["Uttar Pradesh", 28.9845, 77.7064],
  "gorakhpur": ["Uttar Pradesh", 26.7606, 83.3732], "mathura": ["Uttar Pradesh", 27.4924, 77.6737],
  "gurugram": ["Haryana", 28.4595, 77.0266], "gurgaon": ["Haryana", 28.4595, 77.0266],
  "faridabad": ["Haryana", 28.4089, 77.3178], "kurukshetra": ["Haryana", 29.9695, 76.8783],
  "sonipat": ["Haryana", 28.9931, 77.0151], "panipat": ["Haryana", 29.3909, 76.9635],
  "chandigarh": ["Chandigarh", 30.7333, 76.7794], "mohali": ["Punjab", 30.7046, 76.7179],
  "ludhiana": ["Punjab", 30.901, 75.8573], "amritsar": ["Punjab", 31.634, 74.8723],
  "jalandhar": ["Punjab", 31.326, 75.5762], "patiala": ["Punjab", 30.3398, 76.3869],
  "phagwara": ["Punjab", 31.2232, 75.7671], "rajpura": ["Punjab", 30.4781, 76.5939],
  "jaipur": ["Rajasthan", 26.9124, 75.7873], "jodhpur": ["Rajasthan", 26.2389, 73.0243],
  "udaipur": ["Rajasthan", 24.5854, 73.7125], "kota": ["Rajasthan", 25.2138, 75.8648],
  "pilani": ["Rajasthan", 28.3802, 75.6092], "ajmer": ["Rajasthan", 26.4499, 74.6399],
  "bikaner": ["Rajasthan", 28.0229, 73.3119],
  "ahmedabad": ["Gujarat", 23.0225, 72.5714], "gandhinagar": ["Gujarat", 23.2156, 72.6369],
  "surat": ["Gujarat", 21.1702, 72.8311], "vadodara": ["Gujarat", 22.3072, 73.1812],
  "rajkot": ["Gujarat", 22.3039, 70.8022], "anand": ["Gujarat", 22.5645, 72.9289],
  "bhopal": ["Madhya Pradesh", 23.2599, 77.4126], "indore": ["Madhya Pradesh", 22.7196, 75.8577],
  "gwalior": ["Madhya Pradesh", 26.2183, 78.1828], "jabalpur": ["Madhya Pradesh", 23.1815, 79.9864],
  "ujjain": ["Madhya Pradesh", 23.1765, 75.7885],
  "kolkata": ["West Bengal", 22.5726, 88.3639], "calcutta": ["West Bengal", 22.5726, 88.3639],
  "howrah": ["West Bengal", 22.5958, 88.2636], "durgapur": ["West Bengal", 23.5204, 87.3119],
  "kharagpur": ["West Bengal", 22.346, 87.232], "siliguri": ["West Bengal", 26.7271, 88.3953],
  "asansol": ["West Bengal", 23.6739, 86.9524],
  "bhubaneswar": ["Odisha", 20.2961, 85.8245], "cuttack": ["Odisha", 20.4625, 85.883],
  "rourkela": ["Odisha", 22.2604, 84.8536], "sambalpur": ["Odisha", 21.4669, 83.9812],
  "patna": ["Bihar", 25.5941, 85.1376], "gaya": ["Bihar", 24.7914, 85.0002],
  "ranchi": ["Jharkhand", 23.3441, 85.3096], "jamshedpur": ["Jharkhand", 22.8046, 86.2029],
  "dhanbad": ["Jharkhand", 23.7957, 86.4304],
  "raipur": ["Chhattisgarh", 21.2514, 81.6296], "bhilai": ["Chhattisgarh", 21.1938, 81.3509],
  "bilaspur": ["Chhattisgarh", 22.0797, 82.1409],
  "guwahati": ["Assam", 26.1445, 91.7362], "silchar": ["Assam", 24.8333, 92.7789],
  "dehradun": ["Uttarakhand", 30.3165, 78.0322], "roorkee": ["Uttarakhand", 29.8543, 77.888],
  "haridwar": ["Uttarakhand", 29.9457, 78.1642],
  "shimla": ["Himachal Pradesh", 31.1048, 77.1734], "mandi": ["Himachal Pradesh", 31.7087, 76.9320],
  "hamirpur": ["Himachal Pradesh", 31.6862, 76.5213],
  "srinagar": ["Jammu & Kashmir", 34.0837, 74.7973], "jammu": ["Jammu & Kashmir", 32.7266, 74.857],
  "panaji": ["Goa", 15.4909, 73.8278], "goa": ["Goa", 15.2993, 74.124],
  "puducherry": ["Puducherry", 11.9416, 79.8083], "pondicherry": ["Puducherry", 11.9416, 79.8083],
  "shillong": ["Meghalaya", 25.5788, 91.8933], "imphal": ["Manipur", 24.817, 93.9368],
  "agartala": ["Tripura", 23.8315, 91.2868], "gangtok": ["Sikkim", 27.3389, 88.6065],
  "aizawl": ["Mizoram", 23.7271, 92.7176], "kohima": ["Nagaland", 25.6751, 94.1086],
  "itanagar": ["Arunachal Pradesh", 27.0844, 93.6053], "leh": ["Ladakh", 34.1526, 77.577]
};

export const INDIA_CENTER = [20.5937, 78.9629];

// Find [state, lat, lng, cityName] from free-form location text.
export function locate(...parts) {
  const text = parts.filter(Boolean).join(", ").toLowerCase();
  if (!text) return null;
  // Longest city names first so "navi mumbai" beats "mumbai".
  const cityKeys = Object.keys(CITIES).sort((a, b) => b.length - a.length);
  for (const c of cityKeys) {
    const re = new RegExp(`(^|[^a-z])${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
    if (re.test(text)) {
      const [state, lat, lng] = CITIES[c];
      return { state, lat, lng, city: c.replace(/\b\w/g, m => m.toUpperCase()) };
    }
  }
  const word = w => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(text);
  for (const [alias, state] of Object.entries(STATE_ALIASES)) {
    if (word(alias)) return { state, lat: STATES[state][0], lng: STATES[state][1], city: null };
  }
  for (const state of Object.keys(STATES)) {
    if (word(state.toLowerCase())) return { state, lat: STATES[state][0], lng: STATES[state][1], city: null };
  }
  return null;
}
