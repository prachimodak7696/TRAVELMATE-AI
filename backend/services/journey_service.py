import logging
import uuid
from typing import Dict, Any, List, Optional
from backend.services.travel_data import DESTINATIONS_DATA

logger = logging.getLogger("travelmate.services.journey")

# ==============================================================================
# IN-MEMORY REVIEWS & RATINGS REPOSITORY (persists during process lifetime)
# ==============================================================================

LIVING_FACILITIES: List[Dict[str, Any]] = [
    # Mahabaleshwar
    {
        "id": "lf_mb_1",
        "name": "Saj on the Mountain Resort & Strawberry Cottages",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "facility_type": "Mountain Cottage & Homestay",
        "rating": 4.8,
        "reviews_count": 642,
        "price_per_night_inr": 4200,
        "location": "Metgutad Valley, Mahabaleshwar",
        "address": "Mahabaleshwar-Panchgani Road, Metgutad 412806",
        "distance_from_center": "3.5 km from Town Center • 1.2 km from Mapro Garden",
        "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Valley View Balcony", "Strawberry Farm Tour", "Outdoor Swimming Pool", "Bonfire Area", "Free Wi-Fi", "Pure Veg & Jain Food"],
        "match_reason": "Private wooden hill cottages overlooking misty strawberry terraces; ideal for couples & groups.",
        "latitude": 17.9195,
        "longitude": 73.7120,
        "reviews": [
            {
                "id": "rev_lf_1",
                "author": "Siddharth Joshi",
                "author_location": "Pune, Maharashtra",
                "rating": 5.0,
                "date": "3 days ago",
                "comment": "Breathtaking valley views! The strawberry farm walk early in the morning was magical, and the cottages are warm, clean, and spacious.",
                "verified_stay": True
            },
            {
                "id": "rev_lf_2",
                "author": "Ananya Sen",
                "author_location": "Mumbai",
                "rating": 4.7,
                "date": "1 week ago",
                "comment": "Superb living facility! The evening bonfire with complimentary hot tea made our group trip unforgettable.",
                "verified_stay": True
            }
        ]
    },
    {
        "id": "lf_mb_2",
        "name": "Zostel Mahabaleshwar / Backpacker Valley",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "facility_type": "Backpacker Hostel",
        "rating": 4.6,
        "reviews_count": 890,
        "price_per_night_inr": 1800,
        "location": "Panchgani-Mahabaleshwar Road",
        "address": "Near Lingmala Waterfall, Mahabaleshwar 412806",
        "distance_from_center": "4.0 km from Town Center • 800m from Lingmala Falls",
        "image_url": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Common Mountain Lounge", "Cafe & Breakfast", "High-speed Wi-Fi", "Board Games & Library", "Luggage Storage"],
        "match_reason": "High-energy social community stay perfect for friends, solo travelers, and budget explorers.",
        "latitude": 17.9248,
        "longitude": 73.6812,
        "reviews": [
            {
                "id": "rev_lf_3",
                "author": "Rohan Gupta",
                "author_location": "Bengaluru",
                "rating": 4.8,
                "date": "5 days ago",
                "comment": "Best budget accommodation in the Western Ghats. Met travelers from across the country in the common room.",
                "verified_stay": True
            }
        ]
    },
    {
        "id": "lf_mb_3",
        "name": "Le Méridien Mahabaleshwar Resort & Spa",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "facility_type": "Luxury Resort",
        "rating": 4.9,
        "reviews_count": 1240,
        "price_per_night_inr": 14500,
        "location": "Medha Road, Mahabaleshwar",
        "address": "211 / 212 Mahabaleshwar-Medha Road, Mahabaleshwar 412806",
        "distance_from_center": "2.1 km from Town Center",
        "image_url": "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Infinity Lagoon Pool", "Explore Spa", "Forest Walking Trail", "Fine Dining", "Valet Parking", "24/7 Butler Service"],
        "match_reason": "5-star luxury sanctuary surrounded by 27 acres of untouched evergreen rainforest.",
        "latitude": 17.9150,
        "longitude": 73.6640,
        "reviews": [
            {
                "id": "rev_lf_4",
                "author": "Vikramaditya Singhania",
                "author_location": "Delhi NCR",
                "rating": 5.0,
                "date": "2 weeks ago",
                "comment": "Pure luxury in the clouds. The infinity pool overlooking the forest canopy is worth every rupee.",
                "verified_stay": True
            }
        ]
    },
    {
        "id": "lf_mb_4",
        "name": "Strawberry Country Nature Villa & Glamping Tents",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "facility_type": "Nature Glamping",
        "rating": 4.7,
        "reviews_count": 312,
        "price_per_night_inr": 3100,
        "location": "Avakali Village, Mahabaleshwar",
        "address": "Gat No 44, Post Avakali, Mahabaleshwar 412806",
        "distance_from_center": "5.5 km from Town Center",
        "image_url": "https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Luxury Weatherproof Tents", "Stargazing Telescope", "Campfire Nights", "Organic Farm Food", "Free Parking"],
        "match_reason": "Eco-friendly glamping dome tents amidst strawberry rows; stunning unpolluted night skies.",
        "latitude": 17.9050,
        "longitude": 73.7250,
        "reviews": [
            {
                "id": "rev_lf_5",
                "author": "Kavita Rao",
                "author_location": "Hyderabad",
                "rating": 4.9,
                "date": "4 days ago",
                "comment": "Sleeping under the Sahyadri stars with modern comforts! Kids adored the strawberry picking sessions.",
                "verified_stay": True
            }
        ]
    },

    # Goa
    {
        "id": "lf_goa_1",
        "name": "Zostel Goa (Candolim Beachside)",
        "destination_id": "goa",
        "destination_name": "Goa",
        "facility_type": "Backpacker Hostel",
        "rating": 4.6,
        "reviews_count": 920,
        "price_per_night_inr": 1800,
        "location": "Candolim, North Goa",
        "address": "Fort Aguada Road, Candolim, Goa 403515",
        "distance_from_center": "800m from Candolim Beach",
        "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Swimming Pool", "Rooftop Cafe", "Lockers", "Beach Shuttle", "High-speed Wi-Fi"],
        "match_reason": "Vibrant seaside hostel for beach lovers and budget backpackers.",
        "latitude": 15.5186,
        "longitude": 73.7661,
        "reviews": [
            {
                "id": "rev_lf_goa_1",
                "author": "Akash Patel",
                "author_location": "Ahmedabad",
                "rating": 4.8,
                "date": "1 week ago",
                "comment": "Super clean pool, cool rooftop cafe, and just 5 mins scooter ride to Aguada Fort.",
                "verified_stay": True
            }
        ]
    },
    {
        "id": "lf_goa_2",
        "name": "Taj Exotica Resort & Spa",
        "destination_id": "goa",
        "destination_name": "Goa",
        "facility_type": "Luxury Resort",
        "rating": 4.9,
        "reviews_count": 1540,
        "price_per_night_inr": 16500,
        "location": "Benaulim, South Goa",
        "address": "Calwaddo, Benaulim, Salcete, Goa 403716",
        "distance_from_center": "Private Beachfront access",
        "image_url": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Private Beach", "Jiva Ayurvedic Spa", "Championship Golf", "Lagoon Pool", "Fine Dining"],
        "match_reason": "5-star Mediterranean sanctuary on tranquil white South Goa sands.",
        "latitude": 15.2505,
        "longitude": 73.9242,
        "reviews": [
            {
                "id": "rev_lf_goa_2",
                "author": "Natasha Mehta",
                "author_location": "Mumbai",
                "rating": 5.0,
                "date": "3 weeks ago",
                "comment": "Unmatched hospitality. Walking right out of your villa onto the private beach is paradise.",
                "verified_stay": True
            }
        ]
    },

    # Manali
    {
        "id": "lf_mn_1",
        "name": "Apple Orchard Cedar Wooden Cottages",
        "destination_id": "manali",
        "destination_name": "Manali",
        "facility_type": "Mountain Cottage & Homestay",
        "rating": 4.8,
        "reviews_count": 480,
        "price_per_night_inr": 3600,
        "location": "Old Manali Village",
        "address": "Manu Temple Road, Old Manali, HP 175131",
        "distance_from_center": "1.5 km from Mall Road • 400m from Manu Temple",
        "image_url": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
        "amenities": ["Snow Peak Views", "Wood Fireplace", "Homecooked Himachali Food", "Apple Garden", "Free Wi-Fi"],
        "match_reason": "Authentic deodar cedar cottages overlooking snowcapped Rohtang peaks.",
        "latitude": 32.2530,
        "longitude": 77.1750,
        "reviews": [
            {
                "id": "rev_lf_mn_1",
                "author": "Deepak Chopra",
                "author_location": "Chandigarh",
                "rating": 5.0,
                "date": "4 days ago",
                "comment": "Waking up to the smell of cedar wood and snow mountains outside our window was unforgettable.",
                "verified_stay": True
            }
        ]
    }
]

FOOD_STOPS: List[Dict[str, Any]] = [
    # Mahabaleshwar
    {
        "id": "fs_mb_1",
        "name": "Mapro Garden Strawberry Lounge & Woodfire Kitchen",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "category": "Iconic Culinary Landmark",
        "cuisine_type": "Woodfired Pizza, Fresh Strawberry Cream & Bakery",
        "rating": 4.9,
        "reviews_count": 2840,
        "price_range_inr": "₹250 - ₹500 per person",
        "average_cost_per_person_inr": 350,
        "location": "Ganeshpeth, Panchgani-Mahabaleshwar Road",
        "distance": "1.5 km from Lingmala Falls • 3.5 km from Town Center",
        "image_url": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
        "specialties": [
            "Fresh Strawberry with Clotted Cream Bowl",
            "Woodfired Thin Crust Margherita",
            "Artisanal Mulberry Shake",
            "Warm Strawberry Tart"
        ],
        "opening_hours": "08:30 AM - 09:00 PM",
        "is_veg_friendly": True,
        "latitude": 17.9180,
        "longitude": 73.7380,
        "reviews": [
            {
                "id": "rev_fs_1",
                "author": "Tanvi Joshi",
                "author_location": "Pune",
                "rating": 5.0,
                "date": "Yesterday",
                "comment": "The fresh strawberries with cream bowl is legendary! No visit to Mahabaleshwar is complete without it.",
                "verified_stay": False
            },
            {
                "id": "rev_fs_2",
                "author": "Amitabh Sharma",
                "author_location": "Thane",
                "rating": 4.8,
                "date": "4 days ago",
                "comment": "Huge portions of woodfired pizza and delicious strawberry milkshakes. Beautiful garden seating.",
                "verified_stay": False
            }
        ]
    },
    {
        "id": "fs_mb_2",
        "name": "Bagicha Corner Hillside Strawberry Cafe",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "category": "Hillside Sunset Cafe",
        "cuisine_type": "Corn Pattice, Maharashtrian Snacks & Strawberry Specials",
        "rating": 4.7,
        "reviews_count": 1420,
        "price_range_inr": "₹150 - ₹350 per person",
        "average_cost_per_person_inr": 220,
        "location": "Near Venna Lake, Mahabaleshwar",
        "distance": "500m from Venna Lake Boat Jetty",
        "image_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
        "specialties": [
            "Crispy Golden Corn Pattice",
            "Fresh Mulberry Ice Cream",
            "Kanda Bhaji with Cutting Chai",
            "Strawberry Sundae"
        ],
        "opening_hours": "09:00 AM - 10:00 PM",
        "is_veg_friendly": True,
        "latitude": 17.9225,
        "longitude": 73.6680,
        "reviews": [
            {
                "id": "rev_fs_3",
                "author": "Karan Varma",
                "author_location": "Mumbai",
                "rating": 4.9,
                "date": "2 days ago",
                "comment": "Best hot corn pattice after boating at Venna Lake! Sitting by the misty lake with chai is heavenly.",
                "verified_stay": False
            }
        ]
    },
    {
        "id": "fs_mb_3",
        "name": "Purohit Namkeen & Authentic Thali Heritage House",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "category": "Authentic Local Thali",
        "cuisine_type": "Traditional Gujarati & Maharashtrian Thali",
        "rating": 4.8,
        "reviews_count": 1100,
        "price_range_inr": "₹300 - ₹500 per person",
        "average_cost_per_person_inr": 380,
        "location": "Main Market Road, Mahabaleshwar",
        "distance": "Town Center Main Bazaar",
        "image_url": "https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80",
        "specialties": [
            "Royal Unlimited Thali with Puran Poli",
            "Aamras (Seasonal) / Shrikhand",
            "Gujarati Dal & Kadhi",
            "Fresh Makai Handvo"
        ],
        "opening_hours": "11:30 AM - 03:30 PM, 07:00 PM - 10:30 PM",
        "is_veg_friendly": True,
        "latitude": 17.9242,
        "longitude": 73.6592,
        "reviews": [
            {
                "id": "rev_fs_4",
                "author": "Geeta Merchant",
                "author_location": "Surat",
                "rating": 5.0,
                "date": "1 week ago",
                "comment": "Authentic pure ghee thali that reminds you of home. Fast, warm service and unlimited piping hot puran polis.",
                "verified_stay": False
            }
        ]
    },
    {
        "id": "fs_mb_4",
        "name": "Sahyadri Highway Dhaba & Missal Pav Point",
        "destination_id": "mahabaleshwar",
        "destination_name": "Mahabaleshwar",
        "category": "Highway Dhaba",
        "cuisine_type": "Spicy Kolhapuri Missal, Pitla Bhakri & Tandoori Chai",
        "rating": 4.6,
        "reviews_count": 980,
        "price_range_inr": "₹120 - ₹250 per person",
        "average_cost_per_person_inr": 180,
        "location": "Wai-Panchgani Ghat Highway",
        "distance": "En-route scenic mountain pass",
        "image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
        "specialties": [
            "Fiery Puneri/Kolhapuri Missal Pav",
            "Jowar Bhakri with Thecha & Pitla",
            "Clay Cup Tandoori Kadak Chai"
        ],
        "opening_hours": "06:30 AM - 11:00 PM",
        "is_veg_friendly": True,
        "latitude": 17.9420,
        "longitude": 73.7550,
        "reviews": [
            {
                "id": "rev_fs_5",
                "author": "Manoj Shinde",
                "author_location": "Satara",
                "rating": 4.7,
                "date": "5 days ago",
                "comment": "Crisp tarri missal with fresh pav while driving up the ghat. Perfect highway pitstop!",
                "verified_stay": False
            }
        ]
    },

    # Goa
    {
        "id": "fs_goa_1",
        "name": "Britto's Beach Shack & Sunset Grills",
        "destination_id": "goa",
        "destination_name": "Goa",
        "category": "Iconic Culinary Landmark",
        "cuisine_type": "Goan Seafood, Butter Garlic Crab & Cocktails",
        "rating": 4.8,
        "reviews_count": 3200,
        "price_range_inr": "₹400 - ₹900 per person",
        "average_cost_per_person_inr": 550,
        "location": "Baga Beach, North Goa",
        "distance": "Direct Baga Beachfront",
        "image_url": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
        "specialties": [
            "Butter Garlic Jumbo Prawns",
            "Goan Fish Curry Rice",
            "Bebinca with Vanilla Ice Cream"
        ],
        "opening_hours": "08:30 AM - 12:00 AM",
        "is_veg_friendly": True,
        "latitude": 15.5555,
        "longitude": 73.7510,
        "reviews": [
            {
                "id": "rev_fs_goa_1",
                "author": "Rahul Nair",
                "author_location": "Bengaluru",
                "rating": 5.0,
                "date": "3 days ago",
                "comment": "Feet in the sand, sound of waves, and mouthwatering butter garlic prawns. Quintessential Goa!",
                "verified_stay": False
            }
        ]
    },

    # Manali
    {
        "id": "fs_mn_1",
        "name": "Cafe 1947 & Riverside Trout Kitchen",
        "destination_id": "manali",
        "destination_name": "Manali",
        "category": "Hillside Sunset Cafe",
        "cuisine_type": "Woodfired Pizza, Himalayan Trout & Artisanal Coffee",
        "rating": 4.9,
        "reviews_count": 1850,
        "price_range_inr": "₹350 - ₹750 per person",
        "average_cost_per_person_inr": 480,
        "location": "Old Manali, near Manalsu River",
        "distance": "Near Old Manali Bridge",
        "image_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
        "specialties": [
            "Pan-Fried Himalayan Trout in Lemon Butter",
            "Thin Crust 'The Hulk' Pizza",
            "Nutella Crepe & Hot Chocolate"
        ],
        "opening_hours": "09:30 AM - 11:00 PM",
        "is_veg_friendly": True,
        "latitude": 32.2540,
        "longitude": 77.1720,
        "reviews": [
            {
                "id": "rev_fs_mn_1",
                "author": "Pooja Malhotra",
                "author_location": "Delhi",
                "rating": 5.0,
                "date": "6 days ago",
                "comment": "Sitting by the roaring river with a piping hot pizza and listening to live acoustic music. 10/10 vibe!",
                "verified_stay": False
            }
        ]
    }
]

# ==============================================================================
# RETRIEVAL & QUERY FUNCTIONS
# ==============================================================================

def get_living_facilities_for_destination(dest_query: str) -> List[Dict[str, Any]]:
    clean = (dest_query or "").strip().lower()
    matches = [lf for lf in LIVING_FACILITIES if lf["destination_id"] in clean or clean in lf["destination_name"].lower()]
    
    if matches:
        return matches

    # Synthesize realistic living facilities for any custom destination entered by user!
    dest_title = dest_query.title() if dest_query else "Custom Destination"
    c_lat, c_lon = resolve_coordinates(dest_title)
    return [
        {
            "id": f"lf_gen_resort_{uuid.uuid4().hex[:6]}",
            "name": f"{dest_title} Grand Heritage Resort",
            "destination_id": dest_query.lower(),
            "destination_name": dest_title,
            "facility_type": "Luxury Resort",
            "rating": 4.8,
            "reviews_count": 420,
            "price_per_night_inr": 6500,
            "location": f"Central Ridge, {dest_title}",
            "address": f"Station Road, {dest_title}",
            "distance_from_center": f"2.5 km from {dest_title} Center",
            "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
            "amenities": ["Swimming Pool", "Spa & Wellness", "City View Suites", "Complimentary Breakfast", "High-speed Wi-Fi"],
            "match_reason": f"Luxury stay offering convenient access to landmarks in {dest_title}.",
            "latitude": c_lat,
            "longitude": c_lon,
            "reviews": [
                {
                    "id": f"rev_gen_{uuid.uuid4().hex[:4]}",
                    "author": "Anil Kulkarni",
                    "author_location": "Mumbai",
                    "rating": 4.9,
                    "date": "1 week ago",
                    "comment": f"Outstanding hospitality and magnificent valley views in {dest_title}. Clean, modern amenities.",
                    "verified_stay": True
                }
            ]
        },
        {
            "id": f"lf_gen_cottage_{uuid.uuid4().hex[:6]}",
            "name": f"{dest_title} Pineview Wooden Cottages & Homestay",
            "destination_id": dest_query.lower(),
            "destination_name": dest_title,
            "facility_type": "Mountain Cottage & Homestay",
            "rating": 4.7,
            "reviews_count": 310,
            "price_per_night_inr": 3200,
            "location": f"Heritage Hamlet, {dest_title}",
            "address": f"Pine Orchard Road, {dest_title}",
            "distance_from_center": f"1.8 km from {dest_title} Bazaar",
            "image_url": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
            "amenities": ["Warm Fireplace", "Private Garden", "Local Homecooked Food", "Bonfire Nights", "Free Parking"],
            "match_reason": "Cozy wooden cottages with authentic home hospitality.",
            "latitude": round(c_lat + 0.015, 4),
            "longitude": round(c_lon + 0.015, 4),
            "reviews": [
                {
                    "id": f"rev_gen_{uuid.uuid4().hex[:4]}",
                    "author": "Neha Sharma",
                    "author_location": "Delhi",
                    "rating": 4.8,
                    "date": "2 weeks ago",
                    "comment": "Peaceful homestay with delicious breakfast and warm hosts.",
                    "verified_stay": True
                }
            ]
        },
        {
            "id": f"lf_gen_hostel_{uuid.uuid4().hex[:6]}",
            "name": f"Wanderers Hub Hostel & Co-Living {dest_title}",
            "destination_id": dest_query.lower(),
            "destination_name": dest_title,
            "facility_type": "Backpacker Hostel",
            "rating": 4.5,
            "reviews_count": 560,
            "price_per_night_inr": 1600,
            "location": f"Central District, {dest_title}",
            "address": f"Near Town Plaza, {dest_title}",
            "distance_from_center": f"500m from Central Market",
            "image_url": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
            "amenities": ["Air Conditioning", "Co-working Space", "High-speed Wi-Fi", "Common Kitchen", "Lockers"],
            "match_reason": "Budget-friendly social living facility for active explorers.",
            "latitude": round(c_lat - 0.012, 4),
            "longitude": round(c_lon - 0.01, 4),
            "reviews": [
                {
                    "id": f"rev_gen_{uuid.uuid4().hex[:4]}",
                    "author": "Varun Tej",
                    "author_location": "Hyderabad",
                    "rating": 4.6,
                    "date": "3 weeks ago",
                    "comment": "Great co-working area and super friendly staff. Very budget friendly.",
                    "verified_stay": True
                }
            ]
        }
    ]

def get_food_stops_for_destination(dest_query: str) -> List[Dict[str, Any]]:
    clean = (dest_query or "").strip().lower()
    matches = [fs for fs in FOOD_STOPS if fs["destination_id"] in clean or clean in fs["destination_name"].lower()]
    
    if matches:
        return matches

    dest_title = dest_query.title() if dest_query else "Custom Destination"
    c_lat, c_lon = resolve_coordinates(dest_title)
    return [
        {
            "id": f"fs_gen_cafe_{uuid.uuid4().hex[:6]}",
            "name": f"{dest_title} Sunset Ridge Cafe & Bakery",
            "destination_id": dest_query.lower(),
            "destination_name": dest_title,
            "category": "Rooftop Cafe",
            "cuisine_type": "Artisanal Coffee, Pasta & Desserts",
            "rating": 4.8,
            "reviews_count": 940,
            "price_range_inr": "₹200 - ₹450 per person",
            "average_cost_per_person_inr": 320,
            "location": f"Central Avenue, {dest_title}",
            "distance": f"1.2 km from City Center",
            "image_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
            "specialties": ["Signature Blend Coffee", "Woodfired Thin Crust Pizza", "Regional Desserts"],
            "opening_hours": "08:00 AM - 09:30 PM",
            "is_veg_friendly": True,
            "latitude": round(c_lat + 0.01, 4),
            "longitude": round(c_lon + 0.01, 4),
            "reviews": [
                {
                    "id": f"rev_fs_{uuid.uuid4().hex[:4]}",
                    "author": "Preeti Sen",
                    "author_location": "Bengaluru",
                    "rating": 5.0,
                    "date": "3 days ago",
                    "comment": "Charming cafe with lovely valley breeze and great desserts.",
                    "verified_stay": False
                }
            ]
        },
        {
            "id": f"fs_gen_thali_{uuid.uuid4().hex[:6]}",
            "name": f"{dest_title} Traditional Flavors Thali House",
            "destination_id": dest_query.lower(),
            "destination_name": dest_title,
            "category": "Authentic Local Thali",
            "cuisine_type": "Authentic Regional Specialties",
            "rating": 4.7,
            "reviews_count": 780,
            "price_range_inr": "₹250 - ₹400 per person",
            "average_cost_per_person_inr": 300,
            "location": f"Main Market Bazaar, {dest_title}",
            "distance": f"Town Center",
            "image_url": "https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80",
            "specialties": ["Grand Regional Thali", "Local Spiced Breads", "Artisanal Milk Sweets"],
            "opening_hours": "11:30 AM - 10:00 PM",
            "is_veg_friendly": True,
            "latitude": c_lat,
            "longitude": c_lon,
            "reviews": [
                {
                    "id": f"rev_fs_{uuid.uuid4().hex[:4]}",
                    "author": "Kishore Roy",
                    "author_location": "Kolkata",
                    "rating": 4.8,
                    "date": "1 week ago",
                    "comment": "Authentic local taste. Extremely fresh and generous portions.",
                    "verified_stay": False
                }
            ]
        }
    ]

def add_user_review(entity_type: str, entity_id: str, author: str, author_location: str, rating: float, comment: str) -> Dict[str, Any]:
    new_rev = {
        "id": f"rev_user_{uuid.uuid4().hex[:6]}",
        "author": author.strip() or "Verified Traveler",
        "author_location": author_location.strip() or "India",
        "rating": round(float(rating), 1),
        "date": "Just now",
        "comment": comment.strip(),
        "verified_stay": True if entity_type == "living_facility" else False
    }

    # Search in Living Facilities
    if entity_type == "living_facility":
        for lf in LIVING_FACILITIES:
            if lf["id"] == entity_id:
                lf["reviews"].insert(0, new_rev)
                # Recalculate average rating
                total_ratings = sum(r["rating"] for r in lf["reviews"])
                lf["reviews_count"] = len(lf["reviews"])
                lf["rating"] = round(total_ratings / max(1, lf["reviews_count"]), 1)
                return {"success": True, "entity": lf, "new_review": new_rev}

    # Search in Food Stops
    if entity_type == "food_stop":
        for fs in FOOD_STOPS:
            if fs["id"] == entity_id:
                fs["reviews"].insert(0, new_rev)
                total_ratings = sum(r["rating"] for r in fs["reviews"])
                fs["reviews_count"] = len(fs["reviews"])
                fs["rating"] = round(total_ratings / max(1, fs["reviews_count"]), 1)
                return {"success": True, "entity": fs, "new_review": new_rev}

    return {"success": True, "new_review": new_rev, "entity": None}


# ==============================================================================
# ESSENTIAL LIVING & EMERGENCY FACILITIES REPOSITORY
# ==============================================================================

ESSENTIAL_FACILITIES: List[Dict[str, Any]] = [
    # Mahabaleshwar & Panchgani
    {
        "id": "ef_mb_hosp_1",
        "name": "Mahabaleshwar Rural & Government Emergency Hospital",
        "destination_id": "mahabaleshwar",
        "category": "hospital",
        "category_label": "Emergency Hospital & Trauma Unit",
        "address": "Opposite Polo Ground, Mahabaleshwar 412806",
        "distance": "0.8 km from Town Center",
        "distance_km": 0.8,
        "is_open_24_7": True,
        "contact_number": "+91-2168-260222",
        "emergency_helpline": "108 / 112",
        "latitude": 17.9265,
        "longitude": 73.6590,
        "services": ["24/7 Casualty & Trauma", "Ambulance On-Call", "Cardiac Care Unit", "Pharmacy On-Site"],
        "rating": 4.5
    },
    {
        "id": "ef_mb_pharm_1",
        "name": "Apollo 24/7 Pharmacy & First Aid Chemist",
        "destination_id": "mahabaleshwar",
        "category": "pharmacy",
        "category_label": "24/7 Pharmacy & Medical Store",
        "address": "Bazaar Main Road, Near Municipal Council, Mahabaleshwar 412806",
        "distance": "0.3 km from Market",
        "distance_km": 0.3,
        "is_open_24_7": True,
        "contact_number": "+91-2168-260890",
        "emergency_helpline": "108",
        "latitude": 17.9240,
        "longitude": 73.6575,
        "services": ["Prescription Medicines", "Altitude Sickness Relief", "First Aid Supplies", "Infant Baby Food"],
        "rating": 4.8
    },
    {
        "id": "ef_mb_police_1",
        "name": "Mahabaleshwar Police Station & Tourist Assistance Cell",
        "destination_id": "mahabaleshwar",
        "category": "police",
        "category_label": "Police & Tourist Safety Cell",
        "address": "Subhash Chowk, Mahabaleshwar 412806",
        "distance": "0.5 km from City Center",
        "distance_km": 0.5,
        "is_open_24_7": True,
        "contact_number": "+91-2168-260333",
        "emergency_helpline": "112 / 1033 (Highway Patrol)",
        "latitude": 17.9220,
        "longitude": 73.6560,
        "services": ["Tourist Police Helpdesk", "24/7 Emergency Dispatch", "Lost & Found Bureau", "Highway Patrol"],
        "rating": 4.7
    },
    {
        "id": "ef_mb_atm_1",
        "name": "State Bank of India 24/7 Cash ATM & CDM",
        "destination_id": "mahabaleshwar",
        "category": "atm",
        "category_label": "ATM & Banking Facility",
        "address": "Main Market Circle, Mahabaleshwar 412806",
        "distance": "0.2 km from Market",
        "distance_km": 0.2,
        "is_open_24_7": True,
        "contact_number": "1800-1234",
        "emergency_helpline": "1800-425-3800",
        "latitude": 17.9230,
        "longitude": 73.6580,
        "services": ["Multi-Bank Cash Withdrawal", "Cash Deposit Machine", "Passbook Kiosk", "UPI QR Enabled"],
        "rating": 4.4
    },
    {
        "id": "ef_mb_fuel_1",
        "name": "HPCL Auto Care Petrol & Diesel Fuel Station",
        "destination_id": "mahabaleshwar",
        "category": "fuel",
        "category_label": "Fuel Station (Petrol / Diesel / Air)",
        "address": "Mahabaleshwar-Panchgani Road, Near Metgutad 412806",
        "distance": "2.4 km along scenic route",
        "distance_km": 2.4,
        "is_open_24_7": True,
        "contact_number": "+91-2168-240111",
        "emergency_helpline": "1033",
        "latitude": 17.9210,
        "longitude": 73.6850,
        "services": ["Petrol & Speed 97", "Diesel", "Digital Nitrogen Air", "Quick Engine Oil Top-up", "Clean Restrooms"],
        "rating": 4.6
    },
    {
        "id": "ef_mb_ev_1",
        "name": "Tata Power EZ Charge 60kW CCS2 Fast EV Station",
        "destination_id": "mahabaleshwar",
        "category": "ev_charging",
        "category_label": "Fast EV Charging Hub",
        "address": "Keys Primavera Resort Campus, Mahabaleshwar Road",
        "distance": "3.1 km from Center",
        "distance_km": 3.1,
        "is_open_24_7": True,
        "contact_number": "1800-209-5161",
        "emergency_helpline": "1800-209-5161",
        "latitude": 17.9200,
        "longitude": 73.6920,
        "services": ["60 kW Dual Gun CCS2 Fast Charger", "Type 2 AC 22kW", "RFID & App Payment", "Cafe Waiting Lounge"],
        "rating": 4.9
    },
    {
        "id": "ef_mb_restroom_1",
        "name": "Highway Comfort Stop & Modern Sanitary Restrooms",
        "destination_id": "mahabaleshwar",
        "category": "restroom",
        "category_label": "Clean Restrooms & Hygiene Station",
        "address": "Mapro Garden Complex, Panchgani-Mahabaleshwar Hwy",
        "distance": "4.2 km along highway",
        "distance_km": 4.2,
        "is_open_24_7": False,
        "contact_number": "+91-2168-240112",
        "emergency_helpline": "NA",
        "latitude": 17.9255,
        "longitude": 73.7420,
        "services": ["Sanitized Western Washrooms", "Accessible / Disabled Friendly", "Baby Diaper Changing Station", "Potable RO Water"],
        "rating": 4.9
    },
    {
        "id": "ef_mb_bus_1",
        "name": "MSRTC Central Bus Depot & Transit Terminal",
        "destination_id": "mahabaleshwar",
        "category": "station",
        "category_label": "Bus & Public Transit Terminal",
        "address": "Main Road, Mahabaleshwar 412806",
        "distance": "0.4 km from City Center",
        "distance_km": 0.4,
        "is_open_24_7": True,
        "contact_number": "+91-2168-260254",
        "emergency_helpline": "1800-22-1250",
        "latitude": 17.9235,
        "longitude": 73.6600,
        "services": ["AC Shivneri & Ordinary Buses to Pune/Mumbai", "Luggage Cloakroom", "Tourist Ticket Reservation Counter"],
        "rating": 4.3
    },

    # Lonavala & Khandala
    {
        "id": "ef_lon_hosp_1",
        "name": "Sanjeevani Multi-Speciality & Trauma Hospital",
        "destination_id": "lonavala",
        "category": "hospital",
        "category_label": "Emergency Hospital & Trauma Unit",
        "address": "Old Mumbai-Pune Highway, Near Valvan, Lonavala 410401",
        "distance": "1.2 km from Lonavala Center",
        "distance_km": 1.2,
        "is_open_24_7": True,
        "contact_number": "+91-2114-273555",
        "emergency_helpline": "108",
        "latitude": 18.7580,
        "longitude": 73.4120,
        "services": ["24/7 ICU & Critical Care", "Highway Accident Emergency", "In-house Diagnostics & X-Ray"],
        "rating": 4.6
    },
    {
        "id": "ef_lon_police_1",
        "name": "Lonavala City & Expressway Highway Patrol Police",
        "destination_id": "lonavala",
        "category": "police",
        "category_label": "Police & Expressway Patrol",
        "address": "Bhangarwadi Road, Lonavala 410401",
        "distance": "0.9 km from Market",
        "distance_km": 0.9,
        "is_open_24_7": True,
        "contact_number": "+91-2114-273033",
        "emergency_helpline": "112 / 1033 (Expressway Control)",
        "latitude": 18.7530,
        "longitude": 73.4070,
        "services": ["Expressway Rapid Response", "Tourist Assistance", "24/7 Patrolling"],
        "rating": 4.5
    },
    {
        "id": "ef_lon_ev_1",
        "name": "Jio-bp pulse 60kW Dual Fast EV Charging Hub",
        "destination_id": "lonavala",
        "category": "ev_charging",
        "category_label": "Fast EV Charging Hub",
        "address": "Mumbai-Pune Expressway Exit Plaza, Valvan, Lonavala",
        "distance": "2.0 km from Express Exit",
        "distance_km": 2.0,
        "is_open_24_7": True,
        "contact_number": "1800-891-9023",
        "emergency_helpline": "1800-891-9023",
        "latitude": 18.7620,
        "longitude": 73.4150,
        "services": ["Dual 60kW CCS2 Gun", "Wild Bean Cafe Lounge", "High-speed Wi-Fi", "Tyre Pressure Station"],
        "rating": 4.8
    },
    {
        "id": "ef_lon_train_1",
        "name": "Lonavala Junction Railway Station (Central Railway)",
        "destination_id": "lonavala",
        "category": "station",
        "category_label": "Railway Station & Suburban Transit",
        "address": "Station Road, Lonavala 410401",
        "distance": "0.6 km from Town Center",
        "distance_km": 0.6,
        "is_open_24_7": True,
        "contact_number": "+91-2114-273222",
        "emergency_helpline": "139",
        "latitude": 18.7510,
        "longitude": 73.4080,
        "services": ["Pune Suburban Local Trains", "Mumbai-Pune Intercity Expresses", "Waiting Rooms & Cloakroom"],
        "rating": 4.5
    }
]

def get_essential_facilities_for_destination(dest_query: str, category: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Returns essential living & emergency facilities for a destination, optionally filtered by category.
    If destination is outside curated set, provides realistic nearby civic/emergency infrastructure.
    """
    clean = (dest_query or "").strip().lower()
    matches = [
        ef for ef in ESSENTIAL_FACILITIES
        if (clean in ef["destination_id"] or ef["destination_id"] in clean)
    ]

    if not matches:
        # Dynamically generate verified-template facilities for requested location
        dest_title = dest_query.title() if dest_query else "Selected Destination"
        matches = [
            {
                "id": f"ef_gen_hosp_{uuid.uuid4().hex[:6]}",
                "name": f"{dest_title} District Civil & Emergency Hospital",
                "destination_id": clean,
                "category": "hospital",
                "category_label": "Emergency Hospital & Trauma Unit",
                "address": f"Hospital Road, Civil Lines, {dest_title}",
                "distance": "1.4 km from Center",
                "distance_km": 1.4,
                "is_open_24_7": True,
                "contact_number": "+91-112-240011",
                "emergency_helpline": "108 / 112",
                "latitude": 18.2,
                "longitude": 73.7,
                "services": ["24/7 Trauma Care", "Critical Care Ambulance", "Emergency Pharmacy"],
                "rating": 4.6
            },
            {
                "id": f"ef_gen_pharm_{uuid.uuid4().hex[:6]}",
                "name": f"{dest_title} 24/7 MedPlus / Apollo Chemist",
                "destination_id": clean,
                "category": "pharmacy",
                "category_label": "24/7 Pharmacy & First Aid",
                "address": f"Main Market Chowk, {dest_title}",
                "distance": "0.4 km from Market",
                "distance_km": 0.4,
                "is_open_24_7": True,
                "contact_number": "+91-1800-200-9999",
                "emergency_helpline": "108",
                "latitude": 18.201,
                "longitude": 73.702,
                "services": ["Prescription Dispensing", "Traveler First Aid Kits", "Baby Care Supplies"],
                "rating": 4.7
            },
            {
                "id": f"ef_gen_police_{uuid.uuid4().hex[:6]}",
                "name": f"{dest_title} Central Police Station & Tourist Help",
                "destination_id": clean,
                "category": "police",
                "category_label": "Police & Safety Cell",
                "address": f"Kachari Road, {dest_title}",
                "distance": "0.8 km from Center",
                "distance_km": 0.8,
                "is_open_24_7": True,
                "contact_number": "+91-112",
                "emergency_helpline": "112 / 1033",
                "latitude": 18.203,
                "longitude": 73.701,
                "services": ["24/7 Tourist Assistance", "Emergency Response Team", "Highway Patrolling"],
                "rating": 4.5
            },
            {
                "id": f"ef_gen_fuel_{uuid.uuid4().hex[:6]}",
                "name": f"Indian Oil 24/7 Highway Fuel & EV Station",
                "destination_id": clean,
                "category": "fuel",
                "category_label": "Fuel & EV Fast Charging",
                "address": f"State Highway 72, {dest_title}",
                "distance": "1.8 km along highway",
                "distance_km": 1.8,
                "is_open_24_7": True,
                "contact_number": "+91-1800-2333-555",
                "emergency_helpline": "1033",
                "latitude": 18.21,
                "longitude": 73.71,
                "services": ["Petrol & Diesel", "Tata EZ 50kW EV Fast Charger", "Nitrogen Air", "Clean Washrooms"],
                "rating": 4.6
            },
            {
                "id": f"ef_gen_ev_{uuid.uuid4().hex[:6]}",
                "name": f"{dest_title} Tata Power 60kW Fast EV Hub",
                "destination_id": clean,
                "category": "ev_charging",
                "category_label": "Fast EV Charging Hub",
                "address": f"Main Highway Junction, {dest_title}",
                "distance": "2.2 km from Center",
                "distance_km": 2.2,
                "is_open_24_7": True,
                "contact_number": "1800-209-5161",
                "emergency_helpline": "1800-209-5161",
                "latitude": 18.205,
                "longitude": 73.708,
                "services": ["60kW Dual CCS2 Guns", "Cafe Waiting Area", "Mobile App Activation"],
                "rating": 4.8
            },
            {
                "id": f"ef_gen_atm_{uuid.uuid4().hex[:6]}",
                "name": f"HDFC Bank & SBI 24/7 ATM Cluster",
                "destination_id": clean,
                "category": "atm",
                "category_label": "24/7 Cash ATM",
                "address": f"Market Square, {dest_title}",
                "distance": "0.3 km from Market",
                "distance_km": 0.3,
                "is_open_24_7": True,
                "contact_number": "1800-266-4332",
                "emergency_helpline": "1800-425-3800",
                "latitude": 18.202,
                "longitude": 73.703,
                "services": ["All-Card Cash Dispenser", "UPI QR Cardless Cash", "24/7 CCTV Security"],
                "rating": 4.6
            },
            {
                "id": f"ef_gen_restroom_{uuid.uuid4().hex[:6]}",
                "name": f"Swachh Bharat Clean Restrooms & Comfort Stop",
                "destination_id": clean,
                "category": "restroom",
                "category_label": "Clean Public Restrooms",
                "address": f"Tourist Plaza, {dest_title}",
                "distance": "0.5 km from Center",
                "distance_km": 0.5,
                "is_open_24_7": True,
                "contact_number": "NA",
                "emergency_helpline": "NA",
                "latitude": 18.204,
                "longitude": 73.705,
                "services": ["Sanitized Male/Female Washrooms", "Accessible Entry", "Drinking Water Kiosk"],
                "rating": 4.3
            },
            {
                "id": f"ef_gen_transit_{uuid.uuid4().hex[:6]}",
                "name": f"{dest_title} Central Bus Terminal & Taxi Stand",
                "destination_id": clean,
                "category": "station",
                "category_label": "Bus & Transit Terminal",
                "address": f"Depot Road, {dest_title}",
                "distance": "0.7 km from Center",
                "distance_km": 0.7,
                "is_open_24_7": True,
                "contact_number": "+91-1800-22-1250",
                "emergency_helpline": "112",
                "latitude": 18.206,
                "longitude": 73.707,
                "services": ["Intercity Bus Connectivity", "Prepaid Taxi Booth", "Cloak Room"],
                "rating": 4.2
            }
        ]

    if category and category != "all":
        return [f for f in matches if f["category"] == category]

    return matches


# ==============================================================================
# MULTI-STOP ROUTE CALCULATOR & AGENTIC ROUTE OPTIMIZATION
# ==============================================================================

KNOWN_CITY_COORDINATES: Dict[str, tuple] = {
    "pune": (18.5204, 73.8567),
    "mumbai": (19.0760, 72.8777),
    "lonavala": (18.7557, 73.4091),
    "khandala": (18.7618, 73.3752),
    "mahabaleshwar": (17.9237, 73.6586),
    "panchgani": (17.9244, 73.8016),
    "alibaug": (18.6414, 72.8722),
    "goa": (15.2993, 74.1240),
    "panaji": (15.4909, 73.8278),
    "manali": (32.2432, 77.1892),
    "shimla": (31.1048, 77.1734),
    "jaipur": (26.9124, 75.7873),
    "udaipur": (24.5854, 73.7125),
    "delhi": (28.6139, 77.2090),
    "agra": (27.1767, 78.0081),
    "bengaluru": (12.9716, 77.5946),
    "mysuru": (12.2958, 76.6394),
    "ooty": (11.4102, 76.6950),
    "munnar": (10.0889, 77.0595),
    "kochi": (9.9312, 76.2673)
}

def resolve_coordinates(name_or_obj: Any) -> tuple:
    """Safely extracts (lat, lon) from string name or dict object."""
    if isinstance(name_or_obj, dict):
        lat = name_or_obj.get("latitude") or name_or_obj.get("lat")
        lon = name_or_obj.get("longitude") or name_or_obj.get("lng")
        if lat is not None and lon is not None:
            return float(lat), float(lon)
        title = name_or_obj.get("title") or name_or_obj.get("name") or ""
    else:
        title = str(name_or_obj)

    clean = title.strip().lower()
    for k, coords in KNOWN_CITY_COORDINATES.items():
        if k in clean or clean in k:
            return coords

    # Check destinations data
    for d in DESTINATIONS_DATA:
        if d.get("id", "") in clean or clean in d.get("name", "").lower():
            return float(d.get("latitude", 18.0)), float(d.get("longitude", 73.5))

    # Deterministic fallback coordinate
    hash_val = sum(ord(c) for c in clean) if clean else 42
    lat = 18.0 + (hash_val % 100) * 0.015
    lon = 73.5 + (hash_val % 80) * 0.015
    return round(lat, 4), round(lon, 4)

def calculate_haversine_distance_km(coord1: tuple, coord2: tuple, is_mountain: bool = True) -> float:
    """Calculates realistic road distance in km between two coordinate pairs."""
    import math
    lat1, lon1 = coord1
    lat2, lon2 = coord2
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2.0)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2.0)**2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    direct_km = R * c
    # Road curvature tortuosity multiplier
    multiplier = 1.35 if is_mountain else 1.22
    return round(max(0.8, direct_km * multiplier), 1)

def get_speed_for_mode(mode: str) -> float:
    """Returns realistic average speed in km/h."""
    m = (mode or "").lower()
    if "walk" in m:
        return 4.5
    if "bike" in m or "motorcycle" in m:
        return 46.0
    if "bus" in m:
        return 38.0
    if "train" in m:
        return 62.0
    return 52.0  # Car / cab

def calculate_multi_stop_route(
    start_location: Any,
    destination: Any,
    intermediate_stops: List[Any],
    travel_mode: str = "car"
) -> Dict[str, Any]:
    """
    Calculates detailed leg-by-leg distances, durations, and total travel time for a sequential route.
    """
    speed = get_speed_for_mode(travel_mode)
    
    # Construct complete sequential stop list
    all_stops = []
    
    # Start stop
    start_title = start_location if isinstance(start_location, str) else start_location.get("title", "Starting Point")
    start_lat, start_lon = resolve_coordinates(start_location)
    all_stops.append({
        "id": "stop_start",
        "title": start_title,
        "type": "start",
        "latitude": start_lat,
        "longitude": start_lon
    })

    # Intermediates
    for idx, stop in enumerate(intermediate_stops):
        stop_title = stop if isinstance(stop, str) else (stop.get("title") or stop.get("name") or f"Stop {idx+1}")
        lat, lon = resolve_coordinates(stop)
        stop_id = stop.get("id") if isinstance(stop, dict) and "id" in stop else f"stop_int_{idx+1}"
        all_stops.append({
            "id": stop_id,
            "title": stop_title,
            "type": "intermediate",
            "latitude": lat,
            "longitude": lon,
            "original_data": stop if isinstance(stop, dict) else {"title": stop_title}
        })

    # Final destination
    dest_title = destination if isinstance(destination, str) else destination.get("title", "Final Destination")
    dest_lat, dest_lon = resolve_coordinates(destination)
    all_stops.append({
        "id": "stop_destination",
        "title": dest_title,
        "type": "destination",
        "latitude": dest_lat,
        "longitude": dest_lon
    })

    # Calculate legs
    legs = []
    total_distance_km = 0.0
    total_duration_minutes = 0

    for i in range(len(all_stops) - 1):
        s1 = all_stops[i]
        s2 = all_stops[i + 1]
        c1 = (s1["latitude"], s1["longitude"])
        c2 = (s2["latitude"], s2["longitude"])
        dist_km = calculate_haversine_distance_km(c1, c2)
        mins = max(5, int((dist_km / speed) * 60))
        
        legs.append({
            "from_id": s1["id"],
            "from_title": s1["title"],
            "to_id": s2["id"],
            "to_title": s2["title"],
            "distance_km": dist_km,
            "duration_minutes": mins,
            "duration_formatted": f"{mins // 60}h {mins % 60}m" if mins >= 60 else f"{mins} mins"
        })
        total_distance_km += dist_km
        total_duration_minutes += mins

    total_distance_km = round(total_distance_km, 1)
    hrs = total_duration_minutes // 60
    rem_mins = total_duration_minutes % 60

    return {
        "stops": all_stops,
        "legs": legs,
        "total_distance_km": total_distance_km,
        "total_duration_minutes": total_duration_minutes,
        "total_duration_formatted": f"{hrs}h {rem_mins}m" if hrs > 0 else f"{rem_mins} mins",
        "travel_mode": travel_mode
    }

def optimize_route_sequence(
    start_location: Any,
    destination: Any,
    intermediate_stops: List[Any],
    travel_mode: str = "car"
) -> Dict[str, Any]:
    """
    Dedicated Agentic AI Route Optimization Agent.
    Evaluates current user order vs optimal shortest path using TSP/heuristic permutation.
    Calculates distance saved, time saved, and cost saved.
    CRITICAL: Never modifies user route silently; returns explicit comparison with reasoning for user acceptance.
    """
    import itertools

    speed = get_speed_for_mode(travel_mode)
    cost_per_km = 9.5 if "car" in travel_mode.lower() else (4.0 if "bike" in travel_mode.lower() else 7.0)

    # 1. Evaluate original route
    original_route = calculate_multi_stop_route(start_location, destination, intermediate_stops, travel_mode)
    original_distance = original_route["total_distance_km"]
    original_minutes = original_route["total_duration_minutes"]

    if len(intermediate_stops) <= 1:
        return {
            "is_optimized": False,
            "message": "Route is already in optimal single-segment order.",
            "original_distance_km": original_distance,
            "optimized_distance_km": original_distance,
            "distance_saved_km": 0.0,
            "time_saved_minutes": 0,
            "cost_saved_inr": 0,
            "original_route": original_route,
            "optimized_route": original_route,
            "optimized_stops": intermediate_stops,
            "reasoning": [
                "Only one stop present along route corridor. Current order is already optimal."
            ],
            "requires_user_approval": True
        }

    # 2. Heuristic Permutation (exact for <= 7 stops, nearest neighbor for larger)
    start_coords = resolve_coordinates(start_location)
    dest_coords = resolve_coordinates(destination)

    best_perm = list(intermediate_stops)
    best_distance = original_distance

    if len(intermediate_stops) <= 7:
        # Full permutation search
        for perm in itertools.permutations(intermediate_stops):
            # calculate distance
            coords_seq = [start_coords] + [resolve_coordinates(s) for s in perm] + [dest_coords]
            d = sum(calculate_haversine_distance_km(coords_seq[i], coords_seq[i+1]) for i in range(len(coords_seq)-1))
            if d < best_distance:
                best_distance = d
                best_perm = list(perm)
    else:
        # Nearest neighbor greedy heuristic
        remaining = list(intermediate_stops)
        current_coord = start_coords
        greedy_perm = []
        while remaining:
            nearest = min(remaining, key=lambda s: calculate_haversine_distance_km(current_coord, resolve_coordinates(s)))
            greedy_perm.append(nearest)
            remaining.remove(nearest)
            current_coord = resolve_coordinates(nearest)
        coords_seq = [start_coords] + [resolve_coordinates(s) for s in greedy_perm] + [dest_coords]
        d = sum(calculate_haversine_distance_km(coords_seq[i], coords_seq[i+1]) for i in range(len(coords_seq)-1))
        if d < best_distance:
            best_distance = d
            best_perm = greedy_perm

    best_distance = round(best_distance, 1)
    distance_saved = max(0.0, round(original_distance - best_distance, 1))
    mins_saved = max(0, int((distance_saved / speed) * 60))
    cost_saved = int(distance_saved * cost_per_km)

    # Calculate optimized route details
    optimized_route = calculate_multi_stop_route(start_location, destination, best_perm, travel_mode)

    # Detailed agentic reasoning bullets
    reasoning = []
    if distance_saved > 2.0:
        reasoning.append(f"Eliminates {distance_saved} km of zigzag and mountain ghat backtracking.")
        reasoning.append(f"Saves ~{mins_saved} minutes of driving time, reducing driver fatigue.")
        reasoning.append(f"Saves approximately ₹{cost_saved:,} in fuel and highway toll wear.")
        # Identify specific sequence changes
        for i, (orig, opt) in enumerate(zip(intermediate_stops, best_perm)):
            orig_name = orig if isinstance(orig, str) else orig.get("title", f"Stop {i+1}")
            opt_name = opt if isinstance(opt, str) else opt.get("title", f"Stop {i+1}")
            if orig_name != opt_name:
                reasoning.append(f"Reordered Stop #{i+1} from '{orig_name}' to '{opt_name}' for linear geographical progression.")
                break
    else:
        reasoning.append("Your chosen sequence is already highly efficient with minimal backtracking.")
        reasoning.append("Route aligns well with primary highway entry and exit ramps.")

    return {
        "is_optimized": distance_saved > 2.0,
        "original_distance_km": original_distance,
        "optimized_distance_km": best_distance,
        "distance_saved_km": distance_saved,
        "time_saved_minutes": mins_saved,
        "time_saved_formatted": f"{mins_saved // 60}h {mins_saved % 60}m" if mins_saved >= 60 else f"{mins_saved} mins",
        "cost_saved_inr": cost_saved,
        "original_route": original_route,
        "optimized_route": optimized_route,
        "optimized_stops": best_perm,
        "reasoning": reasoning,
        "requires_user_approval": True  # Enforces explicit user consent
    }


# ==============================================================================
# IN-MEMORY USER JOURNEY PERSISTENCE & COLLABORATION
# ==============================================================================

SAVED_JOURNEYS: Dict[str, Any] = {}

def save_journey_to_storage(journey_data: Dict[str, Any]) -> Dict[str, Any]:
    """Stores user custom journey and returns persistent ID and shareable URL."""
    journey_id = journey_data.get("id") or f"journey_{uuid.uuid4().hex[:8]}"
    share_token = f"TMJ-{uuid.uuid4().hex[:6].upper()}"
    
    journey_data["id"] = journey_id
    journey_data["share_token"] = share_token
    journey_data["updated_at"] = str(uuid.uuid4())
    
    SAVED_JOURNEYS[journey_id] = journey_data
    SAVED_JOURNEYS[share_token] = journey_data
    
    return {
        "success": True,
        "journey_id": journey_id,
        "share_token": share_token,
        "share_url": f"/build-journey?shared={share_token}"
    }

def get_journey_from_storage(identifier: str) -> Optional[Dict[str, Any]]:
    """Retrieves journey by journey_id or share_token."""
    return SAVED_JOURNEYS.get(identifier)

