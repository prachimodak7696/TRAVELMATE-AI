import sys
import os

# Ensure project root is in sys.path regardless of execution entrypoint
_project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

"""
Comprehensive Travel Knowledge Base for TRAVELMATE AI.
Provides rich, realistic destination data, attractions, hotels, transport options,
and weather benchmarks for intelligent fallback and agent synthesis.
"""

DESTINATIONS_DATA = [
    {
        "id": "mahabaleshwar",
        "name": "Mahabaleshwar",
        "location": "Western Ghats, Maharashtra",
        "state_or_country": "Maharashtra, India",
        "image_url": "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 19500,
        "best_time_to_visit": "October to June (July-Sept for lush waterfalls)",
        "recommended_duration_days": 3,
        "short_description": "The Queen of Hill Stations in Maharashtra's Sahyadri ranges, famed for strawberry estates, cascading waterfalls, mist-draped peaks, and historic Maratha fortresses.",
        "tags": ["Mountains", "Waterfalls", "Nature", "Adventure", "Photography", "Historical Places", "Food"],
        "latitude": 17.9237,
        "longitude": 73.6586,
        "key_highlights": [
            "Venna Lake pedal boating & equestrian trails",
            "Arthur's Seat cliff panoramic drop & aerodynamic floating effect",
            "Pratapgad Fort 17th-century bastion hike & historical valor",
            "Lingmala multi-tier cascading waterfall photography",
            "Mapro Garden strawberry treats & wood-fired delicacies",
            "Elephant's Head Point rock arch vistas"
        ],
        "hotels": [
            {
                "id": "h_mb_1",
                "name": "Zostel Mahabaleshwar / Backpacker Valley",
                "tier": "Budget",
                "rating": 4.6,
                "price_per_night_inr": 1800,
                "location": "Panchgani-Mahabaleshwar Road",
                "address": "Near Lingmala Waterfall, Mahabaleshwar 412806",
                "amenities": ["Free High-speed Wi-Fi", "Mountain View Common Room", "Bonfire Area", "Cafe & Breakfast", "Board Games"],
                "match_reason": "High-energy social stay ideal for 5 friends, perfectly fits ₹20,000 budget with mountain vistas.",
                "latitude": 17.9248,
                "longitude": 73.6812,
                "image_url": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.zostel.com"
            },
            {
                "id": "h_mb_2",
                "name": "Saj on the Mountain Resort",
                "tier": "Mid-range",
                "rating": 4.7,
                "price_per_night_inr": 4200,
                "location": "Metgutad, Mahabaleshwar",
                "address": "Mahabaleshwar-Panchgani Road, Metgutad 412806",
                "amenities": ["Swimming Pool", "Multi-Cuisine Restaurant", "Strawberry Farm Tour", "Spa & Wellness", "Kids Play Zone"],
                "match_reason": "Spreading hill resort nestled in strawberry valleys with spacious group cottages.",
                "latitude": 17.9195,
                "longitude": 73.7120,
                "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Mahabaleshwar"
            },
            {
                "id": "h_mb_3",
                "name": "Le Méridien Mahabaleshwar Resort & Spa",
                "tier": "Luxury",
                "rating": 4.9,
                "price_per_night_inr": 14500,
                "location": "Medha Road, Mahabaleshwar",
                "address": "211 / 212 Mahabaleshwar-Medha Road, Mahabaleshwar 412806",
                "amenities": ["Infinity Lagoon Pool", "Explore Spa", "Chingari Rooftop Restaurant", "Forest Walking Trail", "Valet Parking"],
                "match_reason": "Ultra-luxury 5-star mountain resort surrounded by 27 acres of pristine Western Ghats forest.",
                "latitude": 17.9150,
                "longitude": 73.6640,
                "image_url": "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.marriott.com"
            }
        ],
        "attractions": [
            {
                "id": "a_mb_1",
                "title": "Lingmala Waterfall & Canopy Walk",
                "time_slot": "Morning",
                "description": "Majestic multi-tiered waterfall cascading 600 feet amidst lush misty Western Ghats foliage; prime spot for group photography.",
                "category": "Waterfalls",
                "estimated_cost_inr": 100,
                "duration_hours": 2.5,
                "location_name": "Lingmala, Mahabaleshwar-Panchgani Rd",
                "latitude": 17.9250,
                "longitude": 73.6820,
                "opening_hours": "08:00 AM - 05:30 PM",
                "is_outdoor": True,
                "rain_alternative": "Mapro Garden Covered Plant & Chocolate Factory",
                "travel_time_from_prev": "15 mins from hotel"
            },
            {
                "id": "a_mb_2",
                "title": "Venna Lake Boating & Lakeside Strawberries",
                "time_slot": "Afternoon",
                "description": "Iconic mountain lake surrounded by eucalyptus trees; enjoy rowboats, paddle boats, and fresh strawberries with cream.",
                "category": "Adventure",
                "estimated_cost_inr": 250,
                "duration_hours": 2.0,
                "location_name": "Venna Lake, Mahabaleshwar",
                "latitude": 17.9220,
                "longitude": 73.6660,
                "opening_hours": "07:00 AM - 07:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Mahabaleshwar Club Heritage Lounge",
                "travel_time_from_prev": "10 mins from Lingmala"
            },
            {
                "id": "a_mb_3",
                "title": "Wilson Point (Sunrise & 360° Sunset Panorama)",
                "time_slot": "Evening",
                "description": "The highest point in Mahabaleshwar at 1,439 meters with three observation towers offering sweeping valley sunsets.",
                "category": "Photography",
                "estimated_cost_inr": 50,
                "duration_hours": 1.5,
                "location_name": "Wilson Point, Mahabaleshwar",
                "latitude": 17.9210,
                "longitude": 73.6700,
                "opening_hours": "06:00 AM - 07:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Town Handicraft Emporium",
                "travel_time_from_prev": "8 mins from Venna Lake"
            },
            {
                "id": "a_mb_4",
                "title": "Pratapgad Fort Trek & Historical Bastion",
                "time_slot": "Morning",
                "description": "17th-century mountain citadel of Chhatrapati Shivaji Maharaj; features steep stone bastions, double-fortified walls, and dramatic Sahyadri mountain vistas.",
                "category": "Historical Places",
                "estimated_cost_inr": 150,
                "duration_hours": 3.5,
                "location_name": "Pratapgad, Poladpur Road",
                "latitude": 17.9317,
                "longitude": 73.5786,
                "opening_hours": "06:00 AM - 06:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Pratapgad Indoor Memorial Museum",
                "travel_time_from_prev": "40 mins from town center"
            },
            {
                "id": "a_mb_5",
                "title": "Arthur's Seat & Savitri River Abyss",
                "time_slot": "Afternoon",
                "description": "Known as the Queen of Points; dramatic 600-meter drop into the Savitri river basin with unique aerodynamic upward wind float effects.",
                "category": "Mountains",
                "estimated_cost_inr": 50,
                "duration_hours": 2.0,
                "location_name": "Arthur's Seat Rd, Mahabaleshwar",
                "latitude": 17.9860,
                "longitude": 73.6370,
                "opening_hours": "09:00 AM - 06:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Wax Museum Mahabaleshwar",
                "travel_time_from_prev": "30 mins from Pratapgad"
            },
            {
                "id": "a_mb_6",
                "title": "Elephant's Head Point & Kate's Point",
                "time_slot": "Evening",
                "description": "Overhang resembling an elephant's trunk and head, providing spectacular vistas of Dhom Dam reservoir and Kamalgad Fort.",
                "category": "Photography",
                "estimated_cost_inr": 50,
                "duration_hours": 1.5,
                "location_name": "Kate's Point Rd, Mahabaleshwar",
                "latitude": 17.9350,
                "longitude": 73.7010,
                "opening_hours": "06:00 AM - 06:30 PM",
                "is_outdoor": True,
                "rain_alternative": "Panchgani Indoor Market",
                "travel_time_from_prev": "25 mins from Arthur's Seat"
            },
            {
                "id": "a_mb_7",
                "title": "Mapro Garden Strawberry Fields & Tasting Cafe",
                "time_slot": "Morning",
                "description": "Sprawling strawberry estate famous for wood-fired pizzas, fresh strawberry sundaes, syrups, and an indoor chocolate confectionery factory.",
                "category": "Food",
                "estimated_cost_inr": 200,
                "duration_hours": 2.5,
                "location_name": "Ganeshpeth, Panchgani-Mahabaleshwar Rd",
                "latitude": 17.9180,
                "longitude": 73.7380,
                "opening_hours": "08:00 AM - 08:30 PM",
                "is_outdoor": False,
                "rain_alternative": "Mapro Confectionery Processing Tour",
                "travel_time_from_prev": "15 mins from hotel"
            },
            {
                "id": "a_mb_8",
                "title": "Connaught Peak Sahyadri Trek",
                "time_slot": "Afternoon",
                "description": "Second highest peak in Mahabaleshwar at 1,400 meters; offers panoramic views of Venna Lake, Krishna Valley, and Torna Fort.",
                "category": "Adventure",
                "estimated_cost_inr": 50,
                "duration_hours": 2.0,
                "location_name": "Connaught Peak Rd, Mahabaleshwar",
                "latitude": 17.9380,
                "longitude": 73.6610,
                "opening_hours": "08:00 AM - 06:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Mahabaleshwar Chana Factory Tour",
                "travel_time_from_prev": "15 mins from Mapro Garden"
            },
            {
                "id": "a_mb_9",
                "title": "Mahabaleshwar Town Bazaar & Local Souvenirs",
                "time_slot": "Evening",
                "description": "Vibrant evening bazaar known for handcrafted leather Kolhapuris, strawberry jams, honey, and hot roasted chana.",
                "category": "Shopping",
                "estimated_cost_inr": 300,
                "duration_hours": 2.0,
                "location_name": "Main Market, Mahabaleshwar",
                "latitude": 17.9240,
                "longitude": 73.6590,
                "opening_hours": "10:00 AM - 09:30 PM",
                "is_outdoor": False,
                "rain_alternative": "Imperial Arcade Shopping Center",
                "travel_time_from_prev": "10 mins from Connaught Peak"
            }
        ]
    },
    {
        "id": "goa",
        "name": "Goa",
        "location": "Coastal Western India",
        "state_or_country": "Goa, India",
        "image_url": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 22000,
        "best_time_to_visit": "November to February",
        "recommended_duration_days": 4,
        "short_description": "Sun-kissed Arabian Sea beaches, vibrant Portuguese heritage architecture, bustling shacks, and exhilarating water sports.",
        "tags": ["Beaches", "Food", "Culture", "Adventure", "Nightlife", "Relaxation"],
        "latitude": 15.2993,
        "longitude": 74.1240,
        "key_highlights": [
            "Baga & Calangute Beach water adventures",
            "Historic Aguada Fort and lighthouse views",
            "UNESCO Basilica of Bom Jesus in Old Goa",
            "Dudhsagar Waterfalls day expedition",
            "Authentic Goan fish curry & beachside nightlife"
        ],
        "hotels": [
            {
                "id": "h_goa_1",
                "name": "Zostel Goa (Candolim)",
                "tier": "Budget",
                "rating": 4.5,
                "price_per_night_inr": 1800,
                "location": "Candolim, North Goa",
                "address": "Fort Aguada Road, Candolim, Goa 403515",
                "amenities": ["Free High-speed Wi-Fi", "Swimming Pool", "Cafe", "Lockers", "Common Lounge"],
                "match_reason": "High-rated budget stay within 10 minutes walk of Candolim beach, vibrant traveler community.",
                "latitude": 15.5186,
                "longitude": 73.7661,
                "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Goa"
            },
            {
                "id": "h_goa_2",
                "name": "The Golden Crown Heritage Hotel",
                "tier": "Mid-range",
                "rating": 4.6,
                "price_per_night_inr": 4500,
                "location": "Colva, South Goa",
                "address": "4th Ward, Colva Beach Road, Salcete, Goa 403708",
                "amenities": ["Outdoor Pool", "Spa & Wellness", "Multi-cuisine Restaurant", "Complimentary Breakfast", "Airport Shuttle"],
                "match_reason": "Balanced comfort with lush palm gardens and direct access to quieter South Goa sands.",
                "latitude": 15.2789,
                "longitude": 73.9182,
                "image_url": "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Goa"
            },
            {
                "id": "h_goa_3",
                "name": "Taj Exotica Resort & Spa",
                "tier": "Luxury",
                "rating": 4.9,
                "price_per_night_inr": 16000,
                "location": "Benaulim, South Goa",
                "address": "Calwaddo, Benaulim, Salcete, Goa 403716",
                "amenities": ["Private Beach Front", "Jiva Spa", "Golf Course", "Infinity Pool", "Fine Dining", "Butler Service"],
                "match_reason": "World-class luxury retreat overlooking the Arabian Sea with manicured Mediterranean villas.",
                "latitude": 15.2505,
                "longitude": 73.9242,
                "image_url": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.tajhotels.com"
            }
        ],
        "attractions": [
            {
                "id": "a_goa_1",
                "title": "Aguada Fort & Historic Lighthouse",
                "time_slot": "Morning",
                "description": "17th-century Portuguese fort standing on Sinquerim Beach offering sweeping sea panoramas.",
                "category": "Historical Places",
                "estimated_cost_inr": 200,
                "duration_hours": 2.5,
                "location_name": "Sinquerim, Candolim",
                "latitude": 15.4925,
                "longitude": 73.7735,
                "opening_hours": "09:30 AM - 06:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Museum of Goa (MOG) in Pilerne",
                "travel_time_from_prev": "30 mins from hotel"
            },
            {
                "id": "a_goa_2",
                "title": "Baga Beach Water Sports & Coastal Lunch",
                "time_slot": "Afternoon",
                "description": "Jet skiing, parasailing, and freshly grilled seafood platters at iconic beach shacks.",
                "category": "Adventure",
                "estimated_cost_inr": 1800,
                "duration_hours": 3.0,
                "location_name": "Baga, North Goa",
                "latitude": 15.5553,
                "longitude": 73.7517,
                "opening_hours": "08:00 AM - 07:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Indoor Bowling & Gaming Arcade at Mall de Goa",
                "travel_time_from_prev": "25 mins from Fort Aguada"
            },
            {
                "id": "a_goa_3",
                "title": "Sunset Cruise on Mandovi River",
                "time_slot": "Evening",
                "description": "Pleasure cruise featuring traditional Goan folk dances, music, and illuminated views of Panaji.",
                "category": "Culture",
                "estimated_cost_inr": 600,
                "duration_hours": 2.0,
                "location_name": "Mandovi River Jetty, Panaji",
                "latitude": 15.4989,
                "longitude": 73.8278,
                "opening_hours": "05:30 PM - 08:30 PM",
                "is_outdoor": False,
                "rain_alternative": "Panaji Heritage Fontainhas Latin Quarter Walking Tour with cafe stops",
                "travel_time_from_prev": "35 mins from Baga"
            },
            {
                "id": "a_goa_4",
                "title": "Basilica of Bom Jesus & Old Goa Heritage Walk",
                "time_slot": "Morning",
                "description": "UNESCO World Heritage site preserving the mortal remains of St. Francis Xavier, stunning Baroque architecture.",
                "category": "Historical Places",
                "estimated_cost_inr": 100,
                "duration_hours": 2.5,
                "location_name": "Old Goa",
                "latitude": 15.5009,
                "longitude": 73.9116,
                "opening_hours": "09:00 AM - 06:30 PM",
                "is_outdoor": False,
                "rain_alternative": "Christian Art Museum inside Convent of Santa Monica",
                "travel_time_from_prev": "25 mins from Panaji"
            },
            {
                "id": "a_goa_5",
                "title": "Fontainhas Latin Quarter & Portuguese Cafe Trail",
                "time_slot": "Afternoon",
                "description": "Stroll through pastel-colored Portuguese villas, narrow cobblestone streets, and savor authentic Bebinca.",
                "category": "Culture",
                "estimated_cost_inr": 450,
                "duration_hours": 2.5,
                "location_name": "Fontainhas, Panaji",
                "latitude": 15.4965,
                "longitude": 73.8322,
                "opening_hours": "10:00 AM - 08:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Art & History Gallery visits inside historic heritage mansions",
                "travel_time_from_prev": "20 mins from Old Goa"
            },
            {
                "id": "a_goa_6",
                "title": "Anjuna Flea Market & Curties Cliff Sunset",
                "time_slot": "Evening",
                "description": "Bohemian shopping, live acoustic music, handmade artifacts, and golden sunset cliffs.",
                "category": "Shopping",
                "estimated_cost_inr": 500,
                "duration_hours": 2.5,
                "location_name": "Anjuna Beach Cliffs",
                "latitude": 15.5794,
                "longitude": 73.7423,
                "opening_hours": "04:00 PM - 10:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Indoor live music acoustic bistro at Cafe Lilliput",
                "travel_time_from_prev": "40 mins from Panaji"
            }
        ]
    },
    {
        "id": "manali",
        "name": "Manali",
        "location": "Kullu Valley, Western Himalayas",
        "state_or_country": "Himachal Pradesh, India",
        "image_url": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 20000,
        "best_time_to_visit": "October to June (Snow: Dec-Feb)",
        "recommended_duration_days": 4,
        "short_description": "Snow-capped Himalayan peaks, pine-forested river valleys, thrilling adventures in Solang, and tranquil apple orchards.",
        "tags": ["Mountains", "Nature", "Adventure", "Culture", "Relaxation"],
        "latitude": 32.2432,
        "longitude": 77.1892,
        "key_highlights": [
            "Solang Valley paragliding & zorbing",
            "Atal Tunnel and Sissu waterfall snow valley",
            "Hadimba Devi ancient deodar temple",
            "Jogini Waterfalls scenic trek",
            "Old Manali hippie cafes and trout delicacies"
        ],
        "hotels": [
            {
                "id": "h_manali_1",
                "name": "The Hosteller Manali (Old Manali)",
                "tier": "Budget",
                "rating": 4.6,
                "price_per_night_inr": 1500,
                "location": "Old Manali",
                "address": "Manu Temple Road, Old Manali, HP 175131",
                "amenities": ["Valley View Balconies", "Bonfire Area", "High-speed Wi-Fi", "Co-working Space", "Cafe"],
                "match_reason": "Budget-friendly stay with breathtaking snow peak panoramas and walkable distance to cafes.",
                "latitude": 32.2562,
                "longitude": 77.1788,
                "image_url": "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Manali"
            },
            {
                "id": "h_manali_2",
                "name": "Snow Valley Resorts",
                "tier": "Mid-range",
                "rating": 4.7,
                "price_per_night_inr": 4200,
                "location": "Log Huts Area, Manali",
                "address": "Log Huts Area, Manali, HP 175131",
                "amenities": ["Heated Rooms", "Multi-cuisine Buffet", "Pine Garden Terrace", "Kids Play Area", "Travel Desk"],
                "match_reason": "Surrounded by deodar cedar forests with cozy central heating and family-friendly amenities.",
                "latitude": 32.2497,
                "longitude": 77.1812,
                "image_url": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Manali"
            },
            {
                "id": "h_manali_3",
                "name": "The Himalayan Resort & Luxury Castle",
                "tier": "Luxury",
                "rating": 4.9,
                "price_per_night_inr": 14500,
                "location": "Hadimba Road, Manali",
                "address": "Hadimba Road, Manali, HP 175131",
                "amenities": ["Victorian Gothic Architecture", "Outdoor Heated Pool", "Dungeon Bar", "Gourmet Dining", "Spa"],
                "match_reason": "Exclusive castle hotel nestled in orchards with antique fireplaces and luxury mountain hospitality.",
                "latitude": 32.2471,
                "longitude": 77.1834,
                "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.thehimalayan.com"
            }
        ],
        "attractions": [
            {
                "id": "a_manali_1",
                "title": "Solang Valley Adventure & Cable Car",
                "time_slot": "Morning",
                "description": "Glacial valley famous for ropeway cable cars, paragliding over pine ridges, and quad biking.",
                "category": "Adventure",
                "estimated_cost_inr": 1500,
                "duration_hours": 3.5,
                "location_name": "Solang Valley",
                "latitude": 32.3166,
                "longitude": 77.1578,
                "opening_hours": "09:00 AM - 06:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Himachal Culture & Folk Art Museum near Hadimba",
                "travel_time_from_prev": "35 mins from Manali Mall"
            },
            {
                "id": "a_manali_2",
                "title": "Atal Tunnel & Sissu Lahaul Valley Exploration",
                "time_slot": "Afternoon",
                "description": "Drive through the world's longest highway tunnel above 10,000 feet into the pristine trans-Himalayan Lahaul valley.",
                "category": "Nature",
                "estimated_cost_inr": 800,
                "duration_hours": 3.5,
                "location_name": "Sissu, Lahaul",
                "latitude": 32.4770,
                "longitude": 77.1264,
                "opening_hours": "Open 24 hrs (advisable daylight)",
                "is_outdoor": True,
                "rain_alternative": "Hot Sulphur Springs at Vashisht Baths",
                "travel_time_from_prev": "45 mins from Solang"
            },
            {
                "id": "a_manali_3",
                "title": "Old Manali Cafe Crawl & Live Music",
                "time_slot": "Evening",
                "description": "Warm wooden rustic bistros serving wood-fired thin-crust pizza, apple cider, and indie acoustics.",
                "category": "Food",
                "estimated_cost_inr": 600,
                "duration_hours": 2.5,
                "location_name": "Old Manali Lane",
                "latitude": 32.2560,
                "longitude": 77.1770,
                "opening_hours": "11:00 AM - 11:00 PM",
                "is_outdoor": False,
                "rain_alternative": "Cozy indoor book cafe (Cafe 1947)",
                "travel_time_from_prev": "40 mins back from North portal"
            },
            {
                "id": "a_manali_4",
                "title": "Hadimba Devi Cedar Temple & Van Vihar",
                "time_slot": "Morning",
                "description": "Pagoda-style wooden shrine built in 1553 AD surrounded by century-old deodar trees.",
                "category": "Historical Places",
                "estimated_cost_inr": 50,
                "duration_hours": 2.0,
                "location_name": "Dhungri Forest, Manali",
                "latitude": 32.2483,
                "longitude": 77.1818,
                "opening_hours": "08:00 AM - 06:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Indoor Tibetan Monastery prayer hall in Mall Road",
                "travel_time_from_prev": "15 mins from hotel"
            },
            {
                "id": "a_manali_5",
                "title": "Jogini Waterfalls Pine Forest Hike",
                "time_slot": "Afternoon",
                "description": "Scenic 3 km trek from Vashisht village through apple orchards to cascading mountain waterfalls.",
                "category": "Nature",
                "estimated_cost_inr": 0,
                "duration_hours": 3.0,
                "location_name": "Vashisht, Manali",
                "latitude": 32.2644,
                "longitude": 77.1884,
                "opening_hours": "Daylight hours",
                "is_outdoor": True,
                "rain_alternative": "Handicrafts & Woolen Shawl Weaving Center in Kullu road",
                "travel_time_from_prev": "20 mins from Hadimba"
            },
            {
                "id": "a_manali_6",
                "title": "Mall Road Shopping & Tibetan Market",
                "time_slot": "Evening",
                "description": "Stroll the pedestrian shopping street for authentic Pashmina stoles, Himalayan honey, and steamed momos.",
                "category": "Shopping",
                "estimated_cost_inr": 700,
                "duration_hours": 2.0,
                "location_name": "Mall Road, Manali",
                "latitude": 32.2410,
                "longitude": 77.1887,
                "opening_hours": "10:00 AM - 09:30 PM",
                "is_outdoor": True,
                "rain_alternative": "Covered Tibetan shopping arcade",
                "travel_time_from_prev": "15 mins from Vashisht"
            }
        ]
    },
    {
        "id": "jaipur",
        "name": "Jaipur",
        "location": "Royal Rajasthan",
        "state_or_country": "Rajasthan, India",
        "image_url": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 18000,
        "best_time_to_visit": "October to March",
        "recommended_duration_days": 3,
        "short_description": "The regal Pink City of majestic hilltop forts, ornate maharajah palaces, vibrant bazaars, and legendary Rajasthani cuisine.",
        "tags": ["Historical Places", "Culture", "Shopping", "Food", "Architecture"],
        "latitude": 26.9124,
        "longitude": 75.7873,
        "key_highlights": [
            "Amber Fort royal elephant trail & Sheesh Mahal",
            "Hawa Mahal honeycomb palace facade",
            "City Palace royal museum and courtyards",
            "Jantar Mantar UNESCO astronomical observatory",
            "Johari Bazaar jewelry & blue pottery shopping"
        ],
        "hotels": [
            {
                "id": "h_jaipur_1",
                "name": "Moustache Jaipur Heritage",
                "tier": "Budget",
                "rating": 4.5,
                "price_per_night_inr": 1400,
                "location": "MI Road, Jaipur",
                "address": "Park Street, Near Ganpati Plaza, MI Road, Jaipur 302001",
                "amenities": ["Rooftop Cafe with Fort Views", "High-speed Wi-Fi", "Tour Desk", "Air Conditioning"],
                "match_reason": "Central boutique heritage design with colorful Rajasthani murals and social traveler vibe.",
                "latitude": 26.9202,
                "longitude": 75.7981,
                "image_url": "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Jaipur"
            },
            {
                "id": "h_jaipur_2",
                "name": "Shahpura House Heritage Haveli",
                "tier": "Mid-range",
                "rating": 4.7,
                "price_per_night_inr": 4800,
                "location": "Bani Park, Jaipur",
                "address": "Devi Marg, Bani Park, Jaipur 302016",
                "amenities": ["Frescoes & Marble Courtyard", "Outdoor Pool", "Spa", "Rooftop Restaurant", "Live Sitar Music"],
                "match_reason": "Authentic 200-year-old royal residence with exquisite frescoed ceilings and impeccable royal hospitality.",
                "latitude": 26.9298,
                "longitude": 75.7924,
                "image_url": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.shahpura.com"
            },
            {
                "id": "h_jaipur_3",
                "name": "The Leela Palace Jaipur",
                "tier": "Luxury",
                "rating": 4.9,
                "price_per_night_inr": 19000,
                "location": "Delhi-Jaipur Highway, Kukas",
                "address": "Jaipur-Delhi Highway, NH 11, Kukas, Jaipur 302028",
                "amenities": ["Palatial Private Villas", "Grand Ballrooms", "Aravalli Mountain Views", "Butler Service", "Royal Spa"],
                "match_reason": "Opulent modern palace celebrating royal Rajputana grandeur on 8 verdant acres.",
                "latitude": 27.0392,
                "longitude": 75.8920,
                "image_url": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.theleela.com"
            }
        ],
        "attractions": [
            {
                "id": "a_jaipur_1",
                "title": "Amber Fort & Sheesh Mahal (Mirror Palace)",
                "time_slot": "Morning",
                "description": "Massive sandstone citadel with intricate Mughal-Rajput marble courtyards and the sparkling Hall of Mirrors.",
                "category": "Historical Places",
                "estimated_cost_inr": 500,
                "duration_hours": 3.0,
                "location_name": "Amer, Jaipur",
                "latitude": 26.9855,
                "longitude": 75.8513,
                "opening_hours": "08:00 AM - 05:30 PM",
                "is_outdoor": True,
                "rain_alternative": "Anokhi Museum of Hand Printing inside historic mansion",
                "travel_time_from_prev": "30 mins from city center"
            },
            {
                "id": "a_jaipur_2",
                "title": "City Palace & Royal Armoury Museum",
                "time_slot": "Afternoon",
                "description": "Grand palace complex housing royal costumes, ceremonial carriages, and the famed peacock courtyard.",
                "category": "Culture",
                "estimated_cost_inr": 350,
                "duration_hours": 2.5,
                "location_name": "Old City, Jaipur",
                "latitude": 26.9258,
                "longitude": 75.8236,
                "opening_hours": "09:30 AM - 05:00 PM",
                "is_outdoor": False,
                "rain_alternative": "Indoor Royal Textiles and Weaponry Gallery",
                "travel_time_from_prev": "25 mins from Amer"
            },
            {
                "id": "a_jaipur_3",
                "title": "Hawa Mahal & Wind View Rooftop Sunset",
                "time_slot": "Evening",
                "description": "Iconic 953-window honeycomb palace built for royal women to observe street festivals without being seen.",
                "category": "Architecture",
                "estimated_cost_inr": 100,
                "duration_hours": 1.5,
                "location_name": "Badi Choupad, Jaipur",
                "latitude": 26.9239,
                "longitude": 75.8267,
                "opening_hours": "09:00 AM - 05:00 PM",
                "is_outdoor": True,
                "rain_alternative": "The Tattoo Cafe & Lounge opposite Hawa Mahal with covered balcony",
                "travel_time_from_prev": "5 mins walk from City Palace"
            },
            {
                "id": "a_jaipur_4",
                "title": "Nahargarh Fort Sunset & Padao Panoramic View",
                "time_slot": "Evening",
                "description": "Hilltop fort perched on the rugged Aravalli ridge providing legendary sunset vistas across the entire pink city.",
                "category": "Nature",
                "estimated_cost_inr": 250,
                "duration_hours": 2.5,
                "location_name": "Aravalli Hills, Jaipur",
                "latitude": 26.9376,
                "longitude": 75.8156,
                "opening_hours": "10:00 AM - 06:30 PM",
                "is_outdoor": True,
                "rain_alternative": "Jaipur Wax Museum inside fort ramparts",
                "travel_time_from_prev": "30 mins drive up the ridge"
            },
            {
                "id": "a_jaipur_5",
                "title": "Johari Bazaar & Bapu Bazaar Craft Trail",
                "time_slot": "Afternoon",
                "description": "Famous markets for handcrafted Jaipuri quilts, authentic camel leather footwear, and semi-precious gems.",
                "category": "Shopping",
                "estimated_cost_inr": 600,
                "duration_hours": 2.5,
                "location_name": "Johari Bazaar, Pink City",
                "latitude": 26.9211,
                "longitude": 75.8284,
                "opening_hours": "11:00 AM - 09:00 PM",
                "is_outdoor": True,
                "rain_alternative": "World Trade Park indoor mega-mall in Malviya Nagar",
                "travel_time_from_prev": "15 mins from City Palace"
            }
        ]
    },
    {
        "id": "kerala",
        "name": "Kerala (Munnar & Alleppey)",
        "location": "God's Own Country",
        "state_or_country": "Kerala, India",
        "image_url": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 26000,
        "best_time_to_visit": "September to March",
        "recommended_duration_days": 5,
        "short_description": "Emerald green tea plantation hills, tranquil palm-fringed backwaters, traditional houseboats, and rejuvenating Ayurvedic therapies.",
        "tags": ["Nature", "Mountains", "Relaxation", "Culture", "Food"],
        "latitude": 10.0889,
        "longitude": 77.0595,
        "key_highlights": [
            "Overnight traditional houseboat cruise in Alleppey backwaters",
            "Munnar rolling tea plantations & Kolukkumalai sunrise",
            "Eravikulam National Park and endangered Nilgiri Tahr",
            "Traditional Kathakali & Kalaripayattu martial art shows",
            "Kerala sadhya feast served on banana leaf"
        ],
        "hotels": [
            {
                "id": "h_kerala_1",
                "name": "Green Valley Plantation Homestay",
                "tier": "Budget",
                "rating": 4.6,
                "price_per_night_inr": 1900,
                "location": "Munnar Hills",
                "address": "Tea Estate Road, Munnar, Kerala 685612",
                "amenities": ["Organic Spice Garden", "Homecooked Kerala Meals", "Balcony Tea Views", "Free Wi-Fi"],
                "match_reason": "Authentic warmth of a local planter family with tea gardens right outside your window.",
                "latitude": 10.0912,
                "longitude": 77.0620,
                "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Munnar"
            },
            {
                "id": "h_kerala_2",
                "name": "Fragrant Nature Munnar Resort",
                "tier": "Mid-range",
                "rating": 4.8,
                "price_per_night_inr": 5500,
                "location": "Pothamedu, Munnar",
                "address": "Pothamedu, Munnar, Kerala 685612",
                "amenities": ["Fireplace in Every Room", "Ayurvedic Wellness Spa", "Amphitheatre", "Panoramic Mountain Deck"],
                "match_reason": "Premium boutique cliff resort wrapped in morning mist with certified Ayurvedic spa therapists.",
                "latitude": 10.0542,
                "longitude": 77.0489,
                "image_url": "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.fragrantnature.com"
            },
            {
                "id": "h_kerala_3",
                "name": "Kumarakom Lake Resort & Luxury Houseboats",
                "tier": "Luxury",
                "rating": 4.9,
                "price_per_night_inr": 17500,
                "location": "Vembanad Lake, Kumarakom",
                "address": "North Post, Kumarakom, Kottayam, Kerala 686563",
                "amenities": ["Heritage Villas with Private Plunge Pool", "Sunset Houseboat Cruises", "Ayurmana Ayurveda Sanctuary", "Infinity Lake Pool"],
                "match_reason": "Celebrated luxury heritage sanctuary on Lake Vembanad featured among the world's best resorts.",
                "latitude": 9.6175,
                "longitude": 76.4277,
                "image_url": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.kumarakomlakeresort.in"
            }
        ],
        "attractions": [
            {
                "id": "a_kerala_1",
                "title": "Mattupetty Dam & Kundala Lake Boating",
                "time_slot": "Morning",
                "description": "Emerald reservoir surrounded by mist-laden tea slopes; speedboating and occasional wild elephant sightings.",
                "category": "Nature",
                "estimated_cost_inr": 400,
                "duration_hours": 3.0,
                "location_name": "Mattupetty, Munnar",
                "latitude": 10.1062,
                "longitude": 77.1245,
                "opening_hours": "09:30 AM - 05:00 PM",
                "is_outdoor": True,
                "rain_alternative": "KDHP Tea Museum & Factory Processing Tour in Munnar Town",
                "travel_time_from_prev": "25 mins from Munnar center"
            },
            {
                "id": "a_kerala_2",
                "title": "Eravikulam National Park (Rajamalai)",
                "time_slot": "Afternoon",
                "description": "Sanctuary of the endangered Nilgiri Tahr and home to the blooming Neelakurinji flower upon rolling alpine grasslands.",
                "category": "Nature",
                "estimated_cost_inr": 300,
                "duration_hours": 3.0,
                "location_name": "Rajamalai, Munnar",
                "latitude": 10.2000,
                "longitude": 77.0400,
                "opening_hours": "07:30 AM - 04:00 PM",
                "is_outdoor": True,
                "rain_alternative": "Tata Tea Estate indoor tasting session",
                "travel_time_from_prev": "35 mins from Mattupetty"
            },
            {
                "id": "a_kerala_3",
                "title": "Punarjani Traditional Kathakali & Kalaripayattu Theatre",
                "time_slot": "Evening",
                "description": "Mesmerizing evening performance of classical dance drama and ancient Indian martial arts.",
                "category": "Culture",
                "estimated_cost_inr": 400,
                "duration_hours": 2.0,
                "location_name": "Pallivasal, Munnar",
                "latitude": 10.0489,
                "longitude": 77.0512,
                "opening_hours": "05:00 PM - 08:00 PM",
                "is_outdoor": False,
                "rain_alternative": "Fully indoor weatherproof theater performance",
                "travel_time_from_prev": "20 mins from park"
            },
            {
                "id": "a_kerala_4",
                "title": "Alleppey Backwaters Houseboat Day Cruise",
                "time_slot": "Morning",
                "description": "Gliding silently through narrow coconut palm canals, paddy fields, and observing rural riverine life.",
                "category": "Relaxation",
                "estimated_cost_inr": 2500,
                "duration_hours": 4.5,
                "location_name": "Punnamada Jetty, Alleppey",
                "latitude": 9.4981,
                "longitude": 76.3388,
                "opening_hours": "11:00 AM - 05:00 PM",
                "is_outdoor": False,
                "rain_alternative": "Covered traditional kettuvallam boat with rain blinds",
                "travel_time_from_prev": "Direct embarkation"
            }
        ]
    },
    {
        "id": "ladakh",
        "name": "Leh Ladakh",
        "location": "Trans-Himalayan Cold Desert",
        "state_or_country": "Ladakh, India",
        "image_url": "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 35000,
        "best_time_to_visit": "May to September",
        "recommended_duration_days": 6,
        "short_description": "Land of high passes, surreal cobalt-blue Pangong Lake, dramatic moonscapes, ancient Buddhist cliff monasteries, and magnetic hills.",
        "tags": ["Mountains", "Adventure", "Nature", "Culture"],
        "latitude": 34.1526,
        "longitude": 77.5771,
        "key_highlights": [
            "Pangong Tso high-altitude lake changing colors",
            "Nubra Valley sand dunes & double-humped camel safari",
            "Khardung La pass at 17,582 ft",
            "Thiksey Monastery dawn chanting ceremonies",
            "Magnetic Hill anti-gravity phenomenon"
        ],
        "hotels": [
            {
                "id": "h_ladakh_1",
                "name": "Zostel Leh",
                "tier": "Budget",
                "rating": 4.6,
                "price_per_night_inr": 1800,
                "location": "Upper Karzoo, Leh",
                "address": "Karzoo, Leh 194101",
                "amenities": ["Rooftop Cafe", "Oxygen Backup", "Co-working Space", "Travel Concierge"],
                "match_reason": "High-altitude friendly hostel with oxygen support and great biking community.",
                "latitude": 34.1670,
                "longitude": 77.5810,
                "image_url": "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.booking.com/searchresults.html?ss=Leh"
            },
            {
                "id": "h_ladakh_2",
                "name": "The Grand Dragon Ladakh",
                "tier": "Luxury",
                "rating": 4.9,
                "price_per_night_inr": 15000,
                "location": "Sheynam, Leh",
                "address": "Old Road, Sheynam, Leh 194101",
                "amenities": ["Central Heating", "Oxygenated Rooms", "Fine Dining", "Art Gallery", "Stok Kangri Mountain Views"],
                "match_reason": "Premier 5-star eco-luxury hotel in Ladakh with state-of-the-art acclimatization and heated luxury.",
                "latitude": 34.1585,
                "longitude": 77.5752,
                "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.thegranddragonladakh.com"
            }
        ],
        "attractions": [
            {
                "id": "a_ladakh_1",
                "title": "Pangong Tso Alpine Lake Expedition",
                "time_slot": "Morning",
                "description": "World famous 134 km long salt water lake changing shades from turquoise to emerald across India and Tibet borders.",
                "category": "Nature",
                "estimated_cost_inr": 1200,
                "duration_hours": 5.0,
                "location_name": "Pangong Lake",
                "latitude": 33.7595,
                "longitude": 78.6674,
                "opening_hours": "Daylight hours (Inner line permit required)",
                "is_outdoor": True,
                "rain_alternative": "Hall of Fame Military Museum in Leh",
                "travel_time_from_prev": "Day excursion from Leh"
            },
            {
                "id": "a_ladakh_2",
                "title": "Thiksey Monastery Sunrise Chanting",
                "time_slot": "Morning",
                "description": "12-story monastery resembling the Potala Palace of Lhasa with a 49-foot high Maitreya Buddha statue.",
                "category": "Culture",
                "estimated_cost_inr": 100,
                "duration_hours": 2.5,
                "location_name": "Thiksey, Leh",
                "latitude": 34.0558,
                "longitude": 77.6669,
                "opening_hours": "06:00 AM - 06:00 PM",
                "is_outdoor": False,
                "rain_alternative": "Indoor monastery prayer hall and museum",
                "travel_time_from_prev": "30 mins from Leh"
            }
        ]
    },
    {
        "id": "dubai",
        "name": "Dubai",
        "location": "United Arab Emirates",
        "state_or_country": "UAE",
        "image_url": "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80",
        "estimated_cost_inr": 65000,
        "best_time_to_visit": "November to March",
        "recommended_duration_days": 5,
        "short_description": "Futuristic skyscrapers, desert dune safaris, opulent shopping complexes, luxury mega-yachts, and world-record wonders.",
        "tags": ["Shopping", "Adventure", "Architecture", "Food", "Luxury"],
        "latitude": 25.2048,
        "longitude": 55.2708,
        "key_highlights": [
            "Burj Khalifa 148th floor sky observatory",
            "Desert Safari with dune bashing & bedouin camp BBQ",
            "Museum of the Future architectural wonder",
            "Dubai Mall & dancing fountain spectacle",
            "Palm Jumeirah monorail & Atlantis Aquaventure"
        ],
        "hotels": [
            {
                "id": "h_dubai_1",
                "name": "Rove Downtown Dubai",
                "tier": "Mid-range",
                "rating": 4.7,
                "price_per_night_inr": 7800,
                "location": "Downtown Dubai",
                "address": "Downtown Dubai, Near Burj Khalifa, Dubai",
                "amenities": ["Outdoor Pool with Burj View", "24/7 Laundromat", "Boutique Cafe", "Gym"],
                "match_reason": "Trendy modern hotel directly facing Burj Khalifa, walkable to Dubai Mall.",
                "latitude": 25.1972,
                "longitude": 55.2744,
                "image_url": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
                "booking_url": "https://www.rovehotels.com"
            }
        ],
        "attractions": [
            {
                "id": "a_dubai_1",
                "title": "Burj Khalifa Top Observatory",
                "time_slot": "Morning",
                "description": "Ascend the tallest building on earth for 360-degree desert and gulf views.",
                "category": "Architecture",
                "estimated_cost_inr": 3800,
                "duration_hours": 2.5,
                "location_name": "Downtown Dubai",
                "latitude": 25.1972,
                "longitude": 55.2744,
                "opening_hours": "08:30 AM - 11:00 PM",
                "is_outdoor": False,
                "rain_alternative": "Dubai Aquarium & Underwater Zoo inside Dubai Mall",
                "travel_time_from_prev": "10 mins from hotel"
            }
        ]
    }
]

DYNAMIC_DESTINATIONS: dict = {}

def register_dynamic_destination(dest_obj: dict) -> dict:
    dest_id = dest_obj.get("id", "").lower()
    if not dest_id:
        import re
        dest_id = re.sub(r"[^a-z0-9]", "_", dest_obj.get("name", "custom").lower())
        dest_obj["id"] = dest_id
    DYNAMIC_DESTINATIONS[dest_id] = dest_obj
    return dest_obj

def get_destination_by_id(dest_id: str = "mahabaleshwar"):
    if not dest_id:
        return DESTINATIONS_DATA[0]
    clean = str(dest_id).strip().lower()
    for d in DESTINATIONS_DATA:
        if d["id"] == clean or clean in d["name"].lower() or d["name"].lower() in clean:
            return d
    if clean in DYNAMIC_DESTINATIONS:
        return DYNAMIC_DESTINATIONS[clean]
    for d in DYNAMIC_DESTINATIONS.values():
        if clean in d["name"].lower() or d["name"].lower() in clean:
            return d
    return None

def search_destinations_by_interests(interests: list = None, budget: int = 50000):
    scored = []
    interest_list = interests or []
    interest_set = set([str(i).lower() for i in interest_list if i])
    for dest in DESTINATIONS_DATA:
        dest_tags = set([t.lower() for t in dest["tags"]])
        common = interest_set.intersection(dest_tags)
        
        # Calculate match percentage
        base_score = 50
        if interest_set:
            match_ratio = len(common) / max(len(interest_set), 1)
            base_score += int(match_ratio * 40)
        
        # Budget penalty / bonus
        if dest["estimated_cost_inr"] <= budget:
            base_score += 10
        else:
            penalty = min(25, int((dest["estimated_cost_inr"] - budget) / budget * 20))
            base_score = max(30, base_score - penalty)
            
        score = min(98, max(45, base_score))
        
        rationale = f"Matched {len(common)} key interest(s): {', '.join(common).title() if common else 'General Travel'}. "
        if dest['estimated_cost_inr'] <= budget:
            rationale += f"Comfortably fits within your ₹{budget:,} budget."
        else:
            rationale += f"Slightly premium for budget (estimated ₹{dest['estimated_cost_inr']:,})."

        scored.append({
            **dest,
            "match_percentage": score,
            "rationale": rationale
        })
        
    scored.sort(key=lambda x: x["match_percentage"], reverse=True)
    return scored

if __name__ == "__main__":
    print("Executing TravelData self-test...")
    dest = get_destination_by_id("mahabaleshwar")
    print(f"Destination: {dest['name']} in {dest['location']}")
    print(f"  Highlights: {len(dest['key_highlights'])} attractions, Hotels: {len(dest['hotels'])}")
    matches = search_destinations_by_interests(["Waterfalls", "Mountains", "Photography"], budget=20000)
    print(f"Top interest matches ({len(matches)} destinations):")
    for m in matches[:3]:
        print(f"  - {m['name']}: {m['match_percentage']}% match | ₹{m['estimated_cost_inr']:,}")
